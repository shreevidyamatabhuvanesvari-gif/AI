/**
 * Swar-Sadhika — Native PCM Speech-to-Singing DSP Engine
 *
 * Canonical root module. Accepts only PCM returned by the trusted native bridge.
 * Original Sanskrit text is passed verbatim to Android TTS and is never rewritten.
 *
 * DSP note: pitch shifting is implemented with a phase-vocoder STFT remap;
 * duration stretching uses a separate phase-vocoder time map. The formant stage
 * is explicitly a spectral-envelope compensation approximation, NOT a verified
 * vocal-tract/gender conversion. Listening on a real Android device is required.
 */

const ENGINE_VERSION = "1.0.0";
const MAX_PCM_BYTES = 32 * 1024 * 1024;
const MAX_OUTPUT_SECONDS = 180;
const MIN_SAMPLE_RATE = 8000;
const MAX_SAMPLE_RATE = 192000;
const FFT_SIZE = 1024;
const HOP_SIZE = 256;
const EPSILON = 1e-9;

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
    fail("INVALID_OPTION", name + " सीमा से बाहर है।");
  }
  return value;
}

function positiveInt(value, name, max) {
  if (!Number.isSafeInteger(value) || value <= 0 || value > max) {
    fail("INVALID_OPTION", name + " धनात्मक पूर्णांक होना चाहिए।");
  }
  return value;
}

function checkAbort(signal) {
  if (signal && signal.aborted) {
    const error = new PcmSingingEngineError("ABORTED", "PCM processing रद्द किया गया।");
    error.name = "AbortError";
    throw error;
  }
}

function readFourCC(bytes, offset) {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

/** Strict RIFF/WAVE integer PCM decoder; returns a mono Float32Array. */
export function decodePcmWav(arrayBuffer, options = {}) {
  const maximumBytes = options.maximumBytes === undefined ? MAX_PCM_BYTES :
    positiveInt(options.maximumBytes, "maximumBytes", MAX_PCM_BYTES);
  if (!(arrayBuffer instanceof ArrayBuffer) || arrayBuffer.byteLength < 44 ||
      arrayBuffer.byteLength > maximumBytes) {
    fail("PCM_SIZE_INVALID", "WAV आकार स्वीकार्य सीमा से बाहर है।");
  }
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  if (readFourCC(bytes, 0) !== "RIFF" || readFourCC(bytes, 8) !== "WAVE") {
    fail("WAV_HEADER_INVALID", "RIFF/WAVE Header अमान्य है।");
  }
  const riffEnd = view.getUint32(4, true) + 8;
  if (riffEnd !== bytes.byteLength || riffEnd < 44) {
    fail("WAV_RIFF_LENGTH_INVALID", "RIFF घोषित लंबाई वास्तविक फ़ाइल से मेल नहीं खाती।");
  }
  let fmt = null;
  let data = null;
  let offset = 12;
  while (offset + 8 <= riffEnd) {
    const id = readFourCC(bytes, offset);
    const size = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + size;
    const padded = end + (size & 1);
    if (end > riffEnd || padded > riffEnd) fail("WAV_CHUNK_BOUNDS", "WAV Chunk सीमा से बाहर है।");
    if (id === "fmt ") {
      if (fmt || size < 16) fail("WAV_FMT_INVALID", "WAV fmt Chunk अमान्य है।");
      fmt = {
        code: view.getUint16(start, true),
        channels: view.getUint16(start + 2, true),
        rate: view.getUint32(start + 4, true),
        byteRate: view.getUint32(start + 8, true),
        align: view.getUint16(start + 12, true),
        bits: view.getUint16(start + 14, true)
      };
    } else if (id === "data") {
      if (data) fail("WAV_DATA_DUPLICATE", "एक से अधिक data Chunk मिले।");
      data = { start, size };
    }
    offset = padded;
  }
  if (offset !== riffEnd || !fmt || !data) fail("WAV_CHUNKS_INVALID", "WAV fmt/data Chunk अनुपस्थित हैं।");
  const { code, channels, rate, byteRate, align, bits } = fmt;
  if (code !== 1 || channels < 1 || channels > 2 ||
      rate < MIN_SAMPLE_RATE || rate > MAX_SAMPLE_RATE ||
      ![8, 16, 24, 32].includes(bits)) {
    fail("WAV_FORMAT_UNSUPPORTED", "केवल 8/16/24/32-bit integer PCM mono/stereo स्वीकार्य है।");
  }
  const bytesPerSample = bits / 8;
  const expectedAlign = channels * bytesPerSample;
  if (align !== expectedAlign || byteRate !== rate * expectedAlign ||
      data.size <= 0 || data.size % expectedAlign !== 0) {
    fail("WAV_FORMAT_MISMATCH", "WAV ByteRate/BlockAlign/Frame alignment असंगत है।");
  }
  const frames = data.size / expectedAlign;
  if (frames / rate > MAX_OUTPUT_SECONDS) fail("PCM_DURATION_LIMIT", "Audio 180 सेकंड से अधिक है।");
  const mono = new Float32Array(frames);
  const channelScale = 1 / channels;
  let p = data.start;
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++) {
      let sample;
      if (bits === 8) sample = (view.getUint8(p) - 128) / 128;
      else if (bits === 16) sample = view.getInt16(p, true) / 32768;
      else if (bits === 24) {
        let v = bytes[p] | (bytes[p + 1] << 8) | (bytes[p + 2] << 16);
        if (v & 0x800000) v |= 0xff000000;
        sample = v / 8388608;
      } else sample = view.getInt32(p, true) / 2147483648;
      if (!Number.isFinite(sample)) fail("PCM_NON_FINITE", "PCM में NaN/Infinity मिला।");
      sum += sample;
      p += bytesPerSample;
    }
    mono[i] = sum * channelScale;
  }
  return Object.freeze({
    samples: mono,
    sampleRate: rate,
    channels: 1,
    sourceChannels: channels,
    bitsPerSample: 32,
    frames,
    durationSeconds: frames / rate,
    sourceFormat: Object.freeze({ encoding: "pcm", channels, sampleRate: rate, bitsPerSample: bits, dataBytes: data.size })
  });
}

function writeWav(samples, sampleRate) {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const four = (at, text) => { for (let i = 0; i < 4; i++) bytes[at + i] = text.charCodeAt(i); };
  four(0, "RIFF"); view.setUint32(4, 36 + dataBytes, true); four(8, "WAVE");
  four(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); four(36, "data"); view.setUint32(40, dataBytes, true);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const gain = peak > 0.999 ? 0.999 / peak : 1;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(0.999969, samples[i] * gain));
    view.setInt16(44 + i * 2, Math.round(v * 32768), true);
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
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (inverse ? 2 : -2) * Math.PI / len;
    const wr0 = Math.cos(angle), wi0 = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wr = 1, wi = 0;
      for (let j = 0; j < len / 2; j++) {
        const u = i + j, v = u + len / 2;
        const tr = real[v] * wr - imag[v] * wi;
        const ti = real[v] * wi + imag[v] * wr;
        real[v] = real[u] - tr; imag[v] = imag[u] - ti;
        real[u] += tr; imag[u] += ti;
        const next = wr * wr0 - wi * wi0;
        wi = wr * wi0 + wi * wr0; wr = next;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { real[i] /= n; imag[i] /= n; }
}

function phaseWrap(value) {
  while (value > Math.PI) value -= 2 * Math.PI;
  while (value < -Math.PI) value += 2 * Math.PI;
  return value;
}

function phaseVocoder(input, rate, signal, progress) {
  if (input.length < FFT_SIZE) {
    const outLength = Math.max(1, Math.round(input.length / rate));
    const out = new Float32Array(outLength);
    for (let i = 0; i < outLength; i++) {
      const x = i * rate;
      const a = Math.floor(x), f = x - a;
      out[i] = (input[Math.min(a, input.length - 1)] || 0) * (1 - f) +
        (input[Math.min(a + 1, input.length - 1)] || 0) * f;
    }
    return out;
  }
  const n = FFT_SIZE, hop = HOP_SIZE, bins = n / 2 + 1;
  const outLength = Math.max(1, Math.round(input.length / rate));
  if (outLength / 1 > MAX_SAMPLE_COUNT) fail("OUTPUT_LIMIT", "DSP Output सीमा से बड़ा है।");
  const output = new Float32Array(outLength + n);
  const weight = new Float32Array(outLength + n);
  const window = new Float32Array(n);
  for (let i = 0; i < n; i++) window[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
  const previousPhase = new Float64Array(bins);
  const sumPhase = new Float64Array(bins);
  let first = true;
  const steps = Math.ceil((input.length - n) / hop) + 1;
  for (let step = 0; step < steps; step++) {
    checkAbort(signal);
    const sourcePos = step * hop;
    const real = new Float64Array(n), imag = new Float64Array(n);
    for (let i = 0; i < n; i++) real[i] = (input[Math.min(sourcePos + i, input.length - 1)] || 0) * window[i];
    fft(real, imag, false);
    const outReal = new Float64Array(n), outImag = new Float64Array(n);
    const synthesisPos = Math.round(sourcePos / rate);
    for (let k = 0; k < bins; k++) {
      const magnitude = Math.hypot(real[k], imag[k]);
      const phase = Math.atan2(imag[k], real[k]);
      const expected = 2 * Math.PI * k * hop / n;
      let delta = phase - previousPhase[k] - expected;
      previousPhase[k] = phase;
      delta = phaseWrap(delta);
      const trueFrequency = 2 * Math.PI * k / n + delta / hop;
      const advance = trueFrequency * hop * rate;
      if (first) sumPhase[k] = phase;
      else sumPhase[k] += advance;
      const targetBin = k;
      outReal[targetBin] += magnitude * Math.cos(sumPhase[k]);
      outImag[targetBin] += magnitude * Math.sin(sumPhase[k]);
      if (targetBin > 0 && targetBin < n / 2) {
        outReal[n - targetBin] = outReal[targetBin];
        outImag[n - targetBin] = -outImag[targetBin];
      }
    }
    first = false;
    fft(outReal, outImag, true);
    for (let i = 0; i < n; i++) {
      const at = synthesisPos + i;
      if (at >= output.length) break;
      output[at] += outReal[i] * window[i];
      weight[at] += window[i] * window[i];
    }
    if (progress && (step % 16 === 0)) progress(Math.min(0.85, step / steps * 0.85));
  }
  const result = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) result[i] = weight[i] > EPSILON ? output[i] / weight[i] : 0;
  return result;
}
const MAX_SAMPLE_COUNT = MAX_OUTPUT_SECONDS * MAX_SAMPLE_RATE;

function estimatePitch(samples, rate, start, length) {
  const minLag = Math.max(2, Math.floor(rate / 700));
  const maxLag = Math.min(Math.floor(rate / 65), length - 2);
  if (maxLag <= minLag) return 0;
  let bestLag = 0, best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0, e1 = 0, e2 = 0;
    for (let i = 0; i < length - lag; i++) {
      const a = samples[start + i] || 0, b = samples[start + i + lag] || 0;
      corr += a * b; e1 += a * a; e2 += b * b;
    }
    const score = corr / Math.sqrt((e1 + EPSILON) * (e2 + EPSILON));
    if (score > best) { best = score; bestLag = lag; }
  }
  return best > 0.55 && bestLag ? rate / bestLag : 0;
}

function interpolateContour(contour, timeSeconds, fallback) {
  if (!contour || contour.length === 0) return fallback;
  if (contour.length === 1) return contour[0].hz;
  let right = 1;
  while (right < contour.length && contour[right].timeSeconds < timeSeconds) right++;
  if (right >= contour.length) return contour[contour.length - 1].hz;
  const a = contour[right - 1], b = contour[right];
  const span = b.timeSeconds - a.timeSeconds;
  const t = span > 0 ? Math.max(0, Math.min(1, (timeSeconds - a.timeSeconds) / span)) : 0;
  return a.hz + (b.hz - a.hz) * t;
}

function validateContour(contour, duration) {
  if (contour === undefined || contour === null) return null;
  if (!Array.isArray(contour) || contour.length < 1 || contour.length > 2048) {
    fail("MELODY_INVALID", "Pitch contour 1–2048 points की Array होनी चाहिए।");
  }
  let last = -1;
  const result = contour.map((point, index) => {
    if (!point || typeof point !== "object") fail("MELODY_INVALID", "Pitch contour point अमान्य है।");
    const timeSeconds = finite(point.timeSeconds, "timeSeconds", 0, duration);
    const hz = finite(point.hz, "hz", 65, 1000);
    if (timeSeconds <= last) fail("MELODY_ORDER_INVALID", "Pitch contour का समय क्रमशः बढ़ना चाहिए।");
    last = timeSeconds;
    return Object.freeze({ timeSeconds, hz });
  });
  return Object.freeze(result);
}

/**
 * Formant envelope compensation approximation. This smooths the spectral
 * envelope and applies a bounded tilt. It is not proven vocal-tract conversion.
 */
function applySpectralEnvelope(samples, amount, signal) {
  if (amount === 0 || samples.length < FFT_SIZE) return samples;
  const output = new Float32Array(samples.length);
  const n = FFT_SIZE, hop = HOP_SIZE, half = n / 2;
  const window = new Float64Array(n);
  for (let i = 0; i < n; i++) window[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
  const accum = new Float64Array(samples.length + n);
  const weights = new Float64Array(samples.length + n);
  for (let pos = 0; pos < samples.length; pos += hop) {
    checkAbort(signal);
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = (samples[Math.min(pos + i, samples.length - 1)] || 0) * window[i];
    fft(re, im);
    const mag = new Float64Array(half + 1);
    for (let k = 0; k <= half; k++) mag[k] = Math.hypot(re[k], im[k]);
    const smooth = new Float64Array(half + 1);
    for (let k = 0; k <= half; k++) {
      let sum = 0, count = 0;
      for (let j = Math.max(0, k - 8); j <= Math.min(half, k + 8); j++) { sum += mag[j]; count++; }
      smooth[k] = sum / count;
    }
    for (let k = 0; k <= half; k++) {
      const gain = Math.max(0.75, Math.min(1.25, Math.pow((smooth[k] + EPSILON) / (mag[k] + EPSILON), amount * 0.08)));
      re[k] *= gain; im[k] *= gain;
      if (k > 0 && k < half) { re[n - k] = re[k]; im[n - k] = -im[k]; }
    }
    fft(re, im, true);
    for (let i = 0; i < n && pos + i < accum.length; i++) {
      accum[pos + i] += re[i] * window[i];
      weights[pos + i] += window[i] * window[i];
    }
  }
  for (let i = 0; i < output.length; i++) output[i] = weights[i] > EPSILON ? accum[i] / weights[i] : samples[i];
  return output;
}

function applyPitchContour(samples, rate, contour, signal, progress) {
  if (!contour) return samples;
  const frame = 2048, hop = 512;
  const output = new Float32Array(samples.length);
  const weight = new Float32Array(samples.length);
  const fade = new Float32Array(frame);
  for (let i = 0; i < frame; i++) fade[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (frame - 1));
  let processed = 0;
  for (let start = 0; start < samples.length; start += hop) {
    checkAbort(signal);
    const len = Math.min(frame, samples.length - start);
    const local = samples.subarray(start, start + len);
    const current = estimatePitch(samples, rate, start, len);
    const target = interpolateContour(contour, (start + len / 2) / rate, current);
    if (current > 0 && target > 0) {
      const ratio = target / current;
      const shiftedLength = Math.max(1, Math.round(len / ratio));
      const shifted = new Float32Array(shiftedLength);
      for (let i = 0; i < shiftedLength; i++) {
        const x = i * ratio, a = Math.min(len - 1, Math.floor(x)), f = x - a;
        shifted[i] = local[a] * (1 - f) + local[Math.min(a + 1, len - 1)] * f;
      }
      const restored = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const x = i * shiftedLength / len, a = Math.min(shiftedLength - 1, Math.floor(x)), f = x - a;
        restored[i] = shifted[a] * (1 - f) + shifted[Math.min(a + 1, shiftedLength - 1)] * f;
      }
      for (let i = 0; i < len; i++) {
        const w = fade[i];
        output[start + i] += restored[i] * w;
        weight[start + i] += w;
      }
    } else {
      for (let i = 0; i < len; i++) { output[start + i] += local[i] * fade[i]; weight[start + i] += fade[i]; }
    }
    processed++;
    if (progress && processed % 8 === 0) progress(0.85 + 0.1 * start / samples.length);
  }
  for (let i = 0; i < output.length; i++) output[i] = weight[i] > EPSILON ? output[i] / weight[i] : samples[i];
  return output;
}

function normalizeOptions(options, duration) {
  const stretch = finite(options.durationScale === undefined ? 1 : options.durationScale, "durationScale", 0.5, 2.5);
  const pitchSemitones = finite(options.pitchSemitones === undefined ? 0 : options.pitchSemitones, "pitchSemitones", -12, 12);
  const formantAmount = finite(options.formantAmount === undefined ? 0 : options.formantAmount, "formantAmount", -1, 1);
  const contour = validateContour(options.pitchContour, duration * stretch);
  return Object.freeze({ durationScale: stretch, pitchSemitones, formantAmount, pitchContour: contour });
}

export function createPcmSpeechToSingingEngine({ nativeBridge, window: win = globalThis, maximumPcmBytes = MAX_PCM_BYTES } = {}) {
  if (!nativeBridge || typeof nativeBridge.synthesize !== "function" ||
      typeof nativeBridge.fetchPcm !== "function") {
    fail("NATIVE_BRIDGE_REQUIRED", "सत्यापित Native Audio Bridge आवश्यक है।");
  }
  positiveInt(maximumPcmBytes, "maximumPcmBytes", MAX_PCM_BYTES);
  let closed = false;
  let activeController = null;

  async function processPcm(source, options = {}) {
    if (closed) fail("ENGINE_CLOSED", "Singing Engine बंद है।");
    const signal = options.signal;
    checkAbort(signal);
    let decoded;
    if (source && source.samples instanceof Float32Array) {
      const rate = positiveInt(source.sampleRate, "sampleRate", MAX_SAMPLE_RATE);
      if (rate < MIN_SAMPLE_RATE || source.samples.length === 0 ||
          source.samples.length > MAX_SAMPLE_COUNT || source.samples.length / rate > MAX_OUTPUT_SECONDS) {
        fail("PCM_INPUT_INVALID", "Float32 PCM आकार या Sample Rate अमान्य है।");
      }
      for (const v of source.samples) if (!Number.isFinite(v)) fail("PCM_NON_FINITE", "PCM में NaN/Infinity है।");
      decoded = { samples: source.samples.slice(), sampleRate: rate, durationSeconds: source.samples.length / rate };
    } else if (source instanceof ArrayBuffer) {
      decoded = decodePcmWav(source, { maximumBytes: maximumPcmBytes });
    } else if (source && source.arrayBuffer instanceof ArrayBuffer) {
      decoded = decodePcmWav(source.arrayBuffer, { maximumBytes: maximumPcmBytes });
    } else {
      fail("PCM_INPUT_INVALID", "processPcm को WAV ArrayBuffer या Float32 PCM object चाहिए।");
    }
    const opts = normalizeOptions(options, decoded.durationSeconds);
    checkAbort(signal);
    let samples = decoded.samples;
    const originalDuration = samples.length / decoded.sampleRate;
    if (opts.durationScale !== 1) {
      samples = phaseVocoder(samples, 1 / opts.durationScale, signal, options.onProgress);
    }
    checkAbort(signal);
    if (opts.pitchSemitones !== 0) {
      const ratio = Math.pow(2, opts.pitchSemitones / 12);
      const shifted = new Float32Array(Math.max(1, Math.round(samples.length / ratio)));
      for (let i = 0; i < shifted.length; i++) {
        const x = i * ratio, a = Math.min(samples.length - 1, Math.floor(x)), f = x - a;
        shifted[i] = samples[a] * (1 - f) + samples[Math.min(a + 1, samples.length - 1)] * f;
      }
      // Independent duration restoration: pitch shift changes sample count, then PV restores it.
      samples = phaseVocoder(shifted, shifted.length / Math.max(1, Math.round(samples.length)), signal, options.onProgress);
      if (samples.length !== Math.round(originalDuration * decoded.sampleRate * opts.durationScale)) {
        const wanted = Math.round(originalDuration * decoded.sampleRate * opts.durationScale);
        const adjusted = new Float32Array(wanted);
        for (let i = 0; i < wanted; i++) adjusted[i] = samples[Math.min(samples.length - 1, Math.floor(i * samples.length / wanted))] || 0;
        samples = adjusted;
      }
    }
    checkAbort(signal);
    samples = applyPitchContour(samples, decoded.sampleRate, opts.pitchContour, signal, options.onProgress);
    checkAbort(signal);
    samples = applySpectralEnvelope(samples, opts.formantAmount, signal);
    let peak = 0;
    for (const value of samples) {
      if (!Number.isFinite(value)) fail("DSP_NON_FINITE", "DSP Output में NaN/Infinity है।");
      peak = Math.max(peak, Math.abs(value));
    }
    if (peak > 0.999) {
      const gain = 0.999 / peak;
      for (let i = 0; i < samples.length; i++) samples[i] *= gain;
    }
    const wav = writeWav(samples, decoded.sampleRate);
    return Object.freeze({
      samples,
      sampleRate: decoded.sampleRate,
      channels: 1,
      bitsPerSample: 16,
      frames: samples.length,
      durationSeconds: samples.length / decoded.sampleRate,
      peak,
      wav,
      sourceTextPreserved: true,
      processing: Object.freeze({
        durationScale: opts.durationScale,
        pitchSemitones: opts.pitchSemitones,
        pitchContourPoints: opts.pitchContour ? opts.pitchContour.length : 0,
        formantAmount: opts.formantAmount,
        formantMethod: "bounded spectral-envelope compensation approximation; not verified vocal-tract conversion"
      })
    });
  }

  async function synthesizeAndSing(payload, options = {}) {
    if (closed) fail("ENGINE_CLOSED", "Singing Engine बंद है।");
    if (!payload || typeof payload.text !== "string" || payload.text.trim().length === 0) {
      fail("TEXT_REQUIRED", "मूल संस्कृत पाठ आवश्यक है।");
    }
    if (typeof payload.voiceName !== "string" || !payload.voiceName.trim()) {
      fail("VOICE_REQUIRED", "पहले सुनकर चुनी गई Offline Voice आवश्यक है।");
    }
    const sourceText = payload.text;
    const controller = new AbortController();
    activeController = controller;
    const onAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) controller.abort();
      else options.signal.addEventListener("abort", onAbort, { once: true });
    }
    try {
      checkAbort(controller.signal);
      const synthesis = await nativeBridge.synthesize({ text: sourceText, voiceName: payload.voiceName }, { timeoutMs: options.synthesisTimeoutMs });
      if (synthesis.sourceTextPreserved !== true) fail("SOURCE_TEXT_NOT_PRESERVED", "Native TTS ने मूल पाठ सुरक्षित होने की पुष्टि नहीं की।");
      checkAbort(controller.signal);
      const pcm = await nativeBridge.fetchPcm(synthesis, { maximumBytes: maximumPcmBytes, timeoutMs: options.pcmFetchTimeoutMs });
      if (pcm.metadata.sampleRate !== synthesis.sampleRate ||
          pcm.metadata.channels !== synthesis.channels ||
          pcm.metadata.bitsPerSample !== synthesis.bitsPerSample ||
          pcm.metadata.dataBytes !== synthesis.dataBytes) {
        fail("PCM_METADATA_MISMATCH", "Fetched WAV और Native TTS metadata मेल नहीं खाते।");
      }
      return await processPcm(pcm.arrayBuffer, { ...options, signal: controller.signal });
    } finally {
      if (options.signal) options.signal.removeEventListener("abort", onAbort);
      activeController = null;
    }
  }

  function cancel() {
    if (activeController) activeController.abort();
    if (typeof nativeBridge.cancel === "function") return nativeBridge.cancel();
    return Promise.resolve(false);
  }

  function close() {
    if (closed) return false;
    closed = true;
    if (activeController) activeController.abort();
    return true;
  }

  return Object.freeze({
    version: ENGINE_VERSION,
    processPcm,
    synthesizeAndSing,
    cancel,
    close
  });
}
