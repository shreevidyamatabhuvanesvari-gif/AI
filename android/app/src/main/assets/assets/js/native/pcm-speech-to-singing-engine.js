/**
 * Swar-Sadhika — Native PCM Speech-to-Singing DSP Engine.
 *
 * Receives actual WAV/PCM from NativeAudioBridge. The original Sanskrit text is
 * sent verbatim to native TTS and is never normalized, split or rewritten here.
 *
 * DSP stages: strict WAV decode -> mono float PCM -> pitch/duration/contour
 * processing -> bounded spectral-envelope compensation -> mono PCM16 WAV.
 * A local playback controller exposes explicit play/pause/resume/stop/close.
 * Formant processing is an approximation; this module does not identify gender
 * or claim a natural female voice. Android-device audition remains mandatory.
 */

const ENGINE_VERSION = "1.3.0";

// Hindustani swara intervals relative to the selected tonic (12-TET working map).
const SWARA_INTERVALS = Object.freeze({
  "sa": 0, "re-komal": 1, "re": 2, "ga-komal": 3, "ga": 4,
  "ma": 5, "ma-tivra": 6, "pa": 7, "dha-komal": 8, "dha": 9,
  "ni-komal": 10, "ni": 11
});
const MAX_PCM_BYTES = 32 * 1024 * 1024;
const MAX_DURATION_SECONDS = 180;
const MAX_PROCESSING_SAMPLES = 8 * 1024 * 1024;
const MIN_SAMPLE_RATE = 8000;
const MAX_SAMPLE_RATE = 192000;
const FFT_SIZE = 1024;
const ANALYSIS_HOP = 256;
const EPSILON = 1e-9;
const TAU = 2 * Math.PI;
const PCM_BITS = new Set([8, 16, 24, 32]);

export class PcmSingingEngineError extends Error {
  constructor(code, message, details) {
    super(message || code);
    this.name = "PcmSingingEngineError";
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

function fail(code, message, details) {
  throw new PcmSingingEngineError(code, message, details);
}

function finite(value, name, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    fail("INVALID_OPTION", `${name} ${min} से ${max} के बीच होना चाहिए।`);
  }
  return value;
}

function positiveInt(value, name, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    fail("INVALID_OPTION", `${name} ${min}–${max} के बीच पूर्णांक होना चाहिए।`);
  }
  return value;
}

function checkAbort(signal) {
  if (signal?.aborted) {
    const error = new PcmSingingEngineError("ABORTED", "PCM processing रद्द किया गया।");
    error.name = "AbortError";
    throw error;
  }
}

function yieldToHost(win) {
  return new Promise(resolve => {
    const schedule = win && typeof win.setTimeout === "function"
      ? win.setTimeout.bind(win)
      : setTimeout;
    schedule(resolve, 0);
  });
}

function fourCC(bytes, offset) {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

/** Parse RIFF/WAVE chunks with strict bounds and alignment checks. */
export function parsePcmWav(arrayBuffer, maximumBytes = MAX_PCM_BYTES) {
  positiveInt(maximumBytes, "maximumBytes", 44, MAX_PCM_BYTES);
  if (!(arrayBuffer instanceof ArrayBuffer) || arrayBuffer.byteLength < 44 ||
      arrayBuffer.byteLength > maximumBytes) {
    fail("PCM_SIZE_INVALID", "WAV आकार स्वीकार्य सीमा से बाहर है।");
  }
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  if (fourCC(bytes, 0) !== "RIFF" || fourCC(bytes, 8) !== "WAVE") {
    fail("WAV_HEADER_INVALID", "RIFF/WAVE Header अमान्य है।");
  }
  const riffEnd = view.getUint32(4, true) + 8;
  if (riffEnd !== bytes.byteLength || riffEnd < 44) {
    fail("WAV_RIFF_LENGTH_INVALID", "RIFF की घोषित लंबाई वास्तविक फ़ाइल से मेल नहीं खाती।");
  }

  let format = null;
  let data = null;
  let offset = 12;
  while (offset + 8 <= riffEnd) {
    const id = fourCC(bytes, offset);
    const size = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + size;
    const paddedEnd = end + (size & 1);
    if (end > riffEnd || paddedEnd > riffEnd) {
      fail("WAV_CHUNK_BOUNDS", `${id} Chunk घोषित सीमा से बाहर है।`);
    }
    if (id === "fmt ") {
      if (format || size < 16) fail("WAV_FMT_INVALID", "fmt Chunk duplicate या अधूरा है।");
      format = {
        encoding: view.getUint16(start, true),
        channels: view.getUint16(start + 2, true),
        sampleRate: view.getUint32(start + 4, true),
        byteRate: view.getUint32(start + 8, true),
        blockAlign: view.getUint16(start + 12, true),
        bitsPerSample: view.getUint16(start + 14, true)
      };
    } else if (id === "data") {
      if (data) fail("WAV_DATA_DUPLICATE", "एक से अधिक data Chunks समर्थित नहीं हैं।");
      data = { offset: start, bytes: size };
    }
    offset = paddedEnd;
  }
  if (offset !== riffEnd || !format || !data) {
    fail("WAV_CHUNKS_INVALID", "WAV fmt/data Chunks अधूरे हैं।");
  }

  const { encoding, channels, sampleRate, byteRate, blockAlign, bitsPerSample } = format;
  if (encoding !== 1 || ![1, 2].includes(channels) ||
      sampleRate < MIN_SAMPLE_RATE || sampleRate > MAX_SAMPLE_RATE ||
      !PCM_BITS.has(bitsPerSample)) {
    fail("WAV_FORMAT_UNSUPPORTED", "केवल 8/16/24/32-bit integer PCM mono/stereo समर्थित है।");
  }
  const bytesPerSample = bitsPerSample / 8;
  const expectedAlign = channels * bytesPerSample;
  if (blockAlign !== expectedAlign || byteRate !== sampleRate * expectedAlign ||
      data.bytes <= 0 || data.bytes % expectedAlign !== 0) {
    fail("WAV_FORMAT_MISMATCH", "ByteRate, BlockAlign या Frame Alignment असंगत है।");
  }
  const frames = data.bytes / expectedAlign;
  const durationSeconds = frames / sampleRate;
  if (durationSeconds > MAX_DURATION_SECONDS || frames > MAX_PROCESSING_SAMPLES) {
    fail("PCM_DURATION_LIMIT", "PCM अवधि या Sample Count सीमा से अधिक है।");
  }
  return Object.freeze({
    encoding: "pcm", channels, sampleRate, bitsPerSample, byteRate, blockAlign,
    dataOffset: data.offset, dataBytes: data.bytes, frames, durationSeconds,
    riffBytes: riffEnd
  });
}

function readPcmSample(view, bytes, offset, bits) {
  if (bits === 8) return (view.getUint8(offset) - 128) / 128;
  if (bits === 16) return view.getInt16(offset, true) / 32768;
  if (bits === 24) {
    let value = bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
    if (value & 0x800000) value |= 0xff000000;
    return value / 8388608;
  }
  return view.getInt32(offset, true) / 2147483648;
}

/** Decode PCM integer WAV and safely downmix mono/stereo into Float32 samples. */
export function decodePcmWav(arrayBuffer, maximumBytes = MAX_PCM_BYTES) {
  const metadata = parsePcmWav(arrayBuffer, maximumBytes);
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const bytesPerSample = metadata.bitsPerSample / 8;
  const samples = new Float32Array(metadata.frames);
  let cursor = metadata.dataOffset;
  for (let frame = 0; frame < metadata.frames; frame++) {
    let sum = 0;
    for (let channel = 0; channel < metadata.channels; channel++) {
      const sample = readPcmSample(view, bytes, cursor, metadata.bitsPerSample);
      if (!Number.isFinite(sample)) fail("PCM_NON_FINITE", "Input PCM में NaN/Infinity मिला।");
      sum += sample;
      cursor += bytesPerSample;
    }
    samples[frame] = Math.max(-1, Math.min(1, sum / metadata.channels));
  }
  return Object.freeze({ samples, sampleRate: metadata.sampleRate, metadata });
}

function writeFourCC(view, offset, value) {
  for (let i = 0; i < 4; i++) view.setUint8(offset + i, value.charCodeAt(i));
}

/** Encode mono Float32 samples to bounded PCM16 WAV. */
export function encodeMonoPcmWav(samples, sampleRate) {
  if (!(samples instanceof Float32Array) || samples.length < 1 ||
      samples.length > MAX_PROCESSING_SAMPLES) {
    fail("OUTPUT_EMPTY_OR_LARGE", "Output PCM खाली है या आकार सीमा से बड़ा है।");
  }
  positiveInt(sampleRate, "sampleRate", MIN_SAMPLE_RATE, MAX_SAMPLE_RATE);
  const dataBytes = samples.length * 2;
  if (dataBytes + 44 > MAX_PCM_BYTES) fail("OUTPUT_TOO_LARGE", "Output WAV 32 MB सीमा से बड़ा है।");
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  writeFourCC(view, 0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeFourCC(view, 8, "WAVE");
  writeFourCC(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeFourCC(view, 36, "data");
  view.setUint32(40, dataBytes, true);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i])) fail("OUTPUT_NON_FINITE", "Output PCM में NaN/Infinity मिला।");
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  const gain = peak > 0.999 ? 0.999 / peak : 1;
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(0.999969, samples[i] * gain));
    view.setInt16(44 + i * 2, Math.round(value * 32768), true);
  }
  return buffer;
}

function fft(real, imag, inverse = false) {
  const n = real.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imag[i], imag[j]] = [imag[j], imag[i]];
    }
  }
  for (let length = 2; length <= n; length <<= 1) {
    const angle = (inverse ? TAU : -TAU) / length;
    const wr0 = Math.cos(angle), wi0 = Math.sin(angle);
    for (let start = 0; start < n; start += length) {
      let wr = 1, wi = 0;
      const half = length >> 1;
      for (let j = 0; j < half; j++) {
        const even = start + j, odd = even + half;
        const tr = real[odd] * wr - imag[odd] * wi;
        const ti = real[odd] * wi + imag[odd] * wr;
        real[odd] = real[even] - tr;
        imag[odd] = imag[even] - ti;
        real[even] += tr;
        imag[even] += ti;
        const nextWr = wr * wr0 - wi * wi0;
        wi = wr * wi0 + wi * wr0;
        wr = nextWr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      real[i] /= n;
      imag[i] /= n;
    }
  }
}

function wrapPhase(value) {
  while (value > Math.PI) value -= TAU;
  while (value < -Math.PI) value += TAU;
  return value;
}

function makeHann(size) {
  const window = new Float64Array(size);
  for (let i = 0; i < size; i++) window[i] = 0.5 - 0.5 * Math.cos(TAU * i / (size - 1));
  return window;
}

/**
 * Phase-vocoder time stretch. timeScale > 1 lengthens audio, < 1 shortens it.
 * Synthesis hop and phase advance use the same hs/ha ratio, preserving pitch.
 * Yields every 8 frames so Android WebView can service paint/input/cancellation.
 */
async function timeStretch(input, timeScale, signal, win, onProgress, sampleRate) {
  if (Math.abs(timeScale - 1) < 1e-7) return input.slice();
  const targetLength = Math.round(input.length * timeScale);
  positiveInt(sampleRate, "sampleRate", MIN_SAMPLE_RATE, MAX_SAMPLE_RATE);
  if (targetLength < 1 || targetLength > MAX_PROCESSING_SAMPLES ||
      targetLength / sampleRate > MAX_DURATION_SECONDS) {
    fail("OUTPUT_LENGTH_LIMIT", "Time-Stretch Output सीमा से बड़ा है।");
  }
  const n = Math.min(FFT_SIZE, 2 ** Math.floor(Math.log2(input.length)));
  if (n < 64) fail("TIME_STRETCH_INPUT_TOO_SHORT", "अत्यंत छोटे Audio पर विश्वसनीय Time-Stretch संभव नहीं है।");
  const ha = Math.max(16, Math.floor(n / 4));
  const hs = ha * timeScale;
  const bins = n / 2 + 1;
  const window = makeHann(n);
  const output = new Float32Array(targetLength + n);
  const weights = new Float32Array(targetLength + n);
  const previousPhase = new Float64Array(bins);
  const synthesisPhase = new Float64Array(bins);
  const initialized = new Uint8Array(bins);
  const real = new Float64Array(n);
  const imag = new Float64Array(n);
  const outReal = new Float64Array(n);
  const outImag = new Float64Array(n);
  const frameCount = Math.ceil((input.length + n / 2) / ha);

  for (let frame = 0; frame < frameCount; frame++) {
    checkAbort(signal);
    const analysisStart = frame * ha - n / 2;
    const synthesisStart = Math.round(frame * hs - n / 2);
    real.fill(0);
    imag.fill(0);
    outReal.fill(0);
    outImag.fill(0);
    for (let i = 0; i < n; i++) {
      const source = analysisStart + i;
      if (source >= 0 && source < input.length) real[i] = input[source] * window[i];
    }
    fft(real, imag, false);
    for (let k = 0; k < bins; k++) {
      const phase = Math.atan2(imag[k], real[k]);
      const expectedAdvance = TAU * k * ha / n;
      let trueAdvance = expectedAdvance;
      if (initialized[k]) {
        const residual = wrapPhase(phase - previousPhase[k] - expectedAdvance);
        trueAdvance += residual;
        synthesisPhase[k] += trueAdvance * (hs / ha);
      } else {
        synthesisPhase[k] = phase;
        initialized[k] = 1;
      }
      previousPhase[k] = phase;
      const magnitude = Math.hypot(real[k], imag[k]);
      outReal[k] = magnitude * Math.cos(synthesisPhase[k]);
      outImag[k] = magnitude * Math.sin(synthesisPhase[k]);
    }
    for (let k = 1; k < n / 2; k++) {
      outReal[n - k] = outReal[k];
      outImag[n - k] = -outImag[k];
    }
    fft(outReal, outImag, true);
    for (let i = 0; i < n; i++) {
      const destination = synthesisStart + i;
      if (destination < 0 || destination >= output.length) continue;
      const w = window[i];
      output[destination] += outReal[i] * w;
      weights[destination] += w * w;
    }
    if ((frame & 7) === 7) {
      if (onProgress) onProgress(Math.min(0.8, (frame + 1) / frameCount * 0.8));
      await yieldToHost(win);
    }
  }

  const result = new Float32Array(targetLength);
  for (let i = 0; i < targetLength; i++) {
    if (weights[i] > EPSILON) result[i] = output[i] / weights[i];
    else {
      const source = Math.min(input.length - 1, Math.max(0, Math.round(i / timeScale)));
      result[i] = input[source];
    }
    if (!Number.isFinite(result[i])) fail("DSP_NON_FINITE", "Time-Stretch में NaN/Infinity मिला।");
  }
  return result;
}

function sinc(value) {
  if (Math.abs(value) < 1e-8) return 1;
  const angle = Math.PI * value;
  return Math.sin(angle) / angle;
}

/** Windowed-sinc pitch resampling with Nyquist-safe downsampling. */
async function resampleForPitch(input, semitones, signal, win) {
  const ratio = Math.pow(2, semitones / 12);
  const length = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(length);
  const radius = 8;
  const cutoff = Math.min(1, 1 / ratio);
  for (let i = 0; i < length; i++) {
    if ((i & 32767) === 0) {
      checkAbort(signal);
      if (i > 0) await yieldToHost(win);
    }
    const source = i * ratio;
    const center = Math.floor(source);
    let weighted = 0, weightSum = 0;
    for (let sample = Math.max(0, center - radius + 1);
         sample <= Math.min(input.length - 1, center + radius); sample++) {
      const distance = sample - source;
      const normalized = distance / radius;
      if (Math.abs(normalized) >= 1) continue;
      const windowWeight = 0.5 + 0.5 * Math.cos(Math.PI * normalized);
      const weight = cutoff * sinc(distance * cutoff) * windowWeight;
      weighted += input[sample] * weight;
      weightSum += weight;
    }
    output[i] = Math.abs(weightSum) > EPSILON ? weighted / weightSum : input[Math.min(input.length - 1, center)];
  }
  return output;
}

async function pitchShiftPreservingDuration(input, semitones, signal, win, onProgress, sampleRate) {
  if (Math.abs(semitones) < 1e-7) return input.slice();
  if (input.length < 64) fail("PITCH_SHIFT_INPUT_TOO_SHORT", "Pitch Shift के लिए कम-से-कम 64 PCM Samples आवश्यक हैं।");
  const resampled = await resampleForPitch(input, semitones, signal, win);
  const restorationScale = input.length / resampled.length;
  const result = await timeStretch(resampled, restorationScale, signal, win, onProgress, sampleRate);
  if (result.length !== input.length) fail("PITCH_DURATION_MISMATCH", "Pitch Shift के बाद मूल अवधि सुरक्षित नहीं रही।");
  return result;
}

function estimateVoicedFrequency(samples, sampleRate) {
  // Low-pass by four-sample averaging before decimation to bound autocorrelation cost.
  const decimation = 4;
  const reduced = new Float32Array(Math.floor(samples.length / decimation));
  let energy = 0;
  for (let i = 0; i < reduced.length; i++) {
    const start = i * decimation;
    const value = (samples[start] + samples[start + 1] + samples[start + 2] + samples[start + 3]) / decimation;
    reduced[i] = value;
    energy += value * value;
  }
  const rms = Math.sqrt(energy / Math.max(1, reduced.length));
  if (rms < 0.004) return 0;
  const reducedRate = sampleRate / decimation;
  const minLag = Math.max(2, Math.floor(reducedRate / 700));
  const maxLag = Math.min(Math.floor(reducedRate / 65), reduced.length - 2);
  if (maxLag <= minLag) return 0;
  const scores = new Float64Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let correlation = 0, e1 = 0, e2 = 0;
    for (let i = 0; i < reduced.length - lag; i++) {
      const a = reduced[i], b = reduced[i + lag];
      correlation += a * b;
      e1 += a * a;
      e2 += b * b;
    }
    scores[lag] = correlation / Math.sqrt((e1 + EPSILON) * (e2 + EPSILON));
  }
  // Pick the earliest credible autocorrelation peak, not a later integer-period multiple.
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (scores[lag] >= 0.58 && scores[lag] >= scores[lag - 1] && scores[lag] > scores[lag + 1]) {
      const left = scores[lag - 1], center = scores[lag], right = scores[lag + 1];
      const denominator = left - 2 * center + right;
      const adjustment = Math.abs(denominator) > EPSILON ? 0.5 * (left - right) / denominator : 0;
      return reducedRate / (lag + Math.max(-0.5, Math.min(0.5, adjustment)));
    }
  }
  return 0;
}

function validateContour(contour, duration) {
  if (contour == null) return null;
  if (!Array.isArray(contour) || contour.length < 1 || contour.length > 512) {
    fail("PITCH_CONTOUR_INVALID", "Pitch Contour में 1 से 512 Points होने चाहिए।");
  }
  let previous = -1;
  return contour.map((point, index) => {
    if (!point || typeof point !== "object") fail("PITCH_CONTOUR_INVALID", `Point ${index} अमान्य है।`);
    const timeSeconds = finite(point.timeSeconds, "timeSeconds", 0, duration);
    const semitones = finite(point.semitones, "semitones", -12, 12);
    if (timeSeconds <= previous) fail("PITCH_CONTOUR_ORDER", "Pitch Contour समय क्रम strictly increasing होना चाहिए।");
    previous = timeSeconds;
    return Object.freeze({ timeSeconds, semitones });
  });
}

function contourAt(points, timeSeconds) {
  if (!points) return 0;
  if (timeSeconds <= points[0].timeSeconds) return points[0].semitones;
  const last = points[points.length - 1];
  if (timeSeconds >= last.timeSeconds) return last.semitones;
  let right = 1;
  while (right < points.length && points[right].timeSeconds < timeSeconds) right++;
  const a = points[right - 1], b = points[right];
  const fraction = (timeSeconds - a.timeSeconds) / (b.timeSeconds - a.timeSeconds);
  return a.semitones + (b.semitones - a.semitones) * fraction;
}


/**
 * Validate an immutable swara/rhythm score and compile note events against a
 * tempo and tonic. This analyzes control data only; it never rewrites source text.
 */
function validateSwarScore(score, sourceDurationSeconds) {
  if (score == null) return null;
  if (!score || typeof score !== "object" || Array.isArray(score)) {
    fail("SWAR_SCORE_INVALID", "Swar Score का स्वरूप Object होना चाहिए।");
  }
  const tempoBpm = finite(score.tempoBpm ?? 72, "tempoBpm", 40, 180);
  const tonicHz = finite(score.tonicHz ?? 220, "tonicHz", 80, 440);
  const transitionSeconds = finite(score.transitionSeconds ?? 0.06, "transitionSeconds", 0, 0.25);
  if (!Array.isArray(score.notes) || score.notes.length < 2 || score.notes.length > 512) {
    fail("SWAR_SCORE_NOTES_INVALID", "Swar Score में 2 से 512 स्वर-अवधि रिकॉर्ड आवश्यक हैं।");
  }

  let cursorBeat = 0;
  const notes = score.notes.map((note, index) => {
    if (!note || typeof note !== "object" || Array.isArray(note)) {
      fail("SWAR_NOTE_INVALID", `Swar Score का ${index + 1}वाँ स्वर अमान्य है।`);
    }
    const swara = typeof note.swara === "string" ? note.swara.trim().toLowerCase() : "";
    if (!Object.prototype.hasOwnProperty.call(SWARA_INTERVALS, swara)) {
      fail("SWARA_UNSUPPORTED", `Swar Score में ${index + 1}वाँ स्वर मान्य नहीं है।`, {
        allowed: Object.keys(SWARA_INTERVALS)
      });
    }
    const octave = note.octave === undefined ? 0 : note.octave;
    if (!Number.isInteger(octave) || octave < -1 || octave > 1) {
      fail("SWAR_OCTAVE_INVALID", "Swar octave केवल -1, 0 या 1 हो सकता है।");
    }
    const beats = finite(note.beats, "note.beats", 0.25, 8);
    const frequencyHz = tonicHz * Math.pow(2, (SWARA_INTERVALS[swara] + octave * 12) / 12);
    if (!Number.isFinite(frequencyHz) || frequencyHz < 65 || frequencyHz > 900) {
      fail("SWARA_FREQUENCY_OUT_OF_RANGE", "Swar Score का लक्ष्य स्वर 65–900 Hz की सुरक्षित सीमा से बाहर है。");
    }
    const startBeat = cursorBeat;
    cursorBeat += beats;
    return Object.freeze({
      swara, octave, beats, startBeat, endBeat: cursorBeat, frequencyHz
    });
  });

  const beatSeconds = 60 / tempoBpm;
  const totalDurationSeconds = cursorBeat * beatSeconds;
  if (!Number.isFinite(totalDurationSeconds) || totalDurationSeconds <= 0 ||
      totalDurationSeconds > MAX_DURATION_SECONDS) {
    fail("SWAR_SCORE_DURATION_INVALID", "Swar Score की कुल अवधि 180 सेकंड से अधिक या अमान्य है।");
  }
  const durationScale = totalDurationSeconds / sourceDurationSeconds;
  if (durationScale < 0.5 || durationScale > 2.5) {
    fail("SWAR_SCORE_TEMPO_MISMATCH", "चुनी हुई लय मूल TTS अवधि से बहुत अलग है; Tempo/Beats समायोजित करें।", {
      sourceDurationSeconds,
      totalDurationSeconds,
      requiredDurationScale: durationScale,
      allowedDurationScale: [0.5, 2.5]
    });
  }

  const compiledNotes = notes.map(note => Object.freeze({
    ...note,
    startSeconds: note.startBeat * beatSeconds,
    endSeconds: note.endBeat * beatSeconds
  }));
  return Object.freeze({
    tempoBpm, tonicHz, transitionSeconds,
    totalBeats: cursorBeat,
    totalDurationSeconds,
    durationScale,
    notes: Object.freeze(compiledNotes)
  });
}

function swarTargetAt(score, timeSeconds) {
  const notes = score.notes;
  if (timeSeconds <= notes[0].startSeconds) return notes[0].frequencyHz;
  const last = notes[notes.length - 1];
  if (timeSeconds >= last.endSeconds) return last.frequencyHz;

  let index = 0;
  while (index < notes.length - 1 && timeSeconds >= notes[index].endSeconds) index++;
  const current = notes[index];
  if (index === 0 || score.transitionSeconds <= 0) return current.frequencyHz;

  const previous = notes[index - 1];
  const halfTransition = Math.min(
    score.transitionSeconds / 2,
    previous.beats * 60 / score.tempoBpm / 2,
    current.beats * 60 / score.tempoBpm / 2
  );
  const transitionStart = current.startSeconds - halfTransition;
  const transitionEnd = current.startSeconds + halfTransition;
  if (timeSeconds < transitionStart) return previous.frequencyHz;
  if (timeSeconds > transitionEnd) return current.frequencyHz;
  const raw = (timeSeconds - transitionStart) / Math.max(EPSILON, transitionEnd - transitionStart);
  const eased = raw * raw * (3 - 2 * raw);
  // Interpolate logarithmically so the transition follows musical pitch intervals.
  return Math.exp(Math.log(previous.frequencyHz) +
    (Math.log(current.frequencyHz) - Math.log(previous.frequencyHz)) * eased);
}

/**
 * Map voiced PCM frames to absolute swara targets. Unvoiced/silent frames are
 * left as captured so consonant energy is not intentionally synthesized as tone.
 * This remains a frame-based DSP stage, not a phoneme-aligned neural singer.
 */
async function applySwarScore(input, sampleRate, score, signal, win, onProgress) {
  if (input.length < FFT_SIZE) {
    fail("SWAR_SCORE_INPUT_TOO_SHORT", "Swar Score लागू करने के लिए PCM अवधि पर्याप्त नहीं है।");
  }
  const frameSize = Math.min(2048, Math.max(FFT_SIZE, 2 ** Math.floor(Math.log2(Math.min(input.length, 2048)))));
  const hop = Math.max(128, Math.floor(frameSize / 4));
  const window = makeHann(frameSize);
  const output = new Float32Array(input.length);
  const weights = new Float32Array(input.length);
  const frame = new Float32Array(frameSize);
  let frameCount = 0;
  let voicedFrames = 0;
  let maximumAbsoluteShift = 0;

  for (let start = 0; start < input.length; start += hop) {
    checkAbort(signal);
    frame.fill(0);
    const available = Math.min(frameSize, input.length - start);
    for (let i = 0; i < available; i++) frame[i] = input[start + i];
    const centerTime = (start + available / 2) / sampleRate;
    const sourceHz = available >= FFT_SIZE
      ? estimateVoicedFrequency(frame.subarray(0, available), sampleRate)
      : 0;
    let processed = frame;

    if (sourceHz > 0) {
      const targetHz = swarTargetAt(score, centerTime);
      const semitones = 12 * Math.log2(targetHz / sourceHz);
      if (!Number.isFinite(semitones) || semitones < -12 || semitones > 12) {
        fail("SWAR_PITCH_RANGE_EXCEEDED", "मूल Voice और निर्धारित Swar के बीच Pitch अंतर 12 semitones से अधिक है।", {
          sourceHz, targetHz, semitones, timeSeconds: centerTime
        });
      }
      if (Math.abs(semitones) > 0.04) {
        processed = await pitchShiftPreservingDuration(
          frame.subarray(0, available), semitones, signal, win, null, sampleRate
        );
      }
      voicedFrames++;
      maximumAbsoluteShift = Math.max(maximumAbsoluteShift, Math.abs(semitones));
    }

    for (let i = 0; i < available; i++) {
      const weight = window[i];
      output[start + i] += processed[i] * weight;
      weights[start + i] += weight * weight;
    }
    if ((++frameCount & 3) === 0) {
      if (onProgress) onProgress(0.8 + 0.15 * Math.min(1, start / input.length));
      await yieldToHost(win);
    }
  }

  if (voicedFrames === 0) {
    fail("SWAR_SCORE_NO_VOICED_PCM", "मूल PCM में विश्वसनीय voiced frames नहीं मिले; Swar Score लागू नहीं किया गया।");
  }

  const result = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) {
    result[i] = weights[i] > EPSILON ? output[i] / weights[i] : input[i];
    if (!Number.isFinite(result[i])) fail("DSP_NON_FINITE", "Swar Score Output में NaN/Infinity मिला।");
  }
  return Object.freeze({
    samples: result,
    voicedFrames,
    maximumAbsoluteShift,
    targetDurationSeconds: score.totalDurationSeconds
  });
}

/**
 * Time-varying contour pitch processing. Each Hann-windowed voiced frame is
 * shifted with duration restoration; unvoiced/silent frames remain unchanged.
 * This is a chant-melody control approximation, not a phoneme-aware singer.
 */
async function applyPitchContour(input, sampleRate, points, baseSemitones, signal, win, onProgress) {
  if (!points && Math.abs(baseSemitones) < 1e-7) return input;
  if (input.length < FFT_SIZE) fail("PITCH_CONTOUR_INPUT_TOO_SHORT", "Pitch Contour के लिए पर्याप्त PCM अवधि उपलब्ध नहीं है।");
  const frameSize = Math.min(2048, Math.max(512, 2 ** Math.floor(Math.log2(Math.min(input.length, 2048)))));
  const hop = Math.max(128, Math.floor(frameSize / 4));
  const window = makeHann(frameSize);
  const output = new Float32Array(input.length);
  const weights = new Float32Array(input.length);
  const frame = new Float32Array(frameSize);
  let count = 0;

  for (let start = 0; start < input.length; start += hop) {
    checkAbort(signal);
    frame.fill(0);
    const available = Math.min(frameSize, input.length - start);
    for (let i = 0; i < available; i++) frame[i] = input[start + i];
    const centerTime = (start + available / 2) / sampleRate;
    const shift = baseSemitones + contourAt(points, centerTime);
    let processed = frame;
    if (Math.abs(shift) > 1e-5 && available >= FFT_SIZE && estimateVoicedFrequency(frame.subarray(0, available), sampleRate) > 0) {
      const local = frame.subarray(0, available);
      processed = await pitchShiftPreservingDuration(local, shift, signal, win, null, sampleRate);
    }
    for (let i = 0; i < available; i++) {
      const w = window[i];
      output[start + i] += processed[i] * w;
      weights[start + i] += w * w;
    }
    count++;
    if ((count & 3) === 0) {
      if (onProgress) onProgress(0.8 + 0.15 * Math.min(1, start / input.length));
      await yieldToHost(win);
    }
  }
  const result = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) {
    result[i] = weights[i] > EPSILON ? output[i] / weights[i] : input[i];
    if (!Number.isFinite(result[i])) fail("DSP_NON_FINITE", "Pitch Contour में NaN/Infinity मिला।");
  }
  return result;
}

function spectralEnvelope(magnitudes, radius = 8) {
  const prefix = new Float64Array(magnitudes.length + 1);
  for (let i = 0; i < magnitudes.length; i++) prefix[i + 1] = prefix[i] + Math.log(Math.max(EPSILON, magnitudes[i]));
  const result = new Float64Array(magnitudes.length);
  for (let i = 0; i < magnitudes.length; i++) {
    const left = Math.max(0, i - radius), right = Math.min(magnitudes.length, i + radius + 1);
    result[i] = Math.exp((prefix[right] - prefix[left]) / (right - left));
  }
  return result;
}

/**
 * Bounded spectral-envelope compensation. This is an explicit approximation;
 * it cannot establish biological gender, preserve an individual vocal tract,
 * or turn an unverified voice into a female voice.
 */
async function applySpectralEnvelopeCompensation(input, amount, signal, win) {
  if (amount === 0 || input.length < FFT_SIZE) return input;
  const output = new Float32Array(input.length + FFT_SIZE);
  const weights = new Float32Array(input.length + FFT_SIZE);
  const window = makeHann(FFT_SIZE);
  const n = FFT_SIZE, half = n / 2;
  const real = new Float64Array(n), imag = new Float64Array(n);
  let frameCount = 0;
  for (let start = -n / 2; start < input.length; start += ANALYSIS_HOP) {
    checkAbort(signal);
    real.fill(0); imag.fill(0);
    for (let i = 0; i < n; i++) {
      const source = start + i;
      if (source >= 0 && source < input.length) real[i] = input[source] * window[i];
    }
    fft(real, imag, false);
    const magnitudes = new Float64Array(half + 1);
    for (let k = 0; k <= half; k++) magnitudes[k] = Math.hypot(real[k], imag[k]);
    const envelope = spectralEnvelope(magnitudes, 8);
    for (let k = 0; k <= half; k++) {
      const gain = Math.max(0.65, Math.min(1.55, Math.pow(envelope[k] / Math.max(EPSILON, magnitudes[k]), amount * 0.12)));
      real[k] *= gain;
      imag[k] *= gain;
      if (k > 0 && k < half) { real[n - k] = real[k]; imag[n - k] = -imag[k]; }
    }
    fft(real, imag, true);
    for (let i = 0; i < n; i++) {
      const destination = start + i;
      if (destination < 0 || destination >= output.length) continue;
      const w = window[i];
      output[destination] += real[i] * w;
      weights[destination] += w * w;
    }
    if ((++frameCount & 15) === 0) await yieldToHost(win);
  }
  const result = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) result[i] = weights[i] > EPSILON ? output[i] / weights[i] : input[i];
  return result;
}

function validateOptions(options, duration) {
  const swarScore = validateSwarScore(options.swarScore, duration);
  if (swarScore && options.pitchContour != null) {
    fail("SWAR_SCORE_CONTOUR_CONFLICT", "Swar Score और legacy Pitch Contour एक साथ प्रयोग नहीं किए जा सकते।");
  }
  // A supplied score owns the final duration: note beats and tempo determine rhythm.
  const durationScale = swarScore
    ? swarScore.durationScale
    : finite(options.durationScale ?? 1, "durationScale", 0.5, 2.5);
  const pitchSemitones = finite(options.pitchSemitones ?? 0, "pitchSemitones", -12, 12);
  const formantAmount = finite(options.formantAmount ?? 0, "formantAmount", -1, 1);
  const outputCeiling = finite(options.outputCeiling ?? 0.96, "outputCeiling", 0.1, 0.999);
  const pitchContour = swarScore ? null : validateContour(options.pitchContour, duration * durationScale);
  return Object.freeze({
    durationScale, pitchSemitones, formantAmount, outputCeiling, pitchContour, swarScore
  });
}

function applyCeiling(samples, ceiling) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i])) fail("DSP_NON_FINITE", "DSP Output में NaN/Infinity मिला।");
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  if (peak > ceiling && peak > 0) {
    const gain = ceiling / peak;
    for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  }
  return peak;
}

/** Process an already validated Float32 PCM signal. */
export async function processPcm(samples, sampleRate, options = {}, signal, win = globalThis) {
  if (!(samples instanceof Float32Array) || samples.length < 1 || samples.length > MAX_PROCESSING_SAMPLES) {
    fail("PCM_INPUT_INVALID", "Input Float32 PCM खाली है या आकार सीमा से बाहर है।");
  }
  positiveInt(sampleRate, "sampleRate", MIN_SAMPLE_RATE, MAX_SAMPLE_RATE);
  if (samples.length / sampleRate > MAX_DURATION_SECONDS) fail("INPUT_TOO_LONG", "Input Audio 180 सेकंड से बड़ा है।");
  for (let i = 0; i < samples.length; i++) if (!Number.isFinite(samples[i])) fail("PCM_NON_FINITE", "Input PCM में NaN/Infinity मिला।");
  checkAbort(signal);
  if (!options || typeof options !== "object" || Array.isArray(options)) fail("OPTIONS_INVALID", "DSP Options का स्वरूप Object होना चाहिए।");
  if (options.onProgress !== undefined && typeof options.onProgress !== "function") fail("PROGRESS_CALLBACK_INVALID", "onProgress केवल Function हो सकता है।");
  const config = validateOptions(options, samples.length / sampleRate);
  let result = samples.slice();
  if (Math.abs(config.pitchSemitones) > 1e-7) {
    result = await pitchShiftPreservingDuration(result, config.pitchSemitones, signal, win, options.onProgress, sampleRate);
  }
  checkAbort(signal);
  if (Math.abs(config.durationScale - 1) > 1e-7) {
    result = await timeStretch(result, config.durationScale, signal, win, options.onProgress, sampleRate);
  }
  checkAbort(signal);
  // Contour timestamps refer to the final output timeline.
  let swarReport = null;
  if (config.swarScore) {
    const mapped = await applySwarScore(
      result, sampleRate, config.swarScore, signal, win, options.onProgress
    );
    result = mapped.samples;
    swarReport = Object.freeze({
      tempoBpm: config.swarScore.tempoBpm,
      tonicHz: config.swarScore.tonicHz,
      totalBeats: config.swarScore.totalBeats,
      notes: config.swarScore.notes.length,
      voicedFrames: mapped.voicedFrames,
      maximumAbsoluteShiftSemitones: mapped.maximumAbsoluteShift,
      targetDurationSeconds: mapped.targetDurationSeconds
    });
  } else {
    result = await applyPitchContour(result, sampleRate, config.pitchContour, 0, signal, win, options.onProgress);
  }
  if (result.length / sampleRate > MAX_DURATION_SECONDS || result.length > MAX_PROCESSING_SAMPLES) {
    fail("OUTPUT_DURATION_LIMIT", "Processing के बाद Output अधिकतम अवधि/आकार से बड़ा है।");
  }
  checkAbort(signal);
  if (config.formantAmount !== 0) result = await applySpectralEnvelopeCompensation(result, config.formantAmount, signal, win);
  checkAbort(signal);
  const peakBeforeCeiling = applyCeiling(result, config.outputCeiling);
  const wav = encodeMonoPcmWav(result, sampleRate);
  return Object.freeze({
    samples: result,
    sampleRate,
    channels: 1,
    bitsPerSample: 16,
    frames: result.length,
    durationSeconds: result.length / sampleRate,
    peakBeforeCeiling,
    wav,
    processing: Object.freeze({
      pitchSemitones: config.pitchSemitones,
      pitchContourPoints: config.pitchContour?.length ?? 0,
      durationScale: config.durationScale,
      formantAmount: config.formantAmount,
      swarScore: swarReport,
      formantMethod: config.formantAmount === 0 ? "disabled" : "bounded spectral-envelope compensation approximation"
    })
  });
}

/** Local A Cappella WAV playback; call play() from an explicit user gesture. */
export function createPcmPlaybackController({ window: win = globalThis } = {}) {
  const AudioCtor = win && win.Audio, BlobCtor = win && win.Blob, URLApi = win && win.URL;
  if (typeof AudioCtor !== "function" || typeof BlobCtor !== "function" ||
      !URLApi || typeof URLApi.createObjectURL !== "function" || typeof URLApi.revokeObjectURL !== "function") {
    fail("PLAYBACK_UNAVAILABLE", "इस WebView में Audio/Blob URL Playback API उपलब्ध नहीं है।");
  }
  let audio = null, objectUrl = null, closed = false;
  function ensureOpen() { if (closed) fail("PLAYBACK_CLOSED", "Playback Controller बंद हो चुका है।"); }
  function releaseCurrent() {
    if (audio) { try { audio.pause(); } catch {} try { audio.removeAttribute("src"); } catch {} try { audio.load(); } catch {} audio = null; }
    if (objectUrl) { try { URLApi.revokeObjectURL(objectUrl); } catch {} objectUrl = null; }
  }
  function load(result) {
    ensureOpen();
    if (!result || !(result.wav instanceof ArrayBuffer)) fail("PLAYBACK_WAV_REQUIRED", "Playback के लिए Processed WAV ArrayBuffer आवश्यक है।");
    const metadata = parsePcmWav(result.wav);
    if (metadata.channels !== 1 || metadata.bitsPerSample !== 16) fail("PLAYBACK_FORMAT_UNSUPPORTED", "Playback केवल mono PCM16 WAV स्वीकार करता है।");
    releaseCurrent();
    objectUrl = URLApi.createObjectURL(new BlobCtor([result.wav], { type: "audio/wav" }));
    audio = new AudioCtor(objectUrl); audio.preload = "auto";
    return Object.freeze({ channels: metadata.channels, sampleRate: metadata.sampleRate, bitsPerSample: metadata.bitsPerSample, frames: metadata.frames, durationSeconds: metadata.durationSeconds });
  }
  async function play() {
    ensureOpen();
    if (!audio) fail("PLAYBACK_NOT_LOADED", "पहले Processed WAV load करना आवश्यक है।");
    try { await Promise.resolve(audio.play()); return true; }
    catch (error) { throw new PcmSingingEngineError("PLAYBACK_FAILED", "Processed A Cappella Audio चल नहीं सका।", { cause: String(error) }); }
  }
  function pause() { ensureOpen(); if (!audio) return false; audio.pause(); return true; }
  async function resume() { return play(); }
  function stop() { ensureOpen(); if (!audio) return false; audio.pause(); try { audio.currentTime = 0; } catch {} return true; }
  function close() { if (closed) return false; releaseCurrent(); closed = true; return true; }
  return Object.freeze({ load, play, pause, resume, stop, close,
    get state() { if (!audio) return "empty"; if (audio.ended) return "ended"; return audio.paused ? "paused" : "playing"; },
    get currentTime() { return audio ? audio.currentTime : 0; },
    get duration() { return audio && Number.isFinite(audio.duration) ? audio.duration : 0; }
  });
}

export function createPcmSpeechToSingingEngine({
  nativeBridge,
  window: win = globalThis,
  maximumPcmBytes = MAX_PCM_BYTES
} = {}) {
  if (!nativeBridge || typeof nativeBridge.synthesize !== "function" || typeof nativeBridge.fetchPcm !== "function") {
    fail("NATIVE_BRIDGE_REQUIRED", "NativeAudioBridge synthesize/fetchPcm API आवश्यक है।");
  }
  positiveInt(maximumPcmBytes, "maximumPcmBytes", 44, MAX_PCM_BYTES);
  let closed = false;
  let activeController = null;

  function ensureOpen() {
    if (closed) fail("ENGINE_CLOSED", "Singing Engine बंद हो चुका है।");
  }

  async function processFetchedPcmInternal(fetched, options = {}, signal) {
    ensureOpen();
    if (!fetched || !(fetched.arrayBuffer instanceof ArrayBuffer)) {
      fail("FETCHED_PCM_REQUIRED", "Native Bridge से प्राप्त वास्तविक WAV ArrayBuffer आवश्यक है।");
    }
    const decoded = decodePcmWav(fetched.arrayBuffer, maximumPcmBytes);
    if (fetched.metadata) {
      for (const key of ["channels", "sampleRate", "bitsPerSample", "dataBytes"]) {
        if (fetched.metadata[key] !== undefined && fetched.metadata[key] !== decoded.metadata[key]) {
          fail("PCM_METADATA_MISMATCH", `Fetched WAV ${key} metadata मेल नहीं खाता।`);
        }
      }
    }
    return processPcm(decoded.samples, decoded.sampleRate, options, signal, win);
  }

  function createOperationController(externalSignal) {
    const Controller = win.AbortController || globalThis.AbortController;
    if (typeof Controller !== "function") fail("ABORT_CONTROLLER_UNAVAILABLE", "AbortController उपलब्ध नहीं है।");
    const controller = new Controller();
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
    return { controller, cleanup: () => externalSignal?.removeEventListener("abort", onExternalAbort) };
  }

  async function processPcmForEngine(samples, sampleRate, options = {}) {
    ensureOpen();
    if (activeController) fail("ENGINE_BUSY", "एक Audio कार्य पहले से चल रहा है।");
    const operation = createOperationController(options.signal);
    activeController = operation.controller;
    try {
      return await processPcm(samples, sampleRate, options, operation.controller.signal, win);
    } finally {
      operation.cleanup();
      if (activeController === operation.controller) activeController = null;
    }
  }

  async function processFetchedPcm(fetched, options = {}) {
    ensureOpen();
    if (activeController) fail("ENGINE_BUSY", "एक Audio कार्य पहले से चल रहा है।");
    const operation = createOperationController(options.signal);
    activeController = operation.controller;
    try {
      return await processFetchedPcmInternal(fetched, options, operation.controller.signal);
    } finally {
      operation.cleanup();
      if (activeController === operation.controller) activeController = null;
    }
  }

  async function synthesizeAndSing(payload, options = {}) {
    ensureOpen();
    if (!payload || typeof payload.text !== "string" || payload.text.trim().length === 0) {
      fail("TEXT_REQUIRED", "मूल संस्कृत पाठ आवश्यक है।");
    }
    if (payload.text.length > 4000) fail("TEXT_TOO_LONG", "पाठ Android TTS की 4000-character सीमा से बड़ा है।");
    if (typeof payload.voiceName !== "string" || !payload.voiceName.trim()) {
      fail("VOICE_REQUIRED", "पहले सुनकर चुनी गई Offline Voice आवश्यक है।");
    }
    if (activeController) fail("ENGINE_BUSY", "एक Audio कार्य पहले से चल रहा है।");
    const operation = createOperationController(options.signal);
    const controller = operation.controller;
    activeController = controller;
    const abortFromCaller = () => {
      controller.abort();
      if (typeof nativeBridge.cancel === "function") {
        try { Promise.resolve(nativeBridge.cancel()).catch(() => {}); } catch (_) { /* native cancellation is best-effort */ }
      }
    };
    if (options.signal) options.signal.addEventListener("abort", abortFromCaller, { once: true });
    try {
      checkAbort(controller.signal);
      // Intentionally pass exact text; do not trim, normalize, split or rewrite it.
      const synthesis = await nativeBridge.synthesize(
        { text: payload.text, voiceName: payload.voiceName },
        options.synthesisOptions || {}
      );
      if (!synthesis || synthesis.sourceTextPreserved !== true) {
        fail("SOURCE_TEXT_NOT_PRESERVED", "Native TTS ने Original Text Preservation की पुष्टि नहीं की।");
      }
      checkAbort(controller.signal);
      const fetched = await nativeBridge.fetchPcm(synthesis, { maximumBytes: maximumPcmBytes });
      checkAbort(controller.signal);
      const processed = await processFetchedPcmInternal(fetched, options, controller.signal);
      return Object.freeze({
        ...processed,
        originalText: payload.text,
        sourceTextPreserved: true,
        sourceMetadata: fetched.metadata || null,
        engineVersion: ENGINE_VERSION
      });
    } finally {
      if (options.signal) options.signal.removeEventListener("abort", abortFromCaller);
      operation.cleanup();
      if (activeController === controller) activeController = null;
    }
  }

  function cancel() {
    if (activeController) activeController.abort();
    if (typeof nativeBridge.cancel === "function") return nativeBridge.cancel();
    return Promise.resolve(false);
  }

  function close() {
    if (closed) return false;
    cancel();
    closed = true;
    return true;
  }

  return Object.freeze({
    version: ENGINE_VERSION,
    processPcm: processPcmForEngine,
    processFetchedPcm,
    synthesizeAndSing,
    createPlaybackController: () => createPcmPlaybackController({ window: win }),
    cancel,
    close,
    get closed() { return closed; }
  });
}
