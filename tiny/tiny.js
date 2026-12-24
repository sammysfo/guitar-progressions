// The version for a 6-year-old: pictures instead of menus, one big chord at a time.
// Reuses OPEN_STRINGS (music.js), parseShape (styles.js) and all of sound.js.

const $ = (id) => document.getElementById(id);

// At most two fingers, frets 1 to 3, on the three thinnest strings only.
// [shape, which finger presses each string], both lowest string first.
const TINY_CHORDS = {
  Em: ["xxx000", "------"],
  C: ["xxx010", "----1-"],
  G7: ["xxx001", "-----1"],
  G: ["xxx003", "-----3"],
  E: ["xxx100", "---1--"],
  Am: ["xxx210", "---21-"],
  A: ["xxx220", "---12-"],
};

// Each chord lasts four beats. Both lists run from easiest to hardest.
// words has one entry per chord.
const SONGS = [
  {
    icon: "🔔", name: "Are You Sleeping?", chords: ["C", "C", "C", "C", "C", "C", "C", "C"],
    words: ["Are you sleeping,", "are you sleeping,", "Brother John,", "Brother John?", "Morning bells are ringing,", "morning bells are ringing,", "ding, ding, dong,", "ding, ding, dong."],
  },
  {
    icon: "🚣", name: "Row Your Boat", chords: ["C", "C", "C", "C"],
    words: ["Row, row, row your boat,", "gently down the stream.", "Merrily, merrily, merrily, merrily,", "life is but a dream."],
  },
  {
    icon: "🍞", name: "Hot Cross Buns", chords: ["C", "C", "C", "C", "C", "G7", "C", "C"],
    words: ["Hot cross", "buns,", "hot cross", "buns.", "One a penny,", "two a penny,", "hot cross", "buns."],
  },
  {
    icon: "🐑", name: "Mary Had a Little Lamb", chords: ["C", "C", "G7", "C", "C", "C", "G7", "C"],
    words: ["Mary had a", "little lamb,", "little lamb,", "little lamb.", "Mary had a", "little lamb, its", "fleece was white as", "snow."],
  },
  {
    icon: "🌉", name: "London Bridge", chords: ["C", "C", "G7", "C", "C", "C", "G7", "C"],
    words: ["London Bridge is", "falling down,", "falling down,", "falling down.", "London Bridge is", "falling down,", "my fair", "lady."],
  },
  {
    icon: "🚌", name: "Wheels on the Bus", chords: ["C", "C", "G7", "C", "C", "C", "G7", "C"],
    words: ["The wheels on the bus go", "round and round,", "round and round,", "round and round.", "The wheels on the bus go", "round and round,", "all through the", "town."],
  },
];
const PRACTICE = [
  { chords: ["Em", "Em", "Em", "Em"] },
  { chords: ["C", "C", "Em", "Em"] },
  { chords: ["Em", "Em", "G", "G"] },
  { chords: ["C", "C", "Am", "Am"] },
  { chords: ["Am", "Am", "E", "E"] },
  { chords: ["A", "A", "E", "E"] },
  { chords: ["C", "Em", "Am", "G"] },
];
const TUNES = [...SONGS, ...PRACTICE];

const SPEEDS = [
  { icon: "🐢", name: "Slow", tempo: 50 },
  { icon: "🐕", name: "Medium", tempo: 70 },
  { icon: "🐇", name: "Fast", tempo: 95 },
];

let tune = TUNES[0];
let speed = SPEEDS[0];
let shown = 0; // which chord of the tune is on the big diagram

function getVoicing(name) {
  const [frets, fingers] = TINY_CHORDS[name];
  return { name, shape: parseShape(frets), fingers, capo: 0 };
}

function fingerCount({ fingers }) {
  const count = fingers.replaceAll("-", "").length;
  return ["No fingers!", "1 finger", "2 fingers"][count];
}

// ---------- Drawing ----------

function makeButton(html, label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = html;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);
  return button;
}

function diagram({ shape, fingers }) {
  const x = (string) => 22 + string * 27;
  const y = (row) => 34 + row * 42;
  let svg = `<rect class="strum-here" x="${x(3) - 14}" y="4" width="${x(5) - x(3) + 28}" height="${y(4) - 2}" rx="12"/>`;

  for (let row = 0; row <= 4; row++) {
    svg += `<line class="${row === 0 ? "nut" : "fret"}" x1="${x(0)}" x2="${x(5)}" y1="${y(row)}" y2="${y(row)}"/>`;
  }
  shape.forEach((fret, string) => {
    // Thicker lines for the lower strings, like on the guitar.
    svg += `<line class="string ${fret === null ? "quiet" : ""}" stroke-width="${5 - string * 0.7}" x1="${x(string)}" x2="${x(string)}" y1="${y(0)}" y2="${y(4)}"/>`;
  });
  shape.forEach((fret, string) => {
    if (fret === 0) {
      svg += `<circle class="open" cx="${x(string)}" cy="18" r="7"/>`;
    } else if (fret) {
      const finger = fingers[string];
      svg += `<circle class="finger-${finger}" cx="${x(string)}" cy="${y(fret - 0.5)}" r="14.5"/>`;
      svg += `<text class="on-finger-${finger}" x="${x(string)}" y="${y(fret - 0.5) + 7}">${finger}</text>`;
    }
  });
  return `<svg viewBox="0 0 180 210" aria-hidden="true">${svg}</svg>`;
}

// The back of the left hand. Fingers this chord uses are coloured in.
function hand({ fingers }) {
  const tops = { 4: [8, 34], 3: [34, 14], 2: [60, 6], 1: [86, 16] }; // finger: [x, top]
  let svg = `<rect class="skin" x="8" y="66" width="100" height="62" rx="24"/>
    <rect class="skin" x="104" y="60" width="22" height="58" rx="11" transform="rotate(35 115 100)"/>`;
  for (const [finger, [x, top]] of Object.entries(tops)) {
    const used = fingers.includes(finger);
    svg += `<rect class="${used ? `finger-${finger}` : "skin"}" x="${x}" y="${top}" width="22" height="${92 - top}" rx="11"/>`;
    if (used) svg += `<text class="on-finger-${finger}" x="${x + 11}" y="${top + 24}">${finger}</text>`;
  }
  return `<svg viewBox="0 0 150 132" aria-hidden="true">${svg}</svg>`;
}

function showChord(index) {
  shown = index;
  const voicing = getVoicing(tune.chords[index]);
  $("big-diagram").innerHTML = diagram(voicing);
  $("chord-name").textContent = voicing.name;
  $("finger-count").textContent = fingerCount(voicing);
  $("hand").innerHTML = hand(voicing);
  $("words").textContent = tune.words?.[index] ?? "";
  [...$("strip").children].forEach((card, i) => {
    card.setAttribute("aria-pressed", i === index);
    card.classList.remove("next");
  });
}

function showBeat(beat) {
  [...$("beats").children].forEach((dot, i) => dot.classList.toggle("on", i === beat));
}

function markPressed(id, index) {
  $(id).querySelectorAll("button").forEach((button, i) => button.setAttribute("aria-pressed", i === index));
}

function chooseTune(index) {
  stop();
  tune = TUNES[index];
  markPressed("tunes", index);
  $("words").hidden = !tune.words;
  $("strip").replaceChildren(...tune.chords.map((name, i) => {
    const voicing = getVoicing(name);
    return makeButton(`<strong>${name}</strong>${diagram(voicing)}`, `Hear ${name}, ${fingerCount(voicing)}`, () => {
      stop();
      showChord(i);
      playOnce(voicing, "small");
    });
  }));
  showChord(0);
}

// ---------- Playing (a count of four, then the tune on a loop) ----------

let timer = null;
let step = 0; // eighth notes; negative while counting in
let wakeLock = null;

function tick() {
  const when = audio.currentTime + 0.02;
  const beep = audio.createOscillator();
  const volume = makeGain(audio, 0.15);
  beep.frequency.value = 880;
  volume.gain.setTargetAtTime(0, when, 0.02);
  connect(beep, volume, audio.destination);
  beep.start(when);
  beep.stop(when + 0.15);
}

function playNext() {
  const inBar = (step + 8) % 8;
  if (inBar % 2 === 0) showBeat(inBar / 2);
  $("stage").classList.toggle("counting", step < 0);

  if (step < 0) {
    if (inBar % 2 === 0) tick();
  } else {
    const index = Math.floor(step / 8) % tune.chords.length;
    if (inBar === 0) showChord(index);
    playStep(getVoicing(tune.chords[index]), "small", inBar);
    // Point out the coming chord early, so there is time to get ready.
    if (inBar === 4) $("strip").children[(index + 1) % tune.chords.length].classList.add("next");
  }
  step++;
  timer = setTimeout(playNext, 30000 / speed.tempo);
}

// Keeps the screen on while both hands are busy with the guitar.
async function keepAwake() {
  try {
    const lock = await navigator.wakeLock?.request("screen");
    if (timer && !wakeLock) wakeLock = lock;
    else lock?.release();
  } catch {
    // Not allowed here (low battery, for example). Playing still works.
  }
}

function showPlayButton() {
  document.body.classList.toggle("playing", Boolean(timer));
  $("play").textContent = timer ? "⏹ Stop" : "▶ Play";
}

function stop() {
  clearTimeout(timer);
  timer = null;
  dampAll();
  wakeLock?.release();
  wakeLock = null;
  showBeat(-1);
  $("stage").classList.remove("counting");
  [...$("strip").children].forEach((card) => card.classList.remove("next"));
  showPlayButton();
}

function togglePlay() {
  if (timer) return stop();
  startAudio();
  showChord(0);
  step = -8;
  playNext();
  showPlayButton();
  keepAwake();
}

// ---------- Setup ----------

$("songs").append(...SONGS.map(({ icon, name }, i) =>
  makeButton(`<span class="icon">${icon}</span>${name}`, name, () => chooseTune(i))));

// Practice buttons show their chords, and a dot for each finger they need.
$("practice").append(...PRACTICE.map(({ chords }, i) => {
  const names = [...new Set(chords)];
  const fingers = [1, 2, 3].filter((finger) => names.some((name) => TINY_CHORDS[name][1].includes(finger)));
  const dots = fingers.map((finger) => `<span class="dot dot-${finger}">${finger}</span>`).join("");
  return makeButton(
    `<strong>${names.join(" ")}</strong><span class="dots">${dots || "No fingers!"}</span>`,
    `Practice ${names.join(", ")}`,
    () => chooseTune(SONGS.length + i),
  );
}));

$("speeds").append(...SPEEDS.map(({ icon, name }, i) =>
  makeButton(icon, name, () => {
    speed = SPEEDS[i];
    markPressed("speeds", i);
  })));

$("play").addEventListener("click", togglePlay);
markPressed("speeds", 0);
chooseTune(0);
