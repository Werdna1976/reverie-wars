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
  lumen:  { name: 'Lumen Court',       color: '#f5c96b', blurb: 'Bright dreams of dawn and guardianship.' },
  hollow: { name: 'Hollow Choir',      color: '#b98aff', blurb: 'Nightmares that whisper, stun and drain.' },
  tide:   { name: 'Tidewyrd',          color: '#4fd1c5', blurb: 'Deep-sea dreams: sturdy, patient, regrowing.' },
  clock:  { name: 'Clockwork Reverie', color: '#e8a064', blurb: 'Precise brass dreams of gears and chimes.' },
  wild:   { name: 'Wanderers',         color: '#c9d3e6', blurb: 'Stray dreams that serve any sleeper.' }
};

// Keywords and what they do (shown in tooltips and the rules).
RW.KEYWORDS = {
  flying:      ['Flying', 'Moves over creatures and crystal.'],
  guardian:    ['Guardian', 'Adjacent allies roll +1 defense die.'],
  inspire:     ['Inspire', 'Adjacent allies roll +1 attack die.'],
  dread:       ['Dread', 'Adjacent enemies roll 1 fewer attack die.'],
  regen:       ['Regrow', 'Heals 1 at the start of your turn.'],
  thorns:      ['Thorns', 'When it rolls an Eye on defense against a melee attack, the attacker takes 1 damage.'],
  shrinekeeper:['Keeper', 'A shrine held by this creature scores double.'],
  blink:       ['Blink', 'Teleports to any empty space within its speed.'],
  ambush:      ['Ambush', 'May attack on the turn it is summoned.']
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
  { id: 'lantern_sprite', name: 'Lantern Sprite', f: 'lumen', cost: 2, hp: 2, atk: 1, def: 1, spd: 3, rng: 2, kw: ['flying'], glyph: '✧', text: 'A candle-flame that remembers being a child\'s nightlight.' },
  { id: 'dawnward', name: 'Dawnward Sentinel', f: 'lumen', cost: 4, hp: 5, atk: 2, def: 2, spd: 2, rng: 1, kw: ['guardian'], glyph: '✠', text: 'It stands where the dark gives way.' },
  { id: 'halo_archer', name: 'Halo Archer', f: 'lumen', cost: 4, hp: 3, atk: 2, def: 1, spd: 2, rng: 3, kw: [], lucid: { type: 'pierce', n: 2 }, glyph: '➶', text: 'Arrows of morning light.' },
  { id: 'sunmote_choir', name: 'Sunmote Choir', f: 'lumen', cost: 3, hp: 3, atk: 1, def: 1, spd: 2, rng: 2, kw: ['inspire'], lucid: { type: 'heal', n: 1 }, glyph: '❂', text: 'A hymn hummed by a thousand motes.' },
  { id: 'gilded_stag', name: 'Gilded Stag', f: 'lumen', cost: 5, hp: 4, atk: 3, def: 1, spd: 4, rng: 1, kw: [], lucid: { type: 'power', n: 2 }, glyph: '♞', text: 'Its antlers catch the first ray of morning.' },
  { id: 'aurora_seraph', name: 'Aurora Seraph', f: 'lumen', cost: 8, hp: 6, atk: 4, def: 2, spd: 3, rng: 1, kw: ['flying'], lucid: { type: 'stun', n: 1 }, glyph: '✺', text: 'Six wings, each a different sunrise.' },

  // Hollow Choir
  { id: 'whisperling', name: 'Whisperling', f: 'hollow', cost: 2, hp: 2, atk: 2, def: 0, spd: 3, rng: 1, kw: ['ambush'], glyph: '⁂', text: 'The voice that says your name as you drift off.' },
  { id: 'cradle_wraith', name: 'Cradle Wraith', f: 'hollow', cost: 3, hp: 3, atk: 2, def: 1, spd: 3, rng: 1, kw: ['flying'], lucid: { type: 'heal', n: 1 }, glyph: '☽', text: 'It rocks an empty cradle forever.' },
  { id: 'mirror_mourner', name: 'Mirror Mourner', f: 'hollow', cost: 4, hp: 4, atk: 2, def: 2, spd: 2, rng: 1, kw: ['thorns'], glyph: '◈', text: 'Strike it and see yourself bleed.' },
  { id: 'dread_lullaby', name: 'Dread Lullaby', f: 'hollow', cost: 5, hp: 4, atk: 2, def: 1, spd: 2, rng: 2, kw: ['dread'], lucid: { type: 'stun', n: 1 }, glyph: '♫', text: 'Hush now. Do not wake.' },
  { id: 'gloam_hound', name: 'Gloam Hound', f: 'hollow', cost: 4, hp: 3, atk: 3, def: 0, spd: 4, rng: 1, kw: [], lucid: { type: 'power', n: 2 }, glyph: '✹', text: 'It hunts the ones who run in dreams.' },
  { id: 'unwaking', name: 'The Unwaking', f: 'hollow', cost: 8, hp: 8, atk: 4, def: 1, spd: 2, rng: 1, kw: ['dread', 'regen'], glyph: '♛', text: 'The sleep that does not end.' },

  // Tidewyrd
  { id: 'driftfin', name: 'Driftfin', f: 'tide', cost: 2, hp: 2, atk: 1, def: 1, spd: 4, rng: 1, kw: [], glyph: '≈', text: 'Swims through the gaps between thoughts.' },
  { id: 'coral_warden', name: 'Coral Warden', f: 'tide', cost: 4, hp: 6, atk: 1, def: 3, spd: 1, rng: 1, kw: ['guardian', 'thorns'], glyph: '⚘', text: 'A reef that learned to stand.' },
  { id: 'brine_oracle', name: 'Brine Oracle', f: 'tide', cost: 4, hp: 3, atk: 2, def: 1, spd: 2, rng: 3, kw: [], lucid: { type: 'push', n: 1 }, glyph: '♆', text: 'She reads the future in the tide\'s retreat.' },
  { id: 'undertow_eel', name: 'Undertow Eel', f: 'tide', cost: 3, hp: 3, atk: 2, def: 1, spd: 3, rng: 1, kw: [], lucid: { type: 'stun', n: 1 }, glyph: '§', text: 'One coil, and you forget how to swim.' },
  { id: 'pearl_keeper', name: 'Pearl Keeper', f: 'tide', cost: 3, hp: 3, atk: 1, def: 2, spd: 2, rng: 1, kw: ['shrinekeeper', 'regen'], glyph: '◎', text: 'Guards each memory like a pearl.' },
  { id: 'leviathan', name: 'Leviathan Dreamer', f: 'tide', cost: 8, hp: 9, atk: 4, def: 2, spd: 2, rng: 2, kw: ['regen'], lucid: { type: 'power', n: 2 }, glyph: '♒', text: 'The ocean dreams, and this is what it sees.' },

  // Clockwork Reverie
  { id: 'tick_moth', name: 'Tick Moth', f: 'clock', cost: 2, hp: 1, atk: 2, def: 1, spd: 3, rng: 2, kw: ['flying'], glyph: '✣', text: 'Tick. Tick. Flutter.' },
  { id: 'gearwright', name: 'Gearwright', f: 'clock', cost: 3, hp: 4, atk: 1, def: 2, spd: 2, rng: 1, kw: ['shrinekeeper'], glyph: '⚙', text: 'Tightens the dream so it will not unravel.' },
  { id: 'escapement_knight', name: 'Escapement Knight', f: 'clock', cost: 5, hp: 5, atk: 3, def: 2, spd: 2, rng: 1, kw: [], lucid: { type: 'pierce', n: 2 }, glyph: '♜', text: 'Every swing is perfectly on time.' },
  { id: 'chime_mortar', name: 'Chime Mortar', f: 'clock', cost: 5, hp: 4, atk: 3, def: 0, spd: 1, rng: 4, kw: [], lucid: { type: 'power', n: 1 }, glyph: '⊛', text: 'It strikes the hour. And you.' },
  { id: 'pendulum_duelist', name: 'Pendulum Duelist', f: 'clock', cost: 4, hp: 3, atk: 3, def: 1, spd: 3, rng: 1, kw: ['blink'], glyph: '⚔', text: 'Here. Then there. Then here again.' },
  { id: 'orrery_colossus', name: 'Orrery Colossus', f: 'clock', cost: 8, hp: 7, atk: 3, def: 3, spd: 2, rng: 2, kw: ['guardian', 'inspire'], glyph: '♅', text: 'Planets turn within its chest.' },

  // Wanderers (neutral)
  { id: 'small_hours_moth', name: 'Moth of Small Hours', f: 'wild', cost: 1, hp: 1, atk: 1, def: 0, spd: 3, rng: 1, kw: ['flying'], glyph: '❋', text: 'Drawn to the lamp of the 3 a.m. mind.' },
  { id: 'lamplighter', name: 'Wandering Lamplighter', f: 'wild', cost: 3, hp: 3, atk: 1, def: 1, spd: 3, rng: 2, kw: ['shrinekeeper', 'blink'], glyph: '✶', text: 'Lights the way, then vanishes.' },
  { id: 'nightmare_mare', name: 'Nightmare Mare', f: 'wild', cost: 6, hp: 5, atk: 3, def: 1, spd: 5, rng: 1, kw: ['ambush'], lucid: { type: 'stun', n: 1 }, glyph: '♘', text: 'You hear hoofbeats. You cannot run.' }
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
