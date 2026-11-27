// Reverie Wars - game data: factions, creatures, board, premade armies.
window.RW = window.RW || {};

RW.RULES = {
  budget: 40,        // army point budget
  maxModels: 14,     // max creatures in an army
  maxCopies: 3,      // max copies of one creature
  income: 6,         // essence gained each turn
  carry: 3,          // unspent essence you may keep into next turn
  target: 25,        // points to win
  maxRounds: 10,     // game ends after this many rounds
  killPoints: 1,     // points for defeating an enemy creature
  firstTurnP1: -1,   // first-turn essence adjustment for Player 1
  firstTurnP2: 2     // and for Player 2 (offsets moving first)
};

RW.FACTIONS = {
  lumen:  { name: 'Lumen Court',       color: '#ffcf4d', light: '#fff3c4', dark: '#9a6410', ink: '#3a2400' },
  hollow: { name: 'Hollow Choir',      color: '#a066ff', light: '#dcc4ff', dark: '#33105e', ink: '#f3e8ff' },
  tide:   { name: 'Tidewyrd',          color: '#22c3d6', light: '#b5f6ff', dark: '#0a4f6b', ink: '#012a33' },
  clock:  { name: 'Clockwork Reverie', color: '#e08a3c', light: '#ffd3a1', dark: '#6a3210', ink: '#2e1200' },
  wild:   { name: 'Wanderers',         color: '#b7c2d6', light: '#f3f6fb', dark: '#4a5468', ink: '#151a26' }
};

// Keywords and what they do (shown in tooltips and the rules).
RW.KEYWORDS = {
  flying:      { name: 'Flying',   color: '#6cc7ff', text: 'Moves over creatures and crystal.' },
  guardian:    { name: 'Guardian', color: '#5b8cff', text: 'Adjacent allies roll +1 defense die.' },
  inspire:     { name: 'Inspire',  color: '#ff9f43', text: 'Adjacent allies roll +1 attack die.' },
  dread:       { name: 'Dread',    color: '#c04cff', text: 'Adjacent enemies roll 1 fewer attack die.' },
  regen:       { name: 'Regrow',   color: '#4fe08a', text: 'Heals 1 at the start of your turn.' },
  thorns:      { name: 'Thorns',   color: '#ff5d73', text: 'Eye rolled on defense vs melee: attacker takes 1 damage.' },
  shrinekeeper:{ name: 'Keeper',   color: '#ffd54a', text: 'A shrine held by this creature scores double.' },
  blink:       { name: 'Blink',    color: '#3ff0e0', text: 'Teleports to any empty space within its speed.' },
  ambush:      { name: 'Ambush',   color: '#ff7b3a', text: 'May attack on the turn it is summoned.' },
  lucid:       { name: 'Lucid',    color: '#e07bff', text: '' }
};
RW.ICONS = {
  flying: 'M2 15C6 6 14 3 22 3c-3 4-6 6-9 7 3 0 6 1 8 3-6 3-12 4-19 2z',
  guardian: 'M12 2l9 3v6c0 6-4 10-9 11-5-1-9-5-9-11V5z',
  inspire: 'M3 12l9-9 9 9-3 3-6-6-6 6zM3 20l9-9 9 9-3 3-6-6-6 6z',
  dread: 'M12 2C6.5 2 3 6 3 11c0 3 2 5 4 6v4h10v-4c2-1 4-3 4-6 0-5-3.5-9-9-9zM8.5 9a2.2 2.2 0 1 0 .01 0zM15.5 9a2.2 2.2 0 1 0 .01 0z',
  regen: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  thorns: 'M1 21L5 7l3 8 4-14 4 14 3-8 4 14z',
  shrinekeeper: 'M3 19L4 7l5 5 3-8 3 8 5-5 1 12z',
  blink: 'M13 1L4 14h7l-2 9 11-13h-7z',
  ambush: 'M12 1l3 11h-1.5v5H17v2h-3.5v4h-3v-4H7v-2h3.5v-5H9z',
  lucid: 'M1 12C5 4.5 19 4.5 23 12 19 19.5 5 19.5 1 12zM12 7.5a4.5 4.5 0 1 0 .01 0z'
};
// List of ability badges for a creature: [{key, name, color, text}]
RW.abilities = function (c) {
  const out = c.kw.map(k => Object.assign({ key: k }, RW.KEYWORDS[k]));
  if (c.lucid) out.push({ key: 'lucid', name: 'Lucid', color: RW.KEYWORDS.lucid.color, text: 'On an attack Eye: ' + RW.LUCID[c.lucid.type](c.lucid.n) + '.' });
  return out;
};

RW.LUCID = {
  power:  n => `+${n} hit${n > 1 ? 's' : ''} per Eye`,
  pierce: n => `ignore ${n} block${n > 1 ? 's' : ''} per Eye`,
  heal:   n => `heal ${n} per Eye`,
  stun:   () => 'target is Dazed (skips its next turn)',
  push:   () => 'push target 1 space away'
};

const T = '︎'; // force text (not emoji) presentation
RW.CREATURES = [
  // Lumen Court
  { id: 'lantern_sprite', name: 'Lantern Sprite', f: 'lumen', cost: 2, hp: 2, atk: 1, def: 1, spd: 3, rng: 2, kw: ['flying'], glyph: '✧' },
  { id: 'dawnward', name: 'Dawnward Sentinel', f: 'lumen', cost: 4, hp: 5, atk: 2, def: 2, spd: 2, rng: 1, kw: ['guardian'], glyph: '✠' },
  { id: 'halo_archer', name: 'Halo Archer', f: 'lumen', cost: 4, hp: 3, atk: 2, def: 1, spd: 2, rng: 3, kw: [], lucid: { type: 'pierce', n: 2 }, glyph: '➶' },
  { id: 'sunmote_choir', name: 'Sunmote Choir', f: 'lumen', cost: 3, hp: 3, atk: 1, def: 1, spd: 2, rng: 2, kw: ['inspire'], lucid: { type: 'heal', n: 1 }, glyph: '❂' },
  { id: 'gilded_stag', name: 'Gilded Stag', f: 'lumen', cost: 5, hp: 4, atk: 3, def: 1, spd: 4, rng: 1, kw: [], lucid: { type: 'power', n: 2 }, glyph: '♞' },
  { id: 'aurora_seraph', name: 'Aurora Seraph', f: 'lumen', cost: 8, hp: 6, atk: 4, def: 2, spd: 3, rng: 1, kw: ['flying'], lucid: { type: 'stun', n: 1 }, glyph: '✺' },

  // Hollow Choir
  { id: 'whisperling', name: 'Whisperling', f: 'hollow', cost: 2, hp: 2, atk: 2, def: 0, spd: 3, rng: 1, kw: ['ambush'], glyph: '⁂' },
  { id: 'cradle_wraith', name: 'Cradle Wraith', f: 'hollow', cost: 3, hp: 3, atk: 2, def: 1, spd: 3, rng: 1, kw: ['flying'], lucid: { type: 'heal', n: 1 }, glyph: '☽' },
  { id: 'mirror_mourner', name: 'Mirror Mourner', f: 'hollow', cost: 4, hp: 4, atk: 2, def: 2, spd: 2, rng: 1, kw: ['thorns'], glyph: '◈' },
  { id: 'dread_lullaby', name: 'Dread Lullaby', f: 'hollow', cost: 5, hp: 4, atk: 2, def: 1, spd: 2, rng: 2, kw: ['dread'], lucid: { type: 'stun', n: 1 }, glyph: '♫' },
  { id: 'gloam_hound', name: 'Gloam Hound', f: 'hollow', cost: 4, hp: 3, atk: 3, def: 0, spd: 4, rng: 1, kw: [], lucid: { type: 'power', n: 2 }, glyph: '✹' },
  { id: 'unwaking', name: 'The Unwaking', f: 'hollow', cost: 8, hp: 8, atk: 4, def: 1, spd: 2, rng: 1, kw: ['dread', 'regen'], glyph: '♛' },

  // Tidewyrd
  { id: 'driftfin', name: 'Driftfin', f: 'tide', cost: 2, hp: 2, atk: 1, def: 1, spd: 4, rng: 1, kw: [], glyph: '≈' },
  { id: 'coral_warden', name: 'Coral Warden', f: 'tide', cost: 4, hp: 6, atk: 1, def: 3, spd: 1, rng: 1, kw: ['guardian', 'thorns'], glyph: '⚘' },
  { id: 'brine_oracle', name: 'Brine Oracle', f: 'tide', cost: 4, hp: 3, atk: 2, def: 1, spd: 2, rng: 3, kw: [], lucid: { type: 'push', n: 1 }, glyph: '♆' },
  { id: 'undertow_eel', name: 'Undertow Eel', f: 'tide', cost: 3, hp: 3, atk: 2, def: 1, spd: 3, rng: 1, kw: [], lucid: { type: 'stun', n: 1 }, glyph: '§' },
  { id: 'pearl_keeper', name: 'Pearl Keeper', f: 'tide', cost: 3, hp: 3, atk: 1, def: 2, spd: 2, rng: 1, kw: ['shrinekeeper', 'regen'], glyph: '◎' },
  { id: 'leviathan', name: 'Leviathan Dreamer', f: 'tide', cost: 8, hp: 9, atk: 4, def: 2, spd: 2, rng: 2, kw: ['regen'], lucid: { type: 'power', n: 2 }, glyph: '♒' },

  // Clockwork Reverie
  { id: 'tick_moth', name: 'Tick Moth', f: 'clock', cost: 2, hp: 1, atk: 2, def: 1, spd: 3, rng: 2, kw: ['flying'], glyph: '✣' },
  { id: 'gearwright', name: 'Gearwright', f: 'clock', cost: 3, hp: 4, atk: 1, def: 2, spd: 2, rng: 1, kw: ['shrinekeeper'], glyph: '⚙' },
  { id: 'escapement_knight', name: 'Escapement Knight', f: 'clock', cost: 5, hp: 5, atk: 3, def: 2, spd: 2, rng: 1, kw: [], lucid: { type: 'pierce', n: 2 }, glyph: '♜' },
  { id: 'chime_mortar', name: 'Chime Mortar', f: 'clock', cost: 5, hp: 4, atk: 3, def: 0, spd: 1, rng: 4, kw: [], lucid: { type: 'power', n: 1 }, glyph: '⊛' },
  { id: 'pendulum_duelist', name: 'Pendulum Duelist', f: 'clock', cost: 4, hp: 3, atk: 3, def: 1, spd: 3, rng: 1, kw: ['blink'], glyph: '⚔' },
  { id: 'orrery_colossus', name: 'Orrery Colossus', f: 'clock', cost: 8, hp: 7, atk: 3, def: 3, spd: 2, rng: 2, kw: ['guardian', 'inspire'], glyph: '♅' },

  // Wanderers (neutral)
  { id: 'small_hours_moth', name: 'Moth of Small Hours', f: 'wild', cost: 1, hp: 1, atk: 1, def: 0, spd: 3, rng: 1, kw: ['flying'], glyph: '❋' },
  { id: 'lamplighter', name: 'Wandering Lamplighter', f: 'wild', cost: 3, hp: 3, atk: 1, def: 1, spd: 3, rng: 2, kw: ['shrinekeeper', 'blink'], glyph: '✶' },
  { id: 'nightmare_mare', name: 'Nightmare Mare', f: 'wild', cost: 6, hp: 5, atk: 3, def: 1, spd: 5, rng: 1, kw: ['ambush'], lucid: { type: 'stun', n: 1 }, glyph: '♘' }
];
RW.CREATURES.forEach(c => { c.glyph = c.glyph + T; c.lucid = c.lucid || null; });
RW.CREATURES_BY_ID = Object.fromEntries(RW.CREATURES.map(c => [c.id, c]));

// Board: 9 columns x 7 rows. Player 1 spawns on the left, Player 2 on the right.
RW.BOARD = {
  W: 9, H: 7,
  spawns: [
    [[0, 1], [0, 3], [0, 5]],
    [[8, 5], [8, 3], [8, 1]]
  ],
  shrines: [
    { x: 4, y: 3, v: 3 },
    { x: 4, y: 0, v: 2 }, { x: 4, y: 6, v: 2 },
    { x: 2, y: 1, v: 1 }, { x: 6, y: 5, v: 1 },
    { x: 2, y: 5, v: 1 }, { x: 6, y: 1, v: 1 }
  ],
  rocks: [[3, 3], [5, 3], [1, 0], [7, 6]],
  pools: [[3, 5], [5, 1]] // Moonpools: +1 defense die
};

function expand(pairs) { const out = []; pairs.forEach(([id, n]) => { for (let i = 0; i < n; i++) out.push(id); }); return out; }
RW.PREMADES = [
  { name: 'Dawn Vigil', premade: true, list: expand([['aurora_seraph', 1], ['dawnward', 2], ['halo_archer', 2], ['sunmote_choir', 1], ['lantern_sprite', 3], ['gilded_stag', 1], ['small_hours_moth', 1]]) },
  { name: 'Night Terrors', premade: true, list: expand([['unwaking', 1], ['dread_lullaby', 1], ['gloam_hound', 2], ['cradle_wraith', 2], ['whisperling', 3], ['mirror_mourner', 1], ['small_hours_moth', 1]]) },
  { name: 'Deep Current', premade: true, list: expand([['leviathan', 1], ['coral_warden', 2], ['brine_oracle', 1], ['pearl_keeper', 2], ['undertow_eel', 2], ['driftfin', 3], ['small_hours_moth', 1]]) },
  { name: 'Brass Dream', premade: true, list: expand([['orrery_colossus', 1], ['escapement_knight', 1], ['chime_mortar', 1], ['pendulum_duelist', 2], ['gearwright', 2], ['tick_moth', 2], ['small_hours_moth', 2]]) },
  { name: 'Wild Reverie', premade: true, list: expand([['nightmare_mare', 1], ['lamplighter', 2], ['gloam_hound', 1], ['halo_archer', 1], ['coral_warden', 1], ['pendulum_duelist', 1], ['cradle_wraith', 1], ['driftfin', 1], ['small_hours_moth', 2]]) }
];

RW.armyCost = list => list.reduce((s, id) => s + (RW.CREATURES_BY_ID[id] ? RW.CREATURES_BY_ID[id].cost : 0), 0);
RW.validateArmy = function (army) {
  const errs = [];
  if (!army || !Array.isArray(army.list)) return ['Not an army file.'];
  const bad = army.list.filter(id => !RW.CREATURES_BY_ID[id]);
  if (bad.length) errs.push('Unknown creatures: ' + bad.join(', '));
  if (RW.armyCost(army.list) > RW.RULES.budget) errs.push(`Costs ${RW.armyCost(army.list)} points (limit ${RW.RULES.budget}).`);
  if (army.list.length > RW.RULES.maxModels) errs.push(`Has ${army.list.length} creatures (limit ${RW.RULES.maxModels}).`);
  if (army.list.length === 0) errs.push('Army is empty.');
  const counts = {};
  army.list.forEach(id => counts[id] = (counts[id] || 0) + 1);
  Object.entries(counts).forEach(([id, n]) => { if (n > RW.RULES.maxCopies && RW.CREATURES_BY_ID[id]) errs.push(`Too many ${RW.CREATURES_BY_ID[id].name} (max ${RW.RULES.maxCopies}).`); });
  return errs;
};
