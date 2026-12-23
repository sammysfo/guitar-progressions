// The playing styles. Classic works its shapes out in music.js. The others
// use the hand-picked open-string shapes below, moved to other keys with a capo.

const MAX_CAPO = 7;

const STYLES = {
  classic: { name: "Classic", tempo: 80, progression: ["I", "IV", "V", "I"] },
  emo: { name: "Emo acoustic", tempo: 95, progression: ["IV", "I", "V", "vi"] },
  shoegaze: { name: "Shoegaze", tempo: 70, progression: ["I", "IV"] },
  country: { name: "Modern country", tempo: 90, progression: ["I", "V", "ii", "IV"] },
};

// What each chord type contains, in semitones above the root.
const CHORD_TYPES = {
  "": [0, 4, 7], // plain major
  m: [0, 3, 7],
  add9: [0, 2, 4, 7],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  maj7: [0, 4, 7, 11],
  "6/9": [0, 2, 4, 7, 9],
  m7: [0, 3, 7, 10],
  m7add11: [0, 3, 5, 7, 10],
  "7sus4": [0, 5, 7, 10],
  "m(addb6)": [0, 3, 7, 8],
};

// Each set is named after the key its shapes are in without a capo.
// "x32030" reads from the lowest string to the highest; x means don't play it.
const OPEN_SHAPES = {
  emo: {
    G: { I: ["add9", "3x0203"], ii: ["m7", "x02010"], iii: ["m7", "x20202"], IV: ["add9", "x32030"], V: ["sus2", "xx0230"], vi: ["m7", "022030"] },
    C: { I: ["maj7", "x32000"], ii: ["m7", "xx0211"], iii: ["m7", "022030"], IV: ["maj7", "xx3210"], V: ["add9", "3x0203"], vi: ["m7", "x02010"] },
    D: { I: ["maj7", "xx0222"], ii: ["m7", "022030"], iii: ["m7", "2x2220"], IV: ["maj7", "3x0002"], V: ["sus2", "x02200"], vi: ["m7", "x20202"] },
    A: { I: ["add9", "x02420"], ii: ["m7", "x20202"], iii: ["m7", "x46400"], IV: ["maj7", "xx0222"], V: ["add9", "024100"], vi: ["m7", "2x2220"] },
    E: { I: ["add9", "024100"], ii: ["m7", "2x2220"], iii: ["m7", "4x444x"], IV: ["sus2", "x02200"], V: ["sus4", "x24400"], vi: ["m7", "x46400"] },
  },
  // In every shoegaze set, the two highest strings never change.
  shoegaze: {
    E: { I: ["sus2", "024400"], ii: ["m7add11", "244200"], iii: ["m(addb6)", "466400"], IV: ["add9", "577600"], V: ["sus4", "x24400"], vi: ["m7", "x46400"] },
    A: { I: ["add9", "577600"], ii: ["sus4", "x24400"], iii: ["m7", "x46400"], IV: ["6/9", "x54200"], V: ["sus2", "024400"], vi: ["m7add11", "244200"] },
    G: { I: ["sus2", "3x0233"], ii: ["7sus4", "x02033"], iii: ["m(addb6)", "x24433"], IV: ["add9", "x32033"], V: ["sus4", "xx0233"], vi: ["m7", "022033"] },
    C: { I: ["add9", "x32033"], ii: ["sus4", "xx0233"], iii: ["m7", "022033"], IV: ["6/9", "xx3233"], V: ["sus2", "3x0233"], vi: ["7sus4", "x02033"] },
  },
  country: {
    G: { I: ["", "320033"], ii: ["m7", "x02010"], iii: ["m7", "x20202"], IV: ["add9", "x32033"], V: ["", "xx0232"], vi: ["m7", "022033"] },
    C: { I: ["", "x32010"], ii: ["m", "xx0231"], iii: ["m", "022000"], IV: ["maj7", "xx3210"], V: ["", "320003"], vi: ["m", "x02210"] },
    D: { I: ["", "xx0232"], ii: ["m7", "022030"], iii: ["m", "244222"], IV: ["", "320033"], V: ["", "x02220"], vi: ["m7", "x20202"] },
    A: { I: ["", "x02220"], ii: ["m7", "x20202"], iii: ["m", "x46654"], IV: ["", "xx0232"], V: ["", "022100"], vi: ["m", "244222"] },
    E: { I: ["", "022100"], ii: ["m", "244222"], iii: ["m", "466444"], IV: ["", "x02220"], V: ["", "x24442"], vi: ["m", "x46654"] },
  },
};

function parseShape(text) {
  return [...text].map((fret) => (fret === "x" ? null : Number(fret)));
}

// Every way to play in this style and key: [{ name, capo, shapeKey }]
function getWays(style, key) {
  if (style === "classic") return WAYS.map((way) => ({ ...way, capo: 0 }));
  return Object.keys(OPEN_SHAPES[style])
    .map((shapeKey) => ({ shapeKey, capo: (letterPitch(key) - letterPitch(shapeKey) + 12) % 12 }))
    .filter((way) => way.capo <= MAX_CAPO)
    .sort((a, b) => a.capo - b.capo)
    .map((way) => ({ ...way, name: `${way.shapeKey} shapes, ${way.capo ? `capo on fret ${way.capo}` : "no capo"}` }));
}

// Ready-to-draw chords: { numeral, name, root, shape, capo, shapeName }
function getVoicings(style, key, numerals, way) {
  const chords = numerals.map((numeral) => getChord(key, numeral));
  if (style === "classic") {
    const shapes = getShapes(chords, way);
    return chords.map((chord, i) => ({ ...chord, shape: shapes[i], capo: 0 }));
  }
  return chords.map((chord) => {
    const [type, frets] = OPEN_SHAPES[style][way.shapeKey][chord.numeral];
    return {
      ...chord,
      type,
      name: chord.rootName + type,
      shape: parseShape(frets),
      capo: way.capo,
      shapeName: way.capo ? getChord(way.shapeKey, chord.numeral).rootName + type : "",
    };
  });
}
