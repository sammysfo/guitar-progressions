// The sound. Every note is generated here; there are no recordings.

let audio = null;
const outputs = {}; // one effects chain per style, built when first needed
const ringing = {}; // the note currently sounding on each string

function startAudio() {
  // iPhones mute web audio in silent mode unless it is marked as playback.
  if (navigator.audioSession) navigator.audioSession.type = "playback";
  audio ??= new AudioContext();
  audio.resume();
}

// ---------- Effects ----------

// Echo of an imaginary room: noise that fades away.
function makeReverb(ctx, seconds) {
  const length = Math.round(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const samples = buffer.getChannelData(side);
    for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = buffer;
  return reverb;
}

function makeGain(ctx, amount) {
  const gain = ctx.createGain();
  gain.gain.value = amount;
  return gain;
}

function makeFilter(ctx, type, frequency) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  return filter;
}

function connect(...nodes) {
  nodes.reduce((from, to) => (from.connect(to), to));
}

// Squashes the peaks of the wave. A higher amount means more distortion.
function makeFuzz(ctx, amount) {
  const fuzz = ctx.createWaveShaper();
  fuzz.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * amount));
  fuzz.oversample = "4x";
  return fuzz;
}

// Returns the node that notes should be played into.
function buildEffects(ctx, style) {
  const input = makeGain(ctx, 1);
  const limiter = ctx.createDynamicsCompressor();
  limiter.connect(ctx.destination);

  if (style === "classic" || style === "small") {
    connect(input, makeGain(ctx, 0.25), limiter);
  } else if (style === "emo") {
    const tone = makeFilter(ctx, "highpass", 90);
    connect(input, tone, makeGain(ctx, 0.5), limiter);
    connect(tone, makeReverb(ctx, 1.2), makeGain(ctx, 0.2), limiter);
  } else if (style === "country") {
    // Twang: brighten the highs, then add one quick echo (a "slapback").
    const twang = makeFilter(ctx, "highshelf", 2000);
    twang.gain.value = 6;
    const slapback = ctx.createDelay(0.5);
    slapback.delayTime.value = 0.11;
    connect(input, makeFilter(ctx, "highpass", 80), twang, makeGain(ctx, 0.3), limiter);
    connect(twang, slapback, makeGain(ctx, 0.09), limiter);
    connect(twang, makeReverb(ctx, 1.8), makeGain(ctx, 0.08), limiter);
  } else if (style === "blues") {
    // A small amp turned up just enough to break up a little.
    const tone = makeFilter(ctx, "lowpass", 3800);
    connect(input, makeFilter(ctx, "highpass", 90), makeGain(ctx, 0.3), makeFuzz(ctx, 3), tone);
    connect(tone, makeGain(ctx, 0.4), limiter);
    connect(tone, makeReverb(ctx, 1.5), makeGain(ctx, 0.12), limiter);
  } else if (style === "pop") {
    // Two copies, one slightly late, spread left and right to sound wide.
    const tone = makeFilter(ctx, "highshelf", 3000);
    tone.gain.value = 4;
    const left = ctx.createStereoPanner();
    const right = ctx.createStereoPanner();
    left.pan.value = -0.6;
    right.pan.value = 0.6;
    const late = ctx.createDelay(0.1);
    late.delayTime.value = 0.018;
    connect(input, makeFilter(ctx, "highpass", 110), tone);
    connect(tone, makeGain(ctx, 0.18), left, limiter);
    connect(tone, late, makeGain(ctx, 0.18), right, limiter);
    connect(tone, makeReverb(ctx, 2), makeGain(ctx, 0.08), limiter);
  } else if (style === "mathrock") {
    // Clean, with echoes that repeat in time. syncEcho() sets their speed.
    const tone = makeFilter(ctx, "highpass", 120);
    const echo = ctx.createDelay(2);
    const repeats = makeGain(ctx, 0.4);
    connect(input, tone, makeGain(ctx, 0.5), limiter);
    connect(tone, echo, makeGain(ctx, 0.25), limiter);
    connect(echo, repeats, echo);
    connect(tone, makeReverb(ctx, 1.5), makeGain(ctx, 0.1), limiter);
    input.echo = echo;
  } else {
    // Wobble: a short delay whose length keeps drifting bends the pitch.
    const wobble = ctx.createDelay(0.1);
    wobble.delayTime.value = 0.02;
    const drift = ctx.createOscillator();
    drift.frequency.value = 0.9;
    connect(drift, makeGain(ctx, 0.0025), wobble.delayTime);
    drift.start();

    const tone = makeFilter(ctx, "lowpass", 2800);
    connect(input, makeFilter(ctx, "highpass", 110), makeGain(ctx, 0.3), wobble, makeFuzz(ctx, 8), tone);
    connect(tone, makeGain(ctx, 0.12), limiter);
    connect(tone, makeReverb(ctx, 4.5), makeGain(ctx, 0.3), limiter);
  }
  return input;
}

// Spaces the echoes three quarters of a beat apart, so they fall between notes.
function syncEcho(style, tempo) {
  const echo = outputs[style]?.echo;
  if (echo) echo.delayTime.value = (60 / tempo) * 0.75;
}

// ---------- Notes ----------

const pluckCache = {};

// Karplus-Strong: a burst of noise, repeated and softened, sounds like a string.
function pluck(ctx, pitch) {
  if (pluckCache[pitch]) return pluckCache[pitch];
  const frequency = 440 * 2 ** ((pitch - 69) / 12);
  const period = Math.round(ctx.sampleRate / frequency);
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    samples[i] = i <= period
      ? Math.random() * 2 - 1
      : 0.498 * (samples[i - period] + samples[i - period - 1]);
  }
  // Fade the last second so the note doesn't end with a click.
  for (let i = length - ctx.sampleRate; i < length; i++) samples[i] *= (length - i) / ctx.sampleRate;
  return (pluckCache[pitch] = buffer);
}

function dampString(string, when) {
  const note = ringing[string];
  if (!note) return;
  note.volume.gain.setTargetAtTime(0, when, 0.02);
  note.source.stop(when + 0.2);
  delete ringing[string];
}

function dampAll() {
  if (audio) Object.keys(ringing).forEach((string) => dampString(string, audio.currentTime));
}

function playString(voicing, string, style, delay, loudness = 1, extraFrets = 0) {
  const when = audio.currentTime + 0.02 + delay;
  dampString(string, when);
  outputs[style] ??= buildEffects(audio, style);
  const source = audio.createBufferSource();
  source.buffer = pluck(audio, OPEN_STRINGS[string] + voicing.capo + voicing.shape[string] + extraFrets);
  const volume = makeGain(audio, loudness);
  connect(source, volume, outputs[style]);
  source.start(when);
  ringing[string] = { source, volume };
}

function stringsUsed(voicing) {
  return [0, 1, 2, 3, 4, 5].filter((string) => voicing.shape[string] !== null);
}

// skip leaves out that many low strings, so a bass note can keep ringing.
function strum(voicing, style, { gap = 0.02, up = false, loudness = 1, skip = 0 } = {}) {
  const strings = stringsUsed(voicing).slice(skip);
  if (up) strings.reverse();
  strings.forEach((string, i) => playString(voicing, string, style, i * gap, loudness));
}

// Tapping plays the octave, unless that would run off the end of the neck.
function tapDistance(voicing, string) {
  return voicing.shape[string] + 12 <= 22 ? 12 : 0;
}

// Plays one eighth note of a bar. step runs from 0 to 7.
function playStep(voicing, style, step) {
  if (step === 0) dampAll();
  if (style === "classic" || style === "small") {
    if (step % 4 === 0) strum(voicing, style);
  } else if (style === "emo") {
    // Fingerpicking: the bass note, then the three highest strings in turn.
    const strings = stringsUsed(voicing);
    const top = strings.slice(-3);
    const pattern = [strings[0], top[0], top[1], top[2], top[0], top[1], top[2], top[1]];
    playString(voicing, pattern[step], style, 0, step === 0 ? 1 : 0.75);
  } else if (style === "country") {
    // Bass, strum, other bass, strum, with a light upstroke after each strum.
    const strings = stringsUsed(voicing);
    if (step === 0) playString(voicing, strings[0], style, 0);
    if (step === 4) playString(voicing, strings[1], style, 0, 0.9);
    // Four-string chords skip one string, so three are left to strum.
    const skip = strings.length > 4 ? 2 : 1;
    if (step === 2 || step === 6) strum(voicing, style, { skip, loudness: 0.7 });
    if (step === 3 || step === 7) strum(voicing, style, { skip, up: true, loudness: 0.4 });
  } else if (style === "blues") {
    // Low strings chug along, with a fuller strum on beats 2 and 4.
    const strings = stringsUsed(voicing);
    if (step === 2 || step === 6) strum(voicing, style, { skip: 1, loudness: 0.9 });
    else strings.slice(0, 2).forEach((string) => playString(voicing, string, style, 0, step % 2 ? 0.5 : 0.9));
  } else if (style === "pop") {
    // Down, down-up, up-down-up.
    const loudness = [1, 0, 0.8, 0.5, 0, 0.6, 0.8, 0.5][step];
    if (loudness) strum(voicing, style, { up: step % 2 === 1, skip: step % 2, loudness });
  } else if (style === "mathrock") {
    // [which string of the chord, tapped or not]
    const [index, tapped] = [[0], [2], [2, true], [3], [1], [3, true], [2], [1, true]][step];
    const string = stringsUsed(voicing)[index];
    playString(voicing, string, style, 0, tapped ? 0.7 : 0.9, tapped ? tapDistance(voicing, string) : 0);
  } else {
    strum(voicing, style, { up: step % 2 === 1, loudness: step % 2 === 0 ? 1 : 0.6 });
  }
}

function playOnce(voicing, style) {
  startAudio();
  dampAll();
  strum(voicing, style, { gap: style === "emo" ? 0.1 : 0.02 });
}
