// Reverie Wars - board and panel rendering (SVG + DOM).
RW.Render = (function () {
  const B = RW.BOARD, G = () => RW.Game, C = id => RW.CREATURES_BY_ID[id];
  const S = 84, PAD = 34;
  const BW = B.W * S + PAD * 2, BH = B.H * S + PAD * 2;
  const NS = 'http://www.w3.org/2000/svg';
  const PCOL = ['#62c8ff', '#ff6f91'];
  const cx = x => PAD + x * S + S / 2, cy = y => PAD + y * S + S / 2;
  let svg, unitLayer, hlLayer, fxLayer;
  const unitEls = new Map();

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Seeded random so the starfield looks the same every game.
  function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function initBoard(host) {
    host.innerHTML = '';
    unitEls.clear();
    svg = el('svg', { viewBox: `0 0 ${BW} ${BH}`, id: 'board-svg', role: 'img', 'aria-label': 'Battlefield' }, host);
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
      <radialGradient id="sky" cx="50%" cy="40%" r="75%">
        <stop offset="0" stop-color="#2b2466"/><stop offset=".55" stop-color="#151236"/><stop offset="1" stop-color="#07061a"/>
      </radialGradient>
      <radialGradient id="neb1" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8a4dd8" stop-opacity=".55"/><stop offset="1" stop-color="#8a4dd8" stop-opacity="0"/></radialGradient>
      <radialGradient id="neb2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2fb5c9" stop-opacity=".4"/><stop offset="1" stop-color="#2fb5c9" stop-opacity="0"/></radialGradient>
      <radialGradient id="neb3" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff7aa8" stop-opacity=".3"/><stop offset="1" stop-color="#ff7aa8" stop-opacity="0"/></radialGradient>
      <linearGradient id="isle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3470"/><stop offset="1" stop-color="#1a1740"/></linearGradient>
      <linearGradient id="isleSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241f52"/><stop offset="1" stop-color="#0b0920" stop-opacity="0"/></linearGradient>
      <linearGradient id="tileA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4790"/><stop offset="1" stop-color="#2c2a63"/></linearGradient>
      <linearGradient id="tileB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#433f86"/><stop offset="1" stop-color="#28255b"/></linearGradient>
      <radialGradient id="shrineG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".45" stop-color="#f5b94a" stop-opacity=".45"/><stop offset="1" stop-color="#f5b94a" stop-opacity="0"/></radialGradient>
      <radialGradient id="poolG" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#bff4ff"/><stop offset=".5" stop-color="#3fb4d8"/><stop offset="1" stop-color="#18406e"/></radialGradient>
      <linearGradient id="crystal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c7a6ff"/><stop offset=".5" stop-color="#5d3aa6"/><stop offset="1" stop-color="#22134a"/></linearGradient>
      <radialGradient id="spawn0" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${PCOL[0]}" stop-opacity=".55"/><stop offset="1" stop-color="${PCOL[0]}" stop-opacity="0"/></radialGradient>
      <radialGradient id="spawn1" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${PCOL[1]}" stop-opacity=".55"/><stop offset="1" stop-color="${PCOL[1]}" stop-opacity="0"/></radialGradient>
      <radialGradient id="tokenG" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#3b3570"/><stop offset="1" stop-color="#110f2a"/></radialGradient>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
      <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#000" flood-opacity=".55"/></filter>`;

    // Sky
    el('rect', { x: 0, y: 0, width: BW, height: BH, fill: 'url(#sky)' }, svg);
    el('ellipse', { cx: BW * .2, cy: BH * .25, rx: 260, ry: 160, fill: 'url(#neb1)' }, svg);
    el('ellipse', { cx: BW * .85, cy: BH * .8, rx: 280, ry: 170, fill: 'url(#neb2)' }, svg);
    el('ellipse', { cx: BW * .7, cy: BH * .15, rx: 200, ry: 120, fill: 'url(#neb3)' }, svg);
    const r = rng(7), stars = el('g', { class: 'stars' }, svg);
    for (let i = 0; i < 140; i++) {
      el('circle', { cx: r() * BW, cy: r() * BH, r: r() < .9 ? r() * 1.1 + .3 : r() * 1.8 + 1, fill: '#fff', opacity: (.25 + r() * .7).toFixed(2), class: r() < .25 ? 'twinkle' : '' , style: `animation-delay:${(r() * 4).toFixed(2)}s` }, stars);
    }
    // Floating island under the grid
    const ix = PAD - 14, iy = PAD - 14, iw = B.W * S + 28, ih = B.H * S + 28;
    el('path', { d: `M${ix + 30} ${iy + ih - 10} L${ix + iw - 30} ${iy + ih - 10} L${ix + iw * .62} ${iy + ih + 26} L${ix + iw * .38} ${iy + ih + 26} Z`, fill: 'url(#isleSide)', opacity: .9 }, svg);
    el('rect', { x: ix, y: iy, width: iw, height: ih, rx: 26, fill: 'url(#isle)', stroke: '#8f86ff', 'stroke-opacity': .35, 'stroke-width': 2, filter: 'url(#shadow)' }, svg);

    // Tiles
    const tiles = el('g', {}, svg);
    const tr = rng(42);
    for (let x = 0; x < B.W; x++) for (let y = 0; y < B.H; y++) {
      const g = el('g', {}, tiles);
      el('rect', { x: PAD + x * S + 3, y: PAD + y * S + 3, width: S - 6, height: S - 6, rx: 12, fill: (x + y) % 2 ? 'url(#tileA)' : 'url(#tileB)', stroke: '#9d97ff', 'stroke-opacity': .18 }, g);
      el('rect', { x: PAD + x * S + 6, y: PAD + y * S + 5, width: S - 12, height: 6, rx: 3, fill: '#fff', opacity: .05 }, g);
      for (let k = 0; k < 3; k++) el('circle', { cx: PAD + x * S + 10 + tr() * (S - 20), cy: PAD + y * S + 10 + tr() * (S - 20), r: tr() * 1.4 + .4, fill: '#cfc8ff', opacity: .25 }, g);
    }
    // Spawn wells
    B.spawns.forEach((list, p) => list.forEach(([x, y]) => {
      el('circle', { cx: cx(x), cy: cy(y), r: S * .48, fill: `url(#spawn${p})` }, svg);
      el('circle', { cx: cx(x), cy: cy(y), r: S * .36, fill: 'none', stroke: PCOL[p], 'stroke-width': 2.5, 'stroke-dasharray': '6 7', class: 'spin', style: `transform-origin:${cx(x)}px ${cy(y)}px`, opacity: .8 }, svg);
      el('circle', { cx: cx(x), cy: cy(y), r: S * .26, fill: 'none', stroke: PCOL[p], 'stroke-width': 1.2, opacity: .5 }, svg);
    }));
    // Moonpools
    B.pools.forEach(([x, y]) => {
      el('ellipse', { cx: cx(x), cy: cy(y) + 4, rx: S * .38, ry: S * .3, fill: 'url(#poolG)', opacity: .85, class: 'shimmer' }, svg);
      el('path', { d: `M${cx(x) - 4} ${cy(y) - 14} A12 12 0 1 0 ${cx(x) - 4} ${cy(y) + 10} A15 15 0 0 1 ${cx(x) - 4} ${cy(y) - 14}Z`, fill: '#eafcff', opacity: .7 }, svg);
    });
    // Crystal outcrops
    B.rocks.forEach(([x, y]) => {
      const X = cx(x), Y = cy(y), g = el('g', { filter: 'url(#shadow)' }, svg);
      el('polygon', { points: `${X - 22},${Y + 24} ${X - 14},${Y - 18} ${X - 4},${Y + 24}`, fill: 'url(#crystal)' }, g);
      el('polygon', { points: `${X - 8},${Y + 26} ${X + 2},${Y - 32} ${X + 14},${Y + 26}`, fill: 'url(#crystal)', stroke: '#e6d6ff', 'stroke-opacity': .5 }, g);
      el('polygon', { points: `${X + 8},${Y + 24} ${X + 19},${Y - 8} ${X + 26},${Y + 24}`, fill: 'url(#crystal)' }, g);
      el('line', { x1: X + 2, y1: Y - 30, x2: X + 2, y2: Y + 20, stroke: '#fff', 'stroke-opacity': .35 }, g);
    });
    // Shrines
    B.shrines.forEach(sh => {
      const X = cx(sh.x), Y = cy(sh.y), g = el('g', {}, svg);
      el('circle', { cx: X, cy: Y, r: S * .5, fill: 'url(#shrineG)', class: 'pulse', style: `transform-origin:${X}px ${Y}px` }, g);
      el('circle', { cx: X, cy: Y, r: S * .34, fill: 'none', stroke: '#ffd77a', 'stroke-width': 2, opacity: .8 }, g);
      for (let i = 0; i < sh.v + 2; i++) {
        const a = (i / (sh.v + 2)) * Math.PI * 2 - Math.PI / 2;
        el('circle', { cx: X + Math.cos(a) * S * .34, cy: Y + Math.sin(a) * S * .34, r: 3, fill: '#fff4cf' }, g);
      }
      const badge = el('g', {}, g);
      el('circle', { cx: X + S * .33, cy: Y - S * .33, r: 11, fill: '#2a1d05', stroke: '#ffd77a', 'stroke-width': 1.5 }, badge);
      const t = el('text', { x: X + S * .33, y: Y - S * .33 + 4.5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#ffe39a', class: 'svgtxt' }, badge);
      t.textContent = sh.v;
    });
    hlLayer = el('g', { id: 'hl' }, svg);
    unitLayer = el('g', { id: 'units' }, svg);
    fxLayer = el('g', { id: 'fx', 'pointer-events': 'none' }, svg);
    return svg;
  }

  function cellFromEvent(ev) {
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const x = Math.floor((p.x - PAD) / S), y = Math.floor((p.y - PAD) / S);
    return (x >= 0 && y >= 0 && x < B.W && y < B.H) ? { x, y } : null;
  }

  function makeToken(u) {
    const c = C(u.id), fc = RW.FACTIONS[c.f].color, pc = PCOL[u.owner];
    const g = el('g', { class: 'unit', 'data-uid': u.uid });
    g.style.transform = `translate(${cx(u.x)}px, ${cy(u.y)}px)`;
    const inner = el('g', { class: 'unit-inner' }, g);
    el('ellipse', { cx: 0, cy: 28, rx: 26, ry: 7, fill: '#000', opacity: .45 }, inner);
    el('circle', { cx: 0, cy: 0, r: 31, fill: pc, opacity: .25, class: 'aura' }, inner);
    el('circle', { cx: 0, cy: 0, r: 29, fill: 'url(#tokenG)', stroke: pc, 'stroke-width': 4 }, inner);
    el('circle', { cx: 0, cy: 0, r: 23, fill: 'none', stroke: fc, 'stroke-width': 1.5, opacity: .8 }, inner);
    const t = el('text', { x: 0, y: 10, 'text-anchor': 'middle', 'font-size': 28, fill: fc, filter: 'url(#glow)', class: 'glyph' }, inner);
    t.textContent = c.glyph;
    el('g', { class: 'hp' }, inner);
    el('g', { class: 'status' }, inner);
    unitLayer.appendChild(g);
    return g;
  }

  function drawHp(g, u) {
    const c = C(u.id), hp = g.querySelector('.hp');
    hp.innerHTML = '';
    const n = c.hp, w = Math.min(7, 48 / n), total = n * w;
    for (let i = 0; i < n; i++) {
      el('rect', { x: -total / 2 + i * w + .5, y: 31, width: w - 1, height: 5, rx: 1.5, fill: i < u.hp ? '#6dff9e' : '#3a2140', stroke: '#0a0a18', 'stroke-width': .6 }, hp);
    }
    const st = g.querySelector('.status');
    st.innerHTML = '';
    if (u.stunned || u.locked) {
      el('circle', { cx: 24, cy: -22, r: 10, fill: '#4a2a7a', stroke: '#d7b8ff' }, st);
      const z = el('text', { x: 24, y: -18, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#fff', class: 'svgtxt' }, st); z.textContent = 'zZ';
    }
  }

  function syncUnits(s, ui) {
    const alive = new Set(s.units.map(u => u.uid));
    for (const [uid, g] of unitEls) if (!alive.has(uid)) { g.classList.add('dying'); unitEls.delete(uid); setTimeout(() => g.remove(), 600); }
    s.units.forEach(u => {
      let g = unitEls.get(u.uid);
      if (!g) { g = makeToken(u); unitEls.set(u.uid, g); g.classList.add('spawning'); setTimeout(() => g.classList.remove('spawning'), 700); }
      g.style.transform = `translate(${cx(u.x)}px, ${cy(u.y)}px)`;
      drawHp(g, u);
      const mine = u.owner === s.turn && !s.over;
      const spent = mine && (u.locked || (G().moveOptions(s, u).length === 0 && G().attackTargets(s, u).length === 0));
      g.classList.toggle('spent', !!spent);
      g.classList.toggle('selected', ui.sel === u.uid);
    });
  }

  function highlights(s, ui) {
    hlLayer.innerHTML = '';
    if (ui.summon != null) {
      G().freeSpawns(s, s.turn).forEach(c => {
        el('rect', { x: PAD + c.x * S + 5, y: PAD + c.y * S + 5, width: S - 10, height: S - 10, rx: 12, class: 'hl-summon' }, hlLayer);
      });
    }
    const u = ui.sel != null ? G().findUnit(s, ui.sel) : null;
    if (!u) return;
    el('rect', { x: PAD + u.x * S + 2, y: PAD + u.y * S + 2, width: S - 4, height: S - 4, rx: 13, class: 'hl-sel' }, hlLayer);
    if (u.owner !== s.turn) {
      // Show threat range of an enemy for planning.
      return;
    }
    G().moveOptions(s, u).forEach(c => {
      el('circle', { cx: cx(c.x), cy: cy(c.y), r: 13, class: 'hl-move' }, hlLayer);
    });
    G().attackTargets(s, u).forEach(t => {
      el('circle', { cx: cx(t.x), cy: cy(t.y), r: 36, class: 'hl-atk' }, hlLayer);
    });
  }

  function hoverPreview(s, ui, cell) {
    const old = hlLayer.querySelector('.hl-hover');
    if (old) old.remove();
    if (!cell) return;
    el('rect', { x: PAD + cell.x * S + 3, y: PAD + cell.y * S + 3, width: S - 6, height: S - 6, rx: 12, class: 'hl-hover' }, hlLayer);
  }

  function floater(x, y, text, cls) {
    const t = el('text', { x: cx(x), y: cy(y) - 10, 'text-anchor': 'middle', class: 'floater svgtxt ' + (cls || '') }, fxLayer);
    t.textContent = text;
    setTimeout(() => t.remove(), 1300);
  }

  function burst(x, y, color) {
    const g = el('g', { class: 'burst' }, fxLayer);
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, d = 20 + Math.random() * 30;
      const c = el('circle', { cx: cx(x), cy: cy(y), r: 2 + Math.random() * 3, fill: color || '#e9dcff' }, g);
      c.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      c.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
    }
    setTimeout(() => g.remove(), 900);
  }

  function playEvents(s) {
    const evs = s.events.splice(0);
    evs.forEach(e => {
      if (e.type === 'dmg') floater(e.x, e.y, '-' + e.n, 'dmg');
      if (e.type === 'heal') { const u = G().findUnit(s, e.uid); if (u) floater(u.x, u.y, '+' + e.n, 'heal'); }
      if (e.type === 'kill') burst(e.x, e.y);
    });
  }

  // ---------- Panels ----------
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function kwText(c) {
    const parts = c.kw.map(k => `<span class="kw" title="${esc(RW.KEYWORDS[k][1])}">${RW.KEYWORDS[k][0]}</span>`);
    if (c.lucid) parts.push(`<span class="kw lucid" title="When an Eye is rolled while attacking">Lucid: ${RW.LUCID[c.lucid.type](c.lucid.n)}</span>`);
    return parts.join(' ');
  }

  function statRow(c) {
    return `<div class="stats">
      <span title="Cost">◆ ${c.cost}</span><span title="Health">♥ ${c.hp}</span>
      <span title="Attack dice">⚔ ${c.atk}</span><span title="Defense dice">⛉ ${c.def}</span>
      <span title="Speed">➹ ${c.spd}</span><span title="Range">◎ ${c.rng}</span></div>`;
  }

  function cardHTML(c, u) {
    const f = RW.FACTIONS[c.f];
    return `<div class="card" style="--fc:${f.color}">
      <div class="card-head"><span class="card-glyph">${c.glyph}</span><div><div class="card-name">${esc(c.name)}</div><div class="card-fac">${f.name}</div></div></div>
      ${statRow(c)}
      ${u ? `<div class="card-hp">Health ${u.hp}/${c.hp}${u.locked || u.stunned ? ' · Dazed' : ''}</div>` : ''}
      <div class="card-kw">${kwText(c) || '<span class="muted">No special abilities</span>'}</div>
      <div class="card-flavor">${esc(c.text)}</div></div>`;
  }

  function panels(s, ui) {
    s.players.forEach((p, i) => {
      const host = document.getElementById('panel-' + i);
      const active = s.turn === i && !s.over;
      host.classList.toggle('active', active);
      const pct = Math.min(100, p.score / RW.RULES.target * 100);
      const groups = [];
      p.reserve.forEach((id, idx) => {
        const g = groups.find(x => x.id === id);
        if (g) g.n++; else groups.push({ id, idx, n: 1 });
      });
      const human = !p.ai;
      host.innerHTML = `
        <div class="ph" style="--pc:${PCOL[i]}"><div class="pname">${esc(p.name)}${p.ai ? ' <span class="tag">AI</span>' : ''}</div><div class="parmy">${esc(p.armyName)}</div></div>
        <div class="scorebox"><div class="score">${p.score}<small>/${RW.RULES.target}</small></div><div class="bar"><i style="width:${pct}%;background:${PCOL[i]}"></i></div></div>
        <div class="essence" title="Essence: spend it to summon creatures"><span>Essence</span><b>${p.essence}</b>
          <div class="orbs">${Array.from({ length: Math.min(12, p.essence) }, () => '<i></i>').join('')}</div></div>
        <div class="reserve-title">Reserve (${p.reserve.length})</div>
        <div class="reserve">${groups.map(g => {
          const c = C(g.id), ok = active && human && G().canSummon(s, i, g.idx);
          return `<button class="rsv ${ok ? 'ok' : ''} ${ui.summon === g.idx && active ? 'picked' : ''}" data-p="${i}" data-idx="${g.idx}" data-id="${g.id}" ${ok ? '' : 'aria-disabled="true"'} style="--fc:${RW.FACTIONS[c.f].color}">
            <span class="g">${c.glyph}</span><span class="n">${esc(c.name)}${g.n > 1 ? ` ×${g.n}` : ''}</span><span class="c">${c.cost}</span></button>`;
        }).join('') || '<div class="muted small">All summoned</div>'}</div>`;
    });
    document.getElementById('round-info').textContent = `Round ${s.round} of ${RW.RULES.maxRounds}`;
    const tb = document.getElementById('turn-banner');
    tb.textContent = s.over ? 'Game over' : `${s.players[s.turn].name}'s turn`;
    tb.style.color = s.over ? '#fff' : PCOL[s.turn];
  }

  function logPanel(s) {
    const host = document.getElementById('log');
    host.innerHTML = s.log.slice(-60).map(l => `<div class="l ${l.cls}">${esc(l.msg)}</div>`).join('');
    host.scrollTop = host.scrollHeight;
  }

  function inspector(c, u) {
    const host = document.getElementById('inspector');
    host.innerHTML = c ? cardHTML(c, u) : '<div class="muted small hint">Hover or select a creature to see its card.<br><br><b>How a turn works:</b> click a reserve creature, then a glowing spawn well to summon. Click your creature to see where it can move (dots) and what it can attack (red rings).</div>';
  }

  return { initBoard, cellFromEvent, syncUnits, highlights, hoverPreview, playEvents, panels, logPanel, inspector, cardHTML, kwText, statRow, esc, PCOL, floater };
})();
