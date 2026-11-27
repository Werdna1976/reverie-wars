// Reverie Wars - computer opponent. Greedy one-turn lookahead with simple heuristics.
RW.AI = (function () {
  const G = () => RW.Game, C = id => RW.CREATURES_BY_ID[id], B = RW.BOARD;

  function expDamage(s, att, def, from, defAt) {
    const a = G().atkDice(s, att, def, from), d = G().defDice(s, def, defAt);
    const L = C(att.id).lucid;
    const eye = a / 6;
    let hits = a * (4 / 6) + (L ? (L.type === 'power' ? eye * L.n : 0) : eye);
    let blocks = d * 0.5;
    if (L && L.type === 'pierce') blocks = Math.max(0, blocks - eye * L.n);
    return Math.max(0.15, hits - blocks);
  }

  function threatAt(s, u, cell) {
    let t = 0;
    s.units.forEach(e => {
      if (e.owner === u.owner) return;
      const ce = C(e.id);
      if (G().dist(e, cell) <= ce.spd + ce.rng) t += expDamage(s, e, u, e, cell);
    });
    return t;
  }

  function nearestObjective(s, u, cell) {
    let best = 99;
    B.shrines.forEach(sh => {
      const occ = G().unitAt(s, sh.x, sh.y);
      if (occ && occ.owner === u.owner && occ !== u) return;
      best = Math.min(best, G().dist(cell, sh) - sh.v * 0.3);
    });
    s.units.forEach(e => { if (e.owner !== u.owner) best = Math.min(best, G().dist(cell, e) - 0.5); });
    return best;
  }

  function attackValue(s, u, t, from) {
    const ed = expDamage(s, u, t, from);
    const ct = C(t.id);
    let v = ed * (ct.cost / ct.hp) * 1.2;
    if (ed >= t.hp) v += 3 + ct.cost * 0.5;
    else if (ed >= t.hp * 0.6) v += 1;
    const sh = G().shrineAt(t.x, t.y);
    if (sh) v += sh.v * 1.5;
    return v;
  }

  function cellScore(s, u, cell, canAttack, noise) {
    const cu = C(u.id);
    let score = 0;
    const sh = G().shrineAt(cell.x, cell.y);
    if (sh) score += sh.v * (G().has(u, 'shrinekeeper') ? 2 : 1) * 3;
    if (canAttack) {
      let best = 0;
      s.units.forEach(e => {
        if (e.owner !== u.owner && G().dist(cell, e) <= cu.rng) best = Math.max(best, attackValue(s, u, e, cell));
      });
      score += best;
    }
    score -= Math.max(0, nearestObjective(s, u, cell)) * 0.7;
    const threat = threatAt(s, u, cell);
    score -= Math.min(1.5, threat / u.hp) * cu.cost * 0.45;
    if (B.spawns[u.owner].some(([x, y]) => x === cell.x && y === cell.y)) score -= 2.5;
    if (G().isPool(cell.x, cell.y)) score += 0.4;
    if (cu.rng >= 2) {
      // ranged creatures prefer not to stand next to enemies
      const adj = s.units.filter(e => e.owner !== u.owner && G().dist(e, cell) === 1).length;
      score -= adj * 1.2;
    }
    return score + (noise ? (Math.random() - 0.5) * noise : 0);
  }

  async function actUnit(s, u, api, noise) {
    if (!G().findUnit(s, u.uid) || s.over) return;
    const canAttack = !u.attacked && !(u.summoned && !G().has(u, 'ambush')) && !u.locked;
    // Consider attacking from where we stand before moving.
    const options = [{ x: u.x, y: u.y }].concat(G().moveOptions(s, u));
    let best = null, bestScore = -Infinity;
    options.forEach(c => {
      const sc = cellScore(s, u, c, canAttack, noise) + (c.x === u.x && c.y === u.y ? 0.2 : 0);
      if (sc > bestScore) { bestScore = sc; best = c; }
    });
    if (best && (best.x !== u.x || best.y !== u.y)) await api.move(u, best.x, best.y);
    if (s.over || !G().findUnit(s, u.uid)) return;
    const targets = G().attackTargets(s, u);
    if (targets.length) {
      let t = null, tv = -Infinity;
      targets.forEach(e => { const v = attackValue(s, u, e) + (noise ? Math.random() * noise * 0.3 : 0); if (v > tv) { tv = v; t = e; } });
      if (t) await api.attack(u, t);
    }
  }

  async function takeTurn(s, api, level) {
    const noise = level === 'easy' ? 6 : 0;
    const me = s.turn, p = s.players[me];
    const order = () => s.units.filter(u => u.owner === me && !u.locked).sort((a, b) => {
      const da = Math.min(...s.units.filter(e => e.owner !== me).map(e => G().dist(a, e)), 99);
      const db = Math.min(...s.units.filter(e => e.owner !== me).map(e => G().dist(b, e)), 99);
      return da - db;
    });
    for (const u of order()) { if (s.over) return; await actUnit(s, u, api, noise); }
    // Summon
    let guard = 20;
    while (!s.over && guard-- > 0) {
      const spawns = G().freeSpawns(s, me);
      if (!spawns.length) break;
      let pick = -1, pickCost = -1;
      p.reserve.forEach((id, idx) => { const c = C(id).cost; if (c <= p.essence && c > pickCost) { pick = idx; pickCost = c; } });
      if (pick < 0) break;
      // Save up for a big creature if it is close and we are not under pressure.
      const maxCost = Math.max(...p.reserve.map(id => C(id).cost));
      const onBoard = s.units.filter(u => u.owner === me).length;
      const R = RW.RULES, nextIf = e => Math.min(e, R.carry) + R.income;
      if (level !== 'easy' && onBoard >= 3 && maxCost > pickCost && nextIf(p.essence - pickCost) < maxCost && nextIf(p.essence) >= maxCost) break;
      const sp = spawns.sort((a, b) => Math.abs(a.y - 3) - Math.abs(b.y - 3))[level === 'easy' ? Math.floor(Math.random() * spawns.length) : 0];
      const u = await api.summon(pick, sp.x, sp.y);
      if (!u) break;
      await actUnit(s, u, api, noise);
    }
  }

  return { takeTurn };
})();
