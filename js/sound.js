/* sound.js: every sound is synthesised here, there are no audio files. */
YT.sound = function () {
  let ac, out, wet, noise, on = true, loops = {}, step = 0, next = 0, mood = {}, timer;
  const hz = n => 196 * Math.pow(2, n / 12); // Sa = G3
  // an original lullaby in Bhupali: [note, eighths]
  const LUL = [[7, 2], [9, 1], [7, 3], [4, 2], [7, 1], [4, 3], [2, 2], [4, 1], [2, 2], [0, 1], [2, 3], [-3, 3], [4, 2], [7, 1], [9, 3], [12, 2], [9, 1], [7, 3], [9, 1], [7, 1], [4, 1], [2, 2], [-3, 1], [0, 6]];
  const TOT = LUL.reduce((s, a) => s + a[1], 0), at = {}; { let k = 0; for (const [n, d] of LUL) { at[k] = [n, d]; k += d; } }
  function init() {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; out = ac.createGain(); out.gain.value = 0; out.connect(comp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .5; wet.connect(cv).connect(out);
    const loop = (name, type, f, q) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); loops[name] = g.gain; };
    loop('rain', 'bandpass', 2600, .35); loop('rainlow', 'lowpass', 420, .5); loop('room', 'lowpass', 190, .4); loop('wind', 'bandpass', 520, 1.1); loop('train', 'lowpass', 260, 2.2); loop('crowd', 'bandpass', 740, .8);
    { const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210; g.gain.value = 0; f.connect(g).connect(out); loops.dark = g.gain; for (const n of [-24, -23.93, -21, -17]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.connect(f); o.start(); } }
    const dr = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; dr.gain.value = 0; lp.connect(dr); dr.connect(out); dr.connect(wet); loops.drone = dr.gain;
    for (const [n, a] of [[-12, .5], [-12.06, .4], [-5, .28], [0, .2]]) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); g.gain.value = a; l.frequency.value = .13 + Math.random() * .2; lg.gain.value = a * .5; l.connect(lg).connect(g.gain); o.connect(g).connect(lp); o.start(); l.start(); }
    next = ac.currentTime + .1; timer = setInterval(sched, 60); set(on);
  }
  const env = (t, a, d, v, dest, send = .3) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(dest || out); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(wet); } return g; };
  const osc = (t, f, d, type, g) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(t + d + .1); return o; };
  const live = () => ac && on && ac.state === 'running';
  const voices = { // hum formants: whose throat it is
    mother: [1, [[330, 7, 1], [900, 9, .22], [2500, 10, .05]]], father: [.5, [[270, 6, 1], [750, 9, .3], [2200, 10, .04]]], child: [2, [[480, 6, 1], [1200, 9, .2], [2900, 10, .05]]]
  };
  function hum(t, n, d, v, who = 'mother') {
    const [oct, F] = voices[who], g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .14); g.gain.setValueAtTime(v, t + Math.max(.15, d - .16)); g.gain.linearRampToValueAtTime(0, t + d + .06); g.connect(out); const s = ac.createGain(); s.gain.value = .6; g.connect(s).connect(wet);
    const o = ac.createOscillator(); o.type = 'sawtooth'; const f = hz(n) * oct; o.frequency.setValueAtTime(f * .975, t); o.frequency.linearRampToValueAtTime(f, t + .13); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.1; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .009, t + .5); l.connect(lg).connect(o.frequency);
    for (const [q, Q, a] of F) { const b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = Q; k.gain.value = a * 2.6; o.connect(b).connect(k).connect(g); } o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1);
  }
  function pluck(t, n, v, d = 1.2) { const g = env(t, .003, d, v, null, .45), b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(4200, t); b.frequency.exponentialRampToValueAtTime(700, t + d * .6); b.connect(g); osc(t, hz(n), d, 'triangle', b); osc(t, hz(n) * 2.003, d * .6, 'triangle', b); }
  function tabla(t, k, v) { const g = env(t, .002, k ? .2 : .34, v, null, .12), o = osc(t, k ? 420 : 128, .4, 'sine', g); o.frequency.exponentialRampToValueAtTime(k ? 380 : 78, t + .16); if (k) osc(t, 846, .2, 'sine', env(t, .001, .09, v * .5, null, .1)); }
  function hit(t, f, v, d = .06, q = 5) { const s = ac.createBufferSource(); s.buffer = noise; const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(t, .001, d, v * 3.2, null, .16)); s.start(t, Math.random()); s.stop(t + d + .05); }
  function sched() {
    if (!live()) { if (ac) next = Math.max(next, ac.currentTime + .1); return; }
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .22) {
      const m = mood, e = 60 / (m.tempo || 66) / 2, k = step % TOT, t = next, h = at[k];
      if (h) {
        const L = h[1] * e; if (m.hum > .02) hum(t, h[0], L * .95, m.hum * .16); if (m.father > .02) hum(t, h[0], L * .95, m.father * .16, 'father'); if (m.child > .02) hum(t, h[0], L * .95, m.child * .09, 'child');
        if (m.pluck > .02) { pluck(t, h[0] + 12, m.pluck * .13, 1.8); }
      }
      if (m.pluck > .02 && k % 3 === 0) pluck(t, [0, -5, -3, -8][(k / 3 | 0) % 4] - 0, m.pluck * .09, 1.6);
      if (m.beat > .02) { const p = [1, 0, 1, 1, 0, 1, 1, 0][step % 8], q = step % 8; tabla(t, p, m.beat * (q % 4 ? .13 : .22)); if (q === 3 || q === 6) tabla(t + e / 2, 1, m.beat * .08); const r = [0, 4, 7, 9, 12, 9, 7, 4, 2, 7, 9, 12, 14, 12, 9, 7][step % 16]; pluck(t, r + 12, m.beat * .1, .5); }
      if (m.crackle > .02 && Math.random() < .35) hit(t + Math.random() * .2, 3000 + Math.random() * 3000, m.crackle * .02 * Math.random(), .015, 2);
      next += e; step++;
    }
  }
  const glide = (p, v, s = .5) => p.setTargetAtTime(v, ac.currentTime, s);
  function set(v) { on = v; if (ac) { if (v) ac.resume(); glide(out.gain, v ? .85 : 0, .15); } }
  return {
    init, set, get on() { return on; }, get ready() { return !!ac; },
    mood(m) { mood = m; if (!ac) return; glide(loops.rain, m.rain * .11); glide(loops.rainlow, m.rain * .2); glide(loops.room, m.room * .05); glide(loops.wind, m.wind * .035); glide(loops.drone, m.drone * .034, 1.2); glide(loops.dark, m.dark * .085, .7); glide(loops.train, m.train * .32); glide(loops.crowd, m.train * .05); },
    rattle() { if (live()) for (let i = 0; i < 3; i++) hit(ac.currentTime + i * .035 + Math.random() * .02, 1500 + Math.random() * 1700, .1 + Math.random() * .1, .03, 7); },
    knock(v = .3) { if (!live()) return; const t = ac.currentTime; hit(t, 1100 + Math.random() * 300, v * .7, .05, 4); osc(t, 210, .1, 'sine', env(t, .001, .09, v * .6)); },
    tock(v, pitch) { if (!live()) return; const t = ac.currentTime, o = osc(t, 520 * pitch, .1, 'sine', env(t, .001, .07, v * .22, null, .2)); o.frequency.exponentialRampToValueAtTime(330 * pitch, t + .06); hit(t, 1700 * pitch, v * .1, .025, 3); },
    bell() { if (live()) for (let k = 0; k < 4; k++) for (const [r, a, d] of [[1, 1, 1.8], [2.02, .6, 1.2], [2.76, .5, .9], [5.4, .3, .35]]) osc(ac.currentTime + k * .34, 740 * r, d, 'sine', env(ac.currentTime + k * .34, .002, d, a * .075, null, .4)); },
    six() { if (live()) [0, 4, 7, 12].forEach((n, i) => pluck(ac.currentTime + i * .085, n + 12, .15, 1.8)); },
    whoosh(v = .4) { if (!live()) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = 1.4; b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(1500, t + .35); b.frequency.exponentialRampToValueAtTime(220, t + .9); s.connect(b).connect(env(t, .3, .6, v)); s.start(t); s.stop(t + 1); },
    thud() { if (!live()) return; const t = ac.currentTime, o = osc(t, 110, .7, 'sine', env(t, .002, .6, .8)); o.frequency.exponentialRampToValueAtTime(38, t + .4); hit(t, 700, .7, .12, 1); },
    snap() { if (!live()) return; const t = ac.currentTime; hit(t, 2600, .5, .04, 1); pluck(t, 26, .22, .5); const o = osc(t + .02, 900, .7, "triangle", env(t + .02, .01, .6, .07)); o.frequency.exponentialRampToValueAtTime(120, t + .7); },
    note(n, v) { if (live()) pluck(ac.currentTime, n, v, 1.9); },
    low() { if (live()) [3, 0, -5].forEach((n, i) => pluck(ac.currentTime + i * .17, n, .15, 1.8)); },
    pop() { if (!live()) return; const t = ac.currentTime; hit(t, 900, .3, .05, 3); pluck(t + .03, [12, 16, 19, 21, 24][Math.random() * 5 | 0], .1, 1.2); },
    home() { if (live()) [0, 7, 12, 16, 19, 24].forEach((n, i) => pluck(ac.currentTime + i * .22, n, .13, 3.4)); }
  };
};
