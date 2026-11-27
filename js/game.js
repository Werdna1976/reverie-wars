// Reverie Wars - rules engine. No DOM code here.
RW.Game = (function () {
  const B = RW.BOARD, R = RW.RULES, C = id => RW.CREATURES_BY_ID[id];
  const key = (x, y) => x + ',' + y;
  const rockSet = new Set(B.rocks.map(([x, y]) => key(x, y)));
  const poolSet = new Set(B.pools.map(([x, y]) => key(x, y)));
  const FACES = ['star', 'star', 'dstar', 'moon', 'moon', 'eye'];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  const inB = (x, y) => x >= 0 && y >= 0 && x < B.W && y < B.H;
  const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const isRock = (x, y) => rockSet.has(key(x, y));
  const isPool = (x, y) => poolSet.has(key(x, y));
  const shrineAt = (x, y) => B.shrines.find(s => s.x === x && s.y === y) || null;
  const has = (u, kw) => C(u.id).kw.includes(kw);
  const unitAt = (s, x, y) => s.units.find(u => u.x === x && u.y === y) || null;
  const findUnit = (s, uid) => s.units.find(u => u.uid === uid) || null;

  function log(s, msg, cls) { s.log.push({ msg, cls: cls || '' }); if (s.log.length > 200) s.log.shift(); }

  function newGame(cfg) {
    const s = {
      players: cfg.players.map((p, i) => ({
        name: p.name || ('Player ' + (i + 1)),
        armyName: p.army.name,
        reserve: p.army.list.slice().sort((a, b) => C(b).cost - C(a).cost),
        essence: 0, score: 0, ai: p.ai || null
      })),
      units: [], turn: 0, round: 1, nextUid: 1, over: false, winner: null, endReason: '', log: [], events: []
    };
    log(s, 'The dream begins. First to ' + R.target + ' points, or most points after ' + R.maxRounds + ' rounds.', 'sys');
    return s;
  }

  function startTurn(s) {
    const p = s.players[s.turn];
    const gain = R.income + (s.round === 1 ? (s.turn === 0 ? R.firstTurnP1 : R.firstTurnP2) : 0);
    p.essence = Math.min(p.essence, R.carry) + gain;
    log(s, `Round ${s.round}: ${p.name}'s turn (+${gain} essence).`, 'turn');
    s.units.filter(u => u.owner === s.turn).forEach(u => {
      u.moved = false; u.attacked = false; u.summoned = false;
      u.locked = !!u.stunned; u.stunned = false;
      if (u.locked) log(s, `${C(u.id).name} is Dazed and cannot act this turn.`);
      if (has(u, 'regen') && u.hp < C(u.id).hp) { u.hp++; s.events.push({ type: 'heal', uid: u.uid, n: 1 }); }
    });
    let pts = 0;
    B.shrines.forEach(sh => {
      const u = unitAt(s, sh.x, sh.y);
      if (u && u.owner === s.turn) pts += sh.v * (has(u, 'shrinekeeper') ? 2 : 1);
    });
    if (pts) { p.score += pts; log(s, `${p.name} holds shrines: +${pts} points.`, 'score'); s.events.push({ type: 'score', p: s.turn, n: pts }); }
    checkWin(s);
  }

  function endTurn(s) {
    if (s.over) return;
    s.units.forEach(u => { if (u.owner === s.turn) u.locked = false; });
    s.turn = 1 - s.turn;
    if (s.turn === 0) s.round++;
    if (s.round > R.maxRounds) return finishOnPoints(s);
    startTurn(s);
  }

  function boardValue(s, p) { return s.units.filter(u => u.owner === p).reduce((a, u) => a + C(u.id).cost, 0); }

  function finishOnPoints(s) {
    s.round = R.maxRounds;
    const [a, b] = s.players;
    let w = a.score > b.score ? 0 : b.score > a.score ? 1 : null;
    let why = 'Most points after ' + R.maxRounds + ' rounds.';
    if (w === null) {
      const va = boardValue(s, 0), vb = boardValue(s, 1);
      w = va > vb ? 0 : vb > va ? 1 : null;
      why = w === null ? 'A perfect tie. Both sleepers wake at once.' : 'Tied on points; more strength left on the board.';
    }
    endGame(s, w, why);
  }

  function endGame(s, w, why) {
    s.over = true; s.winner = w; s.endReason = why;
    log(s, w === null ? 'Draw. ' + why : `${s.players[w].name} wins! ${why}`, 'win');
  }

  function checkWin(s) {
    if (s.over) return;
    const hit = s.players.map(p => p.score >= R.target);
    if (hit[0] || hit[1]) {
      const w = hit[0] && hit[1] ? (s.players[0].score >= s.players[1].score ? 0 : 1) : (hit[0] ? 0 : 1);
      return endGame(s, w, `Reached ${R.target} points.`);
    }
    for (let p = 0; p < 2; p++) {
      const alive = s.units.some(u => u.owner === p);
      if (!alive && s.players[p].reserve.length === 0) return endGame(s, 1 - p, `${s.players[p].name} has no dreams left.`);
    }
  }

  function freeSpawns(s, p) {
    return B.spawns[p].filter(([x, y]) => !unitAt(s, x, y)).map(([x, y]) => ({ x, y }));
  }

  function canSummon(s, p, idx) {
    const id = s.players[p].reserve[idx];
    return !s.over && s.turn === p && id && C(id).cost <= s.players[p].essence && freeSpawns(s, p).length > 0;
  }

  function summon(s, p, idx, x, y) {
    if (!canSummon(s, p, idx)) return null;
    if (!freeSpawns(s, p).some(c => c.x === x && c.y === y)) return null;
    const pl = s.players[p];
    const id = pl.reserve.splice(idx, 1)[0];
    pl.essence -= C(id).cost;
    const u = { uid: s.nextUid++, id, owner: p, x, y, hp: C(id).hp, moved: false, attacked: false, summoned: true, locked: false, stunned: false };
    s.units.push(u);
    log(s, `${pl.name} summons ${C(id).name}.`);
    return u;
  }

  function canAct(s, u) { return !s.over && u.owner === s.turn && !u.locked; }

  function moveOptions(s, u) {
    if (!canAct(s, u) || u.moved || u.attacked) return [];
    const c = C(u.id), out = [];
    if (has(u, 'blink')) {
      for (let x = 0; x < B.W; x++) for (let y = 0; y < B.H; y++) {
        const d = dist(u, { x, y });
        if (d > 0 && d <= c.spd && !isRock(x, y) && !unitAt(s, x, y)) out.push({ x, y });
      }
      return out;
    }
    const fly = has(u, 'flying');
    const seen = new Map([[key(u.x, u.y), 0]]);
    let frontier = [{ x: u.x, y: u.y }];
    for (let step = 1; step <= c.spd; step++) {
      const next = [];
      frontier.forEach(p => DIRS.forEach(([dx, dy]) => {
        const x = p.x + dx, y = p.y + dy, k = key(x, y);
        if (!inB(x, y) || seen.has(k)) return;
        const blocked = isRock(x, y) || (unitAt(s, x, y) && !(unitAt(s, x, y).owner === u.owner));
        const occupied = isRock(x, y) || !!unitAt(s, x, y);
        // Walkers can pass through friends but not enemies or crystal. Flyers pass over all.
        if (blocked && !fly) return;
        seen.set(k, step);
        next.push({ x, y });
        if (!occupied) out.push({ x, y });
      }));
      frontier = next;
    }
    return out;
  }

  function attackTargets(s, u, from) {
    if (!canAct(s, u) || u.attacked) return [];
    if (u.summoned && !has(u, 'ambush')) return [];
    const pos = from || u, c = C(u.id);
    return s.units.filter(e => e.owner !== u.owner && dist(pos, e) <= c.rng);
  }

  function neighbors(s, pos, pred) {
    return s.units.filter(o => dist(o, pos) === 1 && pred(o));
  }

  function atkDice(s, u, target, from) {
    const pos = from || u;
    let n = C(u.id).atk;
    n += neighbors(s, pos, o => o.owner === u.owner && o.uid !== u.uid && has(o, 'inspire')).length;
    n -= neighbors(s, pos, o => o.owner !== u.owner && has(o, 'unnerve')).length;
    return Math.max(1, n);
  }

  function defDice(s, t, at) {
    const pos = at || t;
    let n = C(t.id).def;
    n += neighbors(s, pos, o => o.owner === t.owner && o.uid !== t.uid && has(o, 'guardian')).length;
    if (isPool(pos.x, pos.y)) n += 1;
    return Math.max(0, n);
  }

  function rollFaces(n) { const out = []; for (let i = 0; i < n; i++) out.push(FACES[Math.floor(Math.random() * 6)]); return out; }

  function moveUnit(s, u, x, y) {
    if (!moveOptions(s, u).some(c => c.x === x && c.y === y)) return false;
    u.x = x; u.y = y; u.moved = true;
    return true;
  }

  function damage(s, u, n, killerOwner) {
    u.hp -= n;
    if (u.hp <= 0) {
      s.units = s.units.filter(o => o !== u);
      s.players[killerOwner].score += R.killPoints;
      log(s, `${C(u.id).name} fades from the dream. ${s.players[killerOwner].name} +${R.killPoints}.`, 'kill');
      s.events.push({ type: 'kill', uid: u.uid, x: u.x, y: u.y });
      return true;
    }
    return false;
  }

  // Applies an attack with given dice faces. Returns a summary for the UI.
  function resolveAttack(s, att, def, aF, dF) {
    const ca = C(att.id), cd = C(def.id);
    let hits = 0, blocks = 0, eyesA = 0, eyesD = 0, pierce = 0;
    aF.forEach(f => { if (f === 'star') hits++; else if (f === 'dstar') hits += 2; else if (f === 'eye') { eyesA++; if (!ca.lucid) hits++; } });
    dF.forEach(f => { if (f === 'moon') blocks++; else if (f === 'eye') { blocks++; eyesD++; } });
    const notes = [];
    let healN = 0, stun = false, push = false;
    if (ca.lucid && eyesA) {
      const L = ca.lucid;
      if (L.type === 'power') { hits += L.n * eyesA; notes.push(`Lucid: +${L.n * eyesA} hits`); }
      if (L.type === 'pierce') { pierce = L.n * eyesA; notes.push(`Lucid: pierce ${pierce}`); }
      if (L.type === 'heal') { healN = L.n * eyesA; }
      if (L.type === 'stun') stun = true;
      if (L.type === 'push') push = true;
    }
    const effBlocks = Math.max(0, blocks - pierce);
    const dmg = Math.max(0, hits - effBlocks);
    const melee = dist(att, def) === 1;
    att.attacked = true; att.moved = true;
    log(s, `${ca.name} attacks ${cd.name}: ${hits} hit${hits === 1 ? '' : 's'} vs ${effBlocks} block${effBlocks === 1 ? '' : 's'}, ${dmg} damage.`, 'atk');
    if (dmg) s.events.push({ type: 'dmg', uid: def.uid, n: dmg, x: def.x, y: def.y });
    const killed = dmg ? damage(s, def, dmg, att.owner) : false;
    if (healN) {
      const before = att.hp; att.hp = Math.min(ca.hp, att.hp + healN);
      if (att.hp > before) { notes.push(`Lucid: heals ${att.hp - before}`); s.events.push({ type: 'heal', uid: att.uid, n: att.hp - before }); }
    }
    if (!killed && stun) { def.stunned = true; notes.push(`Lucid: ${cd.name} is Dazed`); log(s, `${cd.name} is Dazed!`); }
    if (!killed && push) {
      const sx = Math.sign(def.x - att.x), sy = Math.sign(def.y - att.y);
      const nx = def.x + sx, ny = def.y + sy;
      if (inB(nx, ny) && !isRock(nx, ny) && !unitAt(s, nx, ny)) { def.x = nx; def.y = ny; notes.push(`Lucid: ${cd.name} pushed`); }
    }
    let thorned = false, attKilled = false;
    if (eyesD && has(def, 'thorns') && melee) {
      thorned = true; notes.push(`Thorns: ${ca.name} takes 1`);
      s.events.push({ type: 'dmg', uid: att.uid, n: 1, x: att.x, y: att.y });
      attKilled = damage(s, att, 1, def.owner);
    }
    notes.forEach(n => log(s, n, 'note'));
    checkWin(s);
    return { hits, blocks: effBlocks, dmg, killed, notes, thorned, attKilled };
  }

  return {
    FACES, newGame, startTurn, endTurn, freeSpawns, canSummon, summon, moveOptions, attackTargets,
    atkDice, defDice, rollFaces, moveUnit, resolveAttack, unitAt, findUnit, shrineAt, isRock, isPool,
    dist, has, canAct, log, C
  };
})();
