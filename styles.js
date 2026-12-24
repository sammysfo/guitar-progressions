// The playing styles. Classic works its shapes out in music.js. Math rock
// slides MOVABLE_SHAPES along the neck. The rest use the hand-picked open-string
// shapes in OPEN_SHAPES, moved to other keys with a capo.

const MAX_CAPO = 7;

const STYLES = {
  classic: { name: "Classic", tempo: 80, progression: ["I", "IV", "V", "I"], minorProgression: ["i", "iv", "V", "i"] },
  emo: { name: "Emo acoustic", tempo: 95, progression: ["IV", "I", "V", "vi"], minorProgression: ["VI", "III", "VII", "i"] },
  shoegaze: { name: "Shoegaze", tempo: 70, progression: ["I", "IV"], minorProgression: ["i", "VI"] },
  country: { name: "Modern country", tempo: 90, progression: ["I", "V", "ii", "IV"], minorProgression: ["i", "VII", "VI", "VII"] },
  blues: {
    name: "Blues",
    tempo: 95,
    swing: true,
    progression: ["I", "I", "I", "I", "IV", "IV", "I", "I", "V", "IV", "I", "V"],
    minorProgression: ["i", "i", "i", "i", "iv", "iv", "i", "i", "V", "iv", "i", "V"],
    note: "Shuffle feel: the first half of each beat is longer than the second.",
  },
  pop: {
    name: "Storytelling pop",
    tempo: 110,
    progression: ["I", "V", "vi", "IV"],
    minorProgression: ["i", "VI", "III", "VII"],
    note: "Strum pattern: down, down-up, up-down-up.",
  },
  small: {
    name: "Small fingers",
    tempo: 60,
    progression: ["I", "vi"],
    minorProgression: ["i", "iv"],
    note: "Never more than two fingers! 1 is your pointer, 2 is your middle finger, 3 is your ring finger. Skip the strings marked ×.",
  },
  mathrock: {
    name: "Math rock",
    tempo: 115,
    progression: ["IV", "iii", "vi", "I"],
    minorProgression: ["VI", "v", "i", "III"],
    note: "Hold the chord and pick one note at a time. For the high notes, tap the string 12 frets above the one you're holding.",
  },
};

// What each chord type contains, in semitones above the root.
const CHORD_TYPES = {
  "": [0, 4, 7], // plain major
  m: [0, 3, 7],
  7: [0, 4, 7, 10],
  9: [0, 2, 4, 7, 10],
  maj9: [0, 2, 4, 7, 11],
  m9: [0, 2, 3, 7, 10],
  add9: [0, 2, 4, 7],
  sus2: [0, 2, 7],
  "m(add11)": [0, 3, 5, 7],
  sus4: [0, 5, 7],
  maj7: [0, 4, 7, 11],
  "6/9": [0, 2, 4, 7, 9],
  m7: [0, 3, 7, 10],
  m7add11: [0, 3, 5, 7, 10],
  "7sus4": [0, 5, 7, 10],
  "m(addb6)": [0, 3, 7, 8],
  "7#9": [0, 3, 4, 7, 10],
  "7#5#9": [0, 3, 4, 8, 10],
};

// Minor keys use the same sets (Am uses C), looked up through SHARED_NUMERALS.
// III is only for minor keys, where it is the V chord.
// Each set is named after the major key its shapes are in without a capo.
// The third value, if there is one, says which finger presses each string.
// "x32030" reads from the lowest string to the highest; x means don't play it.
const OPEN_SHAPES = {
  emo: {
    G: { I: ["add9", "3x0203"], ii: ["m7", "x02010"], iii: ["m7", "x20202"], III: ["7", "x21202"], IV: ["add9", "x32030"], V: ["sus2", "xx0230"], vi: ["m7", "022030"] },
    C: { I: ["maj7", "x32000"], ii: ["m7", "xx0211"], iii: ["m7", "022030"], III: ["7", "020100"], IV: ["maj7", "xx3210"], V: ["add9", "3x0203"], vi: ["m7", "x02010"] },
    D: { I: ["maj7", "xx0222"], ii: ["m7", "022030"], iii: ["m7", "2x2220"], III: ["7", "2x2320"], IV: ["maj7", "3x0002"], V: ["sus2", "x02200"], vi: ["m7", "x20202"] },
    A: { I: ["add9", "x02420"], ii: ["m7", "x20202"], iii: ["m7", "x46400"], III: ["7", "x4342x"], IV: ["maj7", "xx0222"], V: ["add9", "024100"], vi: ["m7", "2x2220"] },
    E: { I: ["add9", "024100"], ii: ["m7", "2x2220"], iii: ["m7", "4x444x"], III: ["7", "4x454x"], IV: ["sus2", "x02200"], V: ["sus4", "x24400"], vi: ["m7", "x46400"] },
  },
  // In every shoegaze set, the two highest strings never change.
  shoegaze: {
    E: { I: ["sus2", "024400"], ii: ["m7add11", "244200"], iii: ["m(addb6)", "466400"], III: ["7#5#9", "4x4500"], IV: ["add9", "577600"], V: ["sus4", "x24400"], vi: ["m7", "x46400"] },
    A: { I: ["add9", "577600"], ii: ["sus4", "x24400"], iii: ["m7", "x46400"], III: ["7#9", "x43400"], IV: ["6/9", "x54200"], V: ["sus2", "024400"], vi: ["m7add11", "244200"] },
    G: { I: ["sus2", "3x0233"], ii: ["7sus4", "x02033"], iii: ["m(addb6)", "x24433"], III: ["7#5#9", "x21233"], IV: ["add9", "x32033"], V: ["sus4", "xx0233"], vi: ["m7", "022033"] },
    C: { I: ["add9", "x32033"], ii: ["sus4", "xx0233"], iii: ["m7", "022033"], III: ["7#9", "020133"], IV: ["6/9", "xx3233"], V: ["sus2", "3x0233"], vi: ["7sus4", "x02033"] },
  },
  country: {
    G: { I: ["", "320033"], ii: ["m7", "x02010"], iii: ["m7", "x20202"], III: ["7", "x21202"], IV: ["add9", "x32033"], V: ["", "xx0232"], vi: ["m7", "022033"] },
    C: { I: ["", "x32010"], ii: ["m", "xx0231"], iii: ["m", "022000"], III: ["", "022100"], IV: ["maj7", "xx3210"], V: ["", "320003"], vi: ["m", "x02210"] },
    D: { I: ["", "xx0232"], ii: ["m7", "022030"], iii: ["m", "244222"], III: ["", "244322"], IV: ["", "320033"], V: ["", "x02220"], vi: ["m7", "x20202"] },
    A: { I: ["", "x02220"], ii: ["m7", "x20202"], iii: ["m", "x46654"], III: ["", "x46664"], IV: ["", "xx0232"], V: ["", "022100"], vi: ["m", "244222"] },
    E: { I: ["", "022100"], ii: ["m", "244222"], iii: ["m", "466444"], III: ["", "466544"], IV: ["", "x02220"], V: ["", "x24442"], vi: ["m", "x46654"] },
  },
  blues: {
    E: { I: ["7", "020100"], ii: ["m7", "2x2220"], iii: ["m7", "4x444x"], III: ["7", "4x454x"], IV: ["7", "x02020"], V: ["7", "x21202"], vi: ["m7", "x46454"] },
    A: { I: ["7", "x02020"], ii: ["m7", "x20202"], iii: ["m7", "x46454"], III: ["7", "x4342x"], IV: ["7", "xx0212"], V: ["7", "020100"], vi: ["m7", "2x2220"] },
    G: { I: ["7", "320001"], ii: ["m7", "x02010"], iii: ["m7", "x20202"], III: ["7", "x21202"], IV: ["7", "x32310"], V: ["7", "xx0212"], vi: ["m7", "022030"] },
    D: { I: ["7", "xx0212"], ii: ["m7", "022030"], iii: ["m7", "2x2220"], III: ["7", "2x232x"], IV: ["7", "320001"], V: ["7", "x02020"], vi: ["m7", "x20202"] },
    C: { I: ["7", "x32310"], ii: ["m7", "xx0211"], iii: ["m7", "022030"], III: ["7", "020100"], IV: ["7", "131211"], V: ["7", "320001"], vi: ["m7", "x02010"] },
  },
  // Two fingers at most, close together, on the thinner strings.
  small: {
    G: { I: ["", "xxx003", "-----3"], ii: ["m", "xxx210", "---21-"], iii: ["m7", "xx0202", "---1-2"], III: ["7", "xx120x", "--12--"], IV: ["", "xxx010", "----1-"], V: ["sus2", "xx0230", "---12-"], vi: ["m", "xxx000", "------"] },
    C: { I: ["", "xxx010", "----1-"], ii: ["sus2", "xx0230", "---12-"], iii: ["m", "xxx000", "------"], III: ["", "xxx100", "---1--"], IV: ["sus2", "xxx011", "----12"], V: ["", "xxx003", "-----3"], vi: ["m", "xxx210", "---21-"] },
    A: { I: ["", "xxx220", "---12-"], ii: ["m7", "xx0202", "---1-2"], iii: ["m", "xxx120", "---12-"], III: ["", "xxxx21", "----21"], IV: ["sus2", "xx0230", "---12-"], V: ["", "xxx100", "---1--"], vi: ["m(add11)", "xxx202", "---1-2"] },
    E: { I: ["", "xxx100", "---1--"], ii: ["m(add11)", "xxx202", "---1-2"], iii: ["m7", "xxx102", "---1-2"], III: ["", "xxx11x", "---12-"], IV: ["", "xxx220", "---12-"], V: ["sus4", "xx4400", "--12--"], vi: ["m", "xxx120", "---12-"] },
  },
  pop: {
    G: { I: ["", "320033"], ii: ["7sus4", "x02033"], iii: ["m7", "x20202"], III: ["7", "x21202"], IV: ["add9", "x32033"], V: ["sus4", "xx0233"], vi: ["m7", "022033"] },
    C: { I: ["", "x32010"], ii: ["m7", "xx0211"], iii: ["m7", "022030"], III: ["", "022100"], IV: ["add9", "xx3213"], V: ["", "320003"], vi: ["m7", "x02010"] },
    D: { I: ["", "xx0232"], ii: ["m7", "022033"], iii: ["m7", "2x2220"], III: ["7", "2x2320"], IV: ["", "320033"], V: ["sus4", "x02230"], vi: ["m7", "x24232"] },
    A: { I: ["sus2", "x02200"], ii: ["m7", "x20202"], iii: ["m7", "x46400"], III: ["7", "x4342x"], IV: ["sus2", "xx0230"], V: ["sus4", "022200"], vi: ["m7", "2x2220"] },
    E: { I: ["", "022100"], ii: ["m7add11", "244200"], iii: ["m(addb6)", "466400"], III: ["7", "4x454x"], IV: ["sus2", "x02200"], V: ["sus4", "x24400"], vi: ["m7", "x46400"] },
  },
};

// Four-string shapes that slide anywhere, as distances from the root's fret.
// major is for I and IV, minor for ii, iii and vi, and five for V.
// pull is for V in a minor key, which needs its major 3rd to lead home.
const MOVABLE_SHAPES = [
  { rootString: 0, name: "Starting from the 6th string", major: ["maj7", [0, null, 1, 1, 0, null]], minor: ["m7", [0, null, 0, 0, 0, null]], five: ["7sus4", [0, null, 0, 2, 0, null]], pull: ["7", [0, null, 0, 1, 0, null]] },
  { rootString: 1, name: "Starting from the 5th string", major: ["maj9", [null, 0, -1, 1, 0, null]], minor: ["m9", [null, 0, -2, 0, 0, null]], five: ["9", [null, 0, -1, 0, 0, null]], pull: ["7#9", [null, 0, -1, 0, 1, null]] },
  { rootString: 2, name: "Starting from the 4th string", major: ["maj7", [null, null, 0, 2, 2, 2]], minor: ["m7", [null, null, 0, 2, 1, 1]], five: ["sus2", [null, null, 0, 2, 3, 0]], pull: ["7", [null, null, 0, 2, 1, 2]] },
];

function movableVoicing(chord, set) {
  const kind = { V: "five", III: "pull" }[chord.majorNumeral] ?? (chord.minor ? "minor" : "major");
  const [type, offsets] = set[kind];
  let rootFret = (chord.root - OPEN_STRINGS[set.rootString] + 120) % 12;
  if (rootFret + Math.min(...offsets) < 0) rootFret += 12;
  const shape = offsets.map((offset) => (offset === null ? null : rootFret + offset));
  return { ...chord, type, name: chord.rootName + type, shape, capo: 0 };
}

function parseShape(text) {
  return [...text].map((fret) => (fret === "x" ? null : Number(fret)));
}

// Every way to play in this style and key: [{ name, capo, shapeKey, home }]
// shapeKey is the set in OPEN_SHAPES. home is the key those shapes sound in
// without a capo: the same key, or its relative minor.
function getWays(style, key) {
  if (style === "classic") return WAYS.map((way) => ({ ...way, capo: 0 }));
  if (style === "mathrock") return MOVABLE_SHAPES.map((set) => ({ name: set.name, set, capo: 0 }));
  return Object.keys(OPEN_SHAPES[style])
    .map((shapeKey) => ({ shapeKey, home: isMinorKey(key) ? relativeKey(shapeKey) : shapeKey }))
    .map((way) => ({ ...way, capo: (letterPitch(key) - letterPitch(way.home) + 12) % 12 }))
    .filter((way) => way.capo <= MAX_CAPO)
    .sort((a, b) => a.capo - b.capo)
    .map((way) => ({ ...way, name: `${way.home} shapes, ${way.capo ? `capo on fret ${way.capo}` : "no capo"}` }));
}

// Ready-to-draw chords: { numeral, name, root, shape, capo, shapeName }
function getVoicings(style, key, numerals, way) {
  const chords = numerals.map((numeral) => getChord(key, numeral));
  if (style === "classic") {
    const shapes = getShapes(chords, way);
    return chords.map((chord, i) => ({ ...chord, shape: shapes[i], capo: 0 }));
  }
  if (style === "mathrock") {
    // Like Classic: start in one place, then always move to the nearest shape.
    const result = [movableVoicing(chords[0], way.set)];
    for (const chord of chords.slice(1)) {
      const options = MOVABLE_SHAPES.map((set) => movableVoicing(chord, set));
      const best = closest(options.map((o) => o.shape), result[result.length - 1].shape, result[0].shape);
      result.push(options.find((o) => o.shape === best));
    }
    return result;
  }
  return chords.map((chord) => {
    const [type, frets, fingers] = OPEN_SHAPES[style][way.shapeKey][chord.majorNumeral];
    return {
      ...chord,
      type,
      name: chord.rootName + type,
      shape: parseShape(frets),
      fingers,
      capo: way.capo,
      shapeName: way.capo ? getChord(way.home, chord.numeral).rootName + type : "",
    };
  });
}
