// Notes, intervals and chords. Strings are numbered 0 (low E) to 5 (high E). A cell is [string, fret].
const T = (() => {
  const OPEN = [40, 45, 50, 55, 59, 64]; // MIDI notes of the open strings, E A D G B E
  const STR = ["low E", "A", "D", "G", "B", "high E"];
  const LETTERS = "CDEFGAB";
  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const TWIN = { "C#": "Db", "D#": "Eb", "F#": "Gb", "G#": "Ab", "A#": "Bb" };
  const WAY = ["the same note", "a half step", "a whole step", "a minor third", "a major third", "a fourth", "a tritone", "a fifth",
    "a minor sixth", "a sixth", "a minor seventh", "a major seventh", "an octave"];
  const DEG = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7]; // letters to move for each number of half steps

  const midi = ([s, f]) => OPEN[s] + f;
  const pc = n => (BASE[n[0]] + 12 + (n[1] === "#" ? 1 : n[1] === "b" ? -1 : 0)) % 12;
  const name = m => SHARP[m % 12];
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  // Name the note `semis` above `root` with the right letter: C up 3 is Eb, not D#.
  function above(root, semis) {
    const want = (pc(root) + semis) % 12;
    const l = LETTERS[(LETTERS.indexOf(root[0]) + DEG[semis % 12]) % 7];
    const d = (want - BASE[l] + 12) % 12;
    const out = d === 0 ? l : d === 1 ? l + "#" : d === 11 ? l + "b" : "";
    return !out || ["E#", "B#", "Cb", "Fb"].includes(out) ? SHARP[want] : out;
  }

  // Half steps above the root for each kind of chord.
  const KIND = { major: [0, 4, 7], minor: [0, 3, 7], maj7: [0, 4, 7, 11] };
  const TONE = { 0: "root", 3: "minor third", 4: "major third", 7: "fifth", 11: "major seventh" };

  // Open chords, low E to high E. -1 is a string you skip. fi is the finger for each string.
  const SHAPE = {
    C: { root: "C", kind: "major", fr: [-1, 3, 2, 0, 1, 0], fi: [0, 3, 2, 0, 1, 0] },
    A: { root: "A", kind: "major", fr: [-1, 0, 2, 2, 2, 0], fi: [0, 0, 1, 2, 3, 0] },
    G: { root: "G", kind: "major", fr: [3, 2, 0, 0, 0, 3], fi: [2, 1, 0, 0, 0, 3] },
    E: { root: "E", kind: "major", fr: [0, 2, 2, 1, 0, 0], fi: [0, 2, 3, 1, 0, 0] },
    D: { root: "D", kind: "major", fr: [-1, -1, 0, 2, 3, 2], fi: [0, 0, 0, 1, 3, 2] },
    Am: { root: "A", kind: "minor", fr: [-1, 0, 2, 2, 1, 0], fi: [0, 0, 2, 3, 1, 0] },
    Em: { root: "E", kind: "minor", fr: [0, 2, 2, 0, 0, 0], fi: [0, 2, 3, 0, 0, 0] },
    Dm: { root: "D", kind: "minor", fr: [-1, -1, 0, 2, 3, 1], fi: [0, 0, 0, 2, 3, 1] },
    Cmaj7: { root: "C", kind: "maj7", fr: [-1, 3, 2, 0, 0, 0], fi: [0, 3, 2, 0, 0, 0] },
    Amaj7: { root: "A", kind: "maj7", fr: [-1, 0, 2, 1, 2, 0], fi: [0, 0, 2, 1, 3, 0] },
    Dmaj7: { root: "D", kind: "maj7", fr: [-1, -1, 0, 2, 2, 2], fi: [0, 0, 0, 1, 2, 3] },
  };
  const notes = c => KIND[SHAPE[c].kind].map(i => above(SHAPE[c].root, i));
  const cells = c => SHAPE[c].fr.map((f, s) => [s, f]).filter(x => x[1] >= 0);
  // What a cell is inside a chord: {semis, tone, note}
  function role(c, cell) {
    const semis = (midi(cell) - pc(SHAPE[c].root) + 120) % 12;
    return { semis, tone: TONE[semis], note: above(SHAPE[c].root, semis) };
  }
  const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
  const steps = n => n === 1 ? "one half step" : n + " half steps";
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  // Guitar music is written an octave above how it sounds, so written E5 is the open high E.
  const written = w => 12 * +w.slice(-1) + pc(w.slice(0, -1));
  const SCALE = [0, 2, 4, 5, 7, 9, 11];
  const major = root => SCALE.map(i => above(root, i));
  // Eighth-note slots in a bar: 0 is "1", 1 is "the and of 1", 2 is "2".
  const slot = i => i % 2 ? `the and of ${(i - 1) / 2 + 1}` : String(i / 2 + 1);
  // Match taps to the hits they were meant for. Times are in seconds, offsets come back in ms (negative is early).
  function judge(hits, taps, win) {
    const out = hits.map(h => ({ ...h, off: null, pad: null }));
    let extra = 0;
    for (const t of taps) {
      let best = null;
      for (const h of out) if (h.off === null && Math.abs(t.at - h.at) < win && (!best || Math.abs(t.at - h.at) < Math.abs(t.at - best.at))) best = h;
      if (best) { best.off = Math.round((t.at - best.at) * 1000); best.pad = t.key; } else extra++;
    }
    return { hits: out, extra };
  }
  const median = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  return { written, SCALE, major, slot, judge, median, OPEN, STR, SHARP, TWIN, WAY, KIND, TONE, SHAPE, midi, pc, name, hz, above, notes, cells, role, eq, steps, list };
})();
if (typeof module !== "undefined") module.exports = T;
