# Lip sync

The face moves its mouth from the sound of the voice alone. It needs no transcript, no phoneme model and no per-voice calibration, so it works in Farsi, English or any other language.

## Pipeline

```
AnalyserNode bytes ─▶ speechFeatures ─▶ levelTracker ─▶ mouthShape ─▶ lipSync timing ─▶ shader
                      F1, F2, hiss,     level 0..1,     open, width,   formant hold,
                      loudness          voiced          round          smoothing
```

| Module              | Job                                                                                                                                                                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `speechFeatures.ts` | Converts analyser bytes to power, applies pre-emphasis, traces the tops of the voice harmonics to get the vocal-tract envelope, and picks the first two formants (F1, F2). Also measures loudness and the share of energy above 3.5 kHz (hiss).           |
| `levelTracker.ts`   | Loudness relative to the loudest recent speech, over a 30 dB window. The peak jumps up instantly, decays slowly only while someone is talking, and holds through pauses. A two-threshold voice gate stops flicker. Anything under −55 dB is never speech. |
| `mouthShape.ts`     | F1 drives the jaw: high F1 is an open vowel like /a/. F2 picks the lips: high F2 spreads them for /i/ and /e/, low F2 rounds them for /u/ and /o/. Hiss keeps the teeth nearly together for s and sh.                                                     |
| `lipSync.ts`        | Holds the last vowel's formants through consonants, resets them after 0.25 s of silence, and smooths the shape: fast to open, a little slower to close, slower still for lip shape.                                                                       |

## Why formants

Vowels are defined by the resonances of the vocal tract. F1 rises as the jaw opens; F2 rises as the tongue moves forward and the lips spread, and falls as the lips round. That is physics, not language, so the same mapping reads any language's vowels.

## Timing

Lips move slightly before the sound they make. The mouth leads the voice by 70 ms (`MOUTH_LEAD_SECONDS`):

- In the app, the speech player feeds the analyser straight from the source and delays what reaches the speakers.
- In the offline renderer, each frame reads the spectrum 70 ms ahead.

The analyser's smoothing is set to 0.25 so quick closures such as p, b and m are not smeared away.

## What it learned from

| Project                       | Approach                                                       | Taken                                                                                                                                                  |
| ----------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| uLipSync, wLipSync, HeadAudio | MFCCs matched to calibrated vowel templates                    | Pre-emphasis, normalised loudness, a two-threshold voice gate. Not the templates: they need a calibration recording per voice.                         |
| Google xrblocks lipsync       | F1/F2 peaks from the analyser spectrum, centroid for sibilants | The F1/F2 to mouth mapping, holding formants through consonants, resetting after silence. Improved here with a harmonic-top envelope and pre-emphasis. |
| Rhubarb Lip Sync              | Phoneme recognition plus animation rules                       | Close fully on pauses and stops; move ahead of the sound.                                                                                              |

No code was copied. Each module was written test-first against synthesised vowels (`vowelSynth.ts`: voice harmonics shaped by formant resonances) and checked against real TTS speech.
