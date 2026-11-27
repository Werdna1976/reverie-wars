// Reverie Wars - 3D dice with roll animation and a little clatter sound.
RW.Dice = (function () {
  function sparkle(cx, cy, r) {
    const k = r * 0.1, f = v => v.toFixed(1);
    return `<path d="M${f(cx)} ${f(cy - r)} C${f(cx + k)} ${f(cy - k * 3)} ${f(cx + k * 3)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} C${f(cx + k * 3)} ${f(cy + k)} ${f(cx + k)} ${f(cy + k * 3)} ${f(cx)} ${f(cy + r)} C${f(cx - k)} ${f(cy + k * 3)} ${f(cx - k * 3)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} C${f(cx - k * 3)} ${f(cy - k)} ${f(cx - k)} ${f(cy - k * 3)} ${f(cx)} ${f(cy - r)}Z"/>`;
  }
  const SYM = {
    star: sparkle(50, 50, 40),
    dstar: sparkle(33, 33, 27) + sparkle(67, 67, 27),
    moon: '<path d="M64 12 A38 38 0 1 0 64 88 A50 50 0 0 1 64 12Z"/>',
    eye: '<path d="M8 50 Q50 12 92 50 Q50 88 8 50Z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/>' +
         '<circle cx="50" cy="50" r="15"/><circle cx="55" cy="45" r="4.5" fill="var(--face-bg-dot)"/>'
  };
  const NAMES = { star: 'Star (1 hit)', dstar: 'Twin Star (2 hits)', moon: 'Moon (1 block)', eye: 'Eye (Lucid power, else 1 hit / 1 block)' };
  // Cube side order matches RW.Game.FACES = star, star, dstar, moon, moon, eye
  const SIDES = ['front', 'right', 'top', 'back', 'left', 'bottom'];
  const ROT = { front: [0, 0], back: [0, 180], right: [0, -90], left: [0, 90], top: [-90, 0], bottom: [90, 0] };

  function svg(face) { return `<svg viewBox="0 0 100 100" aria-hidden="true">${SYM[face]}</svg>`; }

  function makeDie(kind) {
    const wrap = document.createElement('div');
    wrap.className = 'die ' + kind;
    const cube = document.createElement('div');
    cube.className = 'cube';
    ['c1', 'c2', 'c3'].forEach(c => { const k = document.createElement('div'); k.className = 'core ' + c; cube.appendChild(k); });
    RW.Game.FACES.forEach((f, i) => {
      const el = document.createElement('div');
      el.className = 'face ' + SIDES[i] + ' f-' + f;
      el.innerHTML = svg(f);
      cube.appendChild(el);
    });
    wrap.appendChild(cube);
    return wrap;
  }

  function sideFor(face) {
    const opts = [];
    RW.Game.FACES.forEach((f, i) => { if (f === face) opts.push(SIDES[i]); });
    return opts[Math.floor(Math.random() * opts.length)];
  }

  function tumble(die, face, delay, dur) {
    const cube = die.querySelector('.cube');
    const [rx, ry] = ROT[sideFor(face)];
    const spinX = 360 * (2 + Math.floor(Math.random() * 2)), spinY = 360 * (1 + Math.floor(Math.random() * 2));
    cube.style.transition = 'none';
    cube.style.transform = `rotateX(${Math.random() * 360}deg) rotateY(${Math.random() * 360}deg)`;
    die.style.animation = 'none';
    void cube.offsetWidth;
    die.style.animation = `dieToss ${dur}ms cubic-bezier(.3,.7,.4,1) ${delay}ms both`;
    cube.style.transition = `transform ${dur}ms cubic-bezier(.15,.75,.3,1) ${delay}ms`;
    cube.style.transform = `rotateX(${rx + spinX}deg) rotateY(${ry + spinY}deg)`;
    die.dataset.face = face;
    die.title = NAMES[face];
  }

  // --- sound ---
  let ctx = null;
  RW.sound = (function () { try { return localStorage.getItem('rw.sound') !== 'off'; } catch (e) { return true; } })();
  function clatter(count, dur) {
    if (!RW.sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const hitsN = Math.min(14, 4 + count * 2);
      for (let i = 0; i < hitsN; i++) {
        const t = ctx.currentTime + (i / hitsN) * (dur / 1000) * 0.75 + Math.random() * 0.04;
        const len = 0.03 + Math.random() * 0.03;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 3);
        const src = ctx.createBufferSource(); src.buffer = buf;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 2200; bp.Q.value = 3;
        const g = ctx.createGain(); g.gain.value = 0.5 * (1 - i / hitsN * 0.7);
        src.connect(bp); bp.connect(g); g.connect(ctx.destination);
        src.start(t);
      }
    } catch (e) { /* audio not available */ }
  }

  // Show an attack roll in the overlay. Returns a promise resolving when dice settle.
  function show(opts) {
    const ov = document.getElementById('roll-overlay');
    const fast = !!opts.fast, dur = fast ? 750 : 1150;
    ov.querySelector('.atk-title').textContent = `${opts.attacker} attacks`;
    ov.querySelector('.def-title').textContent = `${opts.defender} defends`;
    ov.querySelector('.atk-count').textContent = `${opts.atkFaces.length} ${opts.atkFaces.length === 1 ? 'die' : 'dice'}`;
    ov.querySelector('.def-count').textContent = opts.defFaces.length ? `${opts.defFaces.length} ${opts.defFaces.length === 1 ? 'die' : 'dice'}` : 'no dice';
    const ra = ov.querySelector('.atk-row'), rd = ov.querySelector('.def-row');
    ra.innerHTML = ''; rd.innerHTML = '';
    ov.querySelector('.roll-result').innerHTML = '&nbsp;';
    ov.classList.add('show');
    const dice = [];
    opts.atkFaces.forEach((f, i) => { const d = makeDie('atk'); ra.appendChild(d); dice.push([d, f, i * 90]); });
    opts.defFaces.forEach((f, i) => { const d = makeDie('def'); rd.appendChild(d); dice.push([d, f, 160 + i * 90]); });
    if (!opts.defFaces.length) rd.innerHTML = '<div class="no-dice">No defense dice</div>';
    requestAnimationFrame(() => dice.forEach(([d, f, delay]) => tumble(d, f, delay, dur)));
    clatter(dice.length, dur);
    const total = dur + 160 + Math.max(opts.atkFaces.length, opts.defFaces.length) * 90;
    return new Promise(res => setTimeout(res, total));
  }

  function result(html, hold, fast) {
    const ov = document.getElementById('roll-overlay');
    ov.querySelector('.roll-result').innerHTML = html;
    return new Promise(res => {
      let done = false;
      const finish = () => { if (done) return; done = true; ov.removeEventListener('click', finish); ov.classList.remove('show'); res(); };
      ov.addEventListener('click', finish);
      setTimeout(finish, hold || (fast ? 1100 : 1700));
    });
  }

  return { show, result, svg, makeDie, NAMES };
})();
