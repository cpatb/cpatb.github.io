// Screens, progress and review. Lessons are in lessons.js, sound is in sound.js.
(() => {
  const $ = i => document.getElementById(i), KEY = "guitar-1";
  const { STR, SHAPE, WAY, midi, name, above, cells, role, eq, hz, list, slot, judge, median, steps } = T;
  let S = {};
  try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const mt = S.mt || (S.mt = {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
  const ITEMS = LESSONS.flatMap(s => s.items), setOf = it => LESSONS.find(s => s.items.includes(it));
  // Reviews come due at midnight, so an evening session and a morning one both count.
  const inDays = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); };
  const GAP = [1, 3, 7, 21];
  const due = () => ITEMS.filter(i => { const m = mt[i.id]; return m && m.lv != null && m.lv < 4 && m.due <= Date.now(); });
  const left = s => s.items.filter(i => !mt[i.id]);

  let R = null, Q = null, st = null, tok = 0, until = 0, beatRun = null, tuning = null, F = { lo: 1, root: null, cell: null, ch: null };

  // ---- sound
  function quiet() { tok++; until = 0; Sound.hush(); if (st) st.show = st.at = null; clearInterval(tuning && tuning.t); tuning = null; }
  function play(ev, bpm = 92, done) {
    if (!ev || !ev.length) return;
    quiet();
    const me = tok, t0 = Sound.now() + .08, sec = 60 / bpm;
    let t = 0;
    for (const e of ev) {
      Sound.notes(e.c, t0 + t * sec, e.up);
      if (e.show || e.at != null) setTimeout(() => { if (me === tok && st) { st.show = e.show; st.at = e.at; st.saying = e.say; neck(); say(); } }, (t * sec + .08) * 1000);
      t += e.b;
    }
    until = t0 + t * sec;
    setTimeout(() => { if (me === tok) { until = 0; if (st && (st.show || st.at != null)) { st.show = st.saying = st.at = null; neck(); say(); } if (done) done(); } }, (t * sec + .2) * 1000);
  }
  // What each letter of a rhythm sounds like in the demos.
  const HIT = { Tap: [[3, 0]], Down: cells("Em"), Up: cells("Em").slice(3), Bass: [[1, 3]], Strum: cells("C").slice(2), Thumb: [[0, 0]], Fingers: [[4, 0], [5, 0]] };
  function playBeat(r, pads, bpm, meter, bars, count) {
    quiet();
    const me = tok, sec = 60 / bpm, t0 = Sound.now() + .1, lead = count ? meter : 0;
    for (let i = 0; i < lead + bars * meter; i++) Sound.click(t0 + i * sec, i % meter === 0);
    for (let b = 0; b < bars; b++) [...r].forEach((c, i) => { const p = pads.find(x => x[0] === c); if (p) Sound.notes(HIT[p], t0 + (lead + b * meter + i / 2) * sec, p === "Up"); });
    until = t0 + (lead + bars * meter) * sec;
    setTimeout(() => { if (me === tok) until = 0; }, (until - t0 + .1) * 1000);
  }

  // ---- the neck
  function neckHTML({ lo = 1, n = 5, letters, small, staff, marks = [] }) {
    const cols = S.lefty ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5], rows = [0, ...Array.from({ length: n }, (_, i) => lo + i)], W = [7, 6, 5, 4, 3, 2];
    let h = "";
    for (const f of rows) cols.forEach((s, x) => {
      const m = marks.filter(k => k.c[0] === s && k.c[1] === f).pop();
      const dot = ([3, 5, 7, 9].includes(f) && x === 2) || (f === 12 && (x === 1 || x === 3));
      const label = `${STR[s]} string, ${f ? "fret " + f : "open"}${m && m.l ? ", " + m.l : ""}`;
      h += `<button data-c="${s},${f}" class="${f ? "" : "o" + (lo > 1 ? " gap" : "")}${dot ? " dot" : ""}" style="--w:${W[s]}px" aria-label="${esc(label)}">${m ? `<i class="${m.k}">${esc(m.l)}</i>` : ""}</button>`;
    });
    const head = cols.map(s => `<span>${letters ? STR[s].slice(-1) : ""}</span>`).join("");
    return `<div class="neck${staff ? " with" : small ? " small" : ""}" style="--rows:${rows.length};--staff:${Math.round(staff || 0)}px"><div class="hd" aria-hidden="true">${head}</div><div class="no" aria-hidden="true">${rows.map(f => `<span>${f || ""}</span>`).join("")}</div><div class="fb" role="group" aria-label="Guitar neck">${h}</div></div>`;
  }
  const nameOf = c => Q.name ? Q.name(c) : name(midi(c));
  function marksNow() {
    if (st.show) return st.show;
    let m = [];
    if (Q.k === "try") m = Q.seq.map((c, i) => i < st.step ? { c, l: name(midi(c)), k: i || Q.seq.length > 3 ? "note" : "root" } : i === st.step ? { c, l: "", k: "next" } : null).filter(Boolean);
    else if (Q.k === "echo") m = [...Q.marks, ...Q.seq.slice(0, st.step).map(c => ({ c, l: name(midi(c)), k: "root" }))];
    else m = [...(Q.marks || [])];
    if (st.ph === "done" && Q.after && Q.after.marks) return Q.after.marks;
    m.push(...st.sel.map(c => ({ c, l: Q.only ? "" : st.ph === "done" ? nameOf(c) : "", k: st.ph === "done" ? "root" : "pick" })));
    if (st.ph === "done" && Q.ans) m.push(...Q.ans.map(c => ({ c, l: nameOf(c), k: "root" })));
    m.push(...st.bad.map(c => ({ c, l: nameOf(c), k: "bad" })));
    if (st.ph === "done" && st.got) m.push({ c: st.got, l: nameOf(st.got), k: (Q.marks || []).some(x => x.k === "root") ? "note" : "root" });
    if (st.ph === "ask" && st.miss > 2) { const a = Q.k === "tap" ? spots().find(Q.ok) : Q.k === "echo" ? Q.seq[st.step] : null; if (a && !(Q.k === "tap" && Q.only)) m.push({ c: a, l: "", k: "next" }); else if (a) m.push({ c: a, l: nameOf(a), k: "next" }); }
    return m;
  }
  const spots = () => { const a = []; for (let f = 0; f <= (Q.lo || 1) + (Q.n || 5) - 1; f++) if (!f || f >= (Q.lo || 1)) for (let s = 0; s < 6; s++) a.push([s, f]); return Q.only || a; };
  function neck() {
    const sheet = Q.staff && Staff.draw(Q.staff(st)), tall = sheet ? sheet.h * Math.min(400, $("say").clientWidth || 358) : 0;
    $("sf").hidden = !sheet; if (sheet) $("sf").innerHTML = sheet.html;
    const hide = Q.noNeck || Q.k === "beat" || Q.beat || Q.plain && st.ph !== "done" || Q.ear && st.ph !== "done" && !st.show;
    $("bd").hidden = !!(hide || (Q.plain && !Q.after));
    if (!$("bd").hidden) $("bd").innerHTML = neckHTML({ lo: Q.lo, n: Q.n, letters: Q.letters || st.ph === "done" || Q.ear, small: Q.k === "pick" || Q.k === "real" && Q.n > 5, staff: tall, marks: marksNow() });
  }

  // ---- lessons
  const graded = () => Q.k !== "try" && Q.k !== "real";
  function begin(set, items) {
    R = { set, items, i: 0, good: 0 };
    if (set) { S.set = set.id; const k = items.findIndex(i => !mt[i.id]); R.i = k < 0 ? 0 : k; R.again = k < 0; }
    R.res = items.map(i => !R.again && set && mt[i.id] ? (mt[i.id].first ? "y" : "n") : "");
    save(); load(); show("play");
  }
  function load() {
    quiet(); stopBeat();
    const it = R.items[R.i];
    if (!it) { Q = null; end(); return; }
    const m = mt[it.id], n = it.v.length;
    let k = 0;
    if (m && n > 1) do k = Math.floor(Math.random() * n); while (k === (m.vi || 0));
    Q = it.q(it.v[k]);
    st = { ph: "ask", miss: 0, sel: [], bad: [], step: 0, got: null, msg: "", vi: k, no: [], tries: 0, tip: !!it.h && !m };
    draw();
    if (Q.ear || Q.k === "echo" && !Q.read || Q.rhythm && Q.a.includes("&") || Q.rhythm && Q.t.startsWith("Which")) hear();
  }
  function miss(msg, bad) { st.miss++; st.msg = msg; st.bad = bad || []; if (st.miss > 1) st.tip = true; draw(); }
  function solve(msg) {
    const it = R.items[R.i], m = mt[it.id], first = st.miss === 0;
    st.ph = "done"; st.bad = []; st.msg = msg;
    R.res[R.i] = first ? "y" : "n"; if (first) R.good++;
    const o = mt[it.id] = { first: m ? m.first : first, vi: st.vi };
    if (m && m.lv != null) { o.lv = m.lv; o.due = m.due; }
    if (graded()) {
      if (!first) { o.lv = 0; o.due = inDays(GAP[0]); }
      else if (!R.set) { o.lv = (m.lv || 0) + 1; if (o.lv < 4) o.due = inDays(GAP[o.lv]); }
    }
    save(); draw();
    const after = Q.chord ? (Q.hear = [{ c: st.sel, b: 3 }]) : Q.after && Q.after.hear || (Q.k === "tap" ? Q.hear : null), me = tok;
    if (after) setTimeout(() => { if (me === tok && st.ph === "done") play(after); }, 650);
  }
  function tap(c) {
    if (until) { quiet(); }
    Sound.pluck(c);
    if (st.ph !== "ask" || Q.only && !Q.only.some(x => eq(x, c))) return;
    if (Q.k === "try") { if (eq(c, Q.seq[st.step])) { st.step++; if (st.step === Q.seq.length) solve(Q.why); else draw(); } }
    else if (Q.k === "tap") { if (Q.ok(c)) { st.got = c; solve(typeof Q.why === "function" ? Q.why(c) : Q.why); } else miss(Q.bad(c), [c]); }
    else if (Q.k === "many") {
      st.bad = []; st.msg = "";
      const had = st.sel.some(x => eq(x, c));
      st.sel = had ? st.sel.filter(x => !eq(x, c)) : [...st.sel.filter(x => !Q.one || x[0] !== c[0]), c];
      draw();
    } else if (Q.k === "echo") {
      const want = Q.seq[st.step], d = midi(c) - midi(want);
      if (!d) { st.step++; st.bad = []; st.msg = ""; if (st.step === Q.seq.length) solve(Q.why); else draw(); }
      else miss(Q.bad ? Q.bad(c, st.step) : st.step ? `Too ${d > 0 ? "high" : "low"}. Note ${st.step + 1} is ${d > 0 ? "lower" : "higher"} than that.` : "Start with the marked note.", [c]);
    }
  }
  function choose(o) {
    if (st.ph !== "ask" || st.no.includes(o)) return;
    if (o === Q.a) { if (until && !Q.ear) quiet(); solve(Q.why); }
    else { st.no.push(o); miss(Q.bad(o)); if (Q.badHear) play(Q.badHear); }
  }
  function next() {
    if (!Q) { const i = LESSONS.indexOf(R.set); if (R.set && i < LESSONS.length - 1) begin(LESSONS[i + 1], LESSONS[i + 1].items); else show(R.set ? "list" : "home"); return; }
    if (st.ph === "done") { R.i++; load(); }
    else if (Q.k === "many") { const r = Q.check(st.sel); if (r.ok) solve([r.msg, Q.why].filter(Boolean).join(" ")); else miss(r.msg, r.bad); }
    else if (Q.k === "real") solve("");
    else if (Q.k === "beat") beatStart();
    if (Q && Q.k === "real" && st.ph === "done") { R.i++; load(); }
  }
  function hear() {
    if (!Q) { begin(R.set, R.items); return; }
    if (until) { quiet(); neck(); say(); return; }
    if (Q.rhythm) playBeat(Q.rhythm, Q.rhythm.match(/U/) && !Q.t.startsWith("Which") ? ["Down", "Up"] : ["Down", "Up"], 84, 4, 2, true);
    else if (Q.k === "beat") playBeat(Q.r, Q.pads, Q.bpm, Q.meter, 2, false);
    else play(st.ph === "ask" && Q.pre ? Q.pre : st.ph === "done" && Q.after && Q.after.hear || Q.hear, Q.bpm);
    nav();
  }

  function draw() {
    const set = R.set, n = R.items.length;
    $("nm").textContent = set ? set.n : "Review";
    $("bl").textContent = `${R.i + 1} of ${n}${set ? "" : ", from " + setOf(R.items[R.i]).n}${graded() && !st.tip && st.ph === "ask" && Q.tip ? ", no hint" : ""}`;
    $("dt").innerHTML = R.items.map((_, i) => `<i class="${R.res[i]}${i === R.i ? " c" : ""}"></i>`).join("");
    neck(); say(); answers(); grid(); nav();
  }
  function say() {
    const done = st.ph === "done";
    $("mv").textContent = st.saying || (done ? (!graded() ? "Good." : st.miss ? "That's it." : "Right.") : Q.t);
    $("tx").textContent = done ? st.msg : [st.msg || Q.x, st.tip ? Q.tip : "", st.miss > 2 && Q.k === "tap" ? "It's the blinking one." : ""].filter(Boolean).join(" ");
  }
  function answers() {
    const o = Q.cols || st.ph === "done" && Q.staff && Q.after ? [] : (Q.opts || []).filter(x => st.ph === "ask" || x === Q.a);
    $("s-play").className = Q.k + (Q.staff ? " staffed" : "");
    $("an").className = o.length === 1 || o.some(x => x.length > 16) ? "wide" : "";
    $("an").innerHTML = o.map(x => `<button data-o="${esc(x)}" class="${st.ph === "done" && x === Q.a ? "y" : st.no.includes(x) ? "n" : ""}" ${st.ph === "done" || st.no.includes(x) ? "disabled" : ""}>${esc(x)}</button>`).join("");
  }
  function nav() {
    const done = st.ph === "done", k = Q.k, he = $("he"), nx = $("nx");
    he.hidden = k === "try" ? !done : !(Q.hear || Q.rhythm || k === "beat") || !done && Q.pre && !Q.pre.length || !!beatRun;
    if (k === "try" && !(Q.after && Q.after.hear)) he.hidden = true;
    he.textContent = k === "real" ? (until ? "Stop" : "Play") : Q.ear || k === "echo" && !Q.read ? "Hear it again" : "Hear it";
    nx.hidden = !done && (k === "try" || k === "tap" || k === "pick" || k === "echo");
    nx.disabled = !done && k === "many" && !st.sel.length;
    nx.textContent = done ? "Next" : k === "many" ? "Done" : k === "real" ? "Next" : k === "beat" ? (beatRun ? "Stop" : st.tries ? "Try again" : "Start") : "Next";
    $("sk").hidden = !(k === "beat" && !done && st.tries > 1 && !beatRun);
  }
  function end() {
    stopBeat();
    const all = R.items.filter(i => i.q(i.v[0]).k !== "try" && i.q(i.v[0]).k !== "real"), ok = all.filter(i => R.res[R.items.indexOf(i)] === "y").length, last = LESSONS.indexOf(R.set) === LESSONS.length - 1;
    $("nm").textContent = R.set ? R.set.n : "Review";
    $("bl").textContent = `${ok} of ${all.length} on the first try.`;
    $("dt").innerHTML = R.res.map(r => `<i class="${r}"></i>`).join("");
    $("bd").hidden = $("rh").hidden = $("sf").hidden = true; $("an").innerHTML = "";
    $("mv").textContent = R.set ? "You finished this one." : "Nothing else is due today.";
    $("tx").textContent = ok < all.length ? "The ones you missed come back under Review tomorrow, then after 3 days, a week and three weeks." : R.set ? "You got all of them." : "Each one comes back later than it did last time.";
    $("sk").hidden = true; $("he").hidden = !R.set; $("he").textContent = "Do it again"; $("nx").hidden = false; $("nx").disabled = false; $("nx").textContent = R.set && !last ? "Next lesson" : "Menu";
    if (last && R.set) $("nx").textContent = "Lessons";
  }

  // ---- rhythm
  function grid() {
    const on = Q.k === "beat";
    $("rh").hidden = !on;
    if (!on) return;
    const w = Q.meter * 2, one = Q.pads.length > 1;
    $("gr").style.gridTemplateColumns = `repeat(${w},1fr)`;
    let h = "";
    for (let b = 0; b < Q.bars; b++) for (let i = 0; i < w; i++) {
      const c = Q.r[i], hit = st.hits && st.hits.find(x => x.i === b * w + i);
      const cls = c === "." ? "" : !hit || hit.off === undefined ? "h" : hit.good ? "h y" : "h n";
      h += `<div class="${cls}"><b>${i % 2 ? "&amp;" : i / 2 + 1}</b><small>${hit && hit.off != null ? (hit.off > 0 ? "+" : "") + hit.off : c === "." || !one ? "" : c}</small></div>`;
    }
    $("gr").innerHTML = h;
    if (!$("pd").children.length || $("pd").dataset.k !== Q.pads.join()) { $("pd").dataset.k = Q.pads.join(); $("pd").innerHTML = Q.pads.map(p => `<button data-p="${p[0]}">${p}</button>`).join(""); }
  }
  function beatStart() {
    if (beatRun) { stopBeat(); nav(); return; }
    quiet();
    const sec = 60 / Q.bpm, t0 = Sound.now() + .2, w = Q.meter * 2, from = t0 + Q.meter * sec, n = Q.bars * Q.meter;
    for (let i = 0; i < Q.meter + n; i++) Sound.click(t0 + i * sec, i % Q.meter === 0);
    const hits = [];
    for (let i = 0; i < Q.bars * w; i++) if (Q.r[i % w] !== ".") hits.push({ i, key: Q.r[i % w], at: from + i * sec / 2 });
    st.hits = null; st.msg = ""; st.tries++;
    beatRun = { hits, taps: [], t0, from, sec, w, stop: from + n * sec + .3 };
    draw();
    const me = beatRun, cellsEl = [...$("gr").children], big = $("mv");
    (function frame() {
      if (beatRun !== me) return;
      const t = Sound.heard() , k = Math.floor((t - from) / (sec / 2) + .001);
      big.textContent = t < from - .02 ? String(Math.min(Q.meter, Math.max(1, Math.floor((t - t0) / sec + .001) + 1))) : "Go";
      cellsEl.forEach((e, i) => e.classList.toggle("c", i === k));
      if (t > me.stop + (S.lag || 0)) beatEnd(); else requestAnimationFrame(frame);
    })();
  }
  function stopBeat() { if (beatRun) { beatRun = null; Sound.hush(); } }
  function pad(key, stamp) {
    const b = [...$("pd").children].find(x => x.dataset.p === key);
    if (!b) return;
    b.classList.add("d"); setTimeout(() => b.classList.remove("d"), 90);
    if (beatRun) beatRun.taps.push({ key, at: Sound.heard(stamp) }); else Sound.notes(HIT[b.textContent]);
  }
  function beatEnd() {
    const r = beatRun, TOL = 90;
    beatRun = null;
    // The delay between the phone's clock and what you hear is the same every time, so measure it once.
    const fresh = Q.first || S.lag == null;
    if (fresh && r.taps.length > 3) {
      const off = judge(r.hits, r.taps, r.sec * (Q.first ? .48 : .24)).hits.filter(h => h.off !== null).map(h => h.off);
      if (off.length > 3) { S.lag = Math.max(-.1, Math.min(.35, median(off) / 1000)); save(); }
    }
    const lag = S.lag || 0, J = judge(r.hits, r.taps.map(t => ({ ...t, at: t.at - lag })).filter(t => t.at > r.from - r.sec / 2), Math.min(.2, r.sec * .24));
    J.hits.forEach(h => { h.wrong = h.off !== null && h.pad !== h.key; h.good = h.off !== null && !h.wrong && Math.abs(h.off) <= TOL; });
    st.hits = J.hits;
    const bad = J.hits.filter(h => !h.good), got = J.hits.filter(h => h.off !== null), mean = got.length ? Math.round(got.reduce((a, h) => a + h.off, 0) / got.length) : 0;
    const spread = got.length ? Math.sqrt(got.reduce((a, h) => a + (h.off - mean) ** 2, 0) / got.length) : 0;
    const where = h => `${h.i % 2 ? "" : "beat "}${slot(h.i % r.w)} in bar ${Math.floor(h.i / r.w) + 1}`;
    const avg = fresh ? `Every tap was within ${Math.max(0, ...got.map(h => Math.abs(h.off)))} ms of the beat.` : Math.abs(mean) < 10 ? "You were right on the click." : `You ran ${Math.abs(mean)} ms ${mean > 0 ? "late" : "early"} on average.`;
    if (bad.length + J.extra <= (r.hits.length >= 8 ? 1 : 0)) { solve(`${avg} ${Q.why}`); return; }
    const gone = J.hits.filter(h => h.off === null), wrong = J.hits.filter(h => h.wrong), off = bad.filter(h => h.off !== null && !h.wrong);
    const full = k => Q.pads.find(p => p[0] === k).toLowerCase();
    let m;
    if (!r.taps.length) m = "No taps came through. Hit the big button while the clicks play.";
    else if (got.length > 3 && spread < 45 && Math.abs(mean) > 70) m = `You're steady, but ${Math.abs(mean)} ms ${mean > 0 ? "late" : "early"} all the way. If you changed headphones, reset the sound delay in Settings.`;
    else if (gone.length) m = gone.length > 2 ? `${gone.length} hits didn't land. Try it again and count out loud.` : `You missed ${list(gone.map(where))}.`;
    else if (wrong.length) m = `${where(wrong[0])[0].toUpperCase() + where(wrong[0]).slice(1)} should be ${full(wrong[0].key)}.`;
    else if (J.extra) m = `You had ${J.extra === 1 ? "one extra tap" : J.extra + " extra taps"}.`;
    else { const h = off.sort((a, b) => Math.abs(b.off) - Math.abs(a.off))[0]; m = `${where(h)[0].toUpperCase() + where(h).slice(1)} was ${Math.abs(h.off)} ms ${h.off > 0 ? "late" : "early"}. Anything within ${TOL} ms counts.`; }
    miss(m);
  }

  // ---- other screens
  function home() {
    const s = LESSONS.find(x => x.id === S.set && left(x).length) || LESSONS.find(x => left(x).length), d = due().length, k = ITEMS.filter(i => mt[i.id]).length;
    const row = (id, b, t) => `<button data-go="${id}"><b>${b}</b><small>${t}</small></button>`;
    $("mn").innerHTML = (d ? row("rev", "Review", `${d} due today`) : "") + (s ? row("go", k ? "Continue" : "Start", `${s.n}, ${s.items.length - left(s).length + 1} of ${s.items.length}`) : "")
      + row("list", "Lessons", `${k} of ${ITEMS.length} done`) + row("tune", "Tune up", "Hear each open string") + row("free", "Free board", "Tap any fret, look up a chord") + (d ? "" : row("rev", "Review", k ? "Nothing due today" : "What you miss comes back here"));
    $("lefty").innerHTML = `<b>Left-handed neck</b><span>${S.lefty ? "On" : "Off"}</span>`;
    $("relag").innerHTML = `<b>Sound delay</b><span>${S.lag == null ? "Not measured" : Math.round(S.lag * 1000) + " ms, reset"}</span>`;
  }
  function lessons() {
    $("ls").innerHTML = LESSONS.map((s, i) => { const k = s.items.length - left(s).length; return `<button data-s="${i}" class="${k === s.items.length ? "dn" : ""}"><b>${s.n}<small>${s.q}</small></b><span>${k}/${s.items.length}</span></button>`; }).join("");
  }
  function tuneUp() {
    $("tu").innerHTML = T.OPEN.map((m, s) => `<button data-t="${s}" class="${tuning && tuning.s === s ? "on" : ""}"><b>${STR[s][0].toUpperCase() + STR[s].slice(1)}<small>${hz(m).toFixed(1)} Hz</small></b><span>${tuning && tuning.s === s ? "Stop" : "Play"}</span></button>`).join("");
  }
  function free() {
    let marks = [], a = "Free board", b = "Tap a fret to hear it and see its name.";
    if (F.ch) {
      const c = SHAPE[F.ch];
      a = F.ch; b = `${list(T.notes(F.ch))}. Numbers are fingers, 1 is your index. Skip strings with an x.`;
      marks = c.fr.map((f, s) => f > 0 ? { c: [s, f], l: String(c.fi[s]), k: role(F.ch, [s, f]).semis ? "note" : "root" } : { c: [s, 0], l: f < 0 ? "x" : "o", k: f < 0 ? "mute" : "open" });
    } else if (F.root) {
      const rn = name(midi(F.root));
      marks = [{ c: F.root, l: rn, k: "root" }];
      a = rn + (T.TWIN[rn] ? ` or ${T.TWIN[rn]}` : ""); b = `${hz(midi(F.root)).toFixed(1)} Hz. This is your root now. Tap another fret to compare.`;
      if (F.cell) {
        const d = midi(F.cell) - midi(F.root), k = Math.abs(d), nn = d >= 0 ? above(rn, d) : name(midi(F.cell));
        marks.push({ c: F.cell, l: nn, k: "note" }); a = nn;
        const big = k <= 12 ? WAY[k] : `${k > 23 ? "two octaves" : "an octave"}${k % 12 ? " and " + WAY[k % 12] : ""}`;
        b = d ? `${big[0].toUpperCase() + big.slice(1)} ${d > 0 ? "above" : "below"} ${rn}, ${steps(k)}. Tap ${rn} again to pick a new root.` : `The same note as your ${rn}. Tap ${rn} again to pick a new root.`;
      }
    }
    $("fn").textContent = a; $("fx").textContent = b;
    $("fb").innerHTML = neckHTML({ lo: F.lo, letters: 1, marks: marks.filter(m => !m.c[1] || m.c[1] >= F.lo && m.c[1] < F.lo + 5) });
    $("wh").textContent = `Frets ${F.lo} to ${F.lo + 4}`; $("dn").disabled = F.lo === 1; $("up").disabled = F.lo === 8;
    $("fc").innerHTML = ["C", "A", "G", "E", "D", "Am", "Em", "Dm"].map(c => `<button data-h="${c}" class="${F.ch === c ? "on" : ""}" aria-pressed="${F.ch === c}">${c}</button>`).join("");
  }
  let cur = "home";
  function show(s) {
    if (s !== "play") { quiet(); stopBeat(); Q = st = null; }
    cur = s;
    for (const x of ["home", "list", "tune", "free", "play"]) $("s-" + x).hidden = x !== s;
    $("bk").hidden = s === "home"; $("bk").textContent = s === "play" && R.set ? "< Lessons" : "< Menu";
    ({ home, list: lessons, tune: tuneUp, free, play() {} })[s]();
    scrollTo(0, 0);
  }

  // ---- input
  const cellOf = e => { const b = e.target.closest("[data-c]"); return b && b.dataset.c.split(",").map(Number); };
  const focusBack = (root, sel) => { const b = $(root).querySelector(sel); if (b) b.focus({ preventScroll: true }); };
  // The neck is redrawn on each tap, so keyboard focus has to be put back.
  $("bd").onclick = e => { const c = cellOf(e); if (c) { tap(c); if (!e.detail) focusBack("bd", `[data-c="${c}"]`); } };
  $("fb").onclick = e => {
    const c = cellOf(e); if (!c) return;
    if (until) quiet();
    Sound.pluck(c);
    if (F.ch || !F.root) { F.ch = null; F.root = c; F.cell = null; } else if (eq(c, F.root)) { F.root = F.cell = null; } else F.cell = c;
    free(); if (!e.detail) focusBack("fb", `[data-c="${c}"]`);
  };
  $("fc").onclick = e => { const b = e.target.closest("[data-h]"); if (!b) return; F = { lo: 1, root: null, cell: null, ch: b.dataset.h }; play([{ c: cells(F.ch), b: 3 }]); free(); };
  $("dn").onclick = () => { F.lo = { 8: 4, 4: 1 }[F.lo] || 1; free(); };
  $("up").onclick = () => { F.lo = { 1: 4, 4: 8 }[F.lo] || 8; if (F.ch) F.ch = null; free(); };
  $("an").onclick = e => { const b = e.target.closest("[data-o]"); if (b) choose(b.dataset.o); };
  $("sf").onclick = e => { const b = e.target.closest("[data-o]"); if (b) choose(b.dataset.o); };
  $("nx").onclick = next; $("he").onclick = hear;
  $("sk").onclick = () => { st.miss = Math.max(1, st.miss); solve("It comes back tomorrow. " + Q.why); };
  $("pd").addEventListener("pointerdown", e => { const b = e.target.closest("[data-p]"); if (b) { e.preventDefault(); pad(b.dataset.p, e.timeStamp); } });
  $("bk").onclick = () => show(cur === "play" && R.set ? "list" : "home");
  $("mn").onclick = e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    const g = b.dataset.go;
    if (g === "go") { const s = LESSONS.find(x => x.id === S.set && left(x).length) || LESSONS.find(x => left(x).length); begin(s, s.items); }
    else if (g === "rev") { const d = due(); if (d.length) begin(null, d); }
    else show(g);
  };
  $("ls").onclick = e => { const b = e.target.closest("[data-s]"); if (b) { const s = LESSONS[b.dataset.s]; begin(s, s.items); } };
  $("tu").onclick = e => {
    const b = e.target.closest("[data-t]"); if (!b) return;
    const s = +b.dataset.t, same = tuning && tuning.s === s;
    quiet();
    if (!same) { Sound.pluck([s, 0]); tuning = { s, t: setInterval(() => Sound.pluck([s, 0]), 2600) }; }
    tuneUp();
  };
  $("lefty").onclick = () => { S.lefty = !S.lefty; save(); home(); };
  $("relag").onclick = () => { delete S.lag; save(); home(); };
  addEventListener("keydown", e => {
    if (cur !== "play" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (Q && Q.k === "beat" && st.ph === "ask") {
      const i = { " ": 0, ArrowLeft: 0, f: 0, ArrowRight: 1, j: 1 }[e.key];
      if (i != null && (beatRun || e.key !== " ") && Q.pads[i]) { e.preventDefault(); pad(Q.pads[i][0], e.timeStamp); return; }
    }
    if (Q && Q.opts && !Q.cols && st.ph === "ask" && Q.opts[+e.key - 1]) choose(Q.opts[+e.key - 1]);
    else if (e.key === "Enter" && !(document.activeElement && document.activeElement.tagName === "BUTTON") && !$("nx").hidden && !$("nx").disabled) next();
    else if (e.key === "h" && !$("he").hidden) hear();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { const was = tuning; quiet(); if (beatRun) { stopBeat(); nav(); } if (was) tuneUp(); } else if (cur === "home") home(); });

  show("home");
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {}
})();
