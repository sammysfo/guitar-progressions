# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A browser app for practicing guitar chord progressions: pick a style, progression and key, see several ways to play it, and hear it. It is inspired by the idea behind The Guitar Institute's "Progressions: Classics" books (each progression played many ways, in all 12 keys). The progressions and shapes are original choices, not copied from the books.

## Running

Plain HTML, CSS and JavaScript with no dependencies, build step, linter or test suite. Run it with `open index.html` and refresh after changes.

It runs from `file://`, so the scripts are classic `<script>` tags sharing global scope, not ES modules (browsers block module imports from `file://`). Load order matters: `music.js`, `styles.js`, `sound.js`, `app.js`.

`music.js` and `styles.js` never touch the page, so their functions can be checked in Node. They have no exports, so load them as text, for example:

```sh
cat music.js styles.js - <<'JS' | node
console.log(getVoicings("emo", "Bb", ["IV", "I"], getWays("emo", "Bb")[0]));
JS
```

## Architecture

- `music.js`: theory, the progression list, and generated shapes for the Classic style
- `styles.js`: style settings and hand-written shapes for every other style
- `sound.js`: synthesized strings, per-style effects and picking patterns
- `app.js`: menus, diagrams and the play loop
- `tiny/`: a separate page for a 6-year-old who can't read much yet. It loads the three shared scripts from the folder above, then `tiny.js` instead of `app.js`. Its chords (`TINY_CHORDS`) and tunes (`SONGS` and `PRACTICE`) are its own: no keys, numerals or capo, and only the three thinnest strings. It plays through the `small` style in `sound.js`.

**Shapes** are arrays of six fret numbers, lowest string first; `null` means the string isn't played. In `OPEN_SHAPES` they are written as strings such as `"x32030"`, one character per string, so frets above 9 can't be written there.

**Three sources of shapes meet in `getVoicings()`** (`styles.js`), which returns the same kind of object for every style:
- Classic is computed. `WAYS` defines the 10 ways, and `getShapes()` picks each next chord to minimize hand movement without drifting from the starting position.
- Math rock slides `MOVABLE_SHAPES` along the neck, using the same nearest-shape rule (`closest()`), with no capo.
- Every other style looks shapes up in `OPEN_SHAPES` by shape key and numeral, then transposes with a capo. `getWays()` drops options above `MAX_CAPO`, so the number of ways varies by key.

**Minor keys** (`"Em"`, listed in `MINOR_KEYS`) have their own numerals and progressions (`minor: true`), but no shapes of their own. `SHARED_NUMERALS` maps each numeral to its chord in the relative major, and shapes are looked up by that (`majorNumeral`): Em uses the G set, and its `i` is that set's `vi`. The `III` in every `OPEN_SHAPES` set is the minor key's major V.

**Capo:** frets in a shape are relative to the capo. Anything computing real pitch must use `OPEN_STRINGS[string] + capo + fret`.

**Sound:** `playStep()` is called for each of 8 eighth notes per chord and holds each style's pattern. `buildEffects(ctx, style)` takes the audio context as an argument, so it can be rendered with an `OfflineAudioContext` to check levels. Each string holds one note at a time (`ringing`), and all strings are damped on a chord change.

## When changing things

- The live site is GitHub Pages, serving `main`. Before pushing a change to any script or stylesheet, raise the `?v=` number on all five links in `index.html`, so phones never mix old cached files with new ones. `tiny/index.html` has its own five links: raise the shared three there too when a shared script changes, and its other two when `tiny.js` or `tiny.css` does.
- A new numeral must be added to `NUMERALS` and to every set in `OPEN_SHAPES` (minor-key numerals go in `SHARED_NUMERALS` instead, pointing at one that is), or the styles that use it will break on progressions that use it.
- A new style needs entries in `STYLES`, `OPEN_SHAPES` (unless it handles its own shapes in `getWays()` and `getVoicings()`), `buildEffects()` and `playStep()`; the last two treat any unknown style as Shoegaze. Its `STYLES` `progression` and `minorProgression` must each exactly match one in `PROGRESSIONS`.
- Shapes should contain only notes from their `CHORD_TYPES` entry and stretch at most 3 frets. Leaving out the 5th is acceptable.
- Small fingers is for a 6-year-old beginner on a 3/4 guitar: every shape uses at most two fingers, spans at most two frets, and lists its fingering as a third value in `OPEN_SHAPES`.
- In every Shoegaze set, the two highest strings must stay the same across all chords. That drone defines the style.
