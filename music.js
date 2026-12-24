// The music theory. Nothing here touches the page.
//
// A "shape" is six fret numbers, lowest string first. null means don't play it.
// Example: open E major is [0, 2, 2, 1, 0, 0].

const OPEN_STRINGS = [40, 45, 50, 55, 59, 64]; // E A D G B E as MIDI pitches
const MAX_FRET = 15;

const KEYS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PITCHES = [0, 2, 4, 5, 7, 9, 11];

// step: position in the major scale. semitones: distance above the key note.
const NUMERALS = {
  I: { step: 0, semitones: 0, minor: false },
  ii: { step: 1, semitones: 2, minor: true },
  iii: { step: 2, semitones: 4, minor: true },
  IV: { step: 3, semitones: 5, minor: false },
  V: { step: 4, semitones: 7, minor: false },
  vi: { step: 5, semitones: 9, minor: true },
};

const PROGRESSIONS = [
  { group: "I, IV, V and vi", chords: ["I", "IV", "V", "I"] },
  { group: "I, IV, V and vi", chords: ["I", "V", "vi", "IV"] },
  { group: "I, IV, V and vi", chords: ["vi", "IV", "I", "V"] },
  { group: "I, IV, V and vi", chords: ["I", "vi", "IV", "V"] },
  { group: "Adding the ii", chords: ["ii", "V", "I"] },
  { group: "Adding the ii", chords: ["I", "vi", "ii", "V"] },
  { group: "Adding the ii", chords: ["I", "IV", "ii", "V"] },
  { group: "Adding the iii", chords: ["I", "iii", "IV", "V"] },
  { group: "Adding the iii", chords: ["I", "iii", "vi", "IV"] },
  { group: "Adding the iii", chords: ["iii", "vi", "ii", "V"] },
  { group: "Adding the iii", chords: ["I", "V", "vi", "iii", "IV", "I", "IV", "V"] },
  { group: "Emo", chords: ["IV", "I", "V", "vi"] },
  { group: "Emo", chords: ["vi", "V", "IV"] },
  { group: "Emo", chords: ["IV", "vi", "iii", "V"] },
  { group: "Shoegaze", chords: ["I", "IV"] },
  { group: "Shoegaze", chords: ["vi", "IV"] },
  { group: "Shoegaze", chords: ["I", "iii"] },
  { group: "Modern country", chords: ["I", "V", "ii", "IV"] },
  { group: "Modern country", chords: ["I", "IV", "vi", "V"] },
  { group: "Modern country", chords: ["I", "ii", "IV", "I"] },
  { group: "Blues", chords: ["I", "I", "I", "I", "IV", "IV", "I", "I", "V", "IV", "I", "V"] },
  { group: "Blues", chords: ["I", "V", "IV", "IV", "I", "V", "I", "V"] },
  { group: "Blues", chords: ["I", "IV", "I", "V"] },
  { group: "Storytelling pop", chords: ["IV", "I", "vi", "V"] },
  { group: "Storytelling pop", chords: ["I", "ii", "vi", "IV"] },
  { group: "Storytelling pop", chords: ["I", "IV", "V", "IV"] },
  { group: "Small fingers", chords: ["I", "vi"] },
  { group: "Small fingers", chords: ["I", "I", "IV", "I"] },
  { group: "Small fingers", chords: ["I", "vi", "IV", "I"] },
  { group: "Math rock", chords: ["IV", "iii", "vi", "I"] },
  { group: "Math rock", chords: ["I", "iii", "IV", "ii"] },
  { group: "Math rock", chords: ["ii", "IV", "I", "V"] },
];

// strings: which three strings to use (0 is the lowest). start: 0 begins
// lowest on the neck, and each step up begins on the next shape higher.
const WAYS = [
  { name: "Full chords, starting from the 6th string", full: "E" },
  { name: "Full chords, starting from the 5th string", full: "A" },
  { name: "Strings 5-4-3, low on the neck", strings: [1, 2, 3], start: 0 },
  { name: "Strings 5-4-3, higher up", strings: [1, 2, 3], start: 1 },
  { name: "Strings 4-3-2, low on the neck", strings: [2, 3, 4], start: 0 },
  { name: "Strings 4-3-2, middle of the neck", strings: [2, 3, 4], start: 1 },
  { name: "Strings 4-3-2, high on the neck", strings: [2, 3, 4], start: 2 },
  { name: "Strings 3-2-1, low on the neck", strings: [3, 4, 5], start: 0 },
  { name: "Strings 3-2-1, middle of the neck", strings: [3, 4, 5], start: 1 },
  { name: "Strings 3-2-1, high on the neck", strings: [3, 4, 5], start: 2 },
];

// Movable full chords, written as distances from the root's fret.
const FULL_SHAPES = {
  E: { rootString: 0, major: [0, 2, 2, 1, 0, 0], minor: [0, 2, 2, 0, 0, 0] },
  A: { rootString: 1, major: [null, 0, 2, 2, 2, 0], minor: [null, 0, 2, 2, 1, 0] },
};

function letterPitch(name) {
  const accidental = name[1] === "b" ? -1 : 0;
  return LETTER_PITCHES[LETTERS.indexOf(name[0])] + accidental;
}

// Turns a key and a numeral into a real chord: ("G", "vi") -> Em
function getChord(key, numeral) {
  const { step, semitones, minor } = NUMERALS[numeral];
  const root = (letterPitch(key) + semitones + 12) % 12;

  // Each scale step gets its own letter, so F# in D is never written as Gb.
  const letter = (LETTERS.indexOf(key[0]) + step) % 7;
  const difference = ((root - LETTER_PITCHES[letter] + 18) % 12) - 6;
  const accidental = { "-1": "b", 0: "", 1: "#" }[difference];

  return {
    numeral,
    minor,
    root,
    rootName: LETTERS[letter] + accidental,
    name: LETTERS[letter] + accidental + (minor ? "m" : ""),
    notes: [root, (root + (minor ? 3 : 4)) % 12, (root + 7) % 12],
  };
}

function fullShape(chord, type) {
  const { rootString, major, minor } = FULL_SHAPES[type];
  const rootFret = (chord.root - OPEN_STRINGS[rootString] + 120) % 12;
  return (chord.minor ? minor : major).map((fret) => (fret === null ? null : fret + rootFret));
}

// Every place on three neighbouring strings where the chord's three notes
// can be stacked as closely as possible, from low to high on the neck.
function smallShapes(chord, strings) {
  const shapes = [];
  for (let fret = 0; fret <= MAX_FRET; fret++) {
    let pitch = OPEN_STRINGS[strings[0]] + fret;
    if (!chord.notes.includes(pitch % 12)) continue;

    const shape = [null, null, null, null, null, null];
    for (const string of strings) {
      shape[string] = pitch - OPEN_STRINGS[string];
      do pitch++; while (!chord.notes.includes(pitch % 12));
    }
    if (strings.every((s) => shape[s] >= 0 && shape[s] <= MAX_FRET)) shapes.push(shape);
  }
  return shapes;
}

function averageFret(shape) {
  const frets = shape.filter((fret) => fret !== null);
  return frets.reduce((sum, fret) => sum + fret, 0) / frets.length;
}

// Picks the shape needing the least movement, without drifting from the start.
function closest(shapes, previous, first) {
  const position = averageFret;
  const cost = (shape) =>
    Math.abs(position(shape) - position(previous)) + Math.abs(position(shape) - position(first)) / 2;
  return shapes.reduce((best, shape) => (cost(shape) < cost(best) ? shape : best));
}

// The main function: one shape for each chord in the progression.
function getShapes(chords, way) {
  const options = (chord) =>
    way.full ? [fullShape(chord, "E"), fullShape(chord, "A")] : smallShapes(chord, way.strings);

  const first = way.full ? fullShape(chords[0], way.full) : options(chords[0])[way.start];
  const result = [first];
  for (const chord of chords.slice(1)) {
    result.push(closest(options(chord), result[result.length - 1], first));
  }
  return result;
}

function shapePitches(shape) {
  return shape.flatMap((fret, string) => (fret === null ? [] : [OPEN_STRINGS[string] + fret]));
}
