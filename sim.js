// Batch Nine: game simulation. No drawing here, so it can also run headless in tests.
// Units are map tiles and seconds.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const TROOPS = {
  rook:  { name: 'Rook', mag: 30, rl: 1.3,  hp: 95, speed: 2.7, dmg: 17, burst: 3, gap: .11, rest: .42, spread: .05, range: 11, react: .28, fov: 1.15, turn: 9, sig: 1 },
  wick:  { name: 'Wick', mag: 6, rl: 1.8,  hp: 115, speed: 2.7, dmg: 14, pellets: 7, burst: 1, gap: 0, rest: .8, spread: .15, range: 6, react: .22, fov: 1.2, turn: 10, sig: 2 },
  quill: { name: 'Quill', mag: 5, rl: 1.5, hp: 80, speed: 2.5, dmg: 72, burst: 1, gap: 0, rest: 1.05, spread: .008, range: 17, react: .42, fov: .9, turn: 6.5, sig: 2 },
  moth:  { name: 'Moth', mag: 36, rl: 1.2,  hp: 80, speed: 3, dmg: 11, burst: 6, gap: .07, rest: .35, spread: .1, range: 8, react: .25, fov: 1.2, turn: 10, sig: 2 },
  pip:   { name: 'Pip', mag: 45, rl: 1.7,   hp: 120, speed: 2.6, dmg: 13, burst: 5, gap: .09, rest: .48, spread: .08, range: 9.5, react: .27, fov: 1.1, turn: 8, sig: 2 },
};
// Every weapon a brother can carry. 'std' uses the numbers in TROOPS. req is the unlock rule, L/W the drawn size, snd the sound.
const GUNS = {
  rook: {
    std: { n: 'Carbine', d: 'Three-round bursts. Good at everything' },
    alt: { n: 'Longarm', mag: 10, d: 'Single heavy shots at long range', dmg: 44, burst: 1, gap: 0, rest: .42, spread: .02, range: 15, req: { s: 8 }, L: .58 },
    smg: { n: 'Whisper', mag: 24, rl: 1.1, d: 'Built-in silencer. Short reach, very quiet', dmg: 15, burst: 4, gap: .08, rest: .3, spread: .07, range: 8, turn: 11, noise: 1.8, L: .5, W: .11, snd: 'hush' },
    lmg: { n: 'Hailstorm', mag: 70, rl: 2.6, d: 'Long bursts that pin machines down. Heavy', dmg: 14, burst: 10, gap: .08, rest: .5, spread: .085, range: 11.5, turn: 6, speed: 2.35, stag: .1, noise: 8, req: { s: 5 }, L: .54, W: .11, snd: 'mini' },
    tube: { n: 'Thumper', mag: 5, rl: 2.2, d: 'Lobs small explosive shells. Do not stand close', dmg: 34, burst: 1, gap: 0, rest: .95, spread: .03, range: 10, boom: 1.35, boomD: 40, slow: 13, req: { m: 'drum' }, L: .4, W: .15, snd: 'thump' },
  },
  wick: {
    std: { n: 'Scattergun', d: 'Seven pellets. Devastating up close' },
    alt: { n: 'Slugger', mag: 5, d: 'One slug that punches through shields', dmg: 86, pellets: 1, burst: 1, gap: 0, rest: .95, spread: .03, range: 9, slug: 1, req: { s: 14 } },
    pump: { n: 'Both barrels', mag: 2, rl: 1.25, d: 'Two huge blasts, then a reload', dmg: 17, pellets: 11, burst: 2, gap: .22, rest: .5, spread: .2, range: 5.5, L: .34, W: .15 },
    nail: { n: 'Nail driver', mag: 12, d: 'Spikes that go through one machine into the next', dmg: 42, pellets: 1, burst: 1, gap: 0, rest: .46, spread: .035, range: 10, pen: 2, req: { s: 10 }, L: .46, W: .12, snd: 'nail' },
    fire: { n: 'Torch', mag: 45, rl: 2.2, d: 'A cone of flame. Everything in it keeps burning', dmg: 4, pellets: 2, burst: 15, gap: .055, rest: .3, spread: .2, range: 5.4, burn: 20, flame: 1, slow: 10, noise: 5, req: { w: 4 }, L: .44, W: .1, snd: 'flame' },
  },
  quill: {
    std: { n: 'Long rifle', d: 'One shot, one machine' },
    alt: { n: 'Twinshot', mag: 12, d: 'Lighter rifle, quicker on the turn', dmg: 38, burst: 2, gap: .14, rest: .55, spread: .02, range: 13, react: .3, turn: 10, fov: 1.1, req: { s: 20 } },
    scout: { n: 'Scout', mag: 15, rl: 1.2, d: 'Quick single shots. Moves with the team', dmg: 38, burst: 1, gap: 0, rest: .38, spread: .035, range: 12, react: .28, turn: 9.5, fov: 1.05, speed: 2.75, L: .5 },
    dart: { n: 'Sandman', mag: 6, d: 'Quiet darts that leave a machine stunned', dmg: 34, burst: 1, gap: 0, rest: .9, spread: .01, range: 14, stunHit: 1.6, noise: 1.6, req: { c: 3 }, L: .56, snd: 'hush' },
    rail: { n: 'Pinhole', mag: 3, rl: 2.1, d: 'Charges, then goes through every machine in line', dmg: 135, burst: 1, gap: 0, rest: .7, charge: .7, spread: .003, range: 20, pen: 9, slug: 1, turn: 5.5, noise: 9, req: { s: 17 }, L: .7, W: .1, snd: 'rail' },
  },
  moth: {
    std: { n: 'Buzzgun', d: 'Fast, light, forgiving' },
    alt: { n: 'Arc gun', mag: 28, d: 'Jumps between machines standing close together', dmg: 15, burst: 4, gap: .1, rest: .45, spread: .07, range: 7, arc: 1, req: { s: 26 } },
    pair: { n: 'Matched pistols', mag: 24, rl: .95, d: 'One in each hand. Nobody turns or reloads faster', dmg: 21, burst: 2, gap: .1, rest: .24, spread: .06, range: 8, turn: 14, react: .18, speed: 3.25, L: .24, W: .07, two: 1, snd: 'pistol' },
    weld: { n: 'Welder', mag: 80, rl: 1.8, d: 'A steady beam that never strays. Short reach', dmg: 6.2, burst: 24, gap: .045, rest: .25, spread: .004, range: 6.5, beam: 1, brace: 1, noise: 4, req: { s: 12 }, L: .34, W: .12, snd: 'weld' },
    wasp: { n: 'Wasps', mag: 12, rl: 2, d: 'Little rockets that find their own way', dmg: 20, burst: 4, gap: .13, rest: .75, spread: .35, range: 11, home: 5, boom: .7, boomD: 9, slow: 9, req: { n: 3 }, L: .34, W: .17, snd: 'wasp' },
  },
  pip: {
    std: { n: 'Shield carbine', d: 'Steady fire from behind the shield' },
    alt: { n: 'Doorstop', mag: 16, d: 'Slow heavy rounds that stagger what they hit', dmg: 30, burst: 2, gap: .2, rest: .7, spread: .05, range: 9, stag: .35, req: { s: 44 } },
    riot: { n: 'Riot gun', mag: 6, rl: 1.7, d: 'Wide blast that shoves and staggers a whole group', dmg: 10, pellets: 8, burst: 1, gap: 0, rest: .8, spread: .24, range: 6, stag: .5, push: .16, L: .36, W: .14, snd: 'wick' },
    cannon: { n: 'Breadbox', mag: 4, rl: 2.2, d: 'One enormous slug. Knocks machines off their feet', dmg: 98, burst: 1, gap: 0, rest: 1.1, spread: .03, range: 10, push: .9, stunHit: .5, turn: 6, req: { s: 34 }, L: .4, W: .18, snd: 'thump' },
    mini: { n: 'Rainmaker', mag: 110, rl: 3, d: 'Takes a moment to spin up, then does not stop', dmg: 9.5, burst: 26, gap: .05, rest: .6, charge: .55, spread: .1, range: 10, turn: 5, speed: 2.15, noise: 8.5, req: { w: 8 }, L: .48, W: .17, snd: 'mini' },
  },
};
// Armory parts that change how a brother fights. Plain numbers multiply; range, fov, hp and sh add; the rest are switches.
const MODS = {
  plate: { light: { hp: -18, speed: 1.14 }, heavy: { hp: 35, speed: .87 }, ins: { hp: -20, sh: 28 }, react: { hp: -8, blast: .4 }, mesh: { hp: 15, sh: -10 } },
  module: { frag: { gFrag: 1 }, stun: { gStun: 1 }, regen: { regen: .55 }, soft: { soft: 1 }, medkit: { medkit: 1 }, bando: { sigUp: 1, hp: -15 }, sensor: { sense: 5.5 }, stim: { stim: 3 } },
  barrel: { long: { range: 2.5, turn: .85 }, short: { range: -2, turn: 1.25, react: .85 }, supp: { noise: 2.4, dmg: .92 }, comp: { spread: .62, noise: 9 }, vent: { rest: .84, spread: 1.25 }, heavy: { dmg: 1.14, turn: .8 } },
  nod: { tubes: { nod: 1 }, quad: { nod: 2 } },
  sight: { reflex: { react: .72 }, scope: { range: 2.5, spread: .8, fov: -.25 }, wide: { fov: .3, range: -1 }, laser: { brace: 1.25, laser: 1 }, thermal: { sense: 4.2, range: -1.5 } },
  mag: { ext: { mag: 1.5, rl: 1.25 }, quick: { mag: .75, rl: .62 }, tape: { rl: .78, turn: .93 }, drum: { mag: 2.1, rl: 1.5, speed: .94 } },
  stock: { light: { speed: 1.07, spread: 1.15 }, heavy: { spread: .75, speed: .95 }, fold: { turn: 1.22, spread: 1.18 }, brace: { brace: 1.05 } },
  ammo: { hot: { dmg: 1.13, mag: .75 }, sub: { quiet: .55, range: -1 }, stag: { stag: .22, dmg: .88 }, pierce: { pierce: .28, dmg: .88 }, burn: { burn: 9, dmg: .88 } },
};
function fitKit(u, kit) {
  const k = u.k; for (const s in MODS) { const m = MODS[s][(kit || {})[s]]; if (!m) continue; for (const q in m) { const v = m[q]; if (['dmg', 'rest', 'spread', 'turn', 'react', 'speed', 'rl'].includes(q)) k[q] *= v; else if (q == 'range' || q == 'fov') k[q] += v; else if (q == 'mag') k.mag = Math.max(2, Math.round(k.mag * v)); else if (q == 'hp') u.max += v; else if (q == 'sh') u.shMax += v; else if (q == 'brace') k.brace = Math.min(k.brace || 9, v); else if (q == 'sense') k.sense = Math.max(k.sense || 0, v); else if (q == 'stag') k.stag = Math.max(k.stag || 0, v); else if (q == 'burn') k.burn = Math.max(k.burn || 0, v); else if (q == 'noise' && v < 5) k.noise = Math.min(k.noise ?? 9, v); else k[q] = v; } }
  k.range = Math.max(4, k.range); k.noise = (k.noise ?? 6.5) * (k.quiet || 1);
}
const FOES = {
  c: { name: 'Clerk', r: .34, hp: 58, speed: 1.8, dmg: 14, burst: 3, gap: .16, rest: .7, spread: .085, range: 11, react: .55, fov: .95, turn: 4.5, hunt: .45 },
  h: { name: 'Hound', r: .34, hp: 72, speed: 4.4, melee: 34, rest: .8, range: 1, react: .35, fov: 1.2, turn: 9, hunt: 1 },
  s: { name: 'Bailiff', r: .4, hp: 110, speed: 1.4, dmg: 15, burst: 3, gap: .18, rest: .85, spread: .08, range: 10, react: .6, fov: .95, turn: 2.6, shield: .95, hunt: .5 },
  a: { name: 'Assessor', r: .32, hp: 42, speed: 1.3, dmg: 80, burst: 1, gap: 0, rest: 1.6, charge: 1.25, spread: .006, range: 18, react: .5, fov: .7, turn: 3, hunt: 0 },
  t: { name: 'Gavel turret', r: .42, hp: 150, speed: 0, dmg: 10, burst: 8, gap: .1, rest: .7, spread: .08, range: 12, react: .65, fov: .75, turn: 2.2, hunt: 0, turret: 1 },
  w: { name: 'Warden', r: .52, hp: 480, speed: 1, dmg: 11, burst: 16, gap: .09, rest: 1.3, charge: .8, spread: .12, range: 11, react: .7, fov: .95, turn: 1.9, back: 2, hunt: .6 },
  k: { name: 'Ten', r: .34, hp: 115, speed: 2.6, dmg: 15, burst: 3, gap: .12, rest: .6, spread: .06, range: 11, react: .38, fov: 1.05, turn: 7, hunt: .7, clone: 1 },
  u: { name: 'Reminder', r: .3, hp: 34, speed: 3.3, melee: 1, rest: 1, range: 1, react: .4, fov: 1.3, turn: 9, hunt: 1, fuse: .55 },
  m: { name: 'Mender', r: .34, hp: 78, speed: 2.1, range: 9, react: .5, fov: 1.2, turn: 6, hunt: 0, mend: 34 },
  e: { name: 'Witness', r: .3, hp: 40, speed: 0, range: 11, react: 1.3, fov: .5, turn: 1.6, hunt: 0, turret: 1, cam: 1 },
  I: { name: 'Compound Interest', r: .9, hp: 3800, speed: 1.1, dmg: 10, burst: 5, gap: .13, rest: 1.3, spread: .11, range: 14, react: .5, fov: 3.2, turn: 2.4, hunt: 1, boss: 1, split: 'i' },
  i: { name: 'Compound Interest', r: .64, hp: 1300, speed: 1.6, dmg: 9, burst: 3, gap: .13, rest: 1.3, spread: .11, range: 12, react: .5, fov: 3.2, turn: 3, hunt: 1, boss: 1, split: 'j' },
  j: { name: 'Compound Interest', r: .42, hp: 420, speed: 2.4, dmg: 8, burst: 2, gap: .14, rest: 1.2, spread: .12, range: 11, react: .5, fov: 3.2, turn: 5, hunt: 1, boss: 1 },
  z: { name: 'Strongpoint', r: .42, hp: 210, speed: 0, dmg: 10, burst: 12, gap: .09, rest: .9, spread: .075, range: 13, react: .5, fov: .8, turn: 1.5, hunt: 0, dug: 1 },
  y: { name: 'Lurker', r: .33, hp: 60, speed: 2.4, dmg: 14, burst: 4, gap: .11, rest: .55, spread: .08, range: 9, react: .2, fov: 1.3, turn: 9, hunt: .6, lurk: 1 },
  o: { name: 'Escrow', r: .34, hp: 78, speed: 0, range: 9, react: .4, fov: 1.35, turn: 5, hunt: 0, holds: 4.6 },
  q: { name: 'Understudy', r: .34, hp: 120, speed: 2.8, dmg: 14, burst: 3, gap: .12, rest: .62, spread: .065, range: 11, react: .4, fov: 1.1, turn: 7, hunt: .9, clone: 1 },
  O: { name: 'The Actuary', r: .8, hp: 3300, speed: .8, dmg: 6, burst: 4, gap: .14, rest: 1.7, spread: .1, range: 14, react: .5, fov: 3.2, turn: 2.4, hunt: 1, boss: 1 },
  N: { name: 'The Notary', r: .85, hp: 3000, speed: .95, dmg: 6, burst: 5, gap: .13, rest: 1.5, spread: .09, range: 14, react: .5, fov: 1.5, turn: 1.25, shield: 1.15, hunt: 1, boss: 1 },
  A: { name: 'The Auditor', r: .95, hp: 2700, speed: .85, dmg: 5, burst: 5, gap: .13, rest: 1.9, spread: .12, range: 16, react: .5, fov: 3.2, turn: 2.2, hunt: 1, boss: 1 },
};
const DIFF = {
  easy:   { dmg: .6, react: 1.35, name: 'Recruit' },
  normal: { dmg: 1, react: 1, name: 'Commando' },
  hard:   { dmg: 1.4, react: .72, name: 'No survivors' },
};
const FOE_CH = 'chsatwkpumeIijNAzyoqO';

// Traits: one of two at each rank. Everything they do is in Sim, keyed by u.t.
const TRAITS = {
  rook: [[['point', 'Point man', 'Moves faster and aims quicker right after a breach'], ['anchor', 'Anchor', 'Shoots far straighter while standing still']], [['rally', 'Rally', 'Shields of brothers beside him come back twice as fast'], ['grit', 'Grit', 'Takes a third less damage when badly hurt']], [['sig', 'Deep breath', 'One more Steady'], ['lead', 'Lead from the front', 'Everyone’s shield holds 12 more']], [['last', 'Not today', 'The first hit that would drop him does not'], ['chain', 'Rhythm', 'Every machine he stops puts ten rounds back in his rifle']]],
  wick: [[['boots', 'Heavy boots', 'Kicks doors down twice as fast and stuns for longer'], ['thick', 'Blast padding', 'Half damage from explosions']], [['sig', 'Spare frag', 'One more frag of his own'], ['satchel', 'Satchel', 'The squad carries one more breaching charge']], [['momentum', 'Momentum', 'Runs faster for a few seconds after each kill'], ['close', 'Up close', 'A third more damage within three steps']], [['last', 'Not today', 'The first hit that would drop him does not'], ['stagger', 'Stagger', 'His shots interrupt whatever they hit']]],
  quill: [[['still', 'Patience', 'A quarter more damage while standing still'], ['quick', 'Quick eye', 'Turns and reacts a quarter faster']], [['sig', 'Spare lens', 'One more Deadeye'], ['far', 'Long view', 'Sees wider and shoots further']], [['pin', 'Keep down', 'Near misses pin machines in place'], ['cold', 'Cold barrel', 'The first shot of each magazine does double damage']], [['last', 'Not today', 'The first hit that would drop him does not'], ['chain', 'Next', 'After a kill, his next shot is ready at once']]],
  moth: [[['fast', 'Fast hands', 'Hacks, cracks and cuts power half again as fast'], ['legs', 'Runner', 'Moves faster']], [['medic', 'Field medic', 'Brothers he revives get up with full shields and more health'], ['sig', 'Spare cell', 'One more Pulse']], [['jam', 'Jammer', 'Machines near him are slower to react'], ['mags', 'Quick change', 'Reloads much faster']], [['last', 'Not today', 'The first hit that would drop him does not'], ['surge', 'Surge', 'Finishing a hack or a breaker stuns machines nearby']]],
  pip: [[['wide', 'Braced', 'His armour stops even more from the front'], ['legs', 'Long legs', 'Moves faster']], [['sig', 'Spare projector', 'One more Barrier'], ['guard', 'Behind me', 'Brothers beside him take less damage']], [['bash', 'Shield bash', 'Knocks down a machine that gets too close'], ['brave', 'Big lad', '35 more health']], [['last', 'Not today', 'The first hit that would drop him does not'], ['example', 'Good example', 'Everybody reacts a little faster when Pip is there']]],
};

class Sim {
  constructor(def, o = {}) {
    this.def = def; this.rand = rng(o.seed || 7); this.diff = DIFF[o.diff || 'normal'];
    this.up = new Set(def.solo ? [] : o.up || []); const up = this.up;
    const plans = def.floors || [def.map]; this.floors = []; const rowsAll = []; plans.forEach((m, i) => { if (i) rowsAll.push('#'.repeat(15)); this.floors.push({ y0: rowsAll.length, h: m.length }); rowsAll.push(...m); }); this.rows = rowsAll; this.links = {}; this.stairs = []; const ups = [], downs = [];
    this.h = rowsAll.length; this.w = Math.max(...rowsAll.map(r => r.length));
    this.g = []; this.doors = []; this.dm = {}; this.squad = []; this.foes = []; this.bolts = []; this.nades = []; this.barrels = [];
    this.terms = []; this.panels = []; this.hosts = []; this.lz = []; this.dark = 0; this.ext = []; this.rein = []; this.vip = null; this.ev = []; this.t = 0; this.over = null; this.zones = [];
    this.mod = def.mod || ''; this.nite = !!def.nite || this.mod == 'black'; this.nod = false; this.sight = this.mod == 'fog' ? 5.5 : 16; this.guns = def.solo ? {} : { ...Object.fromEntries((o.alt || []).map(i => [i, 'alt'])), ...(o.guns || {}) }; this.kits = def.solo ? {} : o.kits || {}; this.teams = o.fire || null; this.pk = o.perks || {}; this.tr = def.solo ? {} : o.traits || {}; this.tick = 0; this.hpIn = o.hp || {}; this.beat = 0; this.steady = 0; this.pulse = 0; this.pulseAt = null; this.downs = 0; this.shots = 0; this.hacked = 0; this.kills = 0; this.heat = 0; this.queue = []; this.walls = []; this.hold = false; this.calls = []; this.hw = 0; this.hwT = 4;
    this.supply = { stun: (def.stun ?? 2) + (up.has('stun1') ? 1 : 0) + (up.has('stun2') ? 1 : 0), frag: (def.frag ?? 1) + (up.has('frag1') ? 1 : 0) + (up.has('frag2') ? 1 : 0), charge: (def.charge ?? 1) + (up.has('chg1') ? 1 : 0) + (up.has('chg2') ? 1 : 0) };
    this.supply.smoke = this.mod == 'bare' || def.tutorial ? 0 : def.smoke ?? (def.part || def.contract || def.tower || def.horde ? 2 : 1); this.smokes = []; this.supply.stun += this.pk.stun || 0; this.supply.charge += this.pk.charge || 0;
    const ids = def.squad || o.team || ['rook', 'wick', 'quill', 'moth'], spots = {};
    rowsAll.forEach((row, y) => { this.g.push([]); for (let x = 0; x < this.w; x++) {
      const c = row[x] || '#', p = { x: x + .5, y: y + .5 }; let t = '.';
      if ('#GCXS'.includes(c)) t = c; else if (c == '=') { (this.steps = this.steps || []).push(p); } else if (c == '^' || c == 'v') { const fl = this.floorOf(y); (c == '^' ? ups : downs).push({ ...p, fl, up: c == '^' }); }
      else if ('DLW'.includes(c)) { t = 'D'; const horiz = '#GWXDL'.includes(row[x - 1] || '#') && '#GWXDL'.includes(row[x + 1] || '#');
        const d = { ...p, k: c, open: false, horiz, mode: c == 'D' ? 'kick' : c == 'L' ? 'crack' : 'none', toss: '', sweep: null, hold: true, go: false, q: [], prog: 0, id: this.doors.length }; this.doors.push(d); this.dm[x + ',' + y] = d; }
      else if ('12345'.includes(c)) spots[+c - 1] = p;
      else if (c == 'E') this.ext.push(p);
      else if (c == 'r') this.rein.push(p);
      else if (c == 'T' || c == 'B') { t = 'T'; this.terms.push({ ...p, bomb: c == 'B', prog: 0, done: false, need: c == 'B' ? 5 : 4 }); }
      else if (c == 'P') { t = 'T'; this.panels.push({ ...p, prog: 0, done: false, cd: 0 }); }
      else if (c == 'H') this.hosts.push({ ...p, hp: 60, safe: false, thr: 0, a: 1.57 });
      else if (c == 'J' || c == 'K') this.lz.push({ ...p, n: c == 'J' ? 1 : 2 });
      else if (c == 'V') this.vip = { ...p, a: 0, hp: 110, max: 110, path: [], r: .3, follow: null, walk: 0 };
      else if (c == 'b') { t = 'b'; this.barrels.push({ ...p, hp: 20 }); }
      else if (FOE_CH.includes(c)) this.addFoe(c == 'p' ? 'c' : c, p.x, p.y, c == 'p');
      this.g[y].push(t);
    } });
    this.floors.forEach((_, i) => { const byX = (p, q) => p.x - q.x, a = ups.filter(q => q.fl == i).sort(byX), b = downs.filter(q => q.fl == i + 1).sort(byX); a.forEach((q, k) => { const o = b[k]; if (!o) return; this.links[Math.floor(q.x) + ',' + Math.floor(q.y)] = o; this.links[Math.floor(o.x) + ',' + Math.floor(o.y)] = q; this.stairs.push(q, o); }); });
    ids.forEach((id, i) => { if (spots[i]) this.addTroop(id, spots[i]); });
    if (this.squad.some(u => u.t.has('lead'))) for (const u of this.squad) u.sh = u.shMax += 12; if (this.squad.some(u => u.t.has('example'))) for (const u of this.squad) u.k.react *= .85; if (this.squad.some(u => u.t.has('satchel'))) this.supply.charge++;
    for (const h of this.hosts) { const f = this.foes.filter(f => f.k.holds && !f.host).sort((a, b) => hyp(a, h) - hyp(b, h))[0]; if (f && hyp(f, h) < 3) { f.host = h; h.by = f; } }
    // idle machines look toward the longest open sight line, with a little variety
    for (const f of this.foes) { let best = 0, ba = 0; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, d = this.cast(f.x, f.y, a, 14) * (.7 + this.rand() * .6); if (d > best) { best = d; ba = a; } } f.a = f.home = ba; if (f.k.lurk) f.hid = true; if (f.k.dug) { const q = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].find(([i, j]) => this.tile(f.x + i, f.y + j) == 'S'); if (q) f.a = f.home = Math.atan2(q[1], q[0]); } }
    this.goals = def.goals.map(g => ({ ...g, done: false }));
    const b = def.goals.find(g => g.t == 'bomb'); this.bomb = b ? b.time : 0;
  }
  addTroop(id, p) {
    const nm = TROOPS[id].name, k = { ...TROOPS[id], ...((GUNS[id] || {})[this.guns[id]] || {}) }, up = this.up, u = { id, k: { ...k }, x: p.x, y: p.y, r: .32, a: -Math.PI / 2, path: [], cool: 0, burst: 0, aware: 0, tgt: null, walk: 0, down: false, out: false, bleed: 0, rev: 0, last: -9, watch: null, act: 0, stun: 0, kick: 0, flash: 0, low: 1, kneel: 0, rl: 0, td: 0, arm: 0, tap: 0, slot: null, sector: 0 };
    u.k.name = nm; u.gun = this.guns[id] || 'std'; u.chg = 0; u.max = k.hp + (up.has(id + 'hp') ? 25 : 0); u.hp = u.max; u.shMax = up.has('shield') ? 60 : 40; u.sh = u.shMax; u.sig = (this.def.sig || {})[id] ?? k.sig;
    if (up.has('feet')) u.k.speed *= 1.15;
    if (id == 'rook' && up.has('rookfire')) { u.k.rest *= .65; u.k.react = .2; }
    if (id == 'wick' && up.has('wickfrag')) u.sig++;
    if (id == 'wick' && up.has('wickchoke')) { u.k.spread *= .6; u.k.range += 2.5; }
    if (id == 'quill' && up.has('quillbolt')) u.k.rest *= .65;
    if (id == 'quill' && up.has('quilleye')) u.sig++;
    if (id == 'moth' && up.has('mothpulse')) u.sig++;
    if (id == 'pip' && up.has('pipwall')) u.sig++;
    if (id == 'pip' && up.has('pipgun')) u.k.rest *= .65;
    if (id == 'moth' && up.has('mothsmg')) u.k.dmg *= 1.32;
    const T = u.t = new Set(this.tr[id] || []); if (T.has('sig')) u.sig++; if (T.has('legs')) u.k.speed *= 1.14; if (T.has('quick')) { u.k.turn *= 1.25; u.k.react *= .75; } if (T.has('far')) { u.k.range += 2.5; u.k.fov *= 1.2; } if (T.has('mags')) u.k.rl *= .65; if (T.has('brave')) u.max += 35; if (T.has('stagger')) u.k.stag = Math.max(u.k.stag || 0, .35);
    fitKit(u, this.kits[id]); if (u.k.sigUp) u.sig++; if (u.k.gFrag) this.supply.frag++; if (u.k.gStun) this.supply.stun++;
    const pk = this.pk; u.k.dmg *= 1 + .15 * (pk.dmg || 0); u.k.rest *= .87 ** (pk.load || 0); u.k.gap *= .92 ** (pk.load || 0); u.k.speed *= 1 + .1 * (pk.feet || 0); u.k.react *= .75 ** (pk.eye || 0); u.k.range += 1.5 * (pk.eye || 0); u.max += 20 * (pk.plate || 0); u.shMax += 18 * (pk.shield || 0); u.sh = u.shMax; u.sig += pk.sig || 0; if (this.def.tough) { u.max *= this.def.tough; u.shMax *= this.def.tough; u.sh = u.shMax; } u.mag = u.k.mag; u.hp = Math.max(12, u.max * (this.hpIn[id] ?? 1));
    u.steps = []; u.waiting = false; u.team = (this.teams || {})[id] || (this.squad.length < 2 ? 1 : 2); this.squad.push(u); return u;
  }
  addFoe(c, x, y, pat, hunting) {
    const k0 = FOES[c], vt = this.def.vet || 1, k = this.mod == 'iron' || vt > 1 ? { ...k0, hp: Math.round(k0.hp * (this.mod == 'iron' ? 1.25 : 1) * (k0.boss ? 1 : vt)), react: k0.react / vt, ...(k0.dmg ? { dmg: k0.dmg * (1 + (vt - 1) * .6) } : {}) } : k0, f = { c, k, x, y, r: k.r, a: 0, home: 0, hp: k.hp, max: k.hp, path: [], cool: this.rand() * .4, burst: 0, chg: 0, aware: 0, tgt: null, alert: 0, pat: !!pat, wait: 1 + this.rand() * 2, walk: 0, stun: 0, off: 0, seen: 0, ghost: null, think: this.rand(), scan: this.rand() * 9, hunter: this.rand() < k.hunt, hurt: 0, stamp: 5, phase: 0 };
    if (hunting) { f.alert = 1; f.hunter = true; f.hunting = true; }
    this.foes.push(f); return f;
  }
  emit(type, d) { this.ev.push({ type, ...d }); }
  floorOf(y) { for (let i = this.floors.length; i--;) if (y >= this.floors[i].y0) return i; return 0; }
  same(a, b) { return this.floors.length < 2 || this.floorOf(a.y) == this.floorOf(b.y); }
  link(x, y) { return this.links[Math.floor(x) + ',' + Math.floor(y)]; }
  landing(q) { // where you stand after using this stair tile
    const o = this.link(q.x, q.y); if (!o) return null; for (const d of [1.6, 1.1]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.free(o.x + a * d, o.y + b * d, .3, 's') && this.walkable(o, { x: o.x + a * d, y: o.y + b * d }, 's')) return { x: o.x + a * d, y: o.y + b * d }; return { x: o.x, y: o.y }; }
  jump(a, b) { if (!this.stairs.length) return false; const l = this.link(a.x, a.y); return !!l && Math.floor(l.x) == Math.floor(b.x) && Math.floor(l.y) == Math.floor(b.y); }
  tile(x, y) { const r = this.g[Math.floor(y)]; return r ? r[Math.floor(x)] || '#' : '#'; }
  door(x, y) { return this.dm[Math.floor(x) + ',' + Math.floor(y)]; }
  opaque(x, y) { const t = this.tile(x, y); return t == '#' || t == 'X' || t == 'D' && !this.door(x, y).open; }
  // who: 's' squad may plan through shut doors, 'f' machines too (not locked), 'x' = physical
  block(x, y, who) { const t = this.tile(x, y); if (t == '.') return false; if (t != 'D') return true; const d = this.door(x, y); if (d.open) return false; if (who == 'x') return true; if (who == 's') return d.k == 'W' && d.mode != 'blast'; return d.k != 'D'; }
  cast(x, y, a, max) {
    const dx = Math.cos(a), dy = Math.sin(a); let mx = Math.floor(x), my = Math.floor(y); const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    const ax = Math.abs(1 / (dx || 1e-9)), ay = Math.abs(1 / (dy || 1e-9)); let tx = (dx < 0 ? x - mx : mx + 1 - x) * ax, ty = (dy < 0 ? y - my : my + 1 - y) * ay, t = 0;
    while (t < max) { if (tx < ty) { t = tx; tx += ax; mx += sx; } else { t = ty; ty += ay; my += sy; } if (t >= max) return max; if (this.opaque(mx + .5, my + .5)) return t; }
    return max;
  }
  los(a, b) { const d = hyp(a, b); return d < .01 || this.cast(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d - .02; }
  free(x, y, r, who) { return !(this.block(x - r, y - r, who) || this.block(x + r, y - r, who) || this.block(x - r, y + r, who) || this.block(x + r, y + r, who)); }
  walkable(a, b, who, r = .3) { const d = hyp(a, b), n = Math.ceil(d / .12); for (let i = 1; i <= n; i++) { const t = i / n; if (!this.free(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, r, who)) return false; } return true; }
  route(a, b, who = 's', extra) {
    const W = this.w, H = this.h, ex = Math.floor(b.x), ey = Math.floor(b.y); if (this.block(b.x, b.y, who)) return null;
    let sx = Math.floor(a.x), sy = Math.floor(a.y); const S = sy * W + sx, E = ey * W + ex, G = new Float32Array(W * H).fill(1e9), P = new Int32Array(W * H).fill(-1), shut = new Uint8Array(W * H), open = [S]; G[S] = 0;
    const hh = n => this.stairs.length ? 0 : Math.hypot(n % W - ex, Math.floor(n / W) - ey), F = new Float32Array(W * H).fill(1e9); F[S] = hh(S);
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (F[open[i]] < F[open[bi]]) bi = i;
      const n = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (n == E) break; if (shut[n]) continue; shut[n] = 1; const nx = n % W, ny = Math.floor(n / W); const lk = this.links[nx + ',' + ny]; if (lk) { const m = Math.floor(lk.y) * W + Math.floor(lk.x), c = G[n] + 2; if (!shut[m] && c < G[m]) { G[m] = c; F[m] = c; P[m] = n; open.push(m); } }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = nx + dx, y = ny + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const m = y * W + x; if (shut[m] || this.block(x + .5, y + .5, who)) continue;
        if (dx && dy && (this.block(nx + dx + .5, ny + .5, who) || this.block(nx + .5, ny + dy + .5, who) || this.tile(x, y) == 'D' || this.tile(nx, ny) == 'D')) continue;
        const d = this.door(x, y), c = G[n] + (dx && dy ? 1.414 : 1) + (d && !d.open ? 3 : 0) + (extra ? extra[m] : 0); if (c < G[m]) { G[m] = c; F[m] = c + hh(m); P[m] = n; open.push(m); } }
    }
    if (S != E && P[E] < 0) return null;
    const pts = []; for (let n = E; n != S && n >= 0; n = P[n]) pts.push({ x: n % W + .5, y: Math.floor(n / W) + .5 }); pts.reverse();
    if (this.free(b.x, b.y, .3, who)) { if (pts.length) pts[pts.length - 1] = { x: b.x, y: b.y }; else pts.push({ x: b.x, y: b.y }); }
    const out = []; let cur = { x: a.x, y: a.y }, i = 0;
    while (i < pts.length) { let j = i, top = Math.min(pts.length - 1, i + 14); if (this.stairs.length) for (let k = i; k < top; k++) if (this.jump(pts[k], pts[k + 1])) { top = k; break; } if (this.jump(cur, pts[i])) top = i; for (let k = top; k > i; k--) if (this.walkable(cur, pts[k], who)) { j = k; break; } out.push(pts[j]); cur = pts[j]; i = j + 1; }
    return out;
  }
  // -------- orders
  up4() { return this.squad.filter(u => !u.down && !u.out); }
  order(u, path, auto) { if (u.down || u.out) return; u.steps = []; u.waiting = false; this.go(u, path, auto); }
  go(u, path, auto) { this.leaveDoor(u); u.path = path || []; u.stuck = 0; u.auto = !!auto; u.sweeping = null; u.then = null; u.dest = null; u.sector = 0; u.rank = 0; u.face = null; }
  leaveDoor(u) { for (const d of this.doors) { const i = d.q.indexOf(u); if (i >= 0) { d.q.splice(i, 1); if (!d.q.length) { d.go = false; d.prog = 0; d.wt = 0; d.hit = null; } } } u.at = null; u.slot = null; u.en = null; }
  // where everybody in a group should end up around one spot
  spotsFor(lead, p, list) { // walks outward from the spot, round corners if it has to, so nobody is ever left without a place
    const rest = list.filter(u => u != lead).sort((a, b) => hyp(a, lead) - hyp(b, lead)), out = [], taken = [p]; if (!rest.length) return out;
    const Q = [{ x: p.x, y: p.y, d: 0, bend: 0 }], seen = new Set(['0,0']), C = [], st = .425;
    for (let i = 0; i < Q.length && Q.length < 900; i++) { const q = Q[i]; if (i) C.push(q); if (q.d > 5) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const gx = (q.gx || 0) + a, gy = (q.gy || 0) + b, k = gx + ',' + gy; if (seen.has(k)) continue; seen.add(k); const n = { x: p.x + gx * st, y: p.y + gy * st, gx, gy, d: q.d + st }; if (!this.free(n.x, n.y, .3, 'x') || this.link(n.x, n.y) || !this.walkable(q, n, 'x')) continue; n.bend = this.walkable(p, n, 'x') ? 0 : 1; Q.push(n); } }
    C.sort((a, b) => hyp(a, p) + a.bend * .9 - hyp(b, p) - b.bend * .9);
    rest.forEach((u, i) => { let best = null; for (const [gap, near] of [[1, 1.02], [.8, .8], [.6, .6]]) { best = C.find(q => hyp(q, p) >= near && !taken.some(t => hyp(t, q) < gap)); if (best) break; } best = best ? { x: best.x, y: best.y } : { x: p.x, y: p.y }; taken.push(best);
      out.push({ u, p: best, rank: i + 1, sector: i == rest.length - 1 && rest.length > 1 ? Math.PI : [-.75, .75, -.4][i] || Math.PI, out4: Math.atan2(best.y - p.y, best.x - p.x) }); });
    return out;
  }
  squadTo(lead, p, list = this.up4()) {
    const r = this.route(lead, p); if (!r) return false; this.order(lead, r, true); lead.then = p;
    for (const o of this.spotsFor(lead, p, list)) { const rr = this.route(o.u, o.p) || this.route(o.u, p); if (rr) { this.order(o.u, rr, true); o.u.rank = o.rank; o.u.sector = o.sector; o.u.out4 = o.out4; } }
    return true;
  }
  // ---- queued orders. Each step runs when the one before it is finished.
  // move {to|path} · stack {d,p} · wait · delay {s} · stun/frag/sig {x,y} · watch {x,y} · sweep {d}
  push(u, st) { if (!u.down && !u.out) u.steps.push(st); }
  put(o, k, v) { (o || this)[k] = v; }
  dropId(u, id, t) { this.drop(u, q => q.b == id && q.t == t); }
  drop(u, f) { const on = u.steps[0] && f(u.steps[0]) && u.steps[0].on; u.steps = u.steps.filter(q => !f(q)); if (on) { this.leaveDoor(u); u.path = []; u.sweeping = null; } u.waiting = false; }
  next(u) { u.steps.shift(); u.waiting = false; }
  runSteps(u, dt) { if (u.en) return;
    const st = u.steps[0]; if (!st) { u.waiting = false; return; } if (!st.on && (u.path.length || u.at || u.sweeping || u.act > 0)) return; const first = !st.on; st.on = 1; const T = st.t;
    if (T == 'move') { if (first) { const go = st.path ? st.path[0] : st.to, r = this.route(u, go); if (!r) { this.next(u); return; } const rest = st.path ? st.path.slice(1).map(p => ({ ...p })) : []; this.go(u, [...r, ...rest], st.auto); u.rank = st.rank || 0; u.sector = st.sector || 0; u.out4 = st.out4; if (st.lead) u.then = st.to; } else if (!u.path.length && !u.at && !u.sweeping) this.next(u); return; }
    if (T == 'stack') { const d = st.d; if (d.open) { u.from = d; this.next(u); return; } if (first) { const r = this.route(u, st.p); if (!r) { this.next(u); return; } this.go(u, r); }
      if (!u.at && (hyp(u, st.p) < 1.5 && this.walkable(u, st.p, 'x', .2) || !u.path.length)) { this.leaveDoor(u); u.path = []; d.q.push(u); u.at = d; u.slot = this.slotFor(d, u); u.set = false; this.emit('stack', { d, u }); } u.waiting = !!(u.at && u.set); return; }
    if (T == 'wait') { u.waiting = true; return; }
    if (T == 'delay') { st.s -= dt; if (st.s <= 0) this.next(u); return; }
    if (T == 'supp') { if (first) { u.watch = { x: st.x, y: st.y, sup: 5 }; st.w = 0; } if (!u.watch || !(u.watch.sup > 0)) { u.watch = null; this.next(u); } return; }
    if (T == 'watch') { u.watch = st.x == null ? null : { x: st.x, y: st.y }; this.next(u); return; }
    if (T == 'sweep') { const d = st.d; if (!d.open) { this.next(u); return; } if (first || st.near) { if (hyp(u, d) > 2.6) { if (!u.path.length) { const r = this.route(u, st.p); if (!r) { this.next(u); return; } u.path = r; } st.near = 1; return; } st.near = 0; u.path = []; if (!this.sweepIn(u, d, 0)) this.next(u); } else if (!u.path.length && !u.sweeping && u.act <= 0) this.next(u); return; }
    // throws and specials
    if (st.gone != null) { st.gone -= dt; if (st.gone <= 0) this.next(u); return; }
    const n = u.steps[1], after = n && ['move', 'sweep'].includes(n.t) ? 1.15 : .5, sg = T == 'sig', kind = T == 'stun' || T == 'smoke' ? T : sg && u.id != 'wick' ? '' : 'frag';
    if (sg ? u.sig < 1 : this.supply[T] < 1) { this.emit('empty', { u, t: T }); this.next(u); return; }
    if (!kind) { this.use(u, st.x ?? u.x, st.y ?? u.y); st.gone = .5; return; }
    const d = u.from, pay = () => { if (sg) u.sig--; else this.supply[T]--; st.gone = after; u.path = []; this.emit('tossin', { u, kind, x: u.x, y: u.y }); };
    if (d && d.open && hyp(u, d) < 2.3) { const nn = this.norm(d, u), c = this.spot(d, nn, 0, .1); if ((st.x - d.x) * nn.nx + (st.y - d.y) * nn.ny < 0) { pay(); this.lobFrom(u, c.x, c.y, st.x, st.y, kind); u.act = .35; return; } }
    if (!this.same(u, st)) { if (this.reach(u, st.x, st.y)) { pay(); this.lob(u, st.x, st.y, kind); return; } const us = this.upStairs(u, st.x, st.y); if (!us) { this.next(u); return; } if (!u.path.length) { const r = this.route(u, us.near); if (!r) { this.next(u); return; } u.path = r; } return; }
    if (hyp(u, st) < 7.5 && this.cast(u.x, u.y, Math.atan2(st.y - u.y, st.x - u.x), 9) > hyp(u, st) - .5) { pay(); this.lob(u, st.x, st.y, kind); return; }
    if (!u.path.length) { const r = this.route(u, st); if (!r) { this.next(u); return; } u.path = r; }
  }
  mine(u, team) { return !team || u.team == team; }
  ready(team) { return this.doors.filter(d => !d.open && !d.go && d.hold && d.mode != 'none' && d.q.length && d.q[0].at == d && d.q[0].set && this.mine(d.q[0], team)); }
  waits(team) { return this.up4().filter(u => u.waiting && u.steps[0] && u.steps[0].t == 'wait' && this.mine(u, team)); }
  peek(d) { const u = d.q[0]; if (!u) return -1; const p = { x: d.x + (d.horiz ? 0 : Math.sign(d.x - u.x) * .6), y: d.y + (d.horiz ? Math.sign(d.y - u.y) * .6 : 0) }; let n = 0; for (const f of this.foes) if (hyp(f, p) < 10 && this.los(p, f)) { f.mark = 6; n++; } u.peekT = .9; this.emit('peek', { x: p.x, y: p.y, n }); return n; }
  breach(team) { const r = this.ready(team), w = this.waits(team); for (const d of r) d.go = true; this.plan(r); for (const u of w) this.next(u); if (r.length) this.emit('breach', { n: r.length }); return r.length + w.length; }
  // ---- the entry drill. Open it, get off the doorway, bang goes in round the frame, everybody goes on the bang.
  // Doors into the same room are one hit: they are timed so that every bang lands together, and a team with nothing to throw opens its door on that bang.
  behind(d) { const u = d.q[0]; return u ? this.room(d, this.norm(d, u)) : []; }
  meets(a, b) { if (a == b || !a.q.length || !b.q.length || !this.same(a, b)) return false; const B = this.behind(b); return B.length > 0 && this.behind(a).some(t => B.some(q => q.x == t.x && q.y == t.y)); }
  plan(L) { const left = [...L]; while (left.length) { const g = [left.shift()]; for (let i = 0; i < g.length; i++) for (let k = left.length; k--;) if (this.meets(g[i], left[k])) g.push(...left.splice(k, 1)); const hit = { doors: g, land: [], taken: [], team: { d: g[0], n: 0, done: 0 } }; for (const d of g) d.hit = hit; if (g.length > 1) this.emit('joint', { n: g.length, d: g[0] }); } }
  // what goes in through this door: its own setting, or a throw somebody stacked here has queued
  loaded(d) { if (d.toss && this.supply[d.toss] > 0) return { kind: d.toss, by: d.q[1] || d.q[0] }; const n = d.q[0] && this.norm(d, d.q[0]); for (const u of d.q) { const k = u.steps.findIndex(q => q.t != 'stack' && q.t != 'wait'), st = u.steps[k]; if (!u.steps[0] || u.steps[0].t != 'stack' || u.steps[0].d != d || k < 1 || !st) continue; const sg = st.t == 'sig' && u.id == 'wick', kind = st.t == 'stun' || st.t == 'frag' ? st.t : sg ? 'frag' : ''; if (!kind || (sg ? u.sig < 1 : this.supply[kind] < 1) || !((st.x - d.x) * n.nx + (st.y - d.y) * n.ny < 0) || hyp(st, d) > 7) continue; return { kind, by: u, st, sg }; } return null; }
  need(d, u) { return ({ kick: .42, quiet: .8, blast: 1.5, crack: u.id == 'moth' ? 1.8 : 4.5 }[d.mode] || .42) / (d.mode == 'kick' && u.t.has('boots') ? 2 : d.mode == 'crack' && u.t.has('fast') ? 1.5 : 1); }
  // seconds until this door has done its part
  togo(d) { const u = d.q[0]; if (!u || !d.open && d.hold && !d.go) return 0; if (d.ent) return d.ent.bang ? 0 : d.ent.n ? Math.max(.02, d.ent.fuse - d.ent.t2) : Math.max(.5, 1 - d.ent.t); if (d.open) return 0; const l = this.loaded(d); return this.need(d, u) * (1 - (d.prog || 0)) + (l ? l.kind == 'frag' ? 1.25 : .95 : 0); }
  // somewhere beside the frame, out of the line through the doorway
  offX(d, u) { const n = this.norm(d, u), used = d.q.filter(o => o != u && !o.down).map(o => o.en ? o.en.p : o.slot).filter(Boolean), sd = Math.sign(u.slot && u.slot.lat || (u.x - d.x) * n.tx + (u.y - d.y) * n.ty) || 1; if (u.slot && Math.abs(u.slot.lat) > .7) return { x: u.slot.x, y: u.slot.y }; const front = this.spot(d, n, 0, 1); for (const [lat, out] of [[.86, .86], [-.86, .86], [1.58, .9], [-1.58, .9], [2.3, .95], [-2.3, .95], [.95, 1.6], [-.95, 1.6], [1.6, 1.7], [-1.6, 1.7], [.8, 2.4], [-.8, 2.4]]) { const p = this.spot(d, n, lat * sd, out); if (this.free(p.x, p.y, .28, 'x') && this.walkable(front, p, 'x', .2) && !used.some(o => hyp(o, p) < .58)) return p; } return { x: u.x, y: u.y }; }
  edge(d, u) { const n = this.norm(d, u), sd = Math.sign((u.x - d.x) * n.tx + (u.y - d.y) * n.ty) || 1; for (const s of [sd, -sd]) { const p = this.spot(d, n, .62 * s, .8); if (this.free(p.x, p.y, .28, 'x')) return p; } return this.spot(d, n, 0, .9); }
  enter(d, kicker, L) { // the door has just opened and something is going in first
    const who = d.q.filter(u => !u.down && !u.out); if (L.sg) L.by.sig--; else this.supply[L.kind]--; if (L.st) L.by.steps = L.by.steps.filter(q => q != L.st); d.hit = d.hit || { doors: [d], land: [], taken: [], team: { d, n: 0, done: 0 } };
    d.ent = { t: 0, t2: 0, kind: L.kind, by: L.by, st: L.st, kicker: who.includes(kicker) ? kicker : null, fuse: 1 }; for (const u of who) { u.at = null; u.sp = null; u.set = false; u.en = { d, p: this.offX(d, u), role: u == L.by ? 'throw' : u == kicker ? 'kick' : 'wait' }; } L.by.en.p = this.edge(d, L.by); }
  aimIn(d, by, E) { // where it should land: well in, off the wall, away from any other bang, and never where a frag could reach a brother
    const n = this.norm(d, by), c = this.spot(d, n, 0, -.62), sd = Math.sign((by.x - d.x) * n.tx + (by.y - d.y) * n.ty) || 1, frag = E.kind == 'frag', mates = [...this.up4(), ...(this.vip ? [this.vip] : []), ...this.hosts.filter(h => h.hp > 0)]; let best = null, bs = -1e9;
    if (E.st && this.los(c, E.st)) return { x: E.st.x, y: E.st.y };
    for (const dep of [3.4, 3, 2.6, 2.2, 1.8, 1.4, 1]) for (const lat of [0, -.5, -1, .5, 1, -1.6]) { const p = this.spot(d, n, lat * sd, -dep); if (Math.abs(lat) > dep * .6 || !this.free(p.x, p.y, .16, 'x') || !this.los(c, p)) continue; let near = 9; if (frag) for (const u of mates) if (this.los(p, u)) near = Math.min(near, hyp(p, u)); const sc = -Math.abs(dep - (frag ? 2.8 : 2.5)) - Math.abs(lat) * .25 - (near < 2.6 ? (2.6 - near) * 9 : 0) + Math.min(2.6, ...d.hit.land.map(q => hyp(q, p))) * (d.hit.land.length ? .7 : 0); if (sc > bs) { bs = sc; best = p; } }
    return best || this.spot(d, n, 0, -.9); }
  stepEntry(d, dt) {
    const E = d.ent, who = d.q.filter(u => !u.down && !u.out && u.en && u.en.d == d); E.t += dt; if (!who.length) { d.ent = null; d.q = d.q.filter(u => !u.down && !u.out); return; }
    if (!E.n) { const n = this.norm(d, who[0]), off = u => Math.abs((u.x - d.x) * n.tx + (u.y - d.y) * n.ty); if (!who.includes(E.by)) { E.by = who.find(u => u != E.kicker) || who[0]; E.by.en.role = 'throw'; E.by.en.p = this.edge(d, E.by); }
      const clear = !E.kicker || E.kicker == E.by || !who.includes(E.kicker) || off(E.kicker) > .58 || E.t > .6; if (E.t < .13 || !clear || hyp(E.by, E.by.en.p) > .16 && E.t < .7) return;
      const u = E.by, to = this.aimIn(d, u, E), L = hyp(u, to), T = .2 + L * .05; d.hit.land.push(to); E.n = { x: u.x, y: u.y, sx: u.x, sy: u.y, ex: to.x, ey: to.y, t: -.14, T, kind: E.kind, bounce: 1, E }; E.fuse = .14 + T + (E.kind == 'frag' ? .35 : .08); this.nades.push(E.n); u.arm = .4; u.en.p = this.offX(d, u); u.en.role = 'thrown'; this.emit('tossin', { u, kind: E.kind, x: d.x, y: d.y }); return; }
    E.t2 += dt; if (!E.bang) { if (E.t2 > E.fuse + .5) E.bang = true; else return; }
    if (E.t2 < E.fuse + .9 && d.hit.doors.some(q => q.ent && !q.ent.bang)) return; // nobody goes until the last one has gone off
    // front man on each side, turn about, the breacher's side first
    const n = this.norm(d, who[0]), lat = u => (u.x - d.x) * n.tx + (u.y - d.y) * n.ty, ks = Math.sign(lat(who.includes(E.kicker) ? E.kicker : who[0])) || 1, S = [ks, -ks].map(q => who.filter(u => (Math.sign(lat(u)) || 1) == q).sort((a, b) => Math.abs(lat(a)) - Math.abs(lat(b)))), out = []; while (S[0].length || S[1].length) for (const q of S) if (q.length) out.push(q.shift()); const sh = out.findIndex(u => u.id == 'pip'); if (sh > 0 && sh < 3) out.unshift(...out.splice(sh, 1));
    d.ent = null; d.q = out; for (const u of out) { u.slot = { ...u.en.p, lat: lat(u) }; u.en = null; } this.flow(d, .04, 1);
  }
  // ---- doors: where to stand, how to go through
  norm(d, u) { return d.horiz ? { nx: 0, ny: Math.sign(u.y - d.y) || 1, tx: 1, ty: 0 } : { nx: Math.sign(u.x - d.x) || 1, ny: 0, tx: 0, ty: 1 }; }
  spot(d, n, lat, out) { return { x: d.x + n.tx * lat + n.nx * out, y: d.y + n.ty * lat + n.ny * out }; }
  slotFor(d, u) {
    const n = this.norm(d, u), used = d.q.filter(o => o != u && o.slot).map(o => o.slot), front = this.spot(d, n, 0, 1);
    const opts = [[.86, .86], [-.86, .86], [1.58, .9], [-1.58, .9], [2.3, .95], [-2.3, .95], [0, 1.5], [0, 2.2], [.8, 1.7], [-.8, 1.7]]; if (((u.x - d.x) * n.tx + (u.y - d.y) * n.ty) < 0) for (let i = 0; i < 6; i += 2) [opts[i], opts[i + 1]] = [opts[i + 1], opts[i]];
    for (const [lat, out] of opts) { const p = { ...this.spot(d, n, lat, out), lat }; if (!this.free(p.x, p.y, .28, 'x') || !this.walkable(front, p, 'x', .2) || used.some(o => hyp(o, p) < .6)) continue; return p; }
    return { ...this.spot(d, n, 0, 1 + .6 * used.length), lat: 0 };
  }
  room(d, n) { // floor tiles behind the door, not passing other doors
    const s0 = this.spot(d, n, 0, -1), key = (x, y) => x + ',' + y, st = [[Math.floor(s0.x), Math.floor(s0.y)]], seen = new Set([key(...st[0])]), out = []; if (this.tile(s0.x, s0.y) != '.') return out;
    while (st.length && out.length < 130) { const [x, y] = st.shift(); out.push({ x: x + .5, y: y + .5 }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + a, y + b); if (seen.has(k) || this.tile(x + a + .5, y + b + .5) != '.' || Math.hypot(x + a + .5 - d.x, y + b + .5 - d.y) > 7.5) continue; seen.add(k); st.push([x + a, y + b]); } }
    return out;
  }
  sweepIn(u, d, delay) { // give this man the next corner of the room behind the door
    const n = this.norm(d, u), R = this.room(d, n); if (R.length < 4) return false; const lat = t => (t.x - d.x) * n.tx + (t.y - d.y) * n.ty, dep = t => -((t.x - d.x) * n.nx + (t.y - d.y) * n.ny), front = this.spot(d, n, 0, .85), past = this.spot(d, n, 0, -.9);
    const w = d.sw && this.t - d.sw.t < 6 ? d.sw : d.sw = { taken: d.hit ? d.hit.taken : [], left: 0, right: 0, team: d.hit ? d.hit.team : { d, n: 0, done: 0 } }; const mates = d.hit ? d.hit.doors.filter(q => q != d) : []; w.t = this.t; let side = u.slot && u.slot.lat ? -Math.sign(u.slot.lat) : w.left <= w.right ? -1 : 1; if ((side < 0 ? w.left : w.right) > (side < 0 ? w.right : w.left)) side = -side; const nth = side < 0 ? w.left++ : w.right++; let best = null, bs = -1e9;
    for (const t of R) { const l = lat(t) * side, e = dep(t); if (w.taken.some(o => hyp(o, t) < 1.4) || !this.free(t.x, t.y, .3, 'x')) continue; const sc = nth == 0 ? Math.min(l, 5) - Math.max(0, e - 1.2) * 1.1 : Math.min(l, 4) * .7 + Math.min(e, 4.5) * .8 - Math.max(0, e - 4.5) * 2 - (l < 0 ? 2 : 0) - mates.reduce((a, o) => a + Math.max(0, hyp(t, d) - hyp(t, o) + .3) * 1.6, 0); if (sc > bs) { bs = sc; best = t; } }
    if (!best) return false; w.taken.push(best); let cx = 0, cy = 0; for (const t of R) { cx += t.x; cy += t.y; } u.path = [front, { x: d.x, y: d.y }, past, ...(this.route(past, best, 'x') || [])]; u.sweeping = { side, cx: cx / R.length, cy: cy / R.length, team: w.team, corner: best }; w.team.n++; u.act = delay; u.entry = 1.6 + delay; u.slot = null; return true;
  }
  flow(d, wait = 0, rush = 0) { // the door is open: everyone stacked on it acts
    const who = d.q.filter(u => !u.down && !u.out); d.q = []; if (!who.length) return; const n = this.norm(d, who[0]), R = this.room(d, n), inR = p => R.some(t => Math.abs(t.x - p.x) < .55 && Math.abs(t.y - p.y) < .55), front = this.spot(d, n, 0, .85), past = this.spot(d, n, 0, -.9); d.sw = null;
    for (const u of who) { u.at = null; u.set = false; u.sp = null; u.from = d; u.held = false; const st = u.steps[0]; if (st && st.t == 'stack' && st.d == d) { this.next(u); if (d.go && u.steps[0] && u.steps[0].t == 'wait') this.next(u); u.held = true; } }
    if (who.some(u => u.held && u.steps[0] && (['stun', 'frag'].includes(u.steps[0].t) || u.steps[0].t == 'sig' && u.id == 'wick'))) wait += 1.05; let k = 0;
    for (const u of who) {
      const dl = wait + k * (rush ? .09 : .2); u.rush = rush ? 1 : 0;
      if (u.held) { u.path = []; if (u.steps[0] && u.steps[0].t == 'sweep' && u.steps[0].d == d) { u.steps[0].on = 1; if (this.sweepIn(u, d, dl)) k++; else this.next(u); } else { u.act = u.steps[0] && u.steps[0].t == 'move' ? dl : .1; u.face = Math.atan2(d.y - u.y, d.x - u.x); if (u.steps[0] && u.steps[0].t == 'move') k++; } continue; }
      const end = u.path[u.path.length - 1]; if ((d.sweep ?? u.auto) && end && inR(end) && this.sweepIn(u, d, dl)) { u.dest = { x: end.x, y: end.y }; k++; continue; }
      u.act = dl; u.entry = 1.6 + dl; u.path = [front, { x: d.x, y: d.y }, past, ...this.afterDoor(u, d)]; u.slot = null; k++;
    }
  }
  afterDoor(u, d) { let p = { x: u.x, y: u.y }, hit = -1; u.path.forEach((n, i) => { if (this.jump(p, n)) { p = n; return; } const c = Math.max(1, Math.ceil(hyp(p, n) / .15)); for (let j = 0; j <= c; j++) if (this.door(p.x + (n.x - p.x) * j / c, p.y + (n.y - p.y) * j / c) == d) hit = i; p = n; }); const rest = hit < 0 ? u.path : u.path.slice(hit); return rest.filter(q => this.door(q.x, q.y) != d); }
  lobFrom(u, ox, oy, x, y, kind) { const a = Math.atan2(y - oy, x - ox), d = Math.max(.2, Math.min(Math.hypot(x - ox, y - oy), 6.5, this.cast(ox, oy, a, 8) - .35)); u.arm = .4; this.nades.push({ x: ox, y: oy, sx: ox, sy: oy, ex: ox + Math.cos(a) * d, ey: oy + Math.sin(a) * d, t: -.12, T: .28 + d * .06, kind, bounce: 1 }); this.emit('throw', { x: ox, y: oy }); }
  upStairs(u, x, y) { // can he pitch it up (or down) a stairwell he is standing next to?
    if (this.same(u, { x, y })) return null; for (const q of this.stairs) if (this.same(q, u)) { const o = this.links[Math.floor(q.x) + ',' + Math.floor(q.y)]; if (this.same(o, { x, y })) return { near: q, far: o }; } return null; }
  lob(u, x, y, kind) { const us = this.upStairs(u, x, y); if (us) { if (hyp(u, us.near) < 2.6 && this.los(u, us.near)) { this.lobFrom(u, us.far.x, us.far.y, x, y, kind); this.emit('upthrow', { x: us.near.x, y: us.near.y }); } return; } const a = Math.atan2(y - u.y, x - u.x), d = Math.min(Math.hypot(x - u.x, y - u.y), 7.5, this.cast(u.x, u.y, a, 9) - .35); const T = .25 + d * .07; u.arm = .4; this.nades.push({ x: u.x, y: u.y, sx: u.x, sy: u.y, ex: u.x + Math.cos(a) * d, ey: u.y + Math.sin(a) * d, t: 0, T, kind }); u.a = a; this.emit('throw', { x: u.x, y: u.y }); }
  reach(u, x, y) { const q = this.upStairs(u, x, y); return this.same(u, { x, y }) || !!q && hyp(u, q.near) < 2.6 && this.los(u, q.near); }
  throwStun(u, x, y) { if (this.supply.stun < 1 || u.down || !this.reach(u, x, y)) return false; this.supply.stun--; this.lob(u, x, y, 'stun'); return true; }
  throwFrag(u, x, y) { if (this.supply.frag < 1 || u.down || !this.reach(u, x, y)) return false; this.supply.frag--; this.lob(u, x, y, 'frag'); return true; }
  use(u, x, y) { if (['wick', 'pip', 'quill'].includes(u.id) && !this.same(u, { x, y }) && !(u.id == 'wick' && this.reach(u, x, y))) return false;
    if (u.sig < 1 || u.down || u.out) return false; u.sig--; u.arm = .3;
    if (u.id == 'rook') { this.steady = this.up.has('rooksteady') ? 8 : 5; this.emit('steady', { x: u.x, y: u.y }); }
    if (u.id == 'wick') this.lob(u, x, y, 'frag');
    if (u.id == 'pip') { const a = Math.atan2(y - u.y, x - u.x), d = Math.min(Math.hypot(x - u.x, y - u.y), 5, this.cast(u.x, u.y, a, 6) - .3); this.walls.push({ x: u.x + Math.cos(a) * d, y: u.y + Math.sin(a) * d, a, hp: 420, max: 420, t: 18, hit: 0 }); u.a = a; this.emit('wall', { x: u.x + Math.cos(a) * d, y: u.y + Math.sin(a) * d }); }
    if (u.id == 'moth') { this.pulse = 7; this.pulseAt = { x: u.x, y: u.y }; for (const f of this.foes) if (this.same(f, u) && hyp(f, u) < 7.5) f.mark = 7; for (const f of this.foes) if (this.same(f, u) && hyp(f, u) < 7.5 && (f.k.turret || f.c == 'h')) f.off = f.k.turret ? 9 : 3; this.emit('pulse', { x: u.x, y: u.y }); }
    if (u.id == 'quill') { const a = Math.atan2(y - u.y, x - u.x); u.a = a; u.last = this.t; const c = Math.cos(a), s = Math.sin(a); for (const f of this.foes) { const dx = f.x - u.x, dy = f.y - u.y, al = dx * c + dy * s, pe = Math.abs(-dx * s + dy * c); if (al > 0 && al < 20 && pe < f.r + .2) this.hurt(f, 150, u, true); } for (const b of this.barrels) { const dx = b.x - u.x, dy = b.y - u.y; if (dx * c + dy * s > 0 && Math.abs(-dx * s + dy * c) < .5) b.hp = 0; } this.emit('beam', { x: u.x, y: u.y, a }); this.noise(u.x, u.y, 7); }
    return true;
  }
  // -------- world effects
  noise(x, y, r) { const nf = this.floorOf(y), y1 = y - this.floors[nf].y0; for (const f of this.foes) { if (f.hid) continue; let d = Math.hypot(f.x - x, f.y - y); const ff = this.floors.length > 1 ? this.floorOf(f.y) : nf; if (ff != nf) { if (Math.abs(ff - nf) > 1) continue; d = Math.hypot(f.x - x, f.y - this.floors[ff].y0 - y1) * 1.7; } if (d > r || f.tgt) continue; if (!f.alert) { f.think = .6 + this.rand() * 1.2; this.emit('alert', { f }); } f.alert = Math.max(f.alert, .5); f.heard = ff == nf ? { x, y } : this.nearStair(f) || { x: f.x, y: f.y }; this.takeCover(f); } }
  nearStair(p) { return this.stairs.filter(q => this.same(q, p)).sort((a, b) => hyp(a, p) - hyp(b, p))[0]; }
  takeCover(f) { // a startled machine without orders moves in behind something
    if (f.covered || f.hunter || !f.k.speed || f.path.length || !'caks'.includes(f.c) || !f.heard) return; f.covered = 1; let best = null, bs = 1e9; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = Math.floor(f.x) + dx + .5, y = Math.floor(f.y) + dy + .5; if (this.tile(x, y) != '.' || this.link(x, y)) continue; const a = Math.atan2(f.heard.y - y, f.heard.x - x), cx = x + Math.round(Math.cos(a)), cy = y + Math.round(Math.sin(a)); if (!'CS'.includes(this.tile(cx, cy))) continue; const q = Math.hypot(dx, dy) - (this.tile(cx, cy) == 'S' ? 2 : 0); if (q < bs) { bs = q; best = { x, y }; } }
    if (best && bs > .6) { const r = this.route(f, best, 'x'); if (r && r.length < 6) f.path = r; } }
  boom(x, y, r, dmg, stun, by) {
    const at = { x, y, blast: 1 };
    for (const f of [...this.foes]) { const d = hyp(f, at) - f.r * .5; if (d < r && this.los(at, f)) { if (stun) this.stunFoe(f, stun); if (dmg) this.hurt(f, dmg * (1 - .5 * d / r), by, true); } }
    if (dmg) for (const u of this.squad) if (!u.out && hyp(u, at) < r * .8 && this.los(at, u)) this.hit(u, dmg * .45, at);
    if (dmg > 25 && !this.theirs) for (const h of this.hosts) if (h.hp > 0 && hyp(h, at) < r && this.los(at, h)) { h.hp = 0; this.emit('hostdead', { h }); this.fail('blast'); }
    if (dmg) for (const b of this.barrels) if (hyp(b, at) < r) b.hp = 0;
    if (dmg > 60) this.crush(x, y, r * .75);
  }
  crush(x, y, r) { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if ((this.g[j] || [])[i] == 'S' && Math.hypot(i + .5 - x, j + .5 - y) < r + .3) { this.g[j][i] = '.'; this.emit('crush', { x: i + .5, y: j + .5 }); } }
  stunFoe(f, s) { if (f.hid) this.spring(f, false); if (f.k.boss) { if (this.t < (f.immune || 0)) return; s *= .7; f.immune = this.t + s + 5; } f.stun = Math.max(f.stun, s); f.chg = 0; f.burst = 0; f.aware = 0; }
  hurt(f, d, by, pierce) {
    if (f.hp <= 0) return;
    if ((f.c == 'A' || f.c == 'O') && f.shut) { this.emit('ping', { x: f.x, y: f.y }); return; }
    f.hp -= d; f.hurt = .12; if (f.hid) this.spring(f, false); if (!f.alert) f.alert = 1; if (by && !f.tgt) f.heard = { x: by.x, y: by.y }; if (this.dark > 0 && f.k.speed && !f.k.boss) f.hunter = true;
    if (f.hp <= 0) { this.foes.splice(this.foes.indexOf(f), 1); this.kills++; this.emit('kill', { quiet: f.silent, f, x: f.x, y: f.y, a: f.a, c: f.c, by: by && by.id }); if (by && by.k && by.k.stim) by.stim = by.k.stim; if (by && by.t) { by.kills = (by.kills || 0) + 1; if (by.t.has('momentum')) by.stim = Math.max(by.stim || 0, 3); if (by.t.has('chain')) { if (by.id == 'quill') by.cool = 0; by.mag = Math.min(by.k.mag, by.mag + (by.id == 'quill' ? 1 : 10)); } } if (this.pk.leech && by && by.id && !by.down) by.hp = Math.min(by.max, by.hp + 6 * this.pk.leech); if (this.pk.pop && !f.k.boss) { this.emit('explode', { x: f.x, y: f.y, r: 1.2, small: 1 }); for (const o of [...this.foes]) if (hyp(o, f) < 1.5 + .4 * this.pk.pop && this.los(f, o)) this.hurt(o, 30 * this.pk.pop, null, true); } if (f.k.fuse && !f.silent) { this.emit('explode', { x: f.x, y: f.y, r: 1.9 }); this.noise(f.x, f.y, 7); this.theirs = true; this.boom(f.x, f.y, 2.1, 100, .6); this.theirs = false; } if (f.k.split) { for (const s of [-1, 1]) { const n = this.addFoe(f.k.split, f.x, f.y, false, true); n.on = true; n.alert = 1; n.stamp = 4 + this.rand() * 5; n.stun = .6; this.slide(n, s * .5, 0); } this.emit('split', { x: f.x, y: f.y }); } else if (f.k.boss && !this.foes.some(o => o.k.boss)) for (const o of [...this.foes]) this.hurt(o, 9999); }
  }
  hit(u, d, from) {
    if (u.down || u.out) return; d *= this.diff.dmg; if (u.t) { const T = u.t; if (T.has('thick') && from && (from.blast || typeof from.k == 'string')) d *= .5; if (T.has('grit') && u.hp < u.max * .5) d *= .66; if (u.id != 'pip' && this.squad.some(o => o.t.has('guard') && !o.down && !o.out && hyp(o, u) < 2)) d *= .8; } if (u.k && u.k.blast && from && (from.blast || typeof from.k == 'string')) d *= u.k.blast; if (u.id == 'pip' && from && Math.abs(angDiff(u.a, Math.atan2(from.y - u.y, from.x - u.x))) < 1) d *= u.t && u.t.has('wide') ? .38 : .55; u.last = this.t; const s = Math.min(u.sh || 0, d); if (u.sh) u.sh -= s; u.hp -= d - s; u.flash = .15; if (from && !u.tgt && u.id) u.face = Math.atan2(from.y - u.y, from.x - u.x);
    this.emit('hit', { u, x: u.x, y: u.y });
    if (u.hp <= 0) { if (u == this.vip) { this.fail('vip'); return; } if (u.t && u.t.has('last') && !u.lastUsed) { u.lastUsed = true; u.hp = u.max * .3; u.sh = u.shMax * .5; this.emit('nottoday', { u }); return; } u.hp = 0; u.falls = (u.falls || 0) + 1; if (u.falls > 2) { u.out = true; this.leaveDoor(u); u.steps = []; u.path = []; u.tgt = null; this.downs++; this.emit('out', { u }); return; } u.down = true; u.bleed = 30; u.rev = 0; this.order2(u); this.downs++; this.emit('down', { u }); }
  }
  order2(u) { this.leaveDoor(u); u.steps = []; u.waiting = false; u.sweeping = null; u.path = []; u.tgt = null; u.watch = null; }
  fail(why) { if (!this.over) { this.over = { win: false, why }; this.emit('over', {}); } }
  openDoor(d, how, u) {
    d.open = true; d.how = how; d.t = 0; if (this.pk.slow && how != 'quiet') this.beat = 1.6 * this.pk.slow; const c = { x: d.x, y: d.y }; let dx = 0, dy = 0; if (u) { if (d.horiz) dy = Math.sign(d.y - u.y); else dx = Math.sign(d.x - u.x); } d.dx = dx; d.dy = dy;
    this.emit('door', { d, how, dx, dy });
    if (how == 'kick') { this.noise(c.x, c.y, 5); for (const f of this.foes) if (hyp(f, c) < (u && u.t && u.t.has('boots') ? 2.3 : 1.9)) this.stunFoe(f, u && u.t && u.t.has('boots') ? 1.9 : 1); }
    if (how == 'blast') { this.noise(c.x, c.y, 10); const p = { x: c.x + dx, y: c.y + dy }; for (const f of [...this.foes]) { const e = hyp(f, p); if (e < 4 && this.los(p, f)) { this.stunFoe(f, 3); if (e < 2) this.hurt(f, 70, u, true); } } for (const b of this.barrels) if (hyp(b, p) < 1.6) b.hp = 0; this.crush(p.x, p.y, 1.4); for (const o of this.squad) if (!o.down && !o.out && hyp(o, c) < 1.15 && Math.abs(d.horiz ? o.x - c.x : o.y - c.y) < .5) this.hit(o, 30, c); }
    const L = u && this.loaded(d); if (L) this.enter(d, u, L); else this.flow(d);
  }
  slide(u, dx, dy) { const r = Math.min(u.r * .8, .29); if (this.free(u.x + dx, u.y, r, 'x')) u.x += dx; if (this.free(u.x, u.y + dy, r, 'x')) u.y += dy; }
  turn(u, a, dt, k) { const d = angDiff(u.a, a), m = (k || u.k.turn) * dt; u.a += clamp(d, -m, m); return Math.abs(d); }
  // ---- night jobs. Everybody carries a white light, which shows them the room and shows them to the room.
  // With nods on every brother the squad can go dark: lights off, tubes down, and the machines only have what their own flashlights touch.
  canNod() { const L = this.up4(); return this.nite && L.length > 0 && L.every(u => u.k.nod); }
  goDark(on) { if (on && !this.canNod()) return false; this.nod = !!on; this.emit('nod', { on: this.nod }); return true; }
  lamp(f) { return this.nite && !f.hid && f.hp > 0 && !(f.off > 0) && !(f.stun > 0) && !(f.flee > 0) && 'cspwakqozm'.includes(f.c) && !(f.covered && !f.path.length && !f.tgt); }
  eyes(u) { if (!this.nite) return { half: u.k.fov, range: this.sight }; return this.nod ? { half: u.k.fov * (u.k.nod > 1 ? 1.05 : .82), range: 12 } : { half: Math.min(u.k.fov, .62), range: 9 }; }
  sees(u, e, half, range = 16, near = 1.7) { const d = hyp(u, e);
    if (this.nite && d > .01) { if (u.id) { const q = this.eyes(u); if (e.c && this.lamp(e) && d > q.range) q.range = 16; half *= q.half / u.k.fov; range = Math.min(range, q.range); }
      else if (u.c && !u.k.boss && this.nod && !(e.muzzle > 0) && !(e.glow > 0)) { if (this.lamp(u)) { half = Math.min(half, .4); range = Math.min(range, 6.8); near = Math.min(near, 1.15); } else { range = Math.min(range, u.k.turret ? 5 : 2.3); near = Math.min(near, 1.1); } } } if (this.dark > 0 && u.c && !u.id) range = Math.min(range, u.k.boss ? 2.2 : u.alert >= 1 ? 4.6 : 3.4); if (this.smokes.length && d > 1.25 && !(u.id && u.k.sense && d < u.k.sense) && this.smoky(u, e)) return false; if (d > range || d > this.sight) return false; if (d > near && Math.abs(angDiff(u.a, Math.atan2(e.y - u.y, e.x - u.x))) > half) return false; return this.los(u, e); }
  follow(u, sp, dt) { // walk along u.path
    if (!u.path.length) return 0; let left = sp * dt, mv = 0; const n = u.path[0], d = hyp(u, n);
    if (d > 1.5 && this.stairs.length && this.jump(u, n)) { u.climb = (u.climb || 0) + dt; if (u.climb < .34) { u.walk += sp * dt; return sp * dt; } u.climb = 0; u.x = n.x; u.y = n.y; u.path.shift(); u.arrive = .4; const m = u.path[0]; if (m) u.a = Math.atan2(m.y - u.y, m.x - u.x); this.emit('stairs', { u, foe: !u.id && !!u.c }); return 0; }
    if (this.stairs.length && !this.same(u, n)) { const end = u.path[u.path.length - 1]; u.path = this.route(u, end, u.c ? 'f' : u.id ? 's' : 'x') || []; u.climb = 0; return 0; }
    if (d < .08) { u.path.shift(); u.stuck = 0; return this.follow(u, sp, dt); }
    const s = Math.min(left, d), ox = u.x, oy = u.y; this.slide(u, (n.x - u.x) / d * s, (n.y - u.y) / d * s); mv = Math.hypot(u.x - ox, u.y - oy); u.walk += mv;
    if (mv < s * .3) { u.stuck = (u.stuck || 0) + dt; if (u.stuck > .5) { const end = u.path[u.path.length - 1]; u.path = this.route(u, end, u.k && u.c ? 'f' : 's') || []; u.stuck = 0; } } else u.stuck = 0;
    if (d < .35 && u.path.length == 1 && u.crowd) { u.path = []; }
    return mv;
  }
  aheadDoor(u, len) { let p = { x: u.x, y: u.y }, acc = 0; for (const n of u.path) { if (this.jump(p, n)) { acc += 1; p = n; continue; } const d = hyp(p, n), c = Math.ceil(d / .15); for (let i = 1; i <= c; i++) { const t = i / c; if (acc + d * t > len) return null; const x = p.x + (n.x - p.x) * t, y = p.y + (n.y - p.y) * t, k = this.door(x, y); if (k && (!k.open || k.ent)) return k; } acc += d; p = n; } return null; }
  fire(u, tx, ty, foe) {
    const k = u.k, a0 = Math.atan2(ty - u.y, tx - u.x), sp = k.spread * (!foe && u.t && u.t.has('anchor') && !u.moving ? .5 : 1) * (u.moving ? k.brace || 1.6 : 1) * (foe && u.pin > .5 ? 2.6 : 1), n = k.pellets || 1;
    let dm = k.dmg; if (!foe && u.t) { const T = u.t; if (T.has('still') && !u.moving) dm *= 1.25; if (T.has('cold') && u.mag == k.mag) dm *= 2; if (T.has('close') && hyp(u, { x: tx, y: ty }) < 3) dm *= 1.33; }
    for (let i = 0; i < n; i++) { const a = a0 + (this.rand() + this.rand() - 1) * sp * 1.6; this.bolts.push({ x: u.x + Math.cos(a0) * (u.r + .2), y: u.y + Math.sin(a0) * (u.r + .2), dx: Math.cos(a), dy: Math.sin(a), d: 0, dmg: dm, foe, by: u, sup: !foe && (u.sup > 0 || u.t && u.t.has('pin')), big: k.dmg > 50, max: k.flame ? k.range * (.75 + this.rand() * .35) : k.range + (k.beam ? .5 : 5), v: k.slow || 23, tgt: k.home ? u.tgt : null, hit: k.pen ? [] : null, n: k.pen || 0 }); }
    u.muzzle = .06; if (this.nite && u.id && (k.noise ?? 6.5) > 3.2) u.glow = .7; this.shots++; this.emit('shot', { x: u.x, y: u.y, id: u.id || u.c, foe, u, snd: k.snd }); if (!foe) this.noise(u.x, u.y, k.noise ?? 6.5); this.heat = 1;
  }
  gun(u, dt, t, foe) { // shared trigger logic; caller has already turned the unit
    const k = u.k; u.cool -= dt; const a = Math.atan2(t.y - u.y, t.x - u.x), off = Math.abs(angDiff(u.a, a));
    if (k.charge && !u.burst) { if (u.cool <= 0 && off < .25) { u.chg += dt; if (u.chg >= k.charge) { u.burst = k.burst; u.chg = 0; u.cool = 0; } } else u.chg = Math.max(0, u.chg - dt); if (!u.burst) return; }
    if (u.cool > 0 || off > .22 || hyp(u, t) > k.range + .5) return;
    if (!u.burst) u.burst = k.burst; this.fire(u, t.x, t.y, foe); u.burst--; u.cool = u.burst ? k.gap : k.rest * (.85 + this.rand() * .3);
  }
  smoky(a, b) { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1e-6; for (const s of this.smokes) { const t = clamp(((s.x - a.x) * dx + (s.y - a.y) * dy) / L, 0, 1); if (Math.hypot(a.x + dx * t - s.x, a.y + dy * t - s.y) < s.r * .8) return true; } return false; }
  throwSmoke(u, x, y) { if (this.supply.smoke < 1 || u.down || !this.reach(u, x, y)) return false; this.supply.smoke--; this.lob(u, x, y, 'smoke'); return true; }
  // -------- tick
  step(dt) {
    if (this.over) return; this.stepping = true; this.t += dt; const fdt = this.steady > 0 ? dt * .3 : this.beat > 0 ? dt * .45 : dt; this.beat = Math.max(0, this.beat - dt); this.steady = Math.max(0, this.steady - dt); this.pulse = Math.max(0, this.pulse - dt); this.heat = Math.max(0, this.heat - dt * .15);
    for (const u of this.squad) this.stepTroop(u, dt);
    for (const f of [...this.foes]) if (f.hp > 0) this.stepFoe(f, fdt);
    if (this.vip) this.stepVip(this.vip, dt);
    this.stepDoors(dt); this.stepBolts(dt, fdt); this.stepNades(dt); for (let i = this.smokes.length; i--;) { const s = this.smokes[i]; s.t += dt; s.r = s.t < .8 ? .4 + 1.6 * s.t / .8 : s.t > 9 ? 2 * Math.max(0, 1 - (s.t - 9) / 1.5) : 2; if (s.t > 10.5) this.smokes.splice(i, 1); } this.stepZones(fdt); for (let i = this.walls.length; i--;) { const w = this.walls[i]; w.t -= dt; w.hit = Math.max(0, w.hit - dt); if (w.t <= 0 || w.hp <= 0) { this.walls.splice(i, 1); this.emit('glass', { x: w.x, y: w.y }); } } if (this.def.horde) this.stepHorde(dt); for (const f of this.foes) if (f.mark > 0) f.mark -= dt; this.separate(dt); this.stepTerms(dt); this.stepPanels(dt); this.stepGoals(dt);
    for (let i = this.barrels.length; i--;) { const b = this.barrels[i]; if (b && b.hp <= 0) { this.barrels.splice(i, 1); this.g[Math.floor(b.y)][Math.floor(b.x)] = '.'; this.emit('explode', { x: b.x, y: b.y, r: 2.2 }); this.noise(b.x, b.y, 9); this.boom(b.x, b.y, 2.3, 95, 1); i = this.barrels.length; } }
    for (const f of this.foes) { const s = f.hid ? 0 : this.squad.some(u => !u.down && !u.out && this.sees(u, f, u.k.fov)); if (s) { if (!f.seen && !f.met) { f.met = true; this.emit('spot', { f }); } f.seen = .25; f.ghost = { x: f.x, y: f.y }; } else f.seen = Math.max(0, f.seen - dt); }
    for (const u of this.squad) if (!u.down && !u.out) for (const q of this.stairs) if (hyp(u, q) < 1.7) { const o = this.links[Math.floor(q.x) + ',' + Math.floor(q.y)]; for (const f of this.foes) if (!f.hid && hyp(f, o) < 5 && this.los(o, f)) f.mark = Math.max(f.mark || 0, .3); }
    for (let i = this.queue.length; i--;) if ((this.queue[i].t -= dt) <= 0) { const q = this.queue.splice(i, 1)[0], p = this.rein.length ? this.rein[Math.floor(this.rand() * this.rein.length)] : null; if (p) { const f = this.addFoe(q.c, p.x + this.rand() * .2, p.y + this.rand() * .2, false, true); this.emit('drop', { x: f.x, y: f.y }); } }
    this.tick++; this.stepping = false;
  }
  wave(str) { [...str].forEach((c, i) => this.queue.push({ c, t: .8 + i * .55 })); if (str) this.emit('wave', {}); }
  stepTroop(u, dt) { if (u.glow > 0) u.glow -= dt;
    u.muzzle = Math.max(0, (u.muzzle || 0) - dt); u.flash = Math.max(0, u.flash - dt); u.kick = Math.max(0, u.kick - dt); u.moving = false; if (u.out) return;
    if (u.k.sense) for (const f of this.foes) if (!u.down && this.same(f, u) && hyp(f, u) < u.k.sense) f.mark = Math.max(f.mark || 0, .3); u.stim = Math.max(0, (u.stim || 0) - dt);
    if (u.down) { u.bleed -= dt; if (u.k.medkit && !u.usedMed) { u.rev += dt * 1.6; if (u.rev > 1.95) u.usedMed = true; } const h = this.up4().find(o => hyp(o, u) < 1.15); if (h) { u.rev += dt * (h.id == 'moth' ? 1.8 : 1) * (this.up.has('mothmed') ? 1.6 : 1); if (u.rev > 2) { u.down = false; u.hp = u.max * (this.up.has('mothmed') ? .8 : .5); u.sh = u.shMax; if (h.t.has('medic')) { u.hp = Math.min(u.max, u.hp + 30); u.sh = u.shMax * 1.4; } this.emit('revive', { u, by: h }); } } else u.rev = Math.max(0, u.rev - dt); if (u.bleed <= 0) { u.out = true; this.emit('out', { u }); } return; }
    if (this.t - u.last > 4.5 * (u.k.regen || 1) * .7 ** (this.pk.regen || 0) * (this.squad.some(o => o.t.has('rally') && !o.down && !o.out && hyp(o, u) < 3) ? .5 : 1) && u.sh < u.shMax) u.sh = Math.min(u.shMax, u.sh + 22 * dt);
    if (u.t.has('bash') && (u.bashT = (u.bashT || 0) - dt) <= 0) { const f = this.foes.find(f => !f.hid && !f.k.boss && f.c != 'w' && f.stun <= 0 && hyp(f, u) < 1.25 && this.los(u, f)); if (f) { u.bashT = 5; this.stunFoe(f, 1.6); this.hurt(f, 25, u, true); this.emit('bash', { u, f }); } }
    u.act = Math.max(0, u.act - dt); u.entry = Math.max(0, (u.entry || 0) - dt); u.arm = Math.max(0, u.arm - dt); u.tap = Math.max(0, u.tap - dt); u.td = Math.max(0, u.td - dt); let kneel = 0;
    let best = null, bs = 1e9; for (const f of this.foes) { if (f.hid || !this.sees(u, f, u.k.fov, u.k.range + .3)) continue; let s = hyp(u, f) + (f == u.tgt ? -1.5 : 0) + Math.abs(angDiff(u.a, Math.atan2(f.y - u.y, f.x - u.x))) * 1.2; if (f.k.shield && this.guards(f, u)) s += 5; if ((f.c == 'A' || f.c == 'O') && f.shut) s += 30; if (f.k.mend || f.lit != null) s -= 1.5; for (const o of this.squad) if (o != u && !o.down && !o.out) { const fx = f.x - u.x, fy = f.y - u.y, L2 = fx * fx + fy * fy, k = ((o.x - u.x) * fx + (o.y - u.y) * fy) / L2; if (k > .12 && k < .95 && Math.abs((o.x - u.x) * fy - (o.y - u.y) * fx) < .42 * Math.sqrt(L2)) { s += 1.7; break; } } if (!this.hold) for (const o of this.squad) if (o != u && o.tgt == f && f.hp < 90) s += 1.2; if (s < bs) { bs = s; best = f; } }
    const cold = this.hold && best && best.alert < 1;
    if (this.hold && u.td <= 0) for (const f of this.foes) if (!f.hid && hyp(u, f) < 1.15 && (f.alert < 1 || f.stun > 0) && (!f.k.turret || f.k.cam) && !f.k.boss && f.c != 'w' && this.los(u, f)) { u.td = .45; u.a = Math.atan2(f.y - u.y, f.x - u.x); f.silent = true; this.emit('takedown', { u, x: f.x, y: f.y }); this.hurt(f, 9999, u, true); if (f == best) best = null; break; }
    if (best != u.tgt) { if (best && !u.tgt && !cold && this.t - (u.last2 ?? -9) > 4) this.emit('contact', { u }); u.tgt = best; u.aware = best ? u.aware * .4 : 0; u.burst = 0; }
    let want = null; if (best) { u.face = null; want = Math.atan2(best.y - u.y, best.x - u.x); u.aware += dt; if (!cold) u.last2 = this.t; }
    this.runSteps(u, dt);
    // stacking up on a shut door
    let d = u.path.length && !u.en ? this.aheadDoor(u, 1.7) : null; if (!d && u.path.length && !u.en) for (const q of this.doors) if (!q.open && q.q.length && !q.q.includes(u) && this.aheadDoor(u, 1.9 + .45 * q.q.length) == q) d = q;
    if (u.at && !u.at.open && u.at.q.includes(u)) d = u.at; if (d && !d.open && !d.q.includes(u)) { this.leaveDoor(u); d.q.push(u); u.at = d; u.slot = this.slotFor(d, u); u.set = false; this.emit('stack', { d, u }); }
    if (d && d.open) { if (!d.q.includes(u) && !u.en) { this.leaveDoor(u); d.q.push(u); u.en = { d, role: 'wait' }; u.en.p = this.offX(d, u); } d = null; } if (u.en && !u.en.d.ent) u.en = null; if (u.at && u.at.open) u.at = null;
    if (u.at) {
      const D = u.at, lead = D.q[0] == u, going = D.go || !D.hold; let p = u.slot; const n = this.norm(D, u), acting = lead && D.prog > 0; if (acting && (D.mode != 'blast' || D.prog < .42)) p = this.spot(D, n, 0, D.mode == 'kick' ? .84 : .82);
      const e = hyp(u, p); if (e > .06) { if (e > 1.2 && !this.walkable(u, p, 'x', .2)) { u.sp = u.sp && u.sp.length ? u.sp : this.route(u, p, 'x') || [p]; const keep = u.path; u.path = u.sp; this.follow(u, u.k.speed, dt); u.sp = u.path; u.path = keep; } else { u.sp = null; const st = Math.min(e, (acting || D.prog > 0 ? 4.6 : u.k.speed) * dt); const ox = u.x, oy = u.y; this.slide(u, (p.x - u.x) / e * st, (p.y - u.y) / e * st); u.walk += Math.hypot(u.x - ox, u.y - oy); u.jam = Math.hypot(u.x - ox, u.y - oy) < st * .3 ? (u.jam || 0) + dt : 0; if (u.jam > .5) u.set = true; } u.moving = e > .15; }
      if (!u.set && e < .2) { u.set = true; u.tap = .5; this.emit('set', { u, d: D }); }
      if (want == null) { const back = D.q.length > 1 && D.q[D.q.length - 1] == u && D.q.length > 2; want = D.mode == 'blast' && D.prog > .42 ? Math.atan2(u.y - D.y, u.x - D.x) : back && !going ? Math.atan2(n.ny, n.nx) + Math.sin(this.t * .9) * .6 : u.watch ? Math.atan2(u.watch.y - u.y, u.watch.x - u.x) : Math.atan2(D.y - n.ny * .4 - u.y, D.x - n.nx * .4 - u.x); }
      if (D.prog > 0 && (D.mode == 'blast' || acting && D.mode != 'kick')) kneel = 1;
    } else if (u.en) { // off the doorway and waiting for the bang
      const D = u.en.d, p = u.en.p, e = hyp(u, p), n = this.norm(D, u); if (e > .05) { const st = Math.min(e, 4.4 * dt), ox = u.x, oy = u.y; this.slide(u, (p.x - u.x) / e * st, (p.y - u.y) / e * st); u.walk += Math.hypot(u.x - ox, u.y - oy); u.moving = e > .12; } if (want == null) want = Math.atan2(D.y - n.ny * .5 - u.y, D.x - n.nx * .5 - u.x);
    } else if (u.path.length && u.act <= 0 && u.td <= 0) {
      const nx = u.path[0], ma = Math.atan2(nx.y - u.y, nx.x - u.x); let sp = u.k.speed * (this.hold && !u.k.soft ? .72 : 1) * (u.stim > 0 ? 1.3 : 1); if (best && !cold) sp *= u.entry > 0 ? .85 : .55; else if (u.entry > 0) sp *= (u.t.has('point') ? 1.4 : 1.12) * (u.rush ? 1.1 : 1); if (u.rl > 0) sp *= .8;
      if (u.rank && u.entry <= 0) for (const o of this.squad) if (o != u && !o.down && (o.rank || 0) < u.rank && o.path.length && hyp(o, u) < .95 && Math.abs(angDiff(ma, Math.atan2(o.y - u.y, o.x - u.x))) < 1.1) { sp *= .45; break; }
      const mv = this.follow(u, sp, dt); u.moving = mv > 0; if (want == null) want = u.watch ? Math.atan2(u.watch.y - u.y, u.watch.x - u.x) : u.sweeping && u.entry < 1.35 ? Math.atan2(u.sweeping.corner.y - u.y, u.sweeping.corner.x - u.x) : u.sector ? ma + (u.sector == Math.PI ? (Math.sin(this.t * 1.1 + u.x) > .1 ? Math.PI : 0) : u.sector) : ma;
      if (!u.path.length) { if (u.sweeping) { const w = u.sweeping; u.face = Math.atan2(w.cy - u.y, w.cx - u.x); w.team.done++; if (!u.tgt) this.emit('call', { u, s: w.side < 0 ? 'Left clear' : 'Right clear' }); u.sweeping = null; w.team.n1 = w.team.n; if (w.team.done >= w.team.n && !this.up4().some(o => o.tgt)) { this.emit('roomclear', { x: w.cx, y: w.cy, n: w.team.n }); const L = this.up4().find(o => o.then && o.team == u.team); if (L && L.then) { const th = L.then; if ([...this.terms.filter(q => !q.done), ...(this.vip && !this.vip.follow ? [this.vip] : [])].some(q => hyp(q, th) < 1.6)) { const r = this.route(L, th); if (r && !L.steps.length) this.order(L, r); } L.then = null; }
        // once a big hall is clear, anyone who swept a far corner forms up where he was sent
        for (const o of this.up4()) if (o.dest && !o.sweeping && !o.path.length) { const e = o.dest; o.dest = null; if (o.path.length || o.steps.length || o.at || o.watch || hyp(o, e) < 4.2) continue; const r = this.route(o, e); if (r) o.path = r; } } } else if (u.out4 != null && u.rank) { u.face = u.out4; u.out4 = null; } }
    }
    if (want == null) want = u.watch ? Math.atan2(u.watch.y - u.y, u.watch.x - u.x) : u.face != null ? u.face + (u.path.length ? 0 : Math.sin(this.t * .8 + u.k.mag) * .12) : null;
    if (want != null) this.turn(u, want, dt, u.entry > 0 ? u.k.turn * 1.25 : 0);
    // covering fire: keep shots going past a spot, whether or not anyone shows
    const cf = u.watch && u.watch.sup > 0 && !u.at && (!best || cold || hyp(best, u.watch) < 1.6) ? u.watch : null; u.sup = cf ? 1 : 0;
    if (cf) { if (this.same(u, cf) && hyp(u, cf) <= u.k.range + (u.k.flame ? .5 : 5) && this.los(u, cf)) { cf.sup -= dt; cf.w = 0; u.last2 = this.t; if (!cf.on) { cf.on = 1; this.emit('cover', { u }); } if (cf.sup <= 0) u.watch = { x: cf.x, y: cf.y }; } else if ((cf.w = (cf.w || 0) + dt) > 1.6 && !u.path.length) { u.watch = { x: cf.x, y: cf.y }; this.emit('nocover', { u }); } }
    // magazine
    if (u.rl > 0) { u.rl -= dt; if (u.rl <= 0) { u.rl = 0; u.mag = u.k.mag; } u.cool = Math.max(0, u.cool - dt); }
    else if (u.mag <= 0 || !best && u.mag < u.k.mag * .6 && this.t - (u.last2 ?? 0) > 1.3 && !u.at && !(cf && u.mag > 0) && u.entry <= 0) { u.rl = u.k.rl * (this.up.has('mags') ? .7 : 1); u.burst = 0; this.emit('reload', { u, dry: u.mag <= 0 && !!best }); }
    else if (best && !cold && u.td <= 0 && u.arm <= .15 && u.aware > u.k.react * (u.entry > 0 && u.t.has('point') ? .5 : 1) * (this.nod && u.k.laser ? .75 : 1)) { const m0 = this.shots; this.gun(u, dt, best, false); if (this.shots > m0) u.mag--; } else if (cf && !best && cf.on && cf.sup > 0 && u.act <= 0 && this.los(u, cf)) { const m0 = this.shots, j = this.rand() * TAU, q = Math.min(1, u.k.range / Math.max(1, hyp(u, cf))); this.gun(u, dt, { x: u.x + (cf.x + Math.cos(j) * .35 - u.x) * q, y: u.y + (cf.y + Math.sin(j) * .35 - u.y) * q }, false); if (this.shots > m0) u.mag--; } else u.cool = Math.max(0, u.cool - dt);
    // posture, for drawing
    const busy = this.terms.some(q => q.busy && !q.done && hyp(q, u) < 1.45) || this.squad.some(o => o.down && !o.out && hyp(o, u) < 1.15); if (busy && !best) kneel = 1; if (u.peekT > 0) { u.peekT -= dt; kneel = 1; }
    if (!u.moving && best && !cold && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => 'Cb'.includes(this.tile(u.x + a * .8, u.y + b * .8)))) kneel = .7;
    u.kneel += (kneel - u.kneel) * Math.min(1, dt * 9); const low = best || u.at || u.entry > 0 || this.t - (u.last2 ?? -9) < 2 ? 0 : 1; u.low += (low - u.low) * Math.min(1, dt * 7);
  }
  // Ground the squad can see right now, as an extra cost: a flanker goes round it if there is a way round.
  watched() { if (this.wt && this.t - this.wt < .8 && this.wg) return this.wg; const g = new Float32Array(this.w * this.h); for (const u of this.up4()) for (let y = Math.max(0, Math.floor(u.y) - 7); y <= Math.min(this.h - 1, u.y + 7); y++) for (let x = Math.max(0, Math.floor(u.x) - 7); x <= Math.min(this.w - 1, u.x + 7); x++) { const p = { x: x + .5, y: y + .5 }, d = hyp(p, u); if (d > 1.6 && d < 7 && Math.abs(angDiff(u.a, Math.atan2(p.y - u.y, p.x - u.x))) < 1.1 && this.los(u, p)) g[y * this.w + x] = 4; } this.wt = this.t; return this.wg = g; }
  hunt(f, to) { if (f.side == null) f.side = 'ckyq'.includes(f.c) ? (this.sides = (this.sides || 0) + 1) % 2 : 0; if (f.side) { const r = this.route(f, to, 'f', this.watched()); if (r) { if (!f.told && r.length > 2) { f.told = 1; this.emit('flank', { f }); } return r; } } return this.route(f, to, 'f') || []; }
  // Badly hurt and still standing: get out of sight, face the way they will come, and wait.
  fallBack(f) { f.fled = 1; const us = this.up4().filter(u => this.same(u, f) && hyp(u, f) < 12); let best = null, bs = 1e9; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const p = { x: Math.floor(f.x) + dx + .5, y: Math.floor(f.y) + dy + .5 }, d = Math.hypot(dx, dy); if (d < 1.5 || d > 6.5 || this.tile(p.x, p.y) != '.' || !this.same(p, f) || this.link(p.x, p.y) || us.some(u => hyp(u, p) < 2.5 || this.los(u, p))) continue; if (d < bs) { bs = d; best = p; } }
    if (!best) return false; const r = this.route(f, best, 'f'); if (!r || !r.length || r.length > 5) return false; f.path = r; f.flee = 2.8; f.tgt = null; f.burst = 0; f.chg = 0; this.emit('fallback', { f }); return true; }
  spring(f, jump) { if (!f.hid) return; f.hid = false; f.alert = 1; f.hunting = true; f.aware = jump ? .12 : 0; f.think = .2; this.emit('spring', { f, x: f.x, y: f.y, jump }); }
  guards(f, from) { return f.k.shield && f.stun <= 0 && Math.abs(angDiff(f.a, Math.atan2(from.y - f.y, from.x - f.x))) < f.k.shield; }
  stepFoe(f, dt) {
    if (f.pin > 0) f.pin = Math.max(0, f.pin - dt * .5); f.muzzle = Math.max(0, (f.muzzle || 0) - dt); f.hurt = Math.max(0, f.hurt - dt); f.moving = false; const k = f.k; if (f.burn > 0) { f.burn -= dt; f.hp -= f.burnD * dt; if (f.hp <= 1) { this.hurt(f, 9, f.burnBy); return; } }
    if (this.dark > 0 && f.k.turret) { f.off = Math.max(f.off, .1); }
    if (f.off > 0) { f.off -= dt; f.tgt = null; f.chg = 0; f.burst = 0; return; }
    if (f.stun > 0) { f.stun -= dt; f.tgt = null; f.path = []; if (f.stun <= 0) { f.alert = 1; f.think = .3; } return; }
    if (f.hid) { f.path = []; const near = this.up4().filter(u => this.same(u, f) && hyp(u, f) < 4.2 && this.los(f, u)); if (!near.length) { f.wait2 = 0; if (!this.queue.length && this.foes.every(o => o.hid)) { f.bored = (f.bored || 0) + dt; if (f.bored > 7) this.spring(f, false); } return; }
      f.wait2 = (f.wait2 || 0) + dt; for (const u of near) { const d = hyp(u, f), off = Math.abs(angDiff(u.a, Math.atan2(f.y - u.y, f.x - u.x))); if (d < 1.35 && off < .9) { this.spring(f, false); f.stun = .7; return; } if (off > 1.2 && d < 3.4 || f.wait2 > 2.4 && d < 3) { this.spring(f, true); return; } } return; }
    if (k.holds) { const h = f.host; if (!h || h.safe) { f.host = null; } else if (f.alert >= 1) { if (!h.told) { h.told = 1; this.emit('threat', { h, f }); } if (!(f.pin > .5)) h.thr += dt; this.turn(f, Math.atan2(h.y - f.y, h.x - f.x), dt); if (h.thr >= k.holds * Math.sqrt(this.diff.react)) { h.hp = 0; this.emit('hostdead', { h }); this.fail('host'); } return; } }
    if (k.boss) this.stepBoss(f, dt);
    if (f.flee > 0) { f.flee -= dt; if (f.path.length && f.flee > 0) { this.walkFoe(f, k.speed * 1.35, dt); return; } f.flee = 0; f.path = []; f.think = 3.5; f.aware = .1; if (f.last) { f.heard = { ...f.last }; f.last = null; } }
    if (k.fuse && f.lit != null) { f.lit += dt; if (f.lit > k.fuse) { this.hurt(f, 9999); } return; }
    if (k.mend) { let t = null, w = 1; for (const o of this.foes) if (o != f && !o.k.mend && o.hp < o.max && hyp(o, f) < 5.5 && this.los(f, o)) { const q = o.hp / o.max; if (q < w) { w = q; t = o; } } f.fix = t; if (t) { t.hp = Math.min(t.max, t.hp + (t.k.boss ? 60 : k.mend) * dt); this.turn(f, Math.atan2(t.y - f.y, t.x - f.x), dt); }
      const near = this.up4().filter(u => hyp(u, f) < 6 && this.los(u, f)).sort((a, b) => hyp(a, f) - hyp(b, f))[0]; if (near) { f.alert = 1; f.think -= dt; if (f.think <= 0) { f.think = .9; let best = null, bs = hyp(near, f) + .5; for (let i = 0; i < 10; i++) { const p = { x: Math.floor(f.x + (this.rand() - .5) * 9) + .5, y: Math.floor(f.y + (this.rand() - .5) * 9) + .5 }, d = hyp(p, near); if (d > bs && this.tile(p.x, p.y) == '.') { const r = this.route(f, p, 'x'); if (r && r.length < 6) { best = r; bs = d; } } } if (best) f.path = best; } } if (f.path.length) this.walkFoe(f, k.speed, dt, !!t); else if (!t && near) this.turn(f, Math.atan2(near.y - f.y, near.x - f.x), dt); return; }
    let best = null, bs = 1e9; const cand = this.up4(); for (const u of cand) if (this.sees(f, u, f.alert ? k.fov * 1.25 : k.fov, k.melee ? 12 : k.range + 2, (this.hold || u.k && u.k.soft) && f.alert < 1 ? .8 : 1.7)) { const s = hyp(f, u) - (u == f.tgt ? 2 : 0); if (s < bs) { bs = s; best = u; } }
    if (!best && this.vip && this.vip.follow && this.sees(f, this.vip, k.fov, 8)) best = this.vip;
    if (k.cam) { f.rest = Math.max(0, (f.rest || 0) - dt); if (best && !f.rest) { f.tgt = best; f.aware += dt; this.turn(f, Math.atan2(best.y - f.y, best.x - f.x), dt); if (f.aware > k.react * this.diff.react) { f.aware = 0; f.rest = 16; f.tgt = null; this.emit('caught', { x: f.x, y: f.y }); this.noise(best.x, best.y, 12); this.wave(this.def.alarm || 'cch'); } } else { f.tgt = null; f.aware = Math.max(0, f.aware - dt); f.scan += dt; this.turn(f, f.home + Math.sin(f.scan * .6) * .9, dt, 1.4); } return; }
    if (k.holds && best) { f.aware += dt; f.last = { x: best.x, y: best.y }; this.turn(f, Math.atan2(best.y - f.y, best.x - f.x), dt); if (f.aware > k.react * this.diff.react) f.alert = 1; return; }
    if (best) {
      if (best != f.tgt) { f.tgt = best; f.burst = 0; } if (!f.alert) this.emit('alert', { f }); f.aware += dt * (f.alert >= 1 ? 1.35 : 1); f.last = { x: best.x, y: best.y }; f.lost = 0; this.turn(f, Math.atan2(best.y - f.y, best.x - f.x), dt);
      if (f.aware > k.react * this.diff.react * (this.squad.some(o => o.t.has('jam') && !o.down && !o.out && hyp(o, f) < 4) ? 1.6 : 1)) { if (f.alert < 1) { f.alert = 1; for (const o of this.foes) if (o != f && hyp(o, f) < 4.5 && this.los(o, f)) { o.alert = Math.max(o.alert, .5); if (!o.tgt) o.heard = f.last; } }
        if (k.fuse && hyp(f, best) < 1.25) { f.lit = 0; this.emit('fuse', { x: f.x, y: f.y }); return; }
        if (k.melee) { if (hyp(f, best) > 1) { f.think -= dt; if (f.think <= 0 || !f.path.length) { f.path = this.route(f, best, 'f') || []; f.think = .3; } this.walkFoe(f, k.speed, dt); } else { f.cool -= dt; if (f.cool <= 0) { f.cool = k.rest; this.hit(best, k.melee, f); this.emit('bite', { x: best.x, y: best.y }); } } }
        else if (!f.fled && !(f.pin > .5) && f.hp < f.max * .45 && 'cakq'.includes(f.c) && !f.k.boss && best.id && this.fallBack(f)) return;
        else { if (f.c == 'q' && !f.thrown && f.aware > .9 && hyp(f, best) > 2.2) { f.thrown = 1; this.zones.push({ k: 'c', x: best.x, y: best.y, r: 1.35, t: 0, T: 1.25, dmg: 34 }); this.emit('stampw', { x: best.x, y: best.y }); } this.gun(f, f.pin > .5 ? dt * .4 : dt, best, true); if ((f.c == 'w' || f.c == 's' || k.boss) && hyp(f, best) > 3.5) { f.think -= dt; if (f.think <= 0) { f.path = this.route(f, best, 'f') || []; f.think = .8; } this.walkFoe(f, k.speed * .6, dt, true); } else f.path = []; } }
      return;
    }
    if (f.tgt) { f.tgt = null; f.lost = 0; f.chg = 0; f.burst = 0; f.think = .7; } f.aware = Math.max(0, f.aware - dt * .4); f.cool = Math.max(0, f.cool - dt); f.think -= dt;
    if (f.hunting && f.think <= 0 && !f.path.length) { const far = q => hyp(q, f) + (this.same(q, f) ? 0 : 60), u = cand.sort((a, b) => far(a) - far(b))[0]; if (u) f.path = this.hunt(f, u); f.think = 1.5; }
    if (f.last && f.hunter && k.speed && !f.path.length && f.think <= 0) { f.path = this.hunt(f, f.last); f.last = null; f.think = 2; }
    else if (f.heard) { const h = f.heard; if (f.hunter && k.speed && f.think <= 0) { f.path = this.hunt(f, h); f.heard = null; f.think = 2.5; } else { this.turn(f, Math.atan2(h.y - f.y, h.x - f.x), dt); f.home = f.a; if (!f.hunter && f.think <= -5) f.heard = null; if (!f.path.length) return; } }
    if (f.path.length) { this.walkFoe(f, k.speed * (f.alert ? 1.15 : .6), dt); return; }
    if (f.pat && !f.alert) { f.wait -= dt; if (f.wait <= 0) { f.wait = 1.2 + this.rand() * 2.5; for (let i = 0; i < 12; i++) { const p = { x: Math.floor(f.x + (this.rand() - .5) * 11) + .5, y: Math.floor(f.y + (this.rand() - .5) * 11) + .5 }; if (this.tile(p.x, p.y) != '.' || hyp(p, f) < 2) continue; const r = this.route(f, p, 'x'); if (r && r.length < 6) { f.path = r; break; } } } }
    f.scan += dt; this.turn(f, f.home + Math.sin(f.scan * .7) * (k.turret ? .9 : this.nite ? 1.05 : .5), dt, 1.6);
  }
  walkFoe(f, sp, dt, strafe) { if (!f.path.length || !sp) return; if (f.pin > .5) sp *= .3; const d = this.aheadDoor(f, .9); if (d && !d.open) { if (d.k != 'D') { f.path = []; return; } d.fo = (d.fo || 0) + dt; if (d.fo > .5) { d.open = true; d.t = 0; d.how = 'quiet'; this.emit('door', { d, how: 'foe', dx: 0, dy: 0 }); this.flow(d); } return; } const n = f.path[0], a = Math.atan2(n.y - f.y, n.x - f.x); if (!strafe) this.turn(f, a, dt, Math.max(4, f.k.turn)); f.moving = this.follow(f, sp, dt) > 0; }
  stepBoss(f, dt) {
    const us = this.up4(); if (!us.length) return; const fr = f.hp / f.max;
    if (f.c == 'O') f.shut = !(this.dark > 0);
    if (f.c == 'A') f.shut = this.terms.some(t => !t.done && !t.bomb);
    if (!f.on) { if (us.some(u => this.los(u, f) && hyp(u, f) < 11)) { f.on = true; f.alert = 1; f.hunting = true; this.emit('boss', { f }); } else return; }
    if (f.c == 'O') { // it aims at where you will be, not where you are
      if (this.dark > 0) { f.stamp = Math.max(f.stamp, 1.6); } else if ((f.stamp -= dt) <= 0) { const T = 1.45; f.stamp = 3 + fr * 1.6; for (const u of us) { let p = { x: u.x, y: u.y }, left = u.k.speed * T; for (const n of u.path) { const d = hyp(p, n); if (this.jump(p, n)) break; if (d > left) { p = { x: p.x + (n.x - p.x) * left / d, y: p.y + (n.y - p.y) * left / d }; break; } left -= d; p = { x: n.x, y: n.y }; } this.zones.push({ k: 'c', x: p.x, y: p.y, r: 1.25, t: 0, T, dmg: 42, guess: 1 }); } this.emit('stampw', { x: f.x, y: f.y }); }
      if (f.phase == 0 && fr < .68) { f.phase = 1; this.breather(f); this.wave('qq'); this.emit('phase', { n: 1 }); } if (f.phase == 1 && fr < .35) { f.phase = 2; this.breather(f); this.wave('qcq'); this.emit('phase', { n: 2 }); } return; }
    f.stamp -= dt; if (f.stamp <= 0) {
      const u = us[Math.floor(this.rand() * us.length)];
      if (f.c == 'j') f.stamp = 99; else if ('NIi'.includes(f.c) || !f.shut && this.rand() < .5) { this.zones.push({ k: 'c', x: u.x, y: u.y, r: 1.9, t: 0, T: 1.6, dmg: 50 }); if (fr < .5 && us[1]) { const v = us.find(z => z != u); if (v) this.zones.push({ k: 'c', x: v.x, y: v.y, r: 1.6, t: -.5, T: 1.5, dmg: 50 }); } }
      else { const n = 2 + this.terms.filter(t => t.done).length, a0 = Math.atan2(u.y - f.y, u.x - f.x); for (let i = 0; i < n; i++) this.zones.push({ k: 'l', x: f.x, y: f.y, a: a0 + (i - (n - 1) / 2) * .55, r: .4, t: 0, T: 1.5, dmg: 45 }); }
      f.stamp = f.c == 'j' ? 99 : 'NIi'.includes(f.c) ? 5 + fr * 2.5 : 4.2 + fr * 2; this.emit('stampw', { x: u.x, y: u.y });
    }
    if (f.c != 'N' && f.c != 'A') return;
    if (f.phase == 0 && fr < .68) { f.phase = 1; this.breather(f); this.wave(f.c == 'N' ? 'cc' : 'ch'); this.emit('phase', { n: 1 }); }
    if (f.phase == 1 && fr < .35) { f.phase = 2; this.breather(f); this.wave(f.c == 'N' ? 'hch' : 'hcc'); this.emit('phase', { n: 2 }); }
  }
  stepHorde(dt) {
    if (this.foes.length || this.queue.length || (this.hwT -= dt) > 0) return; if (this.hw && !this.hwPaid) { this.hwPaid = true; this.hwT = 5; this.supply.stun++; if (this.hw % 2 == 0) this.supply.charge++; for (const u of this.squad) { if (u.out && this.hw % 4 == 0) { u.out = u.down = false; u.falls = 0; u.hp = u.max * .5; this.emit('revive', { u }); } if (u.out || u.down) continue; u.sh = u.shMax; u.hp = Math.min(u.max, u.hp + 30); if (this.hw % 2 == 0) u.sig++; } this.emit('hclear', { n: this.hw }); return; }
    this.hwPaid = false; const n = ++this.hw, cost = { c: 1, h: 1.2, s: 2, u: 1.3, a: 2.2, m: 2, k: 2.6, w: 4.5 }, pool = 'cch' + (n > 2 ? 'su' : '') + (n > 3 ? 'ah' : '') + (n > 4 ? 'mu' : '') + (n > 6 ? 'w' : ''); let b = 2.5 + n * 1.5, s = n % 10 == 0 ? 'N' : ''; if (s) b *= .4; while (b > .9) { const c = pool[Math.floor(this.rand() * pool.length)]; if (cost[c] > b + .3) { b -= .3; continue; } b -= cost[c]; s += c; } this.emit('hwave', { n }); this.wave(s);
  }
  breather(f) { this.supply.stun++; for (const u of this.up4()) { u.sh = u.shMax; u.hp = Math.min(u.max, u.hp + 25); } this.emit('breather', { x: f.x, y: f.y }); }
  stepZones(dt) { for (let i = this.zones.length; i--;) { const z = this.zones[i]; z.t += dt; if (z.t < z.T) continue; this.zones.splice(i, 1); this.emit('zone', { z, len: z.k == 'l' ? this.cast(z.x, z.y, z.a, 20) : 0 }); for (const u of this.squad) { if (u.down || u.out) continue; const dx = u.x - z.x, dy = u.y - z.y; let h; if (z.k == 'c') h = Math.hypot(dx, dy) < z.r; else { const c = Math.cos(z.a), s = Math.sin(z.a); h = dx * c + dy * s > 0 && Math.abs(dy * c - dx * s) < z.r + .1 && this.los(z, u); } if (h) this.hit(u, z.dmg, z); } } }
  stepVip(v, dt) {
    v.moving = false; v.flash = Math.max(0, (v.flash || 0) - dt); const us = this.up4();
    if (!v.follow || v.follow.down || v.follow.out) { const n = us.filter(u => hyp(u, v) < 1.4 && this.los(u, v)).sort((a, b) => hyp(a, v) - hyp(b, v))[0]; if (n) { if (this.def.vipJoins) { const u = this.addTroop(this.def.vipJoins, v); u.hp = u.max * .7; this.vip = null; this.freed = true; this.emit('freed', { u }); if (this.def.alarm) this.wave(this.def.alarm); return; } if (!v.met) { v.met = true; this.freed = true; this.emit('freed', { v }); } v.follow = n; } else return; }
    const l = v.follow, d = hyp(v, l); v.think = (v.think || 0) - dt; if (d > 1.3 && v.think <= 0) { v.path = this.route(v, l, 'x') || []; v.think = .35; } if (d < 1.1) v.path = []; if (v.path.length) { const n = v.path[0]; v.a = Math.atan2(n.y - v.y, n.x - v.x); v.moving = this.follow(v, 2.9, dt) > 0; }
  }
  stepDoors(dt) {
    for (const d of this.doors) {
      d.t = (d.t || 0) + (d.open ? dt : 0); if (d.ent) { this.stepEntry(d, dt); continue; } if (d.open || !d.q.length) continue; const u = d.q[0]; if (!u || u.down) { d.q.shift(); continue; } if (u.at != d) continue;
      if (d.hold && !d.go) continue; if (d.mode == 'none') continue;
      if (!u.set) continue; if (!d.prog) { // before anyone touches the door: is the stack ready, and is another team on this room?
        d.wt = (d.wt || 0) + dt; if (!d.hold && !(d.hit && d.hit.doors.includes(d) && d.hit.live)) { const sib = this.doors.filter(q => q != d && !q.open && !q.hold && q.mode != 'none' && q.q.length && this.meets(d, q)); if (d.wt < 3 && sib.some(q => !q.q[0].set)) continue; this.plan([d, ...sib]); d.hit.live = 1; }
        if (d.wt < 1.4 && this.loaded(d) && d.q.some(o => o.at == d && !o.set)) continue; if (d.hit && d.hit.doors.length > 1 && d.wt < 8) { const mine = this.togo(d); if (d.hit.doors.some(q => q != d && this.togo(q) > mine + dt)) continue; } }
      if (d.mode == 'blast' && this.supply.charge < 1) { if (d.k == 'W') continue; d.mode = d.k == 'L' ? 'crack' : 'kick'; }
      const need = this.need(d, u); if (!d.prog) this.emit('doing', { d, u }); d.prog += dt / need; if (d.mode == 'kick' && d.prog > .5) u.kick = .16; if (d.mode == 'blast' && d.prog > .3 && !d.armed) { d.armed = true; this.emit('armed', { d, u }); }
      if (d.prog >= 1) { if (d.mode == 'blast') this.supply.charge--; this.openDoor(d, d.mode, u); }
    }
  }
  stepBolts(dt, fdt) {
    for (let i = this.bolts.length; i--;) {
      const b = this.bolts[i]; let left = (b.v || 23) * (b.foe ? fdt : dt), dead = false; const K = b.by.k; if (b.tgt) { if (b.tgt.hp <= 0) b.tgt = this.foes.filter(f => hyp(f, b) < 5 && this.los(b, f)).sort((p, q) => hyp(p, b) - hyp(q, b))[0] || null; if (b.tgt) { const a = Math.atan2(b.dy, b.dx), w = clamp(angDiff(a, Math.atan2(b.tgt.y - b.y, b.tgt.x - b.x)), -K.home * dt * 2, K.home * dt * 2); b.dx = Math.cos(a + w); b.dy = Math.sin(a + w); } } b.px = b.x; b.py = b.y;
      while (left > 0 && !dead) { const s = Math.min(.14, left); left -= s; b.x += b.dx * s; b.y += b.dy * s; b.d += s; const t = this.tile(b.x, b.y);
        if (this.opaque(b.x, b.y) || b.d > b.max) { dead = true; if (b.d <= b.max) this.emit('spark', { x: b.x - b.dx * .1, y: b.y - b.dy * .1, foe: b.foe }); break; }
        if (t == 'G') { this.g[Math.floor(b.y)][Math.floor(b.x)] = 'g'; this.emit('glass', { x: b.x, y: b.y }); }
        if (t == 'b') { const r = this.barrels.find(q => Math.hypot(q.x - b.x, q.y - b.y) < .4); if (r) { r.hp -= b.dmg; dead = true; break; } }
        if ((t == 'C' || t == 'S') && b.d > 1.4 && !(b.by.k.slug && t == 'C')) { const key = Math.floor(b.x) + ',' + Math.floor(b.y); if (b.cov != key) { b.cov = key; if (this.rand() < (t == 'S' ? .82 : .5)) { dead = true; this.emit('spark', { x: b.x, y: b.y, foe: b.foe }); break; } } }
        if (b.foe) { for (const w of this.walls) { const dx = b.x - w.x, dy = b.y - w.y, al = dx * Math.cos(w.a) + dy * Math.sin(w.a), ac = dy * Math.cos(w.a) - dx * Math.sin(w.a); if (Math.abs(al) < .16 && Math.abs(ac) < 1.3) { w.hp -= b.dmg; w.hit = .1; dead = true; this.emit('ping', { x: b.x, y: b.y }); break; } } if (dead) break; for (const u of this.squad) if (!u.down && !u.out && Math.hypot(u.x - b.x, u.y - b.y) < .36) { this.hit(u, b.dmg, { x: b.x - b.dx * 3, y: b.y - b.dy * 3 }); dead = true; break; } const v = this.vip; if (!dead && v && b.by.tgt == v && Math.hypot(v.x - b.x, v.y - b.y) < .34) { this.hit(v, b.dmg * .7); dead = true; } }
        else { for (const f of this.foes) if (b.pf != f && !f.hid && 'cakyzeoq'.includes(f.c) && Math.hypot(f.x - b.x, f.y - b.y) < (b.sup ? 1.75 : 1.15)) { b.pf = f; const was = f.pin || 0; f.pin = Math.min(1.3, was + (b.sup ? .16 + (K.rest || 0) * .55 / (K.burst || 1) + b.dmg / 200 : .06 + b.dmg / 500)); if (was < .5 && f.pin >= .5 && f.seen > 0 && this.t - (f.pinT ?? -9) > 5) { f.pinT = this.t; this.emit('pin', { f }); } } for (const f of [...this.foes]) if (!(b.hit && b.hit.includes(f)) && Math.hypot(f.x - b.x, f.y - b.y) < f.r + (K.flame ? .2 : .06)) { dead = true; const from = { x: f.x - b.dx * 3, y: f.y - b.dy * 3 }; if (this.guards(f, from) && !b.by.k.slug && !(b.by.k.pierce && this.rand() < b.by.k.pierce)) { this.emit('ping', { x: b.x, y: b.y }); if (!f.alert) f.alert = 1; if (!f.tgt) f.heard = { x: b.by.x, y: b.by.y }; if (this.dark > 0 && f.k.speed) f.hunter = true; f.hurt = .03; break; } let m = 1; if (f.k.back && Math.abs(angDiff(f.a, Math.atan2(b.dy, b.dx))) < 1.1) m = f.k.back; if (f.stun > 0) m *= 1.25; this.emit('spark', { x: b.x, y: b.y, foe: false, body: 1 }); if (b.by.k.burn) { f.burn = K.flame ? 2.6 : 2; f.burnD = b.by.k.burn; f.burnBy = b.by; } this.hurt(f, b.dmg * m, b.by); if (K.stunHit && f.hp > 0) this.stunFoe(f, K.stunHit); if (K.push && f.hp > 0 && !f.k.turret && !f.k.boss) for (let q = 0; q < 6; q++) this.slide(f, b.dx * K.push / 6, b.dy * K.push / 6); if (b.hit) { b.hit.push(f); if (b.hit.length < b.n) dead = false; } if (b.by.k.stag && f.hp > 0 && !f.k.boss) { f.burst = 0; f.chg = 0; f.cool = Math.max(f.cool, b.by.k.stag); } if (b.by.k.arc) { let hop = f; const done = [f]; for (let q = 0; q < 2; q++) { const n = this.foes.find(o => !done.includes(o) && hyp(o, hop) < 2.6 && this.los(hop, o)); if (!n) break; done.push(n); this.emit('arc', { x: hop.x, y: hop.y, x2: n.x, y2: n.y }); this.hurt(n, b.dmg * .8, b.by); hop = n; } } break; } } }
      if (dead) { this.bolts.splice(i, 1); if (!b.foe && K.boom) { this.emit('explode', { x: b.x, y: b.y, r: K.boom, small: 1, hush: K.boom < 1 }); for (const f of [...this.foes]) { const e = hyp(f, b) - f.r * .5; if (e < K.boom && !(f.k.shield && this.guards(f, b))) this.hurt(f, K.boomD * (1 - .5 * Math.max(0, e) / K.boom), b.by, true); } for (const q of this.barrels) if (hyp(q, b) < K.boom) q.hp = 0; if (K.boom > 1) for (const u of this.squad) if (!u.down && !u.out && hyp(u, b) < K.boom * .8) this.hit(u, 16, { x: b.x, y: b.y, blast: 1 }); } }
    }
  }
  stepNades(dt) { for (let i = this.nades.length; i--;) { const n = this.nades[i]; n.t += dt; if (n.t < 0) continue; const k = Math.min(1, n.t / n.T); n.x = n.sx + (n.ex - n.sx) * k; n.y = n.sy + (n.ey - n.sy) * k; if (n.t < n.T + (n.kind == 'frag' ? .35 : .08)) continue; this.nades.splice(i, 1); if (n.E) n.E.bang = true; if (n.kind == 'smoke') { this.smokes.push({ x: n.x, y: n.y, r: .4, t: 0 }); this.emit('smoke', { x: n.x, y: n.y }); this.noise(n.x, n.y, 2.5); } else if (n.kind == 'stun') { this.emit('flash', { x: n.x, y: n.y }); this.boom(n.x, n.y, 3.9, 0, 3.4); this.noise(n.x, n.y, 6); } else { this.emit('explode', { x: n.x, y: n.y, r: 2.3 }); this.boom(n.x, n.y, 2.5, 120, .8, null); this.noise(n.x, n.y, 9); } } }
  separate(dt) {
    const all = [...this.squad.filter(u => !u.out && !u.down), ...this.foes]; if (this.vip) all.push(this.vip); for (const u of all) u.crowd = false;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], m = a.id && b.id ? .82 : (a.r + b.r) * .95; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= m) continue; if (a.climb > 0 || b.climb > 0) continue; const go = u => u.path.length || u.at; if (!!a.c == !!b.c && (go(a) || go(b))) continue; if (d < .01) { dx = .01; dy = this.rand() - .5; d = Math.hypot(dx, dy) || .01; } a.crowd = b.crowd = true; const p = Math.min((m - d) * .5, 2.4 * dt), nx = dx / d * p, ny = dy / d * p; if (!(a.k && a.k.turret) && !(a.k && a.k.boss && !b.c)) this.slide(a, -nx, -ny); if (!(b.k && b.k.turret) && !(b.k && b.k.boss && !a.c)) this.slide(b, nx, ny); }
  }
  stepTerms(dt) {
    for (const t of this.terms) { if (t.done) continue; const u = this.up4().filter(u => hyp(u, t) < 1.45).sort((a, b) => (b.id == 'moth') - (a.id == 'moth'))[0]; t.busy = !!u; if (!u) { continue; } if (!t.prog) this.emit('hackstart', { t, u }); t.prog += dt * (u.id == 'moth' ? 2 : 1) * (u.t.has('fast') ? 1.5 : 1) / t.need; if (t.prog >= 1) { t.done = true; t.busy = false; if (u.t.has('surge')) this.surge(u); if (!t.bomb) { this.hacked++; const w = this.def.waves && this.def.waves[this.hacked - 1]; if (w) this.wave(w); } this.emit('hacked', { t, n: this.hacked }); } }
    if (this.bomb > 0) { const b = this.terms.find(t => t.bomb); if (b && !b.done) { this.bomb -= dt; if (this.bomb <= 0) { this.emit('explode', { x: b.x, y: b.y, r: 8 }); this.fail('bomb'); } } }
  }
  surge(u) { for (const f of this.foes) if (!f.hid && this.same(f, u) && hyp(f, u) < 6.5) this.stunFoe(f, 2.2); this.emit('surge', { u }); }
  stepPanels(dt) {
    if (this.dark > 0 && this.dark < 900) { this.dark = Math.max(0, this.dark - dt); if (!this.dark) { this.emit('light', {}); for (const f of this.foes) if (f.k.boss) f.stamp = 1; } }
    for (const p of this.panels) { if (p.cd > 0) { p.cd -= dt; if (p.cd <= 0) { p.done = false; p.prog = 0; } } p.busy = false; if (p.done || this.dark > 0) continue; const u = this.up4().find(u => hyp(u, p) < 1.45); if (!u) { p.prog = Math.max(0, p.prog - dt * .3); continue; } p.busy = true; p.prog += dt * (this.up4().some(u => u.id == 'moth' && hyp(u, p) < 1.45) ? 2 : 1) * (this.up4().some(u => u.t.has('fast') && hyp(u, p) < 1.45) ? 1.5 : 1) / 2.4;
      if (p.prog >= 1) { p.done = true; p.busy = false; const T = this.def.darkT; this.dark = T || 999; if (T) p.cd = T + 14; this.emit('dark', { p, u }); { const m = this.up4().find(o => o.t.has('surge') && hyp(o, p) < 1.45); if (m) this.surge(m); } if (!T) { let n = 0; for (const f of this.foes.filter(f => !f.hid && f.k.speed && 'cq'.includes(f.c) && !f.tgt && this.same(f, p) && hyp(f, p) < 13).sort((a, b) => hyp(a, p) - hyp(b, p))) { if (n++ > 1) break; f.path = this.route(f, { x: u.x, y: u.y }, 'f') || []; f.alert = Math.max(f.alert, .5); } } } }
    for (const h of this.hosts) if (!h.safe && h.hp > 0 && !(h.by && this.foes.includes(h.by))) { const u = this.up4().find(u => hyp(u, h) < 1.35 && this.los(u, h)); if (u) { h.safe = true; this.saved = (this.saved || 0) + 1; this.emit('hostsafe', { h, u, n: this.saved }); const w = (this.def.hostWaves || [])[this.saved - 1]; if (w) this.wave(w); } }
  }
  // Before the first step, a team can be moved to another way in.
  whereIs(u) { return u.sp0 || 0; }
  insert(ids, i) { if (this.tick || !this.lz.length) return false; if (!this.home) { const n = this.squad.length; this.home = { x: this.squad.reduce((a, u) => a + u.x, 0) / n, y: this.squad.reduce((a, u) => a + u.y, 0) / n, n: 0, at: Object.fromEntries(this.squad.map(u => [u.id, { x: u.x, y: u.y, a: u.a }])) }; }
    const us = this.squad.filter(u => ids.includes(u.id)); if (i < 0) { for (const u of us) { Object.assign(u, this.home.at[u.id], { sp0: 0 }); u.path = []; u.steps = []; } return true; } const z = this.lz[i], rest = this.squad.filter(u => !us.includes(u)), used = []; if (!z) return false; const S0 = [[z.x, z.y]], seen = new Set([z.x + ',' + z.y]), out = [];
    while (S0.length && out.length < 12) { const [x, y] = S0.shift(); if (!rest.some(o => Math.hypot(o.x - x, o.y - y) < .7)) out.push({ x, y }); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (seen.has(k) || this.tile(x + a, y + b) != '.' || this.link(x + a, y + b)) continue; seen.add(k); S0.push([x + a, y + b]); } }
    let ba = 0, bl = 0; for (let q = 0; q < 8; q++) { const a = q * TAU / 8, d = this.cast(z.x, z.y, a, 12); if (d > bl) { bl = d; ba = a; } } us.forEach((u, k) => { const p = out[k]; if (!p) return; this.leaveDoor(u); u.sp0 = i + 1; u.x = p.x; u.y = p.y; u.a = ba; u.path = []; u.steps = []; }); return true; }
  stepGoals() {
    const us = this.up4(); if (!us.length) { this.fail('squad'); return; }
    for (const g of this.goals) { if (g.done) continue; const was = g.done;
      if (g.t == 'clear') g.done = !this.foes.length && !this.queue.length; else if (g.t == 'boss') g.done = !this.foes.some(f => f.k.boss); else if (g.t == 'hack') { g.n = this.terms.filter(t => !t.bomb && t.done).length; g.of = this.terms.filter(t => !t.bomb).length; g.done = g.n >= g.of; } else if (g.t == 'bomb') g.done = this.terms.some(t => t.bomb && t.done); else if (g.t == 'vip') g.done = !!this.freed; else if (g.t == 'host') { g.of = this.hosts.length; g.n = this.saved || 0; g.done = g.n >= g.of; } else if (g.t == 'power') g.done = this.panels.some(p => p.done);
      else if (g.t == 'ext' && this.goals.every(o => o == g || o.done)) { const inE = (p, r = 2.1) => this.ext.some(e => hyp(e, p) < r); g.done = us.every(u => inE(u)) && (!this.vip || inE(this.vip, 3.4)); }
      if (g.done && !was) this.emit('goal', { g }); }
    if (this.goals.every(g => g.done)) { this.over = { win: true, time: this.t, downs: this.downs }; this.emit('over', {}); }
  }
}
// Changes whenever the rules or numbers change, so an old recording is never played on new rules.
const simSig = extra => { let h = 7; const s = Sim.toString() + fitKit + JSON.stringify([TROOPS, FOES, GUNS, MODS, TRAITS]) + (extra || ''); for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return h; };
if (typeof module != 'undefined') module.exports = { TRAITS, simSig, MODS, fitKit, Sim, GUNS, TROOPS, FOES, DIFF, FOE_CH, hyp, angDiff, rng, TAU, clamp };
