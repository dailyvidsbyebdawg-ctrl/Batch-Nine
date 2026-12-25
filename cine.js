// Batch Nine: which entry goes with which job, what they say on the way in, and the player that shows it.
const ENTRY = {
  m1: ['pod', {}, [[3.6, 'wick', 'I packed snacks. For after. Mostly for after.'], [6.0, 'quill', 'We are about to hit a wall.'], [10.0, 'rook', 'Door!']]],
  m2: ['apc', { set: 'dusk' }, [[3.7, 'moth', 'This thing was built by the lowest bidder. I can hear which parts.'], [8.0, 'rook', 'Our stop.']]],
  m3: ['rope', { set: 'night' }, [[3.5, 'quill', 'Heavy patrol inside. Nobody ever checks the roof.'], [6.9, 'wick', 'I am checking the roof.']]],
  m4: ['tram', {}, [[2.9, 'wick', 'We are going to the bomb by tram.'], [5.2, 'rook', 'It is the fastest way. And there are seats.'], [8.7, 'moth', 'Mind the gap. Then mind everything else.']]],
  n1: ['drop', { set: 'dusk', land: 'dunes', back: 'base' }, [[3.7, 'wick', 'Did anyone bring him something to eat?'], [5.9, 'quill', 'He is a hostage. Not a guest.'], [7.9, 'wick', 'He could be both.']]],
  n2: ['apc', { set: 'dusk' }, [[3.7, 'moth', 'If they are terrorists, why have they planted beans?'], [8.0, 'rook', 'Our stop.']]],
  n3: ['rope', { set: 'night', gold: 1 }, [[3.5, 'quill', 'He has left all the lights on.'], [6.9, 'rook', 'He is expecting somebody.']]],
  n4: ['drop', { set: 'snowday', land: 'snow', back: 'base', trudge: 1 }, [[3.7, 'pip', 'Are we rescuing her?'], [5.4, 'quill', 'To begin with.']]],
  m5: ['drop', { set: 'dawn', land: 'dunes', back: 'facade' }, [[3.7, 'moth', 'Who builds a palace for paperwork?'], [6.0, 'quill', 'Somebody with a lot of it.']]],
  m6: ['walk', { hall: 1 }, [[.9, 'wick', 'You could park a ship in here.'], [4.6, 'rook', 'Stay close. Say nothing you would not want written down.']]],
  m7: ['drop', { set: 'snowday', land: 'snow', back: 'base', trudge: 1 }, [[3.7, 'wick', 'Is it cold out there?'], [5.4, 'moth', 'The door has frozen shut from the inside.'], [9.2, 'quill', 'Follow my footprints. Do not improve on them.']]],
  m8: ['lift', { k: 'ice' }, [[3.2, 'wick', 'Do you remember which one was yours?'], [6.0, 'quill', 'Row nine. We were all row nine.']]],
  m9: ['hangar', {}, [[4.2, 'moth', 'They let us land. I do not love that they let us land.'], [7.6, 'rook', 'Easy. They are only us.']]],
  m10: ['skiff', { set: 'dusk' }, [[.9, 'moth', 'Matching speed. Do not look down. Do not look at me either.'], [4.2, 'quill', 'On my word.'], [6.4, 'wick', 'Word.']]],
  m11: ['pods', {}, [[3.8, 'pell', 'You have about nine seconds. The guns up there are mine too. Sorry.'], [8.8, 'rook', 'Out! Everybody out!']]],
  m12: ['corridor', { gold: 1 }, [[1.0, 'moth', 'Does anyone else feel like they are walking to a meeting?'], [5.0, 'wick', 'I have dressed for one.']]],
  m13: ['hauler', {}, [[1.0, 'pip', 'Is this how you always went to war?'], [4.6, 'rook', 'We used to have a ship.'], [6.8, 'quill', 'We used to have knees.']]],
  m14: ['van', { set: 'city' }, [[3.7, 'pip', 'What does it say on the side of the van?'], [5.6, 'wick', 'Noodles.'], [6.8, 'quill', 'It is an excellent disguise. I am hungry already.']]],
  m15: ['apc', { set: 'city', city: 1 }, [[3.7, 'pip', 'People are waving at us.'], [5.6, 'rook', 'Wave back. Then get your shield up.']]],
  m16: ['walk', { green: 1, set: 'meadow' }, [[.9, 'pip', 'It is nice here.'], [2.8, 'wick', 'It was nicer when it was trying to shoot us from further away.'], [8.4, 'quill', 'Gate is open. I do not like open.']]],
  m17: ['armada', {}, [[1.0, 'ten', 'All batches, all channels. Whoever you are, whatever you brought. Follow Nine.'], [8.8, 'wick', 'I am not crying. My visor is raining.']]],
  m18: ['lift', { k: 'gold' }, [[3.4, 'wick', 'So.'], [5.2, 'moth', 'Do not.'], [6.6, 'wick', 'Anyone get anything nice for their birthday?']]],
  m19: ['apc', { set: 'snownight', tr: 1 }, [[3.7, 'pip', 'Why did we bring the slow one?'], [5.6, 'moth', 'It has a heater. I voted with my feet.']]],
  m20: ['van', { set: 'city', amb: 1 }, [[3.7, 'moth', 'We are not a real ambulance.'], [5.4, 'wick', 'We have a real siren.'], [6.8, 'rook', 'Lights off. Here we go.']]],
  m21: ['pod', { dark: 1 }, [[3.6, 'moth', 'Lights are on. Somebody left them on for us.'], [6.0, 'wick', 'That is worse, somehow.']]],
  m22: ['rope', { set: 'night', gold: 1, city: 1 }, [[3.5, 'pip', 'Do we have a reservation?'], [5.7, 'rook', 'We have a rope.']]],
  m23: ['apc', { set: 'city', city: 1 }, [[3.7, 'varro', 'It knows your route. It knew it before I did.'], [6.2, 'wick', 'Then it knows how bad my driving is.']]],
  m24: ['handle', {}, [[7.0, 'moth', 'Go on, then.']]],
  r1: ['ridge', { set: 'night' }, [[1.0, 'quill', 'I can see six of their lights from here.'], [5.6, 'wick', 'Can they see us?'], [7.4, 'quill', 'Not if you put that away.']]],
  r2: ['walk', { set: 'night' }, [[.9, 'moth', 'No lights on. Nobody home.'], [4.6, 'rook', 'Something is home.']]],
  r3: ['rope', { set: 'night', city: 1 }, [[3.5, 'pip', 'I cannot see the roof.'], [5.6, 'wick', 'It can not see you either.']]],
  r4: ['rope', { set: 'night', city: 1 }, [[3.5, 'wick', 'Four doors. Four of us. It is almost polite.'], [5.8, 'rook', 'Pairs, Wick.']]],
  s1: ['ridge', { set: 'snownight' }, [[1.0, 'quill', 'No footsteps but mine. Lovely.']]],
  s2: ['drop', { set: 'dusk', land: 'dunes', back: 'base' }, [[3.8, 'wick', 'I have named all the grenades. It will make this harder.']]],
  s3: ['vent', { gold: 1 }, [[1.2, 'moth', 'Nobody ever cleans in here. I am going to leave them a note.']]],
  s4: ['hangar', { short: 1 }, [[3.9, 'rook', 'Eight of you. I should have brought a bigger appetite.']]],
  s5: ['van', { set: 'city' }, [[3.7, 'pip', 'They said take the van. They did not say which way is reverse.']]],
  s6: ['ridge', { set: 'city', city: 1 }, [[1.0, 'quill', 'Rain, wind, bad light. Good evening.']]],
  s7: ['lift', { k: 'dark', flick: 1 }, [[3.4, 'pip', 'The light is broken. That is fine. I am fine.']]],
  t1: ['van', { set: 'city' }, [[3.7, 'moth', 'Who is on the stairs?'], [5.4, 'wick', 'Everybody is always on the stairs.']]],
  t2: ['rope', { set: 'dusk', gold: 1 }, [[3.5, 'quill', 'Three floors. We start at the wrong end and work back.']]],
  t3: ['rope', { set: 'city', city: 1 }, [[3.5, 'wick', 'I was told there would be stairs.'], [5.6, 'rook', 'There are. After.']]],
  t4: ['apc', { set: 'snownight', tr: 1 }, [[3.7, 'moth', 'I have studied the map. It is still a bee.']]],
  t5: ['drop', { set: 'dawn', land: 'dunes', back: 'facade' }, [[3.7, 'rook', 'Two teams, two doors, one clock.']]],
  h1: ['hangar', { rank: 0 }, [[4.0, 'rook', 'This is the last pallet of ammunition. Make it count.']]],
  h2: ['drop', { set: 'dusk', land: 'dunes', back: 'base' }, [[3.7, 'wick', 'How long are we holding?'], [5.4, 'rook', 'Yes.']]],
  h3: ['van', { set: 'city' }, [[3.7, 'quill', 'They will come from everywhere.'], [5.6, 'moth', 'Good. We cannot miss.']]],
  h4: ['drop', { set: 'snownight', land: 'snow', back: 'base', trudge: 1 }, [[3.7, 'moth', 'Four breakers. I am going to name them.']]],
};
// jobs without a story of their own pick an entry that suits the place
const ENTRY_BY = { ship: [['pod', {}], ['hangar', { rank: 0 }], ['pod', { dark: 1 }]], sand: [['apc', { set: 'dusk' }], ['rope', { set: 'night' }], ['drop', { set: 'dusk', land: 'dunes', back: 'base' }]], ice: [['drop', { set: 'snowday', land: 'snow', back: 'base', trudge: 1 }], ['apc', { set: 'snownight', tr: 1 }], ['lift', { k: 'ice' }]], vault: [['walk', { hall: 1 }], ['drop', { set: 'dawn', land: 'dunes', back: 'facade' }], ['corridor', { gold: 1 }], ['pods', {}]], bloom: [['drop', { set: 'meadow', land: 'meadow', back: 'farm' }], ['walk', { green: 1, set: 'meadow' }]], city: [['van', { set: 'city' }], ['rope', { set: 'city', city: 1 }], ['apc', { set: 'city', city: 1 }]] };
const CHAT = [[['wick', 'Bet you a ration bar I kick the first door.'], ['quill', 'Nobody has ever taken that bet.']], [['moth', 'I fixed the radio. Now it only plays one song.'], ['wick', 'It is a good song.']], [['rook', 'Did everybody go before we left?']], [['quill', 'Quiet, please. I am counting.'], ['wick', 'Counting what?'], ['quill', 'Interruptions.']], [['moth', 'Weather is bad. Company is worse.']], [['rook', 'Same as last time, but better.'], ['wick', 'Last time I fell in a hole.'], ['rook', 'That is the better part.']], [['wick', 'My boots squeak.'], ['quill', 'We know.']], [['rook', 'Check the brother next to you.'], ['moth', 'He is asleep.'], ['rook', 'Then he is ready.']]];
// sounds: [seconds, bed or cue]. beds loop until the next bed
const CUE = {
  pod: () => ['0 bed:hum', '3.4 bed:engine', '7.1 bed:hum', '7.58 impact', '8.62 weld', '8.9 weld', '9.2 weld', '9.5 weld', '9.95 boom', '10.5 step', '10.9 step', '11.3 step'],
  apc: o => [`0 bed:${o.tr ? 'crawl' : 'engine'}`, '7.7 bed:' + (o.city ? 'rain' : 'wind'), '7.8 ramp', '8.6 clank', '8.95 step', '9.4 step', '9.9 step', '10.5 step', '11.2 step'],
  rope: o => ['0 bed:heli', '5.55 chime', '7.95 thud', '8.2 thud', '8.9 thud', '9.15 thud', '9.8 step', '10.7 bed:' + (o.city ? 'rain' : 'wind'), '10.8 step', '11.5 step'],
  tram: () => ['0 bed:train', '6.9 brake', '8.45 bed:hum', '8.6 chime', '8.7 ramp', '9.1 step', '9.5 step', '10 step', '10.6 step'],
  drop: () => ['0 bed:heli', '6.15 chime', '7.9 ramp', '8.7 clank', '8.9 step', '9.4 step', '9.9 step', '10.4 step', '11 step', '11.5 bed:wind'],
  walk: o => ['0 bed:' + (o.hall ? 'hum' : 'wind'), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(i => (.3 + i * .72) + ' step')],
  lift: () => ['0 bed:lift', '8.5 bed:hum', '8.55 clank', '8.85 chime', '8.95 ramp', '10 step', '10.5 step'],
  hangar: o => o.short ? ['0 bed:heli', '1.3 ramp', '2 clank', '2.4 step', '3.6 bed:hum', '4 step', '4.7 step', '5.4 step', '6.1 step', '6.8 step', '7.5 step'] : ['0 bed:hum', '3.5 bed:heli', '4.8 ramp', '5.6 clank', '7.1 bed:hum', '7.5 step', '8.2 step', '8.9 step', '9.6 step', '10.3 step', '11 step'],
  skiff: () => ['0 bed:heli', '7.75 spring', '8.7 thud', '9.25 thud', '9.8 thud', '10.2 step'],
  pods: () => ['0 bed:fire', '3.6 bed:fire', '6.8 bed:fire', '7.34 boom', '7.4 bed:wind', '8.05 impact', '8.25 clank', '8.68 impact', '8.8 step', '9.3 step', '9.9 step', '10.5 step'],
  corridor: () => ['0 bed:hum', ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => (.4 + i * .92) + ' step')],
  hauler: () => ['0 bed:putt', '9 bed:wind', '9.4 thud', '9.8 thud', '10.2 thud', '10.6 thud', '11 step', '11.6 step'],
  van: o => ['0 bed:engine', ...(o.amb ? ['.4 siren', '1.6 siren', '2.8 siren', '4.2 siren'] : []), '8.1 bed:rain', '8.4 clank', '8.9 step', '9.4 step', '9.9 step', '10.5 step'],
  armada: () => ['0 bed:heli', '4.4 bed:heli', '8 bed:hum', ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => (8.1 + i * .36) + ' step')],
  ridge: o => ['0 bed:' + (o.city ? 'rain' : 'wind'), '5 tick', '6.6 reload', '9 step', '9.8 step', '10.6 step'],
  handle: () => ['0 bed:hum', '.4 step', '1.1 step', '1.8 step', '2.5 step', '3.2 step', '4.3 step', '6.9 step', '9.9 clank', '11.5 creak', '12.6 chime'],
  vent: () => ['0 bed:hum', '.8 creak', '1.5 creak', '2.4 clank', '4.6 step', '7.8 step', '8.6 step', '9.4 step', '10.2 step'],
};
const Cine = (() => {
  let box, cv, cap, sub, on = null, raf = 0;
  const el = () => { if (box) return; box = document.createElement('div'); box.id = 'cine'; box.innerHTML = '<div id="cineV"></div><i class="lb t"></i><i class="lb b"></i><div id="cineC"></div><div id="cineS" aria-live="polite"></div><button id="cineX">Skip</button>'; document.body.appendChild(box); cap = box.querySelector('#cineC'); sub = box.querySelector('#cineS'); box.addEventListener('click', () => { if (on && on.t0 && performance.now() - on.t0 > 250) { Snd.hush(); stop(); } }); };
  const pick = m => { if (ENTRY[m.id]) return ENTRY[m.id]; let h = 7; for (const c of String(m.name) + (m.contract || 0)) h = (h * 31 + c.charCodeAt(0)) % 99991; const L = ENTRY_BY[m.biome] || ENTRY_BY.ship, e = L[h % L.length], c = CHAT[(h >> 3) % CHAT.length]; return [e[0], e[1], c.map((x, i) => [3.7 + i * 1.9, ...x])]; };
  const able = () => R.ok || (R.init(), R.ok);
  const stop = () => { if (!on || on.end) return; on.end = performance.now(); Snd.bed(null, .3); box.classList.add('out'); const d = on.done; setTimeout(() => { try { d(); } finally { box.classList.add('gone'); setTimeout(() => { cancelAnimationFrame(raf); box.hidden = true; box.classList.remove('out', 'gone'); if (R.cv.parentNode && R.cv.parentNode.id == 'cineV') R.cv.remove(); on = null; Studio.hold = false; }, 420); } }, 260); };
  const size = () => { const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight, d = Math.min(devicePixelRatio || 1, 2) * on.q; return [Math.round(w * d), Math.round(h * d)]; };
  const draw = (t, plain) => { let i = 0, a = 0; while (i < on.S.length - 1 && t >= a + on.S[i][0]) a += on.S[i++][0]; const u = Math.min(t - a, on.S[i][0]), [W, H] = size(); on.C.t = t; on.shot = i; R.begin({ eye: [0, 1, 5], at: [0, 0, 0] }); const v = Scenes.fit(on.S[i][1](u, u / on.S[i][0]), W / H); R.view({ ...v, time: t, line: v.line || 1.4 }); R.end(W, H, { vig: .45, grain: .035 }); };
  const loop = now => { raf = requestAnimationFrame(loop); if (!on) return; if (!R.ok) { stop(); return; }
    if (on.warm.length) { const n = performance.now(); try { do { draw(on.warm.shift()); } while (on.warm.length && performance.now() - n < 60); } catch (e) { console.error(e); stop(); } if (!on || on.end) return; if (!on.warm.length) { on.last = 0; } return; }
    if (now - on.open < 1100) return; if (!on.t0) { on.t0 = performance.now(); box.classList.add('go'); on.last = now; }
    const dt = Math.min(.1, (now - on.last) / 1000); on.last = now; on.t += Math.min(dt, .067); on.slow = on.slow * .92 + dt * 1000 * .08; if (on.slow > 30 && now - on.qt > 700 && on.q > .5) { on.q *= .84; on.qt = now; }
    while (on.fx.length && on.t >= on.fx[0][0]) { const c = on.fx.shift()[1]; c.startsWith('bed:') ? Snd.bed(c.slice(4), .35) : Snd.play(c); }
    let L = null; for (const l of on.say) if (on.t >= l[0]) L = l; if (L && on.t > L[0] + (L[4] ? L[4] + .4 : 1.5 + L[2].length * .055)) L = null; if (L != on.L) { on.L = L; sub.innerHTML = L ? `<b style="color:${(WHO[L[1]] || {}).c || '#fff'}">${WHO[L[1]] ? Story.name(L[1]) : ''}</b><p>${L[2]}</p>` : ''; sub.className = L ? 'on' : ''; if (L) L[3] ? Snd.speak(L[3], true) : Snd.play('radio'); }
    if (on.t > 3.1 && !on.cg) { on.cg = 1; cap.classList.add('off'); }
    try { if (!on.end || performance.now() - on.end < 260) draw(Math.min(on.t, on.len - .001)); } catch (e) { console.error(e); stop(); return; }
    if (on.t >= on.len) stop(); };
  return { get on() { return !!on; }, pick, able, stop, len: k => k, 
    play(m, looks, done) { if (on) return; el(); const ids = looks.map(l => l.id), [k, o, say] = pick(m), C = { L: looks, n: ids.length, o: { ...o }, t: 0 }, S = Scenes[k](C), len = S.reduce((a, s) => a + s[0], 0), have = say.map(l => [l[0], ...Story.voice(l[1], l[2])]).filter(l => ids.includes(l[1]) || !['rook', 'wick', 'quill', 'moth', 'pip'].includes(l[1])); for (let i = 0, end = 0; i < have.length; i++) { const k = Story.key(have[i][1], have[i][2]), d = k ? VPACK[k][3] : 0; if (k) { have[i] = [Math.max(have[i][0], end), have[i][1], have[i][2], k, d]; end = have[i][0] + d + .12; Snd.fetchLine(k); } } let a = 0; const warm = []; for (const [d] of S) { warm.push(a + d * .35, a + d * .8); a += d; } const E0 = ENTRY[m.id] ? '' : (m.contract ? 'Contract' : '');
      on = { S, C, len, say: have, fx: CUE[k](o).map(s => { const j = s.indexOf(' '); return [+s.slice(0, j), s.slice(j + 1)]; }).sort((p, q) => p[0] - q[0]), warm, done, t: 0, open: performance.now(), q: Cine.q || 1, slow: 16, qt: 0, end: 0 }; Studio.hold = true; box.hidden = false; box.className = ''; cap.className = ''; sub.className = ''; sub.innerHTML = ''; cap.innerHTML = `<h2>${m.name}</h2><p>${m.place || E0}</p>`; R.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; box.querySelector('#cineV').appendChild(R.cv); Snd.start(); Snd.duck(.6); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    // for tests: show one moment
    peek(m, looks, t, W, H) { const [k, o] = pick(m); on = { q: 1, C: { L: looks, n: looks.length, o: { ...o }, t } }; on.S = Scenes[k](on.C); box = { clientWidth: W, clientHeight: H }; draw(t); on = null; box = null; return R.cv; } };
})();
