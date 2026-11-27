// Reverie Wars - screens and game controller.
(function () {
  const G = RW.Game, Rn = RW.Render, C = id => RW.CREATURES_BY_ID[id];
  let S = null;
  const ui = { sel: null, summon: null, busy: false, mode: 'ai' };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = id => document.getElementById(id);

  function show(name) {
    if (name !== 'game' && typeof tut !== 'undefined' && tut.on) { tut.on = false; coach(); }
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
    $('ai-fast-row').style.display = ui.mode === 'ai' ? '' : 'none';
    $('pnp-row').style.display = ui.mode === 'hotseat' ? '' : 'none';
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
    tut.on = false; coach();
    S = G.newGame(cfg);
    ui.sel = null; ui.summon = null; ui.busy = false;
    ui.pnp = ui.mode === 'hotseat' && $('pnp').checked;
    show('game');
    Rn.setFlip(false);
    Rn.initBoard($('board'));
    bindBoard();
    G.startTurn(S);
    refresh();
    turnToast();
    maybeAI();
  }

  function refresh() {
    applyView();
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
    if (tut.on) { const st = TUT[tut.step]; if (st.target) { const t = document.querySelector(st.target); if (t) t.classList.add('coach-target'); } }
  }

  function applyView() {
    const f = !!(ui.pnp && S && S.turn === 1);
    if (Rn.setFlip(f)) bindBoard();
    document.querySelector('.game-grid').classList.toggle('flipped', f);
  }

  function handoff() {
    return new Promise(res => {
      $('pass-name').textContent = S.players[S.turn].name;
      $('pass-name').style.color = Rn.PCOL[S.turn];
      $('pass-info').textContent = `Round ${S.round}. Your spawn wells are on the left.`;
      $('modal-pass').classList.add('show');
      $('btn-ready').onclick = () => { $('modal-pass').classList.remove('show'); res(); };
    });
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
          if (nu) tutEvent('summon');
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
          tutEvent('attack');
          return;
        }
        if (!u && G.moveOptions(S, sel).some(c => c.x === cell.x && c.y === cell.y)) {
          if (!tutAllowsMove(sel, cell.x, cell.y)) { $('coach').classList.add('nudge'); setTimeout(() => $('coach').classList.remove('nudge'), 500); return; }
          ui.busy = true;
          await doMove(sel, cell.x, cell.y);
          ui.busy = false;
          refresh();
          tutEvent('move');
          return;
        }
      }
      ui.sel = u ? u.uid : null;
      if (u) Rn.inspector(C(u.id), u);
      refresh();
      if (u && u.owner === S.turn) tutEvent('select');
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
    if (!S.players[S.turn].ai) tutEvent('yourturn');
    maybeAI();
  }

  async function endTurn() {
    if (!S || S.over || ui.busy || S.players[S.turn].ai) return;
    G.endTurn(S);
    ui.sel = null; ui.summon = null;
    if (ui.pnp && !S.over) { refresh(); await handoff(); }
    refresh(); turnToast();
    tutEvent('end');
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


  // ---------- Tutorial ----------
  const TUT = [
    { text: '<b>Welcome to Reverie Wars.</b> Win by reaching 20 points: hold the gold <b>shrines</b> in the middle column (the scoring row) and defeat enemy creatures. You are <b style="color:#62c8ff">blue</b>, on the left. The computer is <b style="color:#ff6f91">pink</b>.', next: true },
    { text: 'This is your <b>Ember Stag</b>. Every figure stands on a block with its stats printed on the front: <span class="st atk">ATK</span> <span class="st def">DEF</span> <span class="st spd">SPD</span> <span class="st rng">RNG</span>. The round badge is its health. The colored badge on the right is an ability. <b>Click the Stag.</b>', wait: 'select', cells: [[1, 1]] },
    { text: 'The dots show where it can move (any direction, up to its speed). <b>Move it next to the enemy Whisperling</b> (the pink figure).', wait: 'move', cells: [[2, 0], [2, 1], [2, 2]], gateMove: true },
    { text: 'A red ring means an enemy is in range. <b>Click the Whisperling to attack.</b>', wait: 'attack', cells: [[3, 1]] },
    { text: '<b>Dice.</b> You roll dark attack dice equal to ATK; the defender rolls pale defense dice equal to DEF. <b>Stars</b> are hits (Twin Star = 2), <b>Moons</b> are blocks, and the <b>Eye</b> fires the attacker\'s Lucid power. Damage = hits minus blocks. Each kill is worth 1 point.', next: true },
    { text: 'Now bring in reinforcements. Each turn you get 6 <b>essence</b> (the purple orbs) to summon creatures from your reserve. <b>Click Dawnward Sentinel</b> in your reserve.', wait: 'pick', target: '#panel-0 .rsv[data-id="dawnward"]' },
    { text: '<b>Click a glowing green spawn well</b> to place it.', wait: 'summon' },
    { text: 'New creatures can move right away but can\'t attack until next turn. <b>Move the Sentinel toward the gold scoring row.</b> At the start of your turn, each shrine you stand on scores its number.', wait: 'move' },
    { text: 'See the blue shield badge on the Sentinel? That is <b>Guardian</b>: allies next to it roll +1 defense die. Hover any figure to see its full card with every ability spelled out below the board.', next: true },
    { text: 'When you\'re done, <b>click End turn</b>. The computer then takes its turn.', wait: 'end', target: '#btn-end' },
    { text: '<b>That\'s the whole game.</b> Keep playing this match, or open <b>Rules</b> anytime. Tip: pick a creature and watch for red rings before you move it.', done: true, wait: 'yourturn' }
  ];
  const tut = { on: false, step: 0 };

  function startTutorial() {
    ui.mode = 'ai';
    S = G.newGame({ players: [
      { name: 'Player 1', army: { name: 'Tutorial', list: ['aurora_seraph', 'dawnward', 'halo_archer', 'sunmote_choir', 'lantern_sprite', 'lantern_sprite'] } },
      { name: 'The Dreamer (AI)', army: RW.PREMADES[1], ai: 'easy' }
    ] });
    ui.sel = null; ui.summon = null; ui.busy = false;
    ui.pnp = false;
    show('game');
    Rn.setFlip(false);
    Rn.initBoard($('board'));
    bindBoard();
    G.startTurn(S);
    S.players[0].essence = 6;
    const mk = (id, owner, x, y) => S.units.push({ uid: S.nextUid++, id, owner, x, y, hp: C(id).hp, moved: false, attacked: false, summoned: false, locked: false, stunned: false });
    mk('gilded_stag', 0, 1, 1);
    mk('whisperling', 1, 3, 1);
    tut.on = true; tut.step = 0;
    refresh();
    coach();
  }

  function coach() {
    const box = $('coach');
    document.querySelectorAll('.coach-target').forEach(e => e.classList.remove('coach-target'));
    ui.coachCells = null;
    if (!tut.on) { box.classList.remove('show'); return; }
    const st = TUT[tut.step];
    ui.coachCells = st.cells || null;
    box.innerHTML = `<div class="coach-step">Tutorial · ${tut.step + 1} of ${TUT.length}</div><div class="coach-text">${st.text}</div>
      <div class="coach-btns"><button class="btn link small" id="coach-skip">${st.done ? '' : 'Skip tutorial'}</button>${st.next || st.done ? `<button class="btn primary small" id="coach-next">${st.done ? 'Finish' : 'Next'}</button>` : ''}</div>`;
    box.classList.add('show');
    if (st.target) { const t = document.querySelector(st.target); if (t) t.classList.add('coach-target'); }
    Rn.highlights(S, ui);
  }

  function tutEvent(name) {
    if (!tut.on) return;
    const st = TUT[tut.step];
    if (st.wait === name) { tut.step++; if (tut.step >= TUT.length) tut.on = false; }
    coach();
  }

  function tutAllowsMove(u, x, y) {
    if (!tut.on || !TUT[tut.step].gateMove) return true;
    return S.units.some(e => e.owner !== u.owner && G.dist(e, { x, y }) === 1);
  }

  $('coach').addEventListener('click', e => {
    if (e.target.id === 'coach-skip') { tut.on = false; coach(); }
    if (e.target.id === 'coach-next') { if (TUT[tut.step].done) tut.on = false; else tut.step++; coach(); }
  });

  // ---------- Wiring ----------
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go]');
    if (t) {
      const go = t.dataset.go;
      if (go === 'tutorial') startTutorial();
      else if (go === 'ai' || go === 'hotseat') { ui.mode = go; show('setup'); }
      else if (go === 'rules') $('modal-rules').classList.add('show');
      else show(go);
      document.querySelectorAll('.modal.show').forEach(m => { if (go !== 'rules') m.classList.remove('show'); });
    }
    if (e.target.closest('[data-close]')) e.target.closest('.modal').classList.remove('show');
    const r = e.target.closest('.rsv');
    if (r && S && !ui.busy) {
      const p = +r.dataset.p, idx = +r.dataset.idx;
      if (p === S.turn && !S.players[p].ai && G.canSummon(S, p, idx)) { ui.summon = ui.summon === idx ? null : idx; ui.sel = null; refresh(); if (ui.summon != null) tutEvent('pick'); }
      else Rn.inspector(C(r.dataset.id));
    }
  });
  document.addEventListener('mouseover', e => {
    const r = e.target.closest('.rsv');
    if (r) Rn.inspector(C(r.dataset.id));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('modal-pass').classList.contains('show')) { ui.sel = null; ui.summon = null; document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show')); if (S) refresh(); }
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

  // Ability legend in the rules
  $('ability-legend').innerHTML = Object.entries(RW.KEYWORDS).map(([k, a]) => `<div class="ab" style="--kc:${a.color}"><span class="ab-ico">${Rn.iconSVG(k, '#0b0816', 22)}</span><div><div class="ab-name">${a.name}</div><div class="ab-text">${k === 'lucid' ? 'Triggers when this creature rolls an Eye while attacking: extra hits, pierce blocks, heal, Daze the target (it skips its next turn), or push it away.' : a.text}</div></div></div>`).join('');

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
