// Reverie Wars - screens and game controller.
(function () {
  const G = RW.Game, Rn = RW.Render, C = id => RW.CREATURES_BY_ID[id];
  let S = null;
  const ui = { sel: null, summon: null, busy: false, mode: 'ai' };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = id => document.getElementById(id);

  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'screen-' + name));
    if (name === 'builder') RW.Builder.render();
    if (name === 'setup') fillSetup();
    window.scrollTo(0, 0);
  }

  // ---------- Setup ----------
  function armyOptions(sel) {
    const saved = RW.Store.all();
    return `<optgroup label="Premade armies">${RW.PREMADES.map((a, i) => `<option value="p${i}" ${sel === 'p' + i ? 'selected' : ''}>${Rn.esc(a.name)} (${RW.armyCost(a.list)} pts)</option>`).join('')}</optgroup>` +
      (saved.length ? `<optgroup label="Your armies">${saved.map((a, i) => `<option value="s${i}">${Rn.esc(a.name)} (${RW.armyCost(a.list)} pts)</option>`).join('')}</optgroup>` : '') +
      `<optgroup label="Other"><option value="random">Random army</option></optgroup>`;
  }
  function armyFrom(v) {
    if (v[0] === 'p') return RW.PREMADES[+v.slice(1)];
    if (v[0] === 's') return RW.Store.all()[+v.slice(1)];
    return randomArmy();
  }
  function randomArmy() {
    const list = []; let guard = 200;
    while (guard-- > 0 && list.length < RW.RULES.maxModels) {
      const c = RW.CREATURES[Math.floor(Math.random() * RW.CREATURES.length)];
      if (list.filter(x => x === c.id).length >= RW.RULES.maxCopies) continue;
      if (RW.armyCost(list) + c.cost > RW.RULES.budget) { if (RW.armyCost(list) >= RW.RULES.budget - 1) break; continue; }
      list.push(c.id);
    }
    return { name: 'Random Dreams', list };
  }
  function fillSetup() {
    const p1 = Math.floor(Math.random() * RW.PREMADES.length);
    let p2 = (p1 + 1 + Math.floor(Math.random() * (RW.PREMADES.length - 1))) % RW.PREMADES.length;
    $('army-0').innerHTML = armyOptions('p' + p1);
    $('army-1').innerHTML = armyOptions('p' + p2);
    $('setup-title').textContent = ui.mode === 'ai' ? 'Play against the computer' : 'Two players, one screen';
    $('name-1').value = ui.mode === 'ai' ? 'The Dreamer (AI)' : 'Player 2';
    $('name-1').disabled = ui.mode === 'ai';
    $('ai-level-row').style.display = ui.mode === 'ai' ? '' : 'none';
    previewArmies();
  }
  function previewArmies() {
    [0, 1].forEach(i => {
      const a = $('army-' + i).value === 'random' ? null : armyFrom($('army-' + i).value);
      const host = $('army-preview-' + i);
      if (!a) { host.innerHTML = '<span class="muted small">A random legal army will be drawn.</span>'; return; }
      const m = {}; a.list.forEach(id => m[id] = (m[id] || 0) + 1);
      host.innerHTML = Object.entries(m).map(([id, n]) => `<span class="chip" style="--fc:${RW.FACTIONS[C(id).f].color}" title="${Rn.esc(C(id).name)}">${C(id).glyph} ${Rn.esc(C(id).name)}${n > 1 ? ' ×' + n : ''}</span>`).join('');
    });
  }

  // ---------- Game ----------
  function startGame() {
    const cfg = { players: [0, 1].map(i => ({
      name: $('name-' + i).value.trim() || ('Player ' + (i + 1)),
      army: armyFrom($('army-' + i).value),
      ai: (i === 1 && ui.mode === 'ai') ? $('ai-level').value : null
    })) };
    const errs = cfg.players.map(p => RW.validateArmy(p.army)).flat();
    if (errs.length) { alert('Army problem: ' + errs.join(' ')); return; }
    S = G.newGame(cfg);
    ui.sel = null; ui.summon = null; ui.busy = false;
    show('game');
    Rn.initBoard($('board'));
    bindBoard();
    G.startTurn(S);
    refresh();
    turnToast();
    maybeAI();
  }

  function refresh() {
    Rn.syncUnits(S, ui);
    Rn.highlights(S, ui);
    Rn.playEvents(S);
    Rn.panels(S, ui);
    Rn.logPanel(S);
    const sel = ui.sel != null ? G.findUnit(S, ui.sel) : null;
    if (sel) Rn.inspector(C(sel.id), sel);
    else if (ui.summon != null) Rn.inspector(C(S.players[S.turn].reserve[ui.summon]));
    const human = !S.players[S.turn].ai;
    $('btn-end').disabled = S.over || ui.busy || !human;
    $('btn-end').textContent = S.over ? 'Game over' : human ? 'End turn' : 'Opponent is thinking…';
    if (S.over) setTimeout(gameOver, 900);
  }

  function turnToast() {
    if (S.over) return;
    const t = $('toast'), p = S.players[S.turn];
    t.innerHTML = `<b style="color:${Rn.PCOL[S.turn]}">${Rn.esc(p.name)}</b><span>Round ${S.round}${ui.mode === 'hotseat' ? ' · pass the device' : ''}</span>`;
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }

  async function doAttack(att, def, fast) {
    const aF = G.rollFaces(G.atkDice(S, att, def));
    const dF = G.rollFaces(G.defDice(S, def));
    await RW.Dice.show({ attacker: C(att.id).name, defender: C(def.id).name, atkFaces: aF, defFaces: dF, fast });
    const res = G.resolveAttack(S, att, def, aF, dF);
    let html = `<span class="r-hits">${res.hits} hit${res.hits === 1 ? '' : 's'}</span> vs <span class="r-blocks">${res.blocks} block${res.blocks === 1 ? '' : 's'}</span> → <b class="r-dmg">${res.dmg} damage</b>`;
    if (res.killed) html += `<div class="r-kill">${Rn.esc(C(def.id).name)} fades away!</div>`;
    if (res.notes.length) html += `<div class="r-notes">${res.notes.map(Rn.esc).join(' · ')}</div>`;
    refresh();
    await RW.Dice.result(html, null, fast);
  }

  async function doMove(u, x, y, fast) {
    G.moveUnit(S, u, x, y);
    refresh();
    await sleep(fast ? 300 : 380);
  }

  function bindBoard() {
    const svg = $('board-svg');
    svg.addEventListener('click', async ev => {
      if (!S || S.over || ui.busy || S.players[S.turn].ai) return;
      const cell = Rn.cellFromEvent(ev);
      if (!cell) return;
      const u = G.unitAt(S, cell.x, cell.y);
      if (ui.summon != null) {
        const ok = G.freeSpawns(S, S.turn).some(c => c.x === cell.x && c.y === cell.y);
        if (ok) {
          const nu = G.summon(S, S.turn, ui.summon, cell.x, cell.y);
          ui.summon = null;
          ui.sel = nu ? nu.uid : null;
          refresh();
          return;
        }
        ui.summon = null;
      }
      const sel = ui.sel != null ? G.findUnit(S, ui.sel) : null;
      if (sel && sel.owner === S.turn) {
        if (u && u.owner !== S.turn && G.attackTargets(S, sel).includes(u)) {
          ui.busy = true; refresh();
          await doAttack(sel, u);
          ui.busy = false;
          if (!G.findUnit(S, sel.uid)) ui.sel = null;
          refresh();
          return;
        }
        if (!u && G.moveOptions(S, sel).some(c => c.x === cell.x && c.y === cell.y)) {
          ui.busy = true;
          await doMove(sel, cell.x, cell.y);
          ui.busy = false;
          refresh();
          return;
        }
      }
      ui.sel = u ? u.uid : null;
      if (u) Rn.inspector(C(u.id), u);
      refresh();
    });
    svg.addEventListener('mousemove', ev => {
      const cell = Rn.cellFromEvent(ev);
      Rn.hoverPreview(S, ui, cell);
      const u = cell && G.unitAt(S, cell.x, cell.y);
      if (u) Rn.inspector(C(u.id), u);
      else if (ui.sel == null && ui.summon == null) {
        const sh = cell && G.shrineAt(cell.x, cell.y);
        if (sh) $('inspector').innerHTML = `<div class="card tile-card"><div class="card-name">Shrine · worth ${sh.v}</div><div class="small">At the start of your turn, score ${sh.v} point${sh.v > 1 ? 's' : ''} if your creature stands here (double for a Keeper).</div></div>`;
        else if (cell && G.isPool(cell.x, cell.y)) $('inspector').innerHTML = `<div class="card tile-card"><div class="card-name">Moonpool</div><div class="small">A creature standing here rolls +1 defense die.</div></div>`;
        else if (cell && G.isRock(cell.x, cell.y)) $('inspector').innerHTML = `<div class="card tile-card"><div class="card-name">Dream crystal</div><div class="small">Impassable. Flying creatures can pass over it.</div></div>`;
      }
    });
    svg.addEventListener('mouseleave', () => Rn.hoverPreview(S, ui, null));
  }

  async function maybeAI() {
    if (!S || S.over || !S.players[S.turn].ai) return;
    ui.busy = true; refresh();
    await sleep(700);
    const fast = $('ai-fast') && $('ai-fast').checked;
    const api = {
      move: (u, x, y) => doMove(u, x, y, fast),
      attack: async (u, t) => { await doAttack(u, t, fast); },
      summon: async (idx, x, y) => { const u = G.summon(S, S.turn, idx, x, y); refresh(); await sleep(fast ? 250 : 450); return u; }
    };
    try { await RW.AI.takeTurn(S, api, S.players[S.turn].ai); } catch (e) { console.error(e); }
    if (S.over) { ui.busy = false; refresh(); return; }
    await sleep(300);
    G.endTurn(S);
    ui.busy = false; ui.sel = null; ui.summon = null;
    refresh(); turnToast();
    maybeAI();
  }

  function endTurn() {
    if (!S || S.over || ui.busy || S.players[S.turn].ai) return;
    G.endTurn(S);
    ui.sel = null; ui.summon = null;
    refresh(); turnToast();
    maybeAI();
  }

  function gameOver() {
    if (!S || !S.over || $('modal-over').classList.contains('show')) return;
    $('toast').classList.remove('show');
    const w = S.winner;
    $('over-title').textContent = w === null ? 'A draw' : `${S.players[w].name} wins!`;
    $('over-title').style.color = w === null ? '#fff' : Rn.PCOL[w];
    $('over-text').innerHTML = `${Rn.esc(S.endReason)}<br><br>${S.players.map((p, i) => `<b style="color:${Rn.PCOL[i]}">${Rn.esc(p.name)}</b>: ${p.score} points`).join(' &nbsp;·&nbsp; ')}`;
    $('modal-over').classList.add('show');
  }

  // ---------- Wiring ----------
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go]');
    if (t) {
      const go = t.dataset.go;
      if (go === 'ai' || go === 'hotseat') { ui.mode = go; show('setup'); }
      else if (go === 'rules') $('modal-rules').classList.add('show');
      else show(go);
      document.querySelectorAll('.modal.show').forEach(m => { if (go !== 'rules') m.classList.remove('show'); });
    }
    if (e.target.closest('[data-close]')) e.target.closest('.modal').classList.remove('show');
    const r = e.target.closest('.rsv');
    if (r && S && !ui.busy) {
      const p = +r.dataset.p, idx = +r.dataset.idx;
      if (p === S.turn && !S.players[p].ai && G.canSummon(S, p, idx)) { ui.summon = ui.summon === idx ? null : idx; ui.sel = null; refresh(); }
      else Rn.inspector(C(r.dataset.id));
    }
  });
  document.addEventListener('mouseover', e => {
    const r = e.target.closest('.rsv');
    if (r) Rn.inspector(C(r.dataset.id));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { ui.sel = null; ui.summon = null; document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show')); if (S) refresh(); }
  });
  $('btn-start').addEventListener('click', startGame);
  $('btn-end').addEventListener('click', endTurn);
  $('btn-rematch').addEventListener('click', () => { $('modal-over').classList.remove('show'); show('setup'); });
  $('army-0').addEventListener('change', previewArmies);
  $('army-1').addEventListener('change', previewArmies);
  $('btn-sound').addEventListener('click', () => {
    RW.sound = !RW.sound;
    try { localStorage.setItem('rw.sound', RW.sound ? 'on' : 'off'); } catch (e) { }
    $('btn-sound').textContent = RW.sound ? '🔊︎ Sound' : '🔇︎ Muted';
  });
  $('btn-sound').textContent = RW.sound ? '🔊︎ Sound' : '🔇︎ Muted';

  // Dice legend in the rules
  $('dice-legend').innerHTML = ['star', 'dstar', 'moon', 'eye'].map(f =>
    `<div class="legend-row"><div class="mini-face atkf">${RW.Dice.svg(f)}</div><div class="mini-face deff">${RW.Dice.svg(f)}</div><div>${RW.Dice.NAMES[f]}</div></div>`).join('');

  // Menu dice decoration
  const deco = $('menu-dice');
  ['atk', 'def', 'atk'].forEach((k, i) => {
    const d = RW.Dice.makeDie(k); d.classList.add('idle'); d.style.animationDelay = (i * 0.7) + 's';
    deco.appendChild(d);
  });

  RW.Builder.init();
  show('menu');
  // Expose for testing
  RW._debug = { get state() { return S; }, ui, startGame, endTurn };
})();
