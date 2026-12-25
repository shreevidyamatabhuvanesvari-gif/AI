# DSP Engine Audit & Acceptance Lock — Swar-Sadhika

**Status:** Proposed governance lock; binding after merge to `main`.
**Created:** 2026-12-25
**Scope:** PR #24 and the canonical Root PCM Speech-to-Singing DSP Engine.
**Base commit audited:** `7e81ddb1c6c5b015109f4dee262f657fc1a32da9`.
**PR #24 head audited:** `3523db8cfdab4b53bc152ad4fc84e45342a0f6b8`.
**Audited PR:** https://github.com/shreevidyamatabhuvanesvari-gif/AI/pull/24

This document supplements, and does not replace or weaken, Official Master Lock V2 (LOCK 1–26), Protected Existing Files Lock, LOCK 25, or the File Tracker. Where rules conflict, the stricter existing lock applies. This is an ADD-only governance record; it does not authorize changes to any protected existing file.

## 1. Audit determination

PR #24 is **NOT ACCEPTED FOR MERGE AS-IS**. Its four reported synthetic tests do not establish natural singing, real Android TTS compatibility, offline female voice availability, perceptual quality, or device playback.

The reviewed implementation contains the following confirmed source-level deficiencies or unverified behaviours:

1. **Pitch/duration coupling:** `resamplePitch()` changes sample count and therefore duration. A separate, validated duration-preserving pitch-shift method is required.
2. **Pitch-stage overlap:** the pitch contour stage applies a ratio derived from the source median/target and multiplies it by the semitone ratio. The interaction of target melody, semitone offset and pitch resampling is not a single well-defined pitch transform; the replacement must define one explicit pitch-control model and avoid applying the same shift twice.
3. **Pitch-contour frame handling:** the current contour analysis uses only complete frames; unvoiced frames are filled from the global voiced median. This can assign pitch to silence/consonants and smear voicing boundaries. Preserve voiced/unvoiced state and do not invent F0 for unvoiced regions.
4. **Frame resampling quality:** the current pitch-contour stage performs per-frame sample-index remapping with overlap-add. This is not a validated PSOLA or phase-vocoder pitch shifter and risks phase discontinuity, transient smearing and timbral artefacts.
5. **WSOLA boundary handling:** the current implementation clamps search positions and breaks at the input boundary; output allocation and normalization can leave unfilled/zero regions for short signals, silence, and final partial frames. Short-input, silence, transient, and tail behavior require explicit handling and tests.
6. **Formant claims:** the current FFT stage applies a smoothed spectral-envelope gain adjustment. This is not a demonstrated vocal-tract formant-preserving transformation. Do not label it natural formant preservation or female-voice conversion without validated evidence.
7. **Input/PCM validation:** `decodePcm()` trusts caller-provided metadata and does not independently prove ArrayBuffer bounds, integer frame alignment, supported channel count, finite samples, or consistent WAV metadata before reading.
8. **Option validation:** frame/hop relationships and melody array size/content need complete validation. Invalid or pathological options must fail deterministically before processing.
9. **Cancellation/lifecycle:** cancellation must be checked during long analysis and processing loops, not only before starting. Memory allocation limits, maximum output size and cleanup must be bounded.
10. **Unimplemented option:** `breathiness` is exposed in defaults but has no effective processing implementation. Remove unsupported controls or implement and test them; never advertise a no-op.
11. **Real integration unproven:** the DSP module has not been proven to load and process PCM produced by the current Kotlin NativeAudioBridge through the actual Android packaged WebView path.
12. **Voice identity unproven:** the Native bridge explicitly reports `genderDetection=false` and `genderSelection=user-audition-required`. Neither the bridge nor DSP may claim a female voice until a real offline voice is auditioned and verified.

These findings are an acceptance baseline. The replacement implementation must correct them or document a narrowly scoped, evidence-backed limitation before acceptance.

## 2. Immutable Sanskrit and offline requirements

1. The exact original Sanskrit string must be passed to Native TTS unchanged. No insertion/removal of spaces, letters, matras, anusvara, visarga, conjuncts or punctuation for DSP/G2P convenience.
2. Pronunciation annotations, phoneme timing and DSP metadata, if later implemented, must be separate from the immutable source string.
3. Runtime processing must use actual local PCM. No cloud inference, remote voice conversion, paid TTS, mandatory backend or mandatory network dependency.
4. No male voice may be relabelled as female. Pitch shifting alone is not gender conversion.
5. Output must be verified mono vocal PCM/A Cappella; do not generate accompaniment or claim a verified human-like voice without listening evidence.
6. Unsupported formats, unavailable offline voices and failed processing must return explicit errors; no fake pass, silence substitution or synthetic test presented as device evidence.

## 3. Mandatory DSP acceptance tests

Before the Root DSP file is committed, at least three separate meaningful test groups must pass, with command and output recorded:

**A. Source / contract / format**
- ES module parse and exact export contract.
- Real import through the Native Bridge lazy-loader path.
- WAV/PCM validation for supported 8/16/24/32-bit PCM, mono/stereo, valid and malformed RIFF chunks, byte/frame alignment and boundary lengths.
- Reject unsupported encodings, inconsistent metadata and out-of-bounds offsets.

**B. Signal / DSP / boundary**
- Silence, near-silence, very short clips, clipped input, transients, voiced/unvoiced sequences, final partial frames and long-but-bounded input.
- Known-frequency signals with measured F0 before/after; pitch shift must preserve intended duration within a documented tolerance.
- Time-stretch output length within a documented tolerance without dropping final samples.
- Formant stage tests must distinguish spectral-envelope processing from validated formant preservation.
- Finite output, no NaN/Infinity, bounded peak, no unexpected empty tail, bounded memory/time.
- Abort/cancel during analysis and each processing stage.

**C. Main App / Android integration**
- Actual Kotlin NativeAudioBridge TTS WAV output fetched through the trusted WebViewAssetLoader origin.
- Actual packaged JavaScript module import and DSP processing of that fetched PCM.
- Android Emulator or device logs for each executed stage.
- If no offline TTS voice exists, record the test as BLOCKED/PENDING; do not count an assumption/skip as PASS.
- Listening evaluation on an actual Android device is required before perceptual singing-quality acceptance.

Synthetic signals are useful for DSP correctness but cannot prove natural voice, female identity, pronunciation quality or device playback.

## 4. File governance and sequencing

The current canonical inventory and existing locks identify these six mandatory repository files as still absent from `main` at the audit snapshot. This list is the **remaining locked inventory**, not a promise that no additional files will ever be needed; a new file may be added only after its dependency audit and explicit scope declaration.

1. `assets/js/native/pcm-speech-to-singing-engine.js` — **ADD**. Canonical Root DSP implementation. PR #24 is not accepted as-is; replace its implementation on a branch based on current `main`, one functional file per commit.
2. `tests/native-audio-pipeline.test.mjs` — **ADD**. Permanent JavaScript contract, PCM decoder, DSP boundary and end-to-end module tests. Must test the exact Root module and not only copied test logic.
3. `android/app/src/test/java/com/swarsadhika/ai/NativeAudioBridgeUnitTest.kt` — **ADD**. Native bridge validator, WAV metadata, voice filtering, lifecycle and PCM contract tests. Test dependency/runner feasibility must be audited first; no protected Gradle file may be changed without separate approval.
4. `android/app/src/main/res/values/app-values.xml` — **ADD only if the locked Android resource inventory proves it is required**. Audit actual resource references first. If no resource is used, report the inventory item as not required through the approved tracker process rather than adding dead resources.
5. `android/app/src/main/assets/assets/js/native/native-audio-bridge.js` — **ADD**. Byte-equivalent packaged copy of the Root Bridge. It is blocked until LOCK 25 runtime evidence and the applicable packaged-entry dependency are genuinely satisfied.
6. `android/app/src/main/assets/assets/js/native/pcm-speech-to-singing-engine.js` — **ADD**. Byte-equivalent packaged copy of the accepted Root DSP module, only after item 1 is accepted and committed.

The current Main already contains the Kotlin NativeAudioBridge, Root JavaScript NativeAudioBridge, Android packaged entry page, and Android instrumented-test source. Do not recreate those files. The instrumented test source currently uses an assumption when no offline voice is available; that skipped case is not a passing TTS/PCM runtime gate.

The order above is dependency-aware, but item 5 remains subject to LOCK 25. Do not bypass that gate merely to preserve list order. Any additional App UI/controller integration file must be separately audited and declared before creation; root `index.html`, root Sanskrit TTS Engine and immutable validation workflow remain protected.

## 5. One-file and evidence gates

1. One active functional file at a time.
2. One functional commit contains exactly one final repository file.
3. Before each ADD: inspect current Main source, exact dependencies/callers, exports, contracts, runtime APIs, security, offline behaviour, lifecycle, protected-file status and integration path.
4. Before commit: at least three separate meaningful test groups must pass; test evidence and unresolved risks must be recorded.
5. After commit: refetch exact file from the target branch; verify path, blob SHA, commit SHA and applicable CI/runtime results.
6. A PR is not a Main merge. A green CI run is not Android runtime proof. An emulator test is not actual-phone listening evidence.
7. Never mark a test PASS when it was skipped, assumed, mocked or not run. Record PENDING/BLOCKED explicitly.
8. Do not change Root `index.html`, `assets/js/tts/sanskrit-tts-engine.js`, `.github/workflows/ai-app-validation.yml`, Kotlin Bridge, Manifest, Gradle configuration, Android packaged entry page or other protected files without the exact pre-approval required by their existing locks.
9. Keep Release Signing optional during current DSP development. Do not generate or commit a Release Keystore as part of this DSP audit.

## 6. Completion criteria

The DSP Engine is complete only when the exact Sanskrit source is preserved, real local TTS PCM is fetched and validated, each DSP stage operates on actual PCM, pitch and duration behaviour is measured, no unacceptable clipping/discontinuity/tail loss is present, Android packaged imports work, offline operation is demonstrated, and the final A Cappella output has been auditioned on an actual Android device. Female voice quality and pronunciation remain unverified until an actual voice/output has been auditioned and documented.

**No file, PR, CI result or synthetic test alone may be represented as a completed working App.**
