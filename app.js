// The page: menus, chord diagrams and the play loop.
// Theory is in music.js, styles in styles.js, and sound in sound.js.

const $ = (id) => document.getElementById(id);

let wayIndex = 0;
let voicings = [];

const currentStyle = () => $("style").value;

// ---------- Drawing ----------

function render() {
  const style = currentStyle();
  const key = $("key").value;
  const ways = getWays(style, key);
  wayIndex = Math.min(wayIndex, ways.length - 1);
  voicings = getVoicings(style, key, PROGRESSIONS[$("progression").value].chords, ways[wayIndex]);

  document.body.dataset.style = style;
  $("way-number").textContent = `${wayIndex + 1} of ${ways.length}`;
  $("way-name").textContent = ways[wayIndex].name;
  $("ways").replaceChildren(...ways.map(wayButton));
  $("chords").replaceChildren(...voicings.map(chordCard));
  $("style-note").textContent = STYLES[style].note ?? "";
  $("capo-note").hidden = ways[wayIndex].capo === 0;
}

function wayButton(way, i) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = i + 1;
  button.title = way.name;
  button.setAttribute("aria-pressed", i === wayIndex);
  button.addEventListener("click", () => {
    wayIndex = i;
    render();
    $("ways").children[i].focus();
  });
  return button;
}

function chordCard(voicing) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "chord";
  card.setAttribute("aria-label", `Hear ${voicing.name}. Frets from the lowest string: ${voicing.shape.map((f) => f ?? "x").join(" ")}`);
  const shapeName = voicing.shapeName ? `<span class="shape-name">${voicing.shapeName} shape</span>` : "";
  card.innerHTML = `<span class="numeral">${voicing.numeral}</span><strong>${voicing.name}</strong>${shapeName}${fingerCount(voicing)}${diagram(voicing)}`;
  card.addEventListener("click", () => playOnce(voicing, currentStyle()));
  return card;
}

// Only shown for shapes that say which fingers to use.
function fingerCount({ fingers }) {
  if (!fingers) return "";
  const count = fingers.replaceAll("-", "").length;
  return `<span class="finger-count">${["No fingers!", "1 finger", `${count} fingers`][Math.min(count, 2)]}</span>`;
}

function diagram({ shape, root, capo, fingers }) {
  const fretted = shape.filter((fret) => fret > 0);
  const firstFret = Math.max(...fretted) <= 5 ? 1 : Math.min(...fretted);
  const x = (string) => 30 + string * 18;
  const y = (row) => 24 + row * 24;
  let svg = "";

  for (let row = 0; row <= 5; row++) {
    const nut = row === 0 && firstFret === 1 ? "nut" : "";
    svg += `<line class="${nut}" x1="${x(0)}" x2="${x(5)}" y1="${y(row)}" y2="${y(row)}"/>`;
  }
  shape.forEach((fret, string) => {
    svg += `<line x1="${x(string)}" x2="${x(string)}" y1="${y(0)}" y2="${y(5)}"/>`;
    const isRoot = fret !== null && (OPEN_STRINGS[string] + capo + fret) % 12 === root;
    if (fret === null) {
      svg += `<text x="${x(string)}" y="16">×</text>`;
    } else if (fret === 0) {
      svg += `<circle class="open ${isRoot ? "root" : ""}" cx="${x(string)}" cy="12" r="5"/>`;
    } else {
      svg += `<circle class="${isRoot ? "root" : ""}" cx="${x(string)}" cy="${y(fret - firstFret + 0.5)}" r="7.5"/>`;
      if (fingers) svg += `<text class="finger" x="${x(string)}" y="${y(fret - firstFret + 0.5) + 4}">${fingers[string]}</text>`;
    }
  });
  if (firstFret > 1) svg += `<text class="fret" x="12" y="${y(0.5) + 5}">${firstFret}</text>`;
  return `<svg viewBox="0 0 136 150" aria-hidden="true">${svg}</svg>`;
}

// ---------- Playing the progression (8 eighth notes per chord, on a loop) ----------

let timer = null;
let step = 0;

function playNext() {
  const index = Math.floor(step / 8) % voicings.length;
  playStep(voicings[index], currentStyle(), step % 8);
  [...$("chords").children].forEach((card, i) => card.classList.toggle("playing", i === index));
  syncEcho(currentStyle(), $("tempo").value);

  // Swing makes the first half of each beat twice as long as the second.
  const beat = 60000 / $("tempo").value;
  const share = STYLES[currentStyle()].swing ? (step % 2 === 0 ? 2 / 3 : 1 / 3) : 1 / 2;
  step++;
  timer = setTimeout(playNext, beat * share);
}

function stop() {
  clearTimeout(timer);
  timer = null;
  dampAll();
  $("play").textContent = "Play";
  [...$("chords").children].forEach((card) => card.classList.remove("playing"));
}

function togglePlay() {
  if (timer) return stop();
  startAudio();
  step = 0;
  $("play").textContent = "Stop";
  playNext();
}

// ---------- Setup ----------

for (const [id, style] of Object.entries(STYLES)) $("style").append(new Option(style.name, id));

const isMinor = () => $("scale").value === "minor";

// Lists the keys and progressions for major or minor.
function fillMenus() {
  $("key").replaceChildren(...(isMinor() ? MINOR_KEYS : KEYS).map((key) => new Option(key, key)));

  const available = PROGRESSIONS.filter((p) => Boolean(p.minor) === isMinor());
  const sections = [...new Set(available.map((p) => p.group))].map((group) => {
    const section = document.createElement("optgroup");
    section.label = group;
    for (const p of available.filter((p) => p.group === group)) {
      section.append(new Option(p.chords.join(" – "), PROGRESSIONS.indexOf(p)));
    }
    return section;
  });
  $("progression").replaceChildren(...sections);
}

function showTempo() {
  $("tempo-label").textContent = $("tempo").value;
}

function chooseProgression() {
  const style = STYLES[currentStyle()];
  const chords = isMinor() ? style.minorProgression : style.progression;
  $("progression").value = PROGRESSIONS.findIndex((p) => p.chords.join() === chords.join());
  wayIndex = 0;
}

// Switches to the key with the same notes, so the shapes stay familiar.
function changeScale() {
  stop();
  const key = relativeKey($("key").value);
  fillMenus();
  $("key").value = key;
  chooseProgression();
  render();
}

// Each style opens on a progression and speed that suit it.
function changeStyle() {
  stop();
  chooseProgression();
  $("tempo").value = STYLES[currentStyle()].tempo;
  showTempo();
  render();
}

$("style").addEventListener("change", changeStyle);
$("scale").addEventListener("change", changeScale);
$("progression").addEventListener("change", () => {
  stop();
  render();
});
$("key").addEventListener("change", render);
$("tempo").addEventListener("input", showTempo);
$("play").addEventListener("click", togglePlay);

// Set these explicitly: some browsers restore old menu choices on refresh.
$("scale").value = "major";
fillMenus();
$("key").value = "G";
changeStyle();
