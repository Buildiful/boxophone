# Boxophone QA checklist — v1.0.1

## Keyboard and interface

- [ ] A–G play natural notes; 1–7 select octave; brackets shift octave.
- [ ] Hold = or + for sharp; hold - for flat. Check numeric keypad equivalents.
- [ ] Check E♯4 = F4, B♯4 = C5, F♭4 = E4, C♭4 = B3 and octave limits.
- [ ] Releasing a modifier before its letter must not retune or strand the note.
- [ ] Hold several notes; change octave while holding one; verify independent releases.
- [ ] Both modifiers: last pressed wins; releasing it restores previous held modifier.
- [ ] Verify sustain, all notes off, focus changes, editable controls and analytics dialog.
- [ ] Verify touch, mouse, glissando, polyphony, responsive layout and keyboard focus.
- [ ] Check demo, practice targets, recording and MIDI export in an external editor.
- [ ] Audition Grand Piano on intended devices; disabled instruments remain unavailable.
- [ ] Check two physical MIDI controllers, swap, independent octaves, extra inputs and hotplug.

## Shell and analytics

- [ ] Confirm official logo and favicon files, clickable product name and footer links.
- [ ] Confirm v1.0.1, MIT license, trademark exclusions and no obsolete consent script in use.
- [ ] Follow regional consent, privacy signal and prior preference cases in ANALYTICS.md.
- [ ] Confirm legacy decline/grant migration and current v2 choice precedence.
- [ ] Inspect production requests: no note, recording, pitch, filename or controller data in analytics events.
- [ ] Verify tool works with analytics and IP lookup blocked; inspect local storage and network.
- [ ] Check GA4 property advertising features, Google Signals, links, retention and enhanced measurement separately.

Physical hardware and deployed-site checks require testing on the intended devices and origin.

## Automated validation for v1.0.1

- [x] Node syntax checks for all application and analytics JavaScript files.
- [x] Mock keyboard/audio tests for natural notes, accidentals, enharmonic crossings, numeric keypad, modifier priority, polyphony, octave changes, sustain and blur.
- [x] Fourteen mocked analytics scenarios covering regional policy, legacy and current preferences, privacy signals, local preview and privacy page controls; event filtering checked.
- [x] Static HTML checks for local links, unique IDs, required app elements and version labels.
- [x] Original audio, MIDI and recording modules, logo/favicon assets and license preserved byte-for-byte; analytics module matches the supplied template.

Run from the project root with Node 18+:

```sh
node tests/boxophone-test.cjs
node tests/analytics-test.cjs
```

Chromium navigation was blocked by the execution environment. Actual visual layout, audio playback, MIDI hardware, mobile touch and production analytics still require local testing.
