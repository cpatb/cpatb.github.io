// A plucked steel string (Karplus-Strong), a count-in click and a clock for timing taps.
const Sound = (() => {
  let ctx, bus, voices = {}, loose = [];
  const cache = {};
  function start() {
    if (!ctx) {
      // Without this, an iPhone with the ring switch on silent plays nothing.
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
      bus = body(ctx, ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume();
    return ctx;
  }
  // The guitar's body: cut the rumble, lift the low resonances and the pick.
  function body(c, out) {
    const f = (type, freq, gain, q = 1) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = freq; b.gain.value = gain; b.Q.value = q; return b; };
    const chain = [f("highpass", 65, 0, .7), f("peaking", 110, 4, 1.2), f("peaking", 220, 3, 1.2), f("peaking", 2600, 3, .8)], comp = c.createDynamicsCompressor(), g = c.createGain();
    comp.threshold.value = -22; comp.ratio.value = 8; comp.attack.value = .002; g.gain.value = 1.3;
    chain.concat(comp, g).reduce((a, b) => (a.connect(b), b)).connect(out);
    return chain[0];
  }
  // One string as samples. The loop is N samples plus the filter's delay plus an allpass for the fraction, so it stays in tune.
  function string(m, sr) {
    const f = T.hz(m), len = Math.floor(sr * (m < 55 ? 3.6 : 3.2)), out = new Float32Array(len);
    const b = .38, w = 2 * Math.PI * f / sr, fd = Math.atan2(b * Math.sin(w), 1 - b + b * Math.cos(w)) / w;
    let N = Math.floor(sr / f - fd), d = sr / f - fd - N;
    if (d < .2) { N--; d++; }
    const C = (1 - d) / (1 + d), g = 10 ** (-3 / (f * (7.2 - (m - 40) * .085)));
    const noise = new Float32Array(N), line = new Float32Array(N);
    let seed = 7 + m, lp = 0, mean = 0;
    for (let i = 0; i < N; i++) { seed = (seed * 16807) % 2147483647; lp += .75 * (seed / 1073741823.5 - 1 - lp); noise[i] = lp; }
    const pick = Math.max(1, Math.round(N * .14));
    for (let i = 0; i < N; i++) { line[i] = noise[i] - .9 * noise[(i - pick + N) % N]; mean += line[i] / N; }
    for (let i = 0; i < N; i++) line[i] -= mean;
    let p = 0, px = 0, pl = 0, pa = 0, top = 0;
    for (let i = 0; i < len; i++) {
      const x = line[p], l = (1 - b) * x + b * px, a = C * l + pl - C * pa;
      px = x; pl = l; pa = a; line[p] = g * a; out[i] = x; top = Math.max(top, Math.abs(x)); p = p + 1 === N ? 0 : p + 1;
    }
    const fade = Math.floor(sr * .15);
    for (let i = 0; i < len; i++) out[i] *= (.42 + Math.min(.5, (m - 40) * .018)) / top * // thin strings need a lift to sound as loud
      Math.min(1, i / 30, (len - i) / fade);
    return out;
  }
  function buffer(m) {
    if (cache[m]) return cache[m];
    const a = string(m, ctx.sampleRate), b = ctx.createBuffer(1, a.length, ctx.sampleRate);
    b.getChannelData(0).set(a);
    return cache[m] = b;
  }
  function pluck(cell, when = 0, vol = 1) {
    start();
    const t = Math.max(ctx.currentTime, when), s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer(T.midi(cell)); g.gain.value = vol; s.connect(g).connect(bus);
    // A string can only hold one note, so a new pluck stops the last one.
    const old = voices[cell[0]];
    if (old) { old.g.gain.setValueAtTime(old.v, t); old.g.gain.linearRampToValueAtTime(0, t + .02); try { old.s.stop(t + .03); } catch (e) {} }
    s.start(t); voices[cell[0]] = { s, g, v: vol }; loose.push(s); s.onended = () => { loose = loose.filter(x => x !== s); };
  }
  // Several strings at once: together for two, rolled for a chord.
  function notes(cells, when, up) {
    start();
    const a = [...cells].sort((x, y) => up ? y[0] - x[0] : x[0] - y[0]), gap = a.length > 2 ? up ? .009 : .014 : 0;
    a.forEach((c, i) => pluck(c, (when || ctx.currentTime) + i * gap, a.length > 2 ? up ? .5 : .62 : a.length > 1 ? .8 : 1));
  }
  function click(when, accent) {
    start();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = Math.max(ctx.currentTime, when);
    o.frequency.setValueAtTime(accent ? 1900 : 1300, t); g.gain.setValueAtTime(.45, t); g.gain.exponentialRampToValueAtTime(.001, t + .05);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .06); loose.push(o);
  }
  function hush() {
    if (!ctx) return;
    for (const k in voices) { const v = voices[k]; v.g.gain.cancelScheduledValues(0); v.g.gain.setTargetAtTime(0, ctx.currentTime, .015); }
    loose.forEach(s => { try { s.stop(ctx.currentTime + .08); } catch (e) {} });
    loose = []; voices = {};
  }
  // The audio clock at the moment of a tap, counting what had reached the speaker by then.
  function heard(stamp) {
    const now = performance.now(), p = stamp && Math.abs(now - stamp) < 500 ? stamp : now;
    const o = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null, plain = ctx.currentTime - (now - p) / 1000 - (ctx.outputLatency || 0);
    if (o && o.contextTime > 0 && o.performanceTime > 0) { const t = o.contextTime + (p - o.performanceTime) / 1000; if (Math.abs(t - plain) < .4) return t; }
    return plain;
  }
  return { start, pluck, notes, click, hush, heard, string, body, now: () => start().currentTime };
})();
