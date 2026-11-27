// Reverie Wars - army storage and the army builder screen.
RW.Store = (function () {
  const KEY = 'reverieWars.armies';
  function all() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function saveAll(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  function save(army) {
    const list = all().filter(a => a.name !== army.name);
    list.push({ name: army.name, list: army.list.slice() });
    list.sort((a, b) => a.name.localeCompare(b.name));
    return saveAll(list);
  }
  function remove(name) { return saveAll(all().filter(a => a.name !== name)); }
  return { all, save, remove };
})();

RW.Builder = (function () {
  const C = id => RW.CREATURES_BY_ID[id], R = RW.RULES, esc = s => RW.Render.esc(s);
  let army = { name: 'My Army', list: [] };
  let filter = 'all';

  function counts() { const m = {}; army.list.forEach(id => m[id] = (m[id] || 0) + 1); return m; }

  function canAdd(id) {
    const m = counts();
    return (m[id] || 0) < R.maxCopies && army.list.length < R.maxModels && RW.armyCost(army.list) + C(id).cost <= R.budget;
  }

  function render() {
    const host = document.getElementById('builder-catalog');
    const m = counts();
    const tabs = ['all'].concat(Object.keys(RW.FACTIONS));
    document.getElementById('builder-tabs').innerHTML = tabs.map(t =>
      `<button class="tab ${filter === t ? 'on' : ''}" data-f="${t}" style="--fc:${t === 'all' ? '#fff' : RW.FACTIONS[t].color}">${t === 'all' ? 'All' : RW.FACTIONS[t].name}</button>`).join('');
    host.innerHTML = RW.CREATURES.filter(c => filter === 'all' || c.f === filter).map(c => `
      <div class="bcard" style="--fc:${RW.FACTIONS[c.f].color}">
        ${RW.Render.cardHTML(c)}
        <div class="bcard-actions"><span class="muted small">${m[c.id] || 0}/${R.maxCopies} in army</span>
          <button class="btn small add" data-id="${c.id}" ${canAdd(c.id) ? '' : 'disabled'}>+ Add</button></div>
      </div>`).join('');

    const cost = RW.armyCost(army.list);
    document.getElementById('army-name').value = army.name;
    document.getElementById('army-cost').innerHTML = `<b class="${cost > R.budget ? 'bad' : ''}">${cost}</b> / ${R.budget} points · ${army.list.length} / ${R.maxModels} creatures`;
    document.getElementById('army-costbar').style.width = Math.min(100, cost / R.budget * 100) + '%';
    const groups = Object.entries(m).sort((a, b) => C(b[0]).cost - C(a[0]).cost);
    document.getElementById('army-list').innerHTML = groups.map(([id, n]) => {
      const c = C(id);
      return `<div class="arow" style="--fc:${RW.FACTIONS[c.f].color}"><span class="g">${c.glyph}</span><span class="n">${esc(c.name)}</span><span class="x">×${n}</span><span class="c">${c.cost * n}</span>
        <button class="btn tiny minus" data-id="${id}" title="Remove one">−</button><button class="btn tiny plus" data-id="${id}" ${canAdd(id) ? '' : 'disabled'} title="Add one">+</button></div>`;
    }).join('') || '<div class="muted small">Empty. Add creatures from the left.</div>';

    const saved = RW.Store.all();
    document.getElementById('saved-list').innerHTML =
      '<div class="muted small sect">Premade</div>' +
      RW.PREMADES.map((a, i) => `<div class="srow"><span>${esc(a.name)} <small class="muted">${RW.armyCost(a.list)} pts</small></span><button class="btn tiny" data-load-premade="${i}">Copy</button></div>`).join('') +
      '<div class="muted small sect">Saved in this browser</div>' +
      (saved.map((a, i) => `<div class="srow"><span>${esc(a.name)} <small class="muted">${RW.armyCost(a.list)} pts</small></span><span><button class="btn tiny" data-load="${i}">Load</button><button class="btn tiny danger" data-del="${i}" title="Delete">✕</button></span></div>`).join('') || '<div class="muted small">None yet.</div>');
  }

  function msg(t, bad) {
    const e = document.getElementById('builder-msg');
    e.textContent = t; e.className = 'bmsg ' + (bad ? 'bad' : 'good');
    clearTimeout(msg.t); msg.t = setTimeout(() => { e.textContent = ''; }, 4000);
  }

  function exportArmy() {
    const data = { format: 'reverie-wars-army', version: 1, name: army.name, list: army.list };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (army.name.replace(/[^\w\- ]+/g, '').trim() || 'army') + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    msg('Exported ' + a.download);
  }

  function importFile(file) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const data = JSON.parse(fr.result);
        const errs = RW.validateArmy(data);
        if (errs.length) return msg('Import failed: ' + errs.join(' '), true);
        army = { name: String(data.name || 'Imported Army').slice(0, 40), list: data.list.slice() };
        RW.Store.save(army);
        render(); msg('Imported and saved "' + army.name + '".');
      } catch (e) { msg('That file is not valid JSON.', true); }
    };
    fr.readAsText(file);
  }

  function init() {
    const scr = document.getElementById('screen-builder');
    scr.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.f) { filter = t.dataset.f; render(); }
      else if (t.classList.contains('add') || t.classList.contains('plus')) { if (canAdd(t.dataset.id)) { army.list.push(t.dataset.id); render(); } }
      else if (t.classList.contains('minus')) { const i = army.list.lastIndexOf(t.dataset.id); if (i >= 0) army.list.splice(i, 1); render(); }
      else if (t.dataset.loadPremade != null) { const a = RW.PREMADES[+t.dataset.loadPremade]; army = { name: a.name + ' (copy)', list: a.list.slice() }; render(); msg('Copied premade. Edit and save it under any name.'); }
      else if (t.dataset.load != null) { const a = RW.Store.all()[+t.dataset.load]; if (a) { army = { name: a.name, list: a.list.slice() }; render(); msg('Loaded "' + a.name + '".'); } }
      else if (t.dataset.del != null) { const a = RW.Store.all()[+t.dataset.del]; if (a && confirm('Delete "' + a.name + '"?')) { RW.Store.remove(a.name); render(); } }
      else if (t.id === 'btn-save') {
        army.name = document.getElementById('army-name').value.trim().slice(0, 40) || 'My Army';
        const errs = RW.validateArmy(army);
        if (errs.length) return msg(errs.join(' '), true);
        if (RW.PREMADES.some(p => p.name === army.name)) return msg('Pick a name that is different from a premade army.', true);
        msg(RW.Store.save(army) ? 'Saved "' + army.name + '". It now appears in the army picker.' : 'Could not save (browser storage blocked). Use Export instead.', !RW.Store.all().length);
        render();
      }
      else if (t.id === 'btn-new') { army = { name: 'My Army', list: [] }; render(); }
      else if (t.id === 'btn-export') { army.name = document.getElementById('army-name').value.trim() || 'My Army'; exportArmy(); }
      else if (t.id === 'btn-import') document.getElementById('import-file').click();
    });
    document.getElementById('army-name').addEventListener('input', e => { army.name = e.target.value; });
    document.getElementById('import-file').addEventListener('change', e => { if (e.target.files[0]) importFile(e.target.files[0]); e.target.value = ''; });
  }

  return { init, render };
})();
