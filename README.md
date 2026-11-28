# Boxophone — Browser Musical Instrument Studio

Version 1.0.1

**Boxophone by Buildiful®** is a free, ad-free, open-source musical instrument app for computers, tablets and phones. It brings the essentials of the Raspberry Pi Boxophone experience to the browser.

Grand Piano supports polyphonic computer-keyboard, mouse, touch and class-compliant USB MIDI input, volume and sustain, demo playback, practice, recording and Standard MIDI File export. Violin and Alto Saxophone are displayed but remain disabled until their timbres are ready.

Sound is synthesized locally using Web Audio; no microphone input, remote sound library, account, install or audio upload is required. MIDI recordings and exports are generated locally.

## Quick start

Open `index.html` for keyboard, mouse or touch. For USB MIDI, open the published HTTPS site or serve the repository root locally:

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000/`. Use current desktop Chrome or Edge for Web MIDI and grant permission after clicking **Connect MIDI**. Safari supports other inputs but does not natively support Web MIDI; mobile MIDI support varies. Connect controllers to the device running the browser.

## Computer keyboard

| Keys | Action |
| --- | --- |
| `A`–`G` | Play natural notes in the selected octave |
| Hold `=` / `+`, then `A`–`G` | Play a sharp (one semitone higher) |
| Hold `-`, then `A`–`G` | Play a flat (one semitone lower) |
| `1`–`7` | Select octave (number row or numeric keypad) |
| `[` / `]` | Shift octave down / up |
| Hold `Space` | Sustain |

Shift is not necessary for `=`; numeric keypad `+` and `-` also work. The modifier must be held before the letter. If both modifiers are held, the last one pressed takes priority; releasing it restores the other. Each letter retains its MIDI pitch until released, even if the modifier or selected octave changes. For example, `=` + B in octave 4 plays B♯4 (C5); `-` + C plays C♭4 (B3). The note display preserves the chosen spelling. The on-screen indicators show the active accidental. Input shortcuts do not apply to editable controls or the analytics dialog. Space activates a focused non-piano button normally during keyboard navigation; click the instrument area to return to playing. All notes off clears the current performance and modifiers.

Mouse and touch play white and black keys directly, with multi-touch and glissando. Two octaves are shown on larger screens and one on phones. Grand Piano uses procedural Web Audio synthesis, not the Pi edition's FluidSynth + FluidR3 bank; sound and latency depend on device.

## USB MIDI controllers

The first two inputs are assigned Low and High, defaulting to C3 and C5 (relative to a C3 factory baseline, such as nanoKEY2). Adjust each octave, swap controllers, or turn off Independent octave ranges to play incoming pitches unchanged. Additional controllers keep their original pitches. Physical octave buttons on a controller work independently. MIDI note-off retains the original mapped pitch; no System Exclusive permission is requested.

## Recording and practice

Click **Record**, perform, then **Stop** and **Export MIDI**. The file is editable Standard MIDI File format 0, with note on/off messages, sustain and General MIDI Piano program 0, at 480 PPQ / 120 BPM. It contains notes and timing, not audio. Timbre depends on the playback synthesizer.

Practice includes Twinkle, Twinkle, Little Star; Ode to Joy; and Frère Jacques. Play the displayed target in order. Practice progress is session-only.

## Deployment

No build step or dependencies are required. The repository root is the site root. Keep `.nojekyll` and the existing `assets/` directory, then publish from `main` / root in GitHub Pages. The official URL is https://buildiful.github.io/boxophone/.

Official Buildiful® logo and favicon files remain local; see `docs/BRAND_ASSETS.md`.

## Analytics and privacy

Buildiful Analytics v2.1.0 uses the shared GA4 measurement ID `G-TG14RBXLTF`. It applies regional consent rules, respects GPC/DNT and prior explicit preferences, and requires affirmative consent if region detection fails. It is disabled on local previews. The original v1 explicit consent preference is migrated when no valid v2 preference exists. Privacy controls appear on the privacy page where applicable. No played notes, pitches, recording contents, MIDI controller names or user-supplied event parameters are intentionally sent. See [Privacy](privacy.html) and [Analytics](ANALYTICS.md).

## Project files

- `index.html`, `styles.css` — responsive interface.
- `src/app.js` — keyboard, touch, MIDI integration, recording and practice UI.
- `src/audio.js`, `src/midi.js`, `src/recorder.js` — local audio engine, MIDI input and export.
- `js/buildiful-analytics.js`, `js/analytics-legacy-migration.js` — analytics and prior consent migration.
- `assets/` — official logo and favicons.
- `tests/` — optional Node-based keyboard and analytics regression tests.
- `privacy.html`, `LICENSE`, `TRADEMARKS.md`, `CONTRIBUTING.md`, `docs/QA_CHECKLIST.md` — public documentation.

## License

Original source code is MIT licensed. The Buildiful® name, official logo, favicon artwork and trademarks are excluded. See `LICENSE` and `TRADEMARKS.md`.

Built by Buildiful®.
