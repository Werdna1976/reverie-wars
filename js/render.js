// Reverie Wars - board and panel rendering (SVG + DOM).
RW.Render = (function () {
  const B = RW.BOARD, G = () => RW.Game, C = id => RW.CREATURES_BY_ID[id];
  const S = 84, PAD = 34;
  const BW = B.W * S + PAD * 2, BH = B.H * S + PAD * 2;
  const NS = 'http://www.w3.org/2000/svg';
  const PCOL = ['#62c8ff', '#ff6f91'];
  let flip = false, quietSpawn = false, hostEl = null;
  const fx = x => flip ? B.W - 1 - x : x, fy = y => flip ? B.H - 1 - y : y;
  const tx = x => PAD + fx(x) * S, ty = y => PAD + fy(y) * S;
  const cx = x => tx(x) + S / 2, cy = y => ty(y) + S / 2;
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
    hostEl = host;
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
      ${Object.entries(RW.FACTIONS).map(([k, f]) => `
      <linearGradient id="fac-${k}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${f.light}"/><stop offset=".55" stop-color="${f.color}"/><stop offset="1" stop-color="${f.dark}"/></linearGradient>
      <linearGradient id="facside-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.dark}"/><stop offset="1" stop-color="#0b0816"/></linearGradient>`).join('')}
      <linearGradient id="plate0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe0ff"/><stop offset=".5" stop-color="${PCOL[0]}"/><stop offset="1" stop-color="#1a5f8a"/></linearGradient>
      <linearGradient id="plate1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc0cf"/><stop offset=".5" stop-color="${PCOL[1]}"/><stop offset="1" stop-color="#8a1f3c"/></linearGradient>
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
      el('rect', { x: PAD + x * S + 3, y: PAD + y * S + 8, width: S - 6, height: S - 9, rx: 11, fill: '#120f2e' }, g);
      el('rect', { x: PAD + x * S + 3, y: PAD + y * S + 2, width: S - 6, height: S - 10, rx: 11, fill: (x + y) % 2 ? 'url(#tileA)' : 'url(#tileB)', stroke: '#b3adff', 'stroke-opacity': .25 }, g);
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
    return (x >= 0 && y >= 0 && x < B.W && y < B.H) ? { x: fx(x), y: fy(y) } : null;
  }

  function iconPath(key, parent, x, y, size, fill) {
    const sc = size / 24;
    return el('path', { d: RW.ICONS[key], transform: `translate(${x - size / 2} ${y - size / 2}) scale(${sc})`, fill: fill || '#111', 'fill-rule': 'evenodd' }, parent);
  }

  // A figure on a raised block: faction-colored top, stats printed on the front, player-colored base plate.
  function makeToken(u) {
    const c = C(u.id), F = RW.FACTIONS[c.f];
    const g = el('g', { class: 'unit', 'data-uid': u.uid });
    g.style.transform = `translate(${cx(u.x)}px, ${cy(u.y)}px)`;
    const inner = el('g', { class: 'unit-inner' }, g);
    el('ellipse', { cx: 0, cy: 36, rx: 36, ry: 6, fill: '#000', opacity: .5 }, inner);
    el('rect', { x: -38, y: -40, width: 76, height: 80, rx: 14, fill: PCOL[u.owner], opacity: .0, class: 'aura' }, inner);
    // base plate (player color)
    el('rect', { x: -36, y: 14, width: 72, height: 22, rx: 8, fill: `url(#plate${u.owner})`, stroke: '#000', 'stroke-opacity': .5 }, inner);
    // block front face with printed stats
    el('rect', { x: -30, y: -4, width: 60, height: 32, rx: 5, fill: `url(#facside-${c.f})`, stroke: F.color, 'stroke-opacity': .6 }, inner);
    const stats = [['atk', c.atk, '#e0434f'], ['def', c.def, '#3d7bff'], ['spd', c.spd, '#2fb86a'], ['rng', c.rng, '#d9a520']];
    stats.forEach(([k, v, col], i) => {
      const x = -28 + i * 14.25;
      el('rect', { x, y: 9, width: 13.25, height: 16, rx: 3, fill: col, stroke: '#000', 'stroke-opacity': .4 }, inner);
      const t = el('text', { x: x + 6.6, y: 21.5, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 800, fill: '#fff', class: 'svgtxt stat' }, inner);
      t.textContent = v;
    });
    // block top face (faction color)
    el('rect', { x: -30, y: -38, width: 60, height: 44, rx: 9, fill: `url(#fac-${c.f})`, stroke: '#fff', 'stroke-opacity': .45 }, inner);
    el('rect', { x: -26, y: -35, width: 52, height: 7, rx: 3.5, fill: '#fff', opacity: .28 }, inner);
    const t = el('text', { x: 0, y: -6, 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 700, fill: F.ink, class: 'glyph' }, inner);
    t.textContent = c.glyph;
    // ability badges down the right edge
    RW.abilities(c).forEach((a, i) => {
      const by = -30 + i * 19;
      el('circle', { cx: 31, cy: by, r: 10, fill: a.color, stroke: '#0b0816', 'stroke-width': 2 }, inner);
      iconPath(a.key, inner, 31, by, 13, '#0b0816');
    });
    el('g', { class: 'hp' }, inner);
    el('g', { class: 'status' }, inner);
    unitLayer.appendChild(g);
    return g;
  }

  function drawHp(g, u) {
    const c = C(u.id), hp = g.querySelector('.hp');
    hp.innerHTML = '';
    const r = u.hp / c.hp, col = r > .6 ? '#4fe08a' : r > .3 ? '#ffd54a' : '#ff5d73';
    el('circle', { cx: -31, cy: -32, r: 11, fill: '#140b1c', stroke: col, 'stroke-width': 2.5 }, hp);
    const t = el('text', { x: -31, y: -27.5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800, fill: col, class: 'svgtxt' }, hp);
    t.textContent = u.hp;
    const st = g.querySelector('.status');
    st.innerHTML = '';
    if (u.stunned || u.locked) {
      el('rect', { x: -16, y: -50, width: 32, height: 15, rx: 7, fill: '#4a2a7a', stroke: '#d7b8ff' }, st);
      const z = el('text', { x: 0, y: -39, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: '#fff', class: 'svgtxt' }, st); z.textContent = 'DAZED';
    }
  }

  // Rotate the view 180 degrees (the battlefield is symmetric, so only pieces move).
  function setFlip(f) {
    if (f === flip || !hostEl) return false;
    flip = f; quietSpawn = true;
    initBoard(hostEl);
    return true;
  }

  function syncUnits(s, ui) {
    const alive = new Set(s.units.map(u => u.uid));
    for (const [uid, g] of unitEls) if (!alive.has(uid)) { g.classList.add('dying'); unitEls.delete(uid); setTimeout(() => g.remove(), 600); }
    s.units.forEach(u => {
      let g = unitEls.get(u.uid);
      if (!g) { g = makeToken(u); unitEls.set(u.uid, g); if (!quietSpawn) { g.classList.add('spawning'); setTimeout(() => g.classList.remove('spawning'), 700); } }
      g.style.transform = `translate(${cx(u.x)}px, ${cy(u.y)}px)`;
      drawHp(g, u);
      const mine = u.owner === s.turn && !s.over;
      const spent = mine && (u.locked || (G().moveOptions(s, u).length === 0 && G().attackTargets(s, u).length === 0));
      g.classList.toggle('spent', !!spent);
      g.classList.toggle('selected', ui.sel === u.uid);
    });
    quietSpawn = false;
  }

  function highlights(s, ui) {
    hlLayer.innerHTML = '';
    (ui.coachCells || []).forEach(([x, y]) => el('rect', { x: tx(x) + 2, y: ty(y) + 2, width: S - 4, height: S - 4, rx: 13, class: 'hl-coach' }, hlLayer));
    if (ui.summon != null) {
      G().freeSpawns(s, s.turn).forEach(c => {
        el('rect', { x: tx(c.x) + 5, y: ty(c.y) + 5, width: S - 10, height: S - 10, rx: 12, class: 'hl-summon' }, hlLayer);
      });
    }
    const u = ui.sel != null ? G().findUnit(s, ui.sel) : null;
    if (!u) return;
    el('rect', { x: tx(u.x) + 2, y: ty(u.y) + 2, width: S - 4, height: S - 4, rx: 13, class: 'hl-sel' }, hlLayer);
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
    el('rect', { x: tx(cell.x) + 3, y: ty(cell.y) + 3, width: S - 6, height: S - 6, rx: 12, class: 'hl-hover' }, hlLayer);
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

  function iconSVG(key, color, size) {
    return `<svg class="ico" viewBox="0 0 24 24" width="${size || 18}" height="${size || 18}"><path d="${RW.ICONS[key]}" fill="${color || 'currentColor'}" fill-rule="evenodd"/></svg>`;
  }

  function kwText(c) {
    return RW.abilities(c).map(a => `<div class="ab" style="--kc:${a.color}"><span class="ab-ico">${iconSVG(a.key, '#0b0816', 22)}</span><div><div class="ab-name">${a.name}</div><div class="ab-text">${esc(a.text)}</div></div></div>`).join('');
  }

  function abilityIcons(c) {
    return RW.abilities(c).map(a => `<span class="mini-ab" style="--kc:${a.color}" title="${a.name}: ${esc(a.text)}">${iconSVG(a.key, '#0b0816', 12)}</span>`).join('');
  }

  function statRow(c, u) {
    return `<div class="stats">
      <span class="st cost" title="Cost to summon"><small>COST</small>${c.cost}</span>
      <span class="st hp" title="Health"><small>HP</small>${u ? u.hp + '/' : ''}${c.hp}</span>
      <span class="st atk" title="Attack dice"><small>ATK</small>${c.atk}</span>
      <span class="st def" title="Defense dice"><small>DEF</small>${c.def}</span>
      <span class="st spd" title="Speed (spaces)"><small>SPD</small>${c.spd}</span>
      <span class="st rng" title="Range (spaces)"><small>RNG</small>${c.rng}</span></div>`;
  }

  function cardHTML(c, u) {
    const f = RW.FACTIONS[c.f];
    return `<div class="card" style="--fc:${f.color};--fl:${f.light};--fd:${f.dark};--fi:${f.ink}">
      <div class="card-head"><span class="card-glyph">${c.glyph}</span><div><div class="card-name">${esc(c.name)}</div><div class="card-fac">${f.name}${u && (u.locked || u.stunned) ? ' · <b class="dazed">Dazed</b>' : ''}</div></div></div>
      ${statRow(c, u)}
      <div class="card-kw">${kwText(c) || '<div class="muted small">No special abilities.</div>'}</div></div>`;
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
            <span class="g">${c.glyph}</span><span class="n">${esc(c.name)}${g.n > 1 ? ` ×${g.n}` : ''}<span class="mini-abs">${abilityIcons(c)}</span></span><span class="c">${c.cost}</span></button>`;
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

  return { setFlip, get flipped() { return flip; }, iconSVG, abilityIcons, initBoard, cellFromEvent, syncUnits, highlights, hoverPreview, playEvents, panels, logPanel, inspector, cardHTML, kwText, statRow, esc, PCOL, floater };
})();
