if (typeof module !== "undefined" && typeof T === "undefined") globalThis.T = require("./theory.js");
// The lessons. Each item trains one idea and has several versions in `v`. The first visit uses the
// first version, and reviews pick another one. Answers and explanations are computed from theory.js.
//
// Kinds: try (tap the marked notes in order), tap (find one note), many (pick notes, then Done),
//        pick (choose an answer), beat (tap a rhythm), echo (play back what you heard), real (your own guitar).
const LESSONS = (() => {
  const { STR, WAY, TWIN, SHARP, SHAPE, midi, pc, name, above, notes, cells, role, eq, steps, list, slot, written, SCALE, major } = T;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const n = c => name(midi(c));
  const fr = k => k === 1 ? "one fret" : k + " frets";
  const place = ([s, f]) => f ? `fret ${f} on the ${STR[s]} string` : `the open ${STR[s]} string`;
  const range = (lo = 1, k = 5) => { const a = []; for (let s = 0; s < 6; s++) for (const f of [0, ...Array(k).keys()].map((x, i) => i ? x + lo : 0)) a.push([s, f]); return a; };
  const at = m => range().filter(c => midi(c) === m).sort((a, b) => a[1] - b[1])[0];
  const mark = (c, l, k = "note") => ({ c, l, k });
  const chordMarks = (c, label) => cells(c).map((x, i) => mark(x, label ? label(x, i) : "", role(c, x).semis === 0 && label ? "root" : "note"));
  const fingers = c => SHAPE[c].fr.map((f, s) => f > 0 ? mark([s, f], String(SHAPE[c].fi[s])) : f < 0 ? mark([s, 0], "x", "mute") : mark([s, 0], "o", "open"));
  const strum = (c, beats = 2) => ({ c: cells(c), b: beats });

  // Wrong answers on a question about one string.
  const offString = (c, s, f) => c[0] !== s
    ? `That's ${n(c) === name(midi([s, f])) ? n(c) + " too, but it's on" : ""} the ${STR[c[0]]} string. Stay on the ${STR[s]} string.`.replace("That's  the", "That's the")
    : `That's ${n(c)}, ${fr(Math.abs(c[1] - f))} too ${c[1] > f ? "high" : "low"}.`;
  // Wrong answers on a question about a distance from a root.
  const offRoot = (c, r, want) => {
    const d = midi(c) - midi(r), root = name(midi(r));
    if (d === 0) return `That's the root, ${root}. Go up from there.`;
    if (d < 0) return `That's ${n(c)}, lower than the root. Go up.`;
    if (d > 12) return `That's ${above(root, d)}, more than an octave up. Look closer to the root.`;
    return `That's ${above(root, d)}, ${d < 3 ? steps(d) + " up" : `${WAY[d]} up (${d} half steps)`}. ${cap(WAY[want])} is ${want}.`;
  };
  // The note names from the open string up to a fret: "A, B at 2, C at 3"
  const walk = (s, f) => { const o = []; for (let i = 0; i <= f; i++) if (n([s, i]).length === 1) o.push(i ? `${n([s, i])} at ${i}` : n([s, 0])); return o.join(", "); };

  const letter = (s, f, g, extra) => {
    const a = n([s, f]), b = n([s, g]);
    return {
      k: "tap", letters: 1, marks: [mark([s, f], a)], t: `${f ? `${a} is at fret ${f}` : `The open string is ${a}`}. Where is ${b}?`, x: `Stay on the ${STR[s]} string.`,
      ok: c => eq(c, [s, g]), bad: c => offString(c, s, g) + (c[0] === s && Math.abs(c[1] - g) === 1 && extra ? " " + extra : ""),
      why: `${a} to ${b} is ${fr(g - f)}.`, pre: [{ c: [[s, f]], b: 1 }], hear: [{ c: [[s, f]], b: 1 }, { c: [[s, g]], b: 2 }]
    };
  };
  const interval = (r, want, tip, why) => {
    const root = name(midi(r)), to = above(root, want);
    return {
      k: "tap", letters: 1, marks: [mark(r, root, "root")], t: `Find the ${WAY[want].split(" ").slice(1).join(" ")} above ${root}.`, tip,
      ok: c => midi(c) === midi(r) + want, bad: c => offRoot(c, r, want), name: c => above(root, (midi(c) - midi(r) + 120) % 12),
      why: why || `${to} is ${want} half steps above ${root}.`, hear: [{ c: [r], b: 1 }, { c: [at(midi(r) + want)], b: 2 }], pre: [{ c: [r], b: 2 }]
    };
  };
  const allOf = (note, letters) => {
    const ans = range().filter(c => pc(note) === midi(c) % 12);
    return {
      k: "many", letters, t: `Tap every ${note}, open to fret 5.`, ans, name: n,
      check(sel) {
        const bad = sel.filter(c => !ans.some(a => eq(a, c))), miss = ans.filter(a => !sel.some(c => eq(a, c)));
        const m = [];
        if (bad.length) m.push(`${cap(list(bad.map(place)))} ${bad.length > 1 ? "aren't" : "isn't"} ${note}.`);
        if (miss.length) m.push(`There ${miss.length > 1 ? `are ${miss.length} more` : "is one more"}.`);
        return { ok: !bad.length && !miss.length, bad, msg: m.join(" ") };
      },
      why: `${ans.length} of them: ${list(ans.map(place))}.`, pre: [], hear: ans.map(c => ({ c: [c], b: 1 }))
    };
  };
  const build = (c, tip) => {
    const want = notes(c), root = SHAPE[c].root;
    return {
      k: "many", letters: 1, one: 1, t: `Build ${c === "Am" || c === "Em" || c === "Dm" ? root + " minor" : c + " major"}.`, x: "Tap three notes on three different strings.", tip, chord: c, name: x => above(root, role(c, x).semis),
      check(sel) {
        const have = sel.map(x => role(c, x)), bad = sel.filter((x, i) => !want.includes(have[i].note));
        if (bad.length) { const b = role(c, bad[0]); return { ok: false, bad, msg: `${b.note} isn't in this chord. It's ${WAY[b.semis]} above ${root}.` }; }
        const miss = want.filter(w => !have.some(h => h.note === w));
        if (miss.length) return { ok: false, bad: [], msg: `You still need the ${role(c, range().find(x => role(c, x).note === miss[0])).tone}.` };
        const low = [...sel].sort((a, b) => midi(a) - midi(b))[0], ln = role(c, low).note;
        return { ok: true, bad: [], msg: `${list(want)}. ` + (ln === root ? `${root} is on the bottom, so it sounds settled.` : `${ln} is the lowest note here, which makes it an inversion. Put ${root} on the bottom and it sounds more settled.`) };
      }
    };
  };
  const minorise = (c, letters) => {
    const from = SHAPE[c], toMinor = from.kind === "major", other = toMinor ? c + "m" : from.root, want = toMinor ? 4 : 3;
    const third = cells(c).find(x => role(c, x).semis === want);
    return {
      k: "tap", letters, only: cells(c), marks: chordMarks(c), t: `This is ${c}. One note moves ${toMinor ? "down" : "up"} a fret to make ${other}.`, x: "Tap the note that moves.",
      tip: `Look for the third, ${role(c, third).note}.`, ok: x => eq(x, third), name: x => role(c, x).note,
      bad: x => { const r = role(c, x); return `That's ${r.note}, the ${r.tone}. ${c} and ${other} both have it.`; },
      why: `${role(c, third).note} moves to ${above(from.root, toMinor ? 3 : 4)}. Root and fifth stay where they are.`,
      hear: [strum(c)], after: { marks: chordMarks(other, x => role(other, x).note), hear: [strum(c), strum(other, 3)] }
    };
  };
  const nameChord = (c, opts) => ({
    k: "pick", letters: 1, marks: chordMarks(c), t: "Which chord is this?", x: "The lowest note is the root.", opts, a: c, hear: [strum(c)],
    bad: o => { const w = notes(o).filter(x => !notes(c).includes(x)); return o[0] !== SHAPE[c].root ? `The lowest note here isn't ${SHAPE[o].root}.` : `${o} would need ${list(w)}.`; },
    why: `${c} is made of ${list(notes(c))}.`, after: { marks: chordMarks(c, x => role(c, x).note) }
  });
  const far = (r, c, opts, tip) => {
    const d = midi(c) - midi(r), root = name(midi(r));
    return {
      k: "pick", letters: 1, marks: [mark(r, root, "root"), mark(c, "?")], t: "How far is it from the root?", tip, opts: opts || ["Minor third", "Major third", "Fifth", "Octave"], a: cap(WAY[d].split(" ").slice(1).join(" ")),
      hear: [{ c: [r], b: 1 }, { c: [c], b: 2 }], bad: o => `${AN[o]} is ${SIZE[o]} half steps. This is ${d}.`,
      why: `${root} to ${above(root, d)} is ${d} half steps.`, after: { marks: [mark(r, root, "root"), mark(c, above(root, d))] }
    };
  };
  // Ear questions set up the key first, so the second note has something to sit against.
  const earFar = (root, d, opts, ctx) => {
    const r = at(root), c = at(root + d), nm = name(root);
    return {
      k: "pick", ear: 1, opts, a: cap(WAY[d].split(" ").slice(1).join(" ")), t: "How far did it jump?", x: "A chord sets the key. Then you hear the home note and a second note.",
      hear: [{ c: ctx === "major" ? cells(nm) : [r, at(root + 12)], b: 2.5 }, { c: [r], b: 1.5 }, { c: [c], b: 2.5 }],
      bad: o => `${AN[o]} is a ${SIZE[o] > d ? "bigger" : "smaller"} jump than that. Listen again.`,
      why: `${nm} up to ${above(nm, d)}, ${d} half steps.`, after: { marks: [mark(r, nm, "root"), mark(c, above(nm, d))] }
    };
  };
  const ending = (root, steps_, done) => {
    const nm = name(root), last = steps_[steps_.length - 1];
    return {
      k: "pick", ear: 1, opts: ["It came home", "It's left hanging"], a: done ? "It came home" : "It's left hanging", t: "Did the tune come home?", x: `A chord, then a short tune in ${nm}. Home is ${nm}.`,
      hear: [{ c: cells(nm), b: 2.5 }, ...steps_.map((d, i) => ({ c: [at(root + d)], b: i === steps_.length - 1 ? 3 : 1 }))],
      bad: () => `Play it again and hum the first chord's ${nm} at the end. ${done ? "The last note matches it." : "The last note doesn't match it."}`,
      why: done ? `It ended on ${nm}, the home note.` : `It ended on ${above(nm, (last + 12) % 12)}, ${last > 0 ? "a whole step above" : "a half step below"} home. Your ear wants it to move.`
    };
  };
  const quality = c => {
    const minor = SHAPE[c].kind === "minor", root = SHAPE[c].root, other = minor ? root : c + "m";
    return {
      k: "pick", ear: 1, opts: ["Major", "Minor"], a: minor ? "Minor" : "Major", t: "Major or minor?", x: "Listen to the chord.", hear: [strum(c, 3)],
      bad: () => `Here they are one after the other, ${c} first.`, badHear: [strum(c), strum(other, 3)],
      why: `That was ${c}. Its third is ${notes(c)[1]}, ${minor ? 3 : 4} half steps above ${root}.`, after: { marks: chordMarks(c, x => role(c, x).note) }
    };
  };
  const echo = (seq, what, tune, letters = 1) => ({
    k: "echo", letters, seq, t: `Play it back. ${seq.length} notes.`, x: "The first note is marked.", marks: [mark(seq[0], n(seq[0]), "root")], hear: seq.map((c, i) => ({ c: [c], b: i === seq.length - 1 ? 2 : 1 })),
    why: `${list(seq.map(n))}.${tune ? ` That's how ${tune} starts.` : ""}`
  });
  const SIZE = { "Minor third": 3, "Major third": 4, Fifth: 7, Octave: 12 };
  const AN = { "Minor third": "A minor third", "Major third": "A major third", Fifth: "A fifth", Octave: "An octave" };
  const beat = (o) => ({ k: "beat", bpm: 76, meter: 4, bars: 2, pads: ["Tap"], ...o });
  const which = i => {
    const P = ["1 2 3 4", "1 & 2 3 4", "1 2 & 3 4", "1 2 3 & 4", "1 2 3 4 &"], R = ["D.D.D.D.", "DUD.D.D.", "D.DUD.D.", "D.D.DUD.", "D.D.D.DU"];
    return { k: "pick", beat: 1, rhythm: R[i], opts: P.slice(0, 4).includes(P[i]) ? P.slice(0, 4) : P.slice(1), a: P[i], t: "Which rhythm did you hear?", x: "Four clicks, then the rhythm twice. & means and.", bad: () => "Count along out loud and listen for the extra hit.", why: i ? `The extra hit is on the and of ${i}.` : "It's four even beats." };
  };
  const ways = R => {
    const hits = [...R].map((c, i) => c === "." ? -1 : i).filter(i => i >= 0), right = hits.map(i => i % 2 ? "up" : "down"), zig = hits.map((_, i) => i % 2 ? "up" : "down"), all = hits.map(() => "down");
    return { k: "pick", beat: 1, rhythm: R, t: `You hit ${list(hits.map(slot))}.`, x: "Which way does each strum go?", opts: [zig, right, all].map(a => cap(a.join(", "))), a: cap(right.join(", ")), tip: "Down on the numbers, up on the ands.", bad: () => "Your hand swings down on each number and up on each and, even when it misses the strings.", why: "Numbers go down and ands go up. When a beat is skipped, your hand still makes the trip." };
  };
  const missing = c => {
    const third = cells(c).find(x => role(c, x).tone.endsWith("third")), r = role(c, third), s = third[0], root = SHAPE[c].root;
    return {
      k: "tap", marks: [...chordMarks(c, x => role(c, x).note).filter(m => !eq(m.c, third)), mark([s, 0], "?", "ask")], t: `This is ${c} with one string left out.`, x: `Which fret on the ${STR[s]} string finishes it?`, tip: "See whether the root, the third or the fifth is gone.",
      ok: x => eq(x, third), name: x => role(c, x).note, bad: x => x[0] !== s ? `That's the ${STR[x[0]]} string. Use the ${STR[s]} string.` : `That's ${role(c, x).note}, ${WAY[role(c, x).semis]} above ${root}. ${c} needs ${list(notes(c))}.`.replace(`the same note above ${root}`, "the root again"),
      hear: [{ c: cells(c).filter(x => !eq(x, third)), b: 2 }], why: `${r.note} is the third. Without it you can't tell ${root} from ${root}m.`, after: { marks: chordMarks(c, x => role(c, x).note), hear: [strum(c, 3)] }
    };
  };
  const thirdOf = (root) => {
    const t = above(root, 4), all = ["C", "G", "D", "A", "E"], opts = all.filter(x => x !== root).slice(0, 3).concat(root).sort();
    return { k: "pick", plain: 1, t: `${t} is the third of which major chord?`, opts, a: root, bad: o => `The third of ${o} is ${above(o, 4)}.`, why: `${root} up 4 half steps is ${t}.`, pre: [], after: { marks: chordMarks(root, x => role(root, x).note), hear: [strum(root, 3)] } };
  };
  const seventh = (c, showTip) => {
    const to = c + "maj7", a = SHAPE[c], mv = a.fr.findIndex((f, s) => f !== SHAPE[to].fr[s]), root = a.root;
    return {
      k: "tap", letters: 1, only: cells(c), marks: chordMarks(c), t: `This is ${c}. Drop one note a fret to get ${to}.`, x: "Keep the root on the bottom.", tip: `There are two ${root}s. One of them can move.`,
      ok: x => eq(x, [mv, a.fr[mv]]), name: x => role(c, x).note,
      bad: x => { const r = role(c, x); return r.semis === 0 ? `That's ${root}, but it's the one on the bottom. The chord needs it.` : `That's ${r.note}, the ${r.tone}. ${to} keeps it.`; },
      why: `${root} drops to ${above(root, 11)}, the major seventh. You'll hear this kind of chord all over yacht rock.`, hear: [strum(c)], after: { marks: chordMarks(to, x => role(to, x).note), hear: [strum(c), strum(to, 3)] }
    };
  };
  const sevenEar = (c, is7) => {
    const a = is7 ? c + "maj7" : c, b = is7 ? c : c + "maj7";
    return { k: "pick", ear: 1, opts: [c, c + "maj7"], a, t: `${c} or ${c}maj7?`, x: "Listen to the chord.", hear: [strum(a, 3)], bad: () => `Here they are one after the other, ${a} first.`, badHear: [strum(a), strum(b, 3)], why: is7 ? `The ${above(c, 11)} is what makes it sound softer.` : `Just ${list(notes(c))}.`, after: { marks: chordMarks(a, x => role(a, x).note) } };
  };
  // ---- string names
  const PLAIN = ["E", "F", "G", "A", "B", "C", "D"];
  const nextLetter = l => PLAIN[(PLAIN.indexOf(l) + 1) % 7];
  const between = s => { const o = []; for (let l = nextLetter(n([s, 0])); l !== n([s + 1, 0]); l = nextLetter(l)) o.push(l); return o; };
  const climb = s => [[s, 0], ...between(s).map(l => range().find(c => c[0] === s && n(c) === l)), [s + 1, 0]];
  const skipped = s => {
    const say = k => { const b = between(k); return b.length > 1 ? list(b) : `Only ${b[0]}`; }, all = [0, 1, 2, 3, 4].map(say), a = say(s), names = climb(s).map(n);
    return {
      k: "pick", plain: 1, t: `Which letters sit between the open ${STR[s]} and ${STR[s + 1]} strings?`, tip: "After G the alphabet starts over at A.", opts: all.filter(x => x !== a).slice(0, 3).concat(a).sort(), a,
      bad: o => { const k = all.indexOf(o); return `${between(k).length > 1 ? o + " sit" : o + " sits"} between ${n([k, 0])} and ${n([k + 1, 0])}.`; },
      why: `${names.join(", ")}. You fret ${list(between(s))}, then the next string takes over.`, pre: [], hear: climb(s).map(c => ({ c: [c], b: 1 })), after: { marks: climb(s).map(c => mark(c, n(c), c[1] ? "note" : "root")) }
    };
  };
  const onward = (s, f) => {
    const a = n([s, f]), b = nextLetter(a), open = [s + 1, 0];
    return {
      k: "tap", letters: 1, marks: [mark([s, f], a, "root")], t: `You're on ${a}. Where's the next letter?`, x: "Pick the one that's easiest to reach.", tip: `After ${a} comes ${b}.`, ok: c => midi(c) === midi(open),
      bad: c => n(c) === b ? `That's ${b}, but it's ${midi(c) > midi(open) ? "higher" : "lower"} than the one right after this ${a}.` : `That's ${n(c)}. After ${a} comes ${b}.`,
      why: c => c && !eq(c, open) ? `That works. The open ${STR[open[0]]} string is the same ${b}, and you don't have to slide up for it.` : `It's the open ${STR[open[0]]} string, so you don't have to slide up for it.`, pre: [{ c: [[s, f]], b: 2 }], hear: [{ c: [[s, f]], b: 1 }, { c: [open], b: 2 }]
    };
  };
  const hand = s => {
    const gap = T.OPEN[s + 1] - T.OPEN[s], open = [s + 1, 0];
    return {
      k: "tap", letters: 1, marks: Array.from({ length: gap - 1 }, (_, i) => mark([s, i + 1], String(i + 1))), t: "Your fingers cover these frets. Where is the very next note?", x: "Don't move your hand. The numbers are fingers.", tip: "It's on the next string.", ok: c => midi(c) === midi(open),
      bad: c => midi(c) < midi(open) ? `That's ${n(c)}, lower than the note you need.` : `That's ${n(c)}. You skipped ${steps(midi(c) - midi(open))}.`,
      why: c => (c && !eq(c, open) ? `It's ${n(open)}, but you had to move. The open ${STR[open[0]]} string is the same note. ` : `It's the open ${STR[open[0]]} string. `) + "The strings are spaced so a hand in one place can reach every note.", pre: [{ c: [[s, gap - 1]], b: 2 }], hear: Array.from({ length: gap }, (_, i) => ({ c: [[s, i]], b: 1 })).concat({ c: [open], b: 2 })
    };
  };
  const letters = s => {
    const names = climb(s).map(n), k = names.length;
    return {
      k: "pick", plain: 1, t: `Count the letters from ${names[0]} up to ${names[k - 1]}. How many?`, x: "Include both ends.", opts: ["2", "3", "4", "5"], a: String(k), bad: o => +o === k - 1 ? "Count the letter you start on too." : "Say them one at a time.",
      why: `${names.join(" ")}. ${k === 4 ? "Four letters, so these strings are a fourth apart." : "Three letters, so these strings are a third apart. Every other pair is a fourth."}`
    };
  };
  const LADDER = [[0, 0], [0, 1], [0, 3], [1, 0], [1, 2], [1, 3], [2, 0], [2, 2], [2, 3], [3, 0], [3, 2], [4, 0], [4, 1], [4, 3], [5, 0], [5, 1], [5, 3]];

  // ---- scales
  const NTH = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"];
  const nth = (r, i, tip) => {
    const root = name(midi(r)), sc = major(root);
    return {
      k: "tap", letters: 1, marks: [mark(r, root, "root")], t: `Find the ${NTH[i]} note of ${root} major.`, tip: `Count ${root} as one. The steps are 2 2 1 2 2 2 1.`, ok: c => midi(c) === midi(r) + SCALE[i], name: c => above(root, (midi(c) - midi(r) + 120) % 12),
      bad: c => {
        const d = midi(c) - midi(r), k = SCALE.indexOf(d);
        if (d < 0) return `That's ${n(c)}, lower than the root. Go up.`;
        if (d === 0) return `That's ${root}, where you started. It counts as one.`;
        if (d === 12) return `That's ${root} again, an octave up.`;
        if (d > 12) return `That's ${above(root, d)}, more than an octave up.`;
        return k < 0 ? `That's ${above(root, d)}, which isn't in ${root} major.` : `That's ${above(root, d)}, the ${NTH[k]} note.`;
      },
      why: `${sc.slice(0, i + 1).join(" ")}. ${i === 2 || i === 4 ? `That's where the name ${i === 2 ? "major third" : "fifth"} comes from.` : `It's ${SCALE[i]} half steps above ${root}.`}`, pre: [{ c: [r], b: 2 }], hear: SCALE.slice(0, i + 1).map((d, j) => ({ c: [at(midi(r) + d)], b: j === i ? 2 : .75 }))
    };
  };
  const onScale = (root, i, opts) => {
    const sc = major(root), up = SCALE[i] - SCALE[i - 1], a = sc[i], twin = a[1] === "b" ? SHARP[pc(a)] : a[1] === "#" ? TWIN[a] : "";
    return {
      k: "pick", plain: 1, t: `${root} major starts ${sc.slice(0, i).join(" ")}. What's next?`, tip: "The steps are 2 2 1 2 2 2 1.", opts, a,
      bad: o => pc(o) === pc(a) ? `Right fret, wrong name. A scale uses each letter once, and the next letter here is ${a[0]}.` : `${sc[i - 1]} to ${o} is ${(pc(o) - pc(sc[i - 1]) + 12) % 12}. The pattern needs ${up} here.`,
      why: `${sc[i - 1]} up ${steps(up)} is ${a}.${twin ? ` ${twin} is the same fret, but a scale uses each letter once.` : ""}`
    };
  };
  const sharps = root => {
    const sc = major(root), k = sc.filter(x => x[1] === "#").length;
    return {
      k: "pick", plain: 1, t: `How many sharps does ${root} major have?`, tip: `Walk up from ${root} in steps of 2 2 1 2 2 2 1.`, opts: ["0", "1", "2", "3"], a: String(k), bad: () => "Say each note out loud and use every letter once.",
      why: `${sc.join(" ")}. ${k ? `Sheet music puts ${k > 1 ? `those ${k} sharps` : "that sharp"} at the start of every line, so nobody has to keep writing ${k > 1 ? "them" : "it"}.` : "No sharps and no flats."}`
    };
  };

  // ---- sheet music
  const low = w => range(1, 3).find(c => midi(c) === written(w));
  const ltr = w => w.slice(0, -1);
  const LINE = { "-7": "hangs under the third extra line", "-6": "is on the third extra line", "-5": "hangs under the second extra line", "-4": "is on the second extra line", "-3": "hangs under the first extra line", "-2": "is on the first extra line below", "-1": "hangs just under the staff", 0: "is on the bottom line", 1: "is in the bottom space", 2: "is on the second line", 3: "is in the second space", 4: "is on the middle line", 5: "is in the third space", 6: "is on the fourth line", 7: "is in the top space", 8: "is on the top line", 9: "sits on top of the staff" };
  const spot = w => LINE["CDEFGAB".indexOf(w[0]) + 7 * +w.slice(-1) - 30];
  const its = w => ("It " + spot(w)).replace("It is", "It's");
  const lit = (w, on) => ({ n: w, d: "q", k: on ? "on" : "" });
  const read = (w, tip, opts) => ({
    k: "pick", plain: 1, n: 3, t: "What note is this?", tip, opts, a: ltr(w), staff: st => ({ notes: [lit(w, st.ph === "done")] }),
    bad: o => { let d = PLAIN.indexOf(o) - PLAIN.indexOf(ltr(w)); d = d > 3 ? d - 7 : d < -3 ? d + 7 : d; return `${o} is ${Math.abs(d) === 1 ? "one step" : Math.abs(d) + " steps"} ${d > 0 ? "higher" : "lower"} on the staff.`; },
    why: `${ltr(w)} ${spot(w)}.`, pre: [], after: { marks: [mark(low(w), ltr(w), "root")], hear: [{ c: [low(w)], b: 2 }] }
  });
  // From the staff to the neck. `key` is how many sharps (or flats, if negative) start the line.
  const find = (w, tip, key = 0, hide) => {
    const l = ltr(w), changed = (key > 0 ? ["F", "C", "G"] : ["B", "E"]).slice(0, Math.abs(key)).includes(l), full = changed ? l + (key > 0 ? "#" : "b") : l, m = written(full + w.slice(-1)), cell = range(1, 3).find(c => midi(c) === m);
    return {
      k: "tap", n: 3, letters: hide ? 0 : 1, staff: st => ({ key, notes: [lit(w, st.ph === "done")] }), t: "Play this note.", tip, ok: c => midi(c) === m, name: c => midi(c) % 12 === m % 12 ? full : n(c),
      bad: c => changed && midi(c) % 12 === written(w) % 12 ? `That's plain ${l}. The ${key > 0 ? "sharp" : "flat"} at the start of the line changes every ${l}.`
        : midi(c) % 12 === m % 12 ? `That's ${full} too, but ${Math.abs(midi(c) - m) > 12 ? "two octaves" : "an octave"} too ${midi(c) > m ? "high" : "low"}.` : `That's ${n(c)}. This note ${spot(w)}, so it's ${full}.`,
      why: `${its(w)}, so it's ${full}. You'll find it at ${place(cell)}.`.replace("at the open", "on the open"), pre: [], hear: [{ c: [cell], b: 2 }]
    };
  };
  const pickOne = (i, row) => ({
    k: "pick", cols: 1, plain: 1, n: 3, t: `Tap the ${ltr(row[i])}.`, opts: row.map((_, j) => String(j)), a: String(i),
    staff: st => ({ cols: st.ph === "ask", notes: row.map((w, j) => ({ n: w, d: "q", k: st.ph === "done" && j === i ? "on" : st.no.includes(String(j)) ? "off" : "" })) }),
    bad: o => `That one is ${ltr(row[o])}. ${its(row[o])}.`, why: `${ltr(row[i])} ${spot(row[i])}.`, pre: [], after: { marks: [mark(low(row[i]), ltr(row[i]), "root")], hear: [{ c: [low(row[i])], b: 2 }] }
  });
  const LONG = { e: ["Half a beat", "filled in, with a flag", "an eighth note"], q: ["1 beat", "filled in, with a stem", "a quarter note"], h: ["2 beats", "hollow, with a stem", "a half note"], w: ["4 beats", "hollow, with no stem", "a whole note"] };
  const howLong = d => ({
    k: "pick", plain: 1, t: "How long does this note last?", tip: "Hollow lasts longer than filled in. No stem lasts longer still. A flag cuts the note in half.", opts: Object.values(LONG).map(x => x[0]), a: LONG[d][0], staff: st => ({ time: "44", notes: [{ n: "B4", d, k: st.ph === "done" ? "on" : "" }] }),
    bad: o => `A note that long is ${Object.values(LONG).find(x => x[0] === o)[1]}.`, why: `It's ${LONG[d][1]}, so it's ${LONG[d][2]}.`
  });
  const count = i => {
    const q = which(i), notes = [], ev = [];
    for (let b = 0; b < 4; b++) if (q.rhythm[b * 2 + 1] !== ".") { notes.push({ n: "B4", d: "e", pair: 1 }, { n: "B4", d: "e" }); ev.push(.5, .5); } else { notes.push({ n: "B4", d: "q" }); ev.push(1); }
    return {
      k: "pick", plain: 1, t: "How do you count this bar?", x: "Two notes joined at the stems are eighth notes. Together they last one beat.", opts: q.opts, a: q.a, staff: () => ({ time: "44", notes }),
      bad: o => o.includes("&") ? `That one splits beat ${o[o.indexOf("&") - 2]}. Find the joined pair.` : "That's four plain beats. One beat here is split in two.", why: `The pair is on beat ${i}, so you say ${i} and.`, pre: [], hear: ev.map(b => ({ c: [[4, 0]], b }))
    };
  };
  const tune = (row, title) => ({
    k: "echo", read: 1, n: 3, letters: 1, seq: row.map(low), marks: [], t: "Play what's written.", x: "Left to right, one note at a time.", staff: st => ({ notes: row.map((w, j) => lit(w, j < st.step || st.ph === "done")) }),
    bad: (c, i) => midi(c) % 12 === written(row[i]) % 12 ? `That's ${n(c)}, but in the wrong octave.` : `That's ${n(c)}. Note ${i + 1} ${spot(row[i])}, so it's ${ltr(row[i])}.`, pre: [], hear: row.map((w, i) => ({ c: [low(w)], b: i === row.length - 1 ? 2 : 1 })), why: `${list(row.map(ltr))}. That's how ${title} starts.`
  });
  const SONG = [[["E5", "q"], ["E5", "q"], ["F5", "q"], ["G5", "q"], "|", ["G5", "q"], ["F5", "q"], ["E5", "q"], ["D5", "q"], "|"], [["C5", "q"], ["C5", "q"], ["D5", "q"], ["E5", "q"], "|", ["E5", "d"], ["D5", "e"], ["D5", "h"], "|"]];
  const BEATS = { q: 1, h: 2, w: 4, e: .5, d: 1.5 };
  const song = st => { let i = 0; return SONG.map((l, j) => ({ time: j ? "" : "44", notes: l.map(x => x === "|" ? x : { n: x[0], d: x[1], k: i++ === st.at ? "on" : "" }) })); };

  const loop = (list_, times = 4) => list_.flatMap(c => Array.from({ length: times }, () => ({ c: cells(c), b: 1, show: fingers(c), say: c })));
  const line = (a, lo) => a.map(([c, b]) => ({ c: [c], b, show: [mark(c, n(c), "root")] }));
  const B = (f, b = 1) => [[4, f], b];
  const ODE = [B(5), B(5), B(6), B(8), B(8), B(6), B(5), B(3), B(1), B(1), B(3), B(5), B(5, 1.5), B(3, .5), B(3, 2)];

  return [
    { id: "one", n: "One string", q: "What does one fret do?", items: [
      { id: "one-step", v: [1], q: () => ({ k: "try", letters: 1, seq: [[1, 0], [1, 1], [1, 2]], t: "Tap the open A string, then frets 1 and 2.", x: "Listen to how far the note moves each time.", why: "One fret is one half step. It's the same size on every string and everywhere on the neck." }) },
      { id: "one-abc", v: [1], q: () => ({ k: "try", letters: 1, seq: [[1, 0], [1, 2], [1, 3], [1, 5]], t: "Tap A, B, C, D.", x: "Watch the gaps between them.", why: "Letters are usually two frets apart. B to C is only one, and so is E to F." }) },
      { id: "one-gap", h: 1, v: [[1, 2, 3], [0, 0, 1], [4, 0, 1], [2, 2, 3]], q: ([s, f, g]) => letter(s, f, g, "B to C and E to F are only one fret.") },
      { id: "one-two", h: 1, v: [[0, 1, 3], [2, 0, 2], [3, 0, 2], [1, 3, 5], [4, 1, 3]], q: ([s, f, g]) => letter(s, f, g, "These two letters are a full two frets apart.") },
      { id: "one-sharp", h: 1, v: [[1, 3, 1], [0, 3, 1], [2, 3, 1], [3, 2, 1], [4, 3, 1]], q: ([s, f]) => sharp(s, f, 1) },
      { id: "one-flat", v: [[1, 5], [2, 2], [4, 3], [0, 5], [3, 2]], q: ([s, f]) => sharp(s, f, -1) },
      { id: "one-pair", v: [0, 1], q: i => ({ k: "pick", plain: 1, t: "Which two are one fret apart?", opts: i ? ["D and E", "B and C", "F and G", "A and B"] : ["A and B", "D and E", "E and F", "G and A"], a: i ? "B and C" : "E and F", bad: o => `${o} are two frets apart.`, why: "E to F and B to C are the two short gaps. Every other letter is two frets from the next." }) },
      { id: "one-find", v: [[1, 5], [0, 3], [2, 3], [3, 5], [4, 5], [5, 3]], q: ([s, g]) => ({ k: "tap", letters: 1, t: `Find ${n([s, g])} on the ${STR[s]} string.`, tip: `Start from the open string, ${n([s, 0])}, and count up.`, ok: c => eq(c, [s, g]), bad: c => offString(c, s, g), why: `${walk(s, g)}.`, pre: [], hear: [{ c: [[s, g]], b: 2 }] }) },
      { id: "one-oct", h: 1, v: [1, 0, 2, 3], q: s => ({ k: "tap", letters: 1, lo: 8, marks: [mark([s, 0], n([s, 0]), "root")], t: `Where does the next ${n([s, 0])} turn up?`, x: `The board now shows frets 8 to 12. Stay on the ${STR[s]} string.`, tip: "There are 12 different notes before they start over.", ok: c => eq(c, [s, 12]), bad: c => c[1] === 0 && c[0] === s ? "That's the one you started on. Go up." : offString(c, s, 12), why: "Fret 12 is an octave up. It's halfway along the string, so the string vibrates twice as fast.", pre: [{ c: [[s, 0]], b: 2 }], hear: [{ c: [[s, 0]], b: 1 }, { c: [[s, 12]], b: 2 }] }) },
      { id: "one-real", v: [1], q: () => ({ k: "real", letters: 1, n: 8, t: "Ode to Joy, all on the B string", x: `Frets ${ODE.map(e => e[0][1]).join(" ")}. Any finger is fine for now.`, bpm: 84, hear: line(ODE) }) },
    ] },
    { id: "across", n: "Across the strings", q: "Where else is this note?", items: [
      { id: "ac-open", v: [1], q: () => ({ k: "try", letters: 1, seq: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]], t: "Tap the open strings, left to right.", x: "The left one is the thick string. It's closest to your face when you play.", why: "E A D G B E. Chord charts are drawn this way around too." }) },
      { id: "ac-which", v: [2, 1, 3, 4], q: s => ({ k: "tap", t: `Tap the ${STR[s]} string.`, x: "The letters are hidden.", tip: "E A D G B E, left to right.", ok: c => c[0] === s, bad: c => `That's the ${STR[c[0]]} string.`, why: `E A D G B E. ${STR[s]} is number ${s + 1} from the left.`, pre: [], hear: [{ c: [[s, 0]], b: 2 }] }) },
      { id: "ac-same", v: [1], q: () => ({ k: "try", letters: 1, seq: [[0, 5], [1, 0]], t: "Tap fret 5 on the low E, then the open A.", x: "Compare them.", why: "They're the same note. Fret 5 matches the next open string everywhere except on the G string." }) },
      { id: "ac-five", h: 1, v: [[1, 5], [2, 5], [0, 5], [4, 5]], q: ([s, f]) => match(s, f) },
      { id: "ac-four", v: [[3, 4]], q: ([s, f]) => match(s, f) },
      { id: "ac-oct", h: 1, v: [[0, 3], [1, 3], [0, 1], [1, 2], [0, 2]], q: r => octave(r, "Skip one string and go up two frets.") },
      { id: "ac-octb", v: [[2, 2], [3, 2], [2, 0], [3, 0], [2, 1]], q: r => octave(r, "This one crosses from G to B, where the strings are only four frets apart. Add a fret.") },
      { id: "ac-all", v: ["G", "C", "E", "D", "A", "F"], q: x => allOf(x, 1) },
      { id: "ac-real", v: [1], q: () => ({ k: "real", letters: 1, t: "Tune your guitar this way", x: "Tune the low E with Tune up in the menu. Then match each pair: fret 5 against the next open string, or fret 4 on the G string.", bpm: 50, hear: [[0, 5], [1, 5], [2, 5], [3, 4], [4, 5]].flatMap(([s, f]) => [{ c: [[s, f]], b: 1, show: [mark([s, f], n([s, f]), "root")] }, { c: [[s + 1, 0]], b: 1, show: [mark([s, f], n([s, f])), mark([s + 1, 0], n([s + 1, 0]), "root")] }]) }) },
    ] },
    { id: "names", n: "String names", q: "Why E A D G B E?", items: [
      { id: "st-walk", v: [1], q: () => ({ k: "try", letters: 1, seq: LADDER.slice(0, 7), t: "Tap the letters in order.", x: "Say each one as you go.", why: "E F G, A B C, D. The strings are in alphabetical order. They skip the letters you can already fret on the string before." }) },
      { id: "st-skip", h: 1, v: [1, 0, 2, 4, 3], q: skipped },
      { id: "st-next", h: 1, v: [[0, 3], [1, 3], [2, 3], [4, 3]], q: ([s, f]) => onward(s, f) },
      { id: "st-hand", v: [1, 0, 2, 3, 4], q: hand },
      { id: "st-count", v: [0, 1, 3, 4], q: letters },
      { id: "st-abc", v: [1], q: () => ({ k: "pick", plain: 1, t: "What if the strings were A B C D E F?", x: "How far would each string be from the next?", opts: ["1 or 2 frets", "3 or 4 frets", "5 frets", "7 frets"], a: "1 or 2 frets", tip: "Look at neighbors in the alphabet, like A and B.", bad: () => "A to B is 2 frets, and B to C is 1.", why: "Each string would repeat notes already under your first two fingers, and all six would span only 8 half steps. E to E spans 24." }) },
      { id: "st-b", v: [1], q: () => ({ k: "pick", plain: 1, t: "If every pair were 5 frets apart, what would the top two strings be?", tip: "Go up 5 half steps from G, then 5 more.", opts: ["B and E", "C and E", "C and F", "D and G"], a: "C and F", bad: o => o === "B and E" ? "That's how it's tuned now, with G to B only 4 apart." : "Count 5 half steps up from G, then 5 more.", why: "E A D G C F. Lowering those two by a fret makes common chords easier to hold, and both outside strings become E." }) },
      { id: "st-real", v: [1], q: () => ({ k: "real", letters: 1, n: 3, t: "Every letter, low to high", x: "Finger 1 takes fret 1, finger 2 takes fret 2 and finger 3 takes fret 3. Say each letter as you play it.", bpm: 76, hear: line(LADDER.map((c, i) => [c, i === LADDER.length - 1 ? 2 : 1])) }) },
    ] },
    { id: "far", n: "Distance", q: "How far is it from the root?", items: [
      { id: "di-power", v: [1], q: () => ({ k: "try", letters: 1, seq: [[1, 3], [2, 5]], t: "Tap C, then go over one string and up two frets.", x: "The note you measure from is called the root.", why: "That's a fifth, 7 half steps. Root and fifth together make a power chord, which a lot of riffs are built on.", after: { hear: [{ c: [[1, 3], [2, 5]], b: 3 }] } }) },
      { id: "di-fifth", h: 1, v: [[0, 3], [1, 0], [0, 1], [1, 2], [2, 0], [0, 0]], q: r => interval(r, 7, "Over one string, up two frets.") },
      { id: "di-maj", h: 1, v: [[1, 3], [0, 3], [1, 2], [0, 2], [1, 5]], q: r => interval(r, 4, "Over one string, back one fret.") },
      { id: "di-min", h: 1, v: [[1, 3], [0, 3], [1, 2], [0, 5], [1, 5]], q: r => interval(r, 3, "One fret lower than the major third.", `${above(name(midi(r)), 3)} is 3 half steps above ${name(midi(r))}. One fret is the whole difference between a major third and a minor third.`) },
      { id: "di-name", v: [[[0, 3], [1, 2]], [[1, 0], [2, 2]], [[1, 3], [2, 1]], [[0, 1], [2, 3]], [[2, 2], [3, 0]]], q: ([r, c]) => far(r, c) },
      { id: "di-cross", v: [[3, 0], [3, 2], [3, 5]], q: r => interval(r, 4, "Everything on the B string sits one fret higher than the pattern.", `It's straight across. From G to B the strings are 4 half steps apart, and that is already a major third.`) },
      { id: "di-fifb", v: [[3, 2], [3, 0], [2, 0], [3, 1]], q: r => interval(r, 7, r[0] === 3 ? "Up two frets on most strings. Add one when you cross from G to B." : "Over one string, up two frets.") },
      { id: "di-real", v: [1], q: () => ({ k: "real", letters: 1, t: "A riff from root and fifth", x: "Let the open A ring and play the D string over it, fret 2 then fret 4. Blues and early rock songs use this one constantly.", bpm: 120, hear: [2, 2, 4, 4, 2, 2, 4, 4, 2].map((f, i) => ({ c: [[1, 0], [2, f]], b: i === 8 ? 3 : 1, show: [mark([1, 0], "A", "root"), mark([2, f], n([2, f]))] })) }) },
    ] },
    { id: "scale", n: "Scales", q: "Why these seven notes?", items: [
      { id: "sc-c", v: [1], q: () => ({ k: "try", letters: 1, seq: [[1, 3], [2, 0], [2, 2], [2, 3], [3, 0], [3, 2], [4, 0], [4, 1]], t: "Play C up to the next C.", x: "You've heard this one before.", why: "That's do re mi, the C major scale. There are 12 notes in all, and a major scale picks seven of them." }) },
      { id: "sc-half", h: 1, v: [0, 1], q: i => ({ k: "pick", plain: 1, t: "Which of these steps in C major is only one fret?", tip: "Remember the two short gaps between letters.", opts: i ? ["A to B", "B to C", "D to E", "F to G"] : ["C to D", "D to E", "E to F", "G to A"], a: i ? "B to C" : "E to F", bad: o => `${o} is 2 frets.`, why: "From C the steps go 2 2 1 2 2 2 1. Start on any note and use those steps, and you get its major scale." }) },
      { id: "sc-nth", h: 1, v: [[[1, 3], 2], [[1, 3], 4], [[0, 3], 2], [[1, 3], 3], [[0, 3], 4]], q: ([r, i]) => nth(r, i) },
      { id: "sc-next", h: 1, v: [["G", 6, ["F", "F#", "G", "G#"]], ["D", 2, ["E", "F", "F#", "Gb"]], ["F", 3, ["A#", "B", "Bb", "C"]], ["A", 2, ["B", "C", "C#", "Db"]]], q: ([r, i, o]) => onScale(r, i, o) },
      { id: "sc-nth2", v: [[[2, 0], 2], [[1, 0], 2], [[2, 0], 4], [[1, 0], 5], [[0, 0], 2]], q: ([r, i]) => nth(r, i) },
      { id: "sc-many", v: ["G", "D", "C", "A"], q: sharps },
      { id: "sc-real", v: [1], q: () => ({ k: "real", letters: 1, n: 3, t: "C major, up and back", x: "Keep your hand still and use one finger per fret, like before.", bpm: 84, hear: line([[1, 3], [2, 0], [2, 2], [2, 3], [3, 0], [3, 2], [4, 0], [4, 1], [4, 0], [3, 2], [3, 0], [2, 3], [2, 2], [2, 0], [1, 3]].map((c, i) => [c, i === 7 || i === 14 ? 2 : 1])) }) },
    ] },
    { id: "chords", n: "Chords", q: "Which notes are in it?", items: [
      { id: "ch-c", v: [1], q: () => ({ k: "try", letters: 1, seq: [[1, 3], [2, 2], [3, 0]], t: "Tap the root, the major third, then the fifth.", x: "You know these distances already.", why: "C, E and G make a C chord. The other two strings repeat C and E.", after: { marks: chordMarks("C", x => role("C", x).note), hear: [strum("C", 3)] } }) },
      { id: "ch-root", h: 1, v: ["C", "G", "A", "E", "D", "Am"], q: c => {
        const root = SHAPE[c].root, ans = cells(c).filter(x => role(c, x).semis === 0);
        return { k: "many", letters: 1, only: cells(c), marks: chordMarks(c), ans, name: x => role(c, x).note, t: `This is ${c}. Tap every ${root} in it.`, x: "Only the marked notes count.", tip: "The lowest note is one of them.", hear: [strum(c)],
          check(sel) { const bad = sel.filter(x => role(c, x).semis !== 0), names = [...new Set(bad.map(x => role(c, x).note))], miss = ans.length - (sel.length - bad.length); return { ok: !bad.length && !miss, bad, msg: (bad.length ? `${list(names)} ${names.length > 1 ? "aren't" : "isn't"} the root. ` : "") + (miss ? `There ${miss > 1 ? `are ${miss} more` : "is one more"}.` : "") }; },
          why: `${ans.length} of the ${cells(c).length} notes are ${root}. The rest are ${list(notes(c).slice(1))}.`, after: { marks: chordMarks(c, x => role(c, x).note) } };
      } },
      { id: "ch-minor", h: 1, v: ["E", "A", "D"], q: c => minorise(c, 1) },
      { id: "ch-minor2", v: ["A", "D", "E"], q: c => minorise(c, 1) },
      { id: "ch-name", v: [["G", ["C", "D", "G", "Em"]], ["D", ["A", "D", "Dm", "G"]], ["Em", ["E", "Em", "G", "Am"]], ["Am", ["A", "Am", "C", "Dm"]], ["C", ["C", "Am", "G", "Em"]]], q: ([c, o]) => nameChord(c, o) },
      { id: "ch-build", h: 1, v: ["Em", "G", "C", "Am"], q: c => build(c, `${list(notes(c))}. They can be in any order.`) },
      { id: "ch-build2", v: ["D", "A", "E", "Dm"], q: c => build(c, "Root, third, fifth. Count 4 half steps to a major third, 3 to a minor third, and 7 to the fifth.") },
      { id: "ch-maj7", h: 1, v: ["C", "A", "D"], q: c => seventh(c) },
      { id: "ch-real", v: [1], q: () => ({ k: "real", letters: 1, t: "E to Am with one shape", x: "Numbers are fingers, 1 is your index. Strum E four times, then move the whole shape over one string for Am. Lift finger 1 off E and you have Em.", bpm: 60, marks: fingers("E"), hear: loop(["E", "Am", "E", "Em"]) }) },
    ] },
    { id: "rhythm", n: "Rhythm", q: "Where is the beat?", items: [
      { id: "rh-beat", h: 1, v: [1], q: () => beat({ r: "T.T.T.T.", first: 1, t: "Tap the beat.", x: "Four clicks count you in. Then tap once per click.", why: "The page also measured the sound delay on this device and now subtracts it." }) },
      { id: "rh-ands", h: 1, v: [1], q: () => beat({ r: "TTTTTTTT", t: "Tap the ands too.", x: "Count \"1 and 2 and 3 and 4 and\" and tap on every word.", why: "Each and is halfway between two beats." }) },
      { id: "rh-which", v: [2, 1, 3, 4, 0], q: which },
      { id: "rh-off", v: [1], q: () => beat({ r: ".T.T.T.T", t: "Tap only the ands.", x: "The clicks are the numbers. Tap between them.", why: "This is what strumming off the beat feels like." }) },
      { id: "rh-ways", h: 1, v: ["D.D..U.U", "D..U.UD.", "D.DU.UDU"], q: ways },
      { id: "rh-strum", h: 1, v: ["D.DU.UDU"], q: r => beat({ r, pads: ["Down", "Up"], t: "Strum it: down, down up, up down up.", x: "Left button for down, right for up. Beat 3 gets no strum, but keep your hand swinging.", why: "This one pattern fits a whole lot of songs." }) },
      { id: "rh-three", h: 1, v: ["B.S.S."], q: r => beat({ r, meter: 3, bpm: 96, pads: ["Bass", "Strum"], t: "Count in three.", x: "Bass on 1, strum on 2 and 3. Plenty of folk songs go like this.", why: "Three beats to a bar is a waltz. On guitar, pick the chord's lowest string on 1 and strum the rest on 2 and 3." }) },
      { id: "rh-thumb", v: ["TFT.TFT.", "T.TFT.TF"], q: r => beat({ r, pads: ["Thumb", "Fingers"], bpm: 66, t: "Thumb on the beat, fingers between.", x: "This is how fingerpicking starts. Your thumb stays steady whatever your fingers do.", why: "On guitar, your thumb takes the low strings and your fingers take the high ones." }) },
      { id: "rh-real", v: [1], q: () => ({ k: "real", letters: 1, t: "Strum Em with the pattern", x: "Hold Em and play down, down up, up down up. Go as slow as you need to.", bpm: 72, marks: fingers("Em"), hear: [1, 2, 3, 4].flatMap(() => [[1, 0], [.5, 0], [1, 1], [.5, 1], [.5, 0], [.5, 1]].map(([b, up]) => ({ c: up ? cells("Em").slice(3) : cells("Em"), b, up, show: fingers("Em"), say: up ? "Up" : "Down" }))) }) },
    ] },
    { id: "read", n: "Sheet music", q: "Which note is that?", items: [
      { id: "rd-up", v: [1], q: () => ({ k: "try", n: 3, letters: 1, seq: [[3, 0], [3, 2], [4, 0], [4, 1], [4, 3]], t: "Tap G, A, B, C, D.", x: "Watch the staff as you play.", staff: st => ({ pad: 5, notes: ["G4", "A4", "B4", "C5", "D5"].slice(0, st.step).map(w => lit(w, 1)) }), why: "One letter up is one step up the staff, from line to space to line." }) },
      { id: "rd-clef", h: 1, v: [["A4", ["A", "B", "F", "G"]], ["F4", ["A", "D", "E", "F"]], ["B4", ["A", "B", "C", "D"]], ["E4", ["C", "D", "E", "F"]]], q: ([w, o]) => read(w, "The curl of the clef wraps around the G line. Count from there.", o) },
      { id: "rd-space", h: 1, v: [["C5", ["A", "C", "E", "F"]], ["E5", ["A", "C", "E", "F"]], ["A4", ["A", "C", "E", "F"]], ["F4", ["A", "C", "E", "F"]]], q: ([w, o]) => read(w, "From the bottom, the spaces spell F A C E.", o) },
      { id: "rd-line", h: 1, v: [["D5", ["B", "D", "E", "G"]], ["G4", ["B", "D", "E", "G"]], ["B4", ["B", "D", "F", "G"]], ["F5", ["B", "D", "E", "F"]]], q: ([w, o]) => read(w, "From the bottom, the lines are E G B D F.", o) },
      { id: "rd-pick", v: [[2, ["F4", "B4", "D5", "A4", "E5"]], [3, ["C5", "G4", "E5", "F5", "B4"]], [0, ["A4", "C5", "F4", "D5", "G4"]], [1, ["E5", "G4", "B4", "E4", "C5"]]], q: ([i, r]) => pickOne(i, r) },
      { id: "rd-open", h: 1, v: ["G4", "B4", "E5", "D4"], q: w => find(w, "It's one of the open strings.") },
      { id: "rd-find", v: ["C5", "A4", "F5", "D5", "E4", "G5", "F4"], q: w => find(w, "Name it first. Lines are E G B D F and spaces are F A C E.") },
      { id: "rd-low", h: 1, v: ["A3", "C4", "E3", "G3", "B3"], q: w => { const q = find(w, "Keep counting down. The short lines carry on below the staff."); return { ...q, why: `${its(w)}, so it's ${ltr(w)}. Guitar music is written an octave higher than it sounds.` }; } },
      { id: "rd-sharp", h: 1, v: [[1, "F5"], [2, "C5"], [-1, "B4"], [2, "F5"]], q: ([k, w]) => find(w, k > 1 ? "The sharps at the start cover every F and every C." : k > 0 ? "The sharp at the start sits on the F line. It covers every F." : "The flat at the start sits on the B line. It covers every B.", k) },
      { id: "rd-long", h: 1, v: ["h", "q", "w", "e"], q: howLong },
      { id: "rd-count", v: [2, 1, 3, 4], q: count },
      { id: "rd-tune", v: [[["E5", "D5", "C5", "D5", "E5"], "Mary Had a Little Lamb"], [["C5", "E5", "F5", "G5"], "When the Saints Go Marching In"], [["C5", "D5", "E5", "C5"], "Frere Jacques"], [["C5", "D5", "E5", "G5", "G5"], "Oh! Susanna"]], q: ([r, t]) => tune(r, t) },
      { id: "rd-real", v: [1], q: () => ({ k: "real", noNeck: 1, staff: song, t: "Read Ode to Joy", x: "It's all on the top two strings. Try it on your guitar before you press Play. A dot after a note makes it half as long again.", bpm: 84, hear: SONG.flat().filter(x => x !== "|").map((x, i) => ({ c: [low(x[0])], b: BEATS[x[1]], at: i })) }) },
    ] },
    { id: "ear", n: "Ear", q: "Which note did you hear?", items: [
      { id: "ea-dir", v: [[[3, 0], [4, 1]], [[5, 0], [4, 3]], [[2, 2], [2, 3]], [[3, 2], [1, 0]], [[4, 1], [4, 0]], [[1, 3], [3, 0]]], q: ([a, b]) => ({ k: "pick", ear: 1, opts: ["Higher", "Lower"], a: midi(b) > midi(a) ? "Higher" : "Lower", t: "Is the second note higher or lower?", hear: [{ c: [a], b: 1.5 }, { c: [b], b: 2 }], bad: () => "Hum the first note, then slide to the second. Feel which way you go.", why: `${n(a)} ${midi(b) > midi(a) ? "up" : "down"} to ${n(b)}, ${steps(Math.abs(midi(b) - midi(a)))}.` }) },
      { id: "ea-home", v: [[45, [7, 4, 5, 2, 0], 1], [50, [7, 4, 5, 0, 2], 0], [48, [4, 2, 0, -1], 0], [52, [0, 4, 7, 2, 0], 1], [50, [4, 5, 4, 2, 0], 1]], q: ([r, p, d]) => ending(r, p, d) },
      { id: "ea-35", v: [[50, 7], [45, 4], [48, 7], [50, 4]], q: ([r, d]) => earFar(r, d, ["Major third", "Fifth"], "major") },
      { id: "ea-minor", v: ["Am", "E", "D", "Em", "A", "Dm"], q: quality },
      { id: "ea-4", v: [[45, 12], [50, 3], [47, 7], [43, 4], [48, 3], [50, 12]], q: ([r, d]) => earFar(r, d, ["Minor third", "Major third", "Fifth", "Octave"]) },
      { id: "ea-echo", v: [[[5, 0], [5, 3], [5, 1]], [[4, 1], [4, 3], [4, 0]], [[5, 3], [5, 1], [5, 0]], [[4, 0], [4, 1], [4, 3]]], q: s => echo(s) },
      { id: "ea-tune", v: [[[[4, 1], [4, 3], [5, 0], [4, 1]], "Frere Jacques"], [[[5, 0], [4, 3], [4, 1], [4, 3]], "Mary Had a Little Lamb"], [[[4, 1], [5, 0], [5, 1], [5, 3]], "When the Saints Go Marching In"]], q: ([s, t]) => echo(s, 0, t) },
      { id: "ea-real", v: [1], q: () => ({ k: "real", letters: 1, t: "Find Twinkle, Twinkle by ear", x: "Start on the open D string. The first jump is a fifth. Work out seven notes on your guitar before you press Play.", bpm: 96, hear: line([[[2, 0], 1], [[2, 0], 1], [[3, 2], 1], [[3, 2], 1], [[3, 4], 1], [[3, 4], 1], [[3, 2], 2]]) }) },
    ] },
    { id: "mix", n: "Mixed", q: "All of it, with no hints", mix: 1, items: [
      { id: "mx-fifth", v: [[3, 0], [1, 3], [2, 0], [0, 2], [3, 2]], q: r => bare(interval(r, 7, r[0] === 3 ? "Over one string, up three frets. G to B adds one." : "Over one string, up two frets.")) },
      { id: "mx-ear", v: [[48, 4], [50, 7], [45, 3], [43, 12], [47, 4]], q: ([r, d]) => earFar(r, d, ["Minor third", "Major third", "Fifth", "Octave"]) },
      { id: "mx-all", v: ["D", "B", "A", "F", "C"], q: x => allOf(x, 0) },
      { id: "mx-third", v: ["G", "D", "A", "E", "C"], q: thirdOf },
      { id: "mx-echo", v: [[[[2, 0], [3, 0], [4, 0], [3, 0], [4, 0]], "Amazing Grace"], [[[4, 1], [4, 3], [5, 0], [5, 3], [5, 3]], "Oh! Susanna"], [[[5, 0], [5, 0], [5, 1], [5, 3], [5, 3]], "Ode to Joy"]], q: ([s, t]) => echo(s, 0, t, 0) },
      { id: "mx-read", v: ["D5", "F4", "A4", "C4", "G5", "B3"], q: w => find(w, "Lines are E G B D F and spaces are F A C E.", 0, 1) },
      { id: "mx-gone", v: ["D", "A", "Am", "E", "Dm"], q: missing },
      { id: "mx-key", v: [[2, "C5"], [1, "F5"], [-1, "B4"]], q: ([k, w]) => find(w, "Look at what's next to the clef.", k, 1) },
      { id: "mx-strum", v: ["D.DUDUD.", "D.DU.UD.", "DUD.DUD."], q: r => beat({ r, pads: ["Down", "Up"], bpm: 88, t: "Strum this one.", x: "Down on the numbers, up on the ands.", why: "If that felt easy, try it on your guitar holding Em." }) },
      { id: "mx-name", v: [[[3, 0], [4, 3]], [[2, 0], [4, 3]], [[3, 2], [4, 2]], [[2, 2], [4, 5]]], q: ([r, c]) => bare(far(r, c)) },
      { id: "mx-major", v: ["Dm", "Am", "Em"], q: c => minorise(c, 0) },
      { id: "mx-build", v: ["Am", "D", "G", "Em", "A"], q: c => bare(build(c, "Root, third, fifth. 4 half steps to a major third, 3 to a minor third, 7 to the fifth.")) },
      { id: "mx-maj7", v: [["C", 1], ["D", 0], ["A", 1], ["C", 0]], q: ([c, s]) => sevenEar(c, s) },
      { id: "mx-real", v: [1], q: () => ({ k: "real", letters: 1, t: "G, D, Em, C", x: "Four strums each, then around again. You'll meet these four in a lot of Dylan, Neil Young and Beatles songs.", bpm: 60, marks: fingers("G"), hear: loop(["G", "D", "Em", "C"]) }) },
    ] },
  ];

  function bare(q) { return { ...q, letters: 0 }; }
  function sharp(s, f, d) {
    const from = n([s, f]), m = name(midi([s, f + d])), to = d > 0 ? m : TWIN[m], other = d > 0 ? TWIN[m] : m;
    return {
      k: "tap", letters: 1, marks: [mark([s, f], from)], t: `${from} is at fret ${f}. Where is ${to}?`, x: `Stay on the ${STR[s]} string.`, tip: d > 0 ? "Sharp means one fret up." : "Flat means one fret down.",
      ok: c => eq(c, [s, f + d]), bad: c => offString(c, s, f + d), name: c => eq(c, [s, f + d]) ? to : n(c), why: `${to} is also called ${other}. It's one fret with two names.`, pre: [{ c: [[s, f]], b: 2 }], hear: [{ c: [[s, f]], b: 1 }, { c: [[s, f + d]], b: 2 }]
    };
  }
  function match(s, f) {
    const to = [s + 1, 0];
    return {
      k: "tap", letters: 1, marks: [mark(to, n(to), "root")], t: `Which fret on the ${STR[s]} string matches the open ${STR[s + 1]}?`, tip: s === 3 ? "G to B is the odd pair." : "Every pair of neighbors works this way except G and B.",
      ok: c => eq(c, [s, f]), bad: c => eq(c, to) ? `That's the open ${STR[s + 1]} itself. Find it on the ${STR[s]} string.` : offString(c, s, f) + (s === 3 && c[1] === 5 && c[0] === 3 ? " G to B is four frets, one less than the others." : ""),
      why: s === 3 ? "It's fret 4 here. G to B is the only pair that isn't five frets apart, so shapes that cross it shift by one." : `Fret 5 on the ${STR[s]} string is ${n(to)}, the same as the next open string.`, hear: [{ c: [to], b: 1.5 }, { c: [[s, f]], b: 2 }], pre: [{ c: [to], b: 2 }]
    };
  }
  function octave(r, tip) {
    const nm = name(midi(r)), shape = [r[0] + 2, r[1] + (r[0] > 1 ? 3 : 2)];
    return {
      k: "tap", letters: 1, marks: [mark(r, nm, "root")], t: `Find ${nm} one octave up.`, tip, ok: c => midi(c) === midi(r) + 12,
      bad: c => { const d = midi(c) - midi(r); return d === 24 ? `That's ${nm}, but two octaves up.` : d === 0 ? `That's the same ${nm}. Go higher.` : d < 0 ? `That's ${n(c)}, lower than where you started.` : `That's ${n(c)}, ${fr(Math.abs(d - 12))} too ${d > 12 ? "high" : "low"}.`; },
      why: c => c && !eq(c, shape) ? `That one is the same ${nm}. The movable shape puts it at ${place(shape)}.` : `Over two strings, up ${fr(shape[1] - r[1])}. The same shape works for any root on the ${r[0] > 1 ? "D or G" : "low E or A"} string.`, hear: [{ c: [r], b: 1 }, { c: [shape], b: 2 }], pre: [{ c: [r], b: 2 }]
    };
  }
})();
if (typeof module !== "undefined") module.exports = LESSONS;
