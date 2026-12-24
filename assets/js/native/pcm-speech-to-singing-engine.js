const ENGINE_VERSION = '1.0.0';
const DEFAULTS = Object.freeze({
  frameSize: 1024,
  analysisHop: 256,
  synthesisHop: 256,
  minPitchHz: 65,
  maxPitchHz: 1000,
  pitchFloorHz: 75,
  pitchCeilingHz: 850,
  formantShift: 1.0,
  timeScale: 1.0,
  pitchSemitones: 0,
  targetPitchHz: 0,
  vibratoDepthCents: 0,
  vibratoRateHz: 5.2,
  breathiness: 0,
  outputGain: 0.88,
  maxOutputSeconds: 180,
  maxInputSeconds: 180
});

export class PcmSingingEngineError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PcmSingingEngineError';
    this.code = code;
  }
}

function fail(code, message) {
  throw new PcmSingingEngineError(code, message);
}

function finite(value, fallback, min, max, label) {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isFinite(n) || n < min || n > max) fail('INVALID_OPTION', label + ' सीमा से बाहर है।');
  return n;
}

function nextPowerOfTwo(n) {
  let p = 1;
  while (p < n) p *= 2;
  return p;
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
    const wLenR = Math.cos(angle), wLenI = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wr = 1, wi = 0;
      for (let j = 0; j < len / 2; j++) {
        const uR = real[i + j], uI = imag[i + j];
        const vR = real[i + j + len / 2] * wr - imag[i + j + len / 2] * wi;
        const vI = real[i + j + len / 2] * wr + imag[i + j + len / 2] * wi;
        real[i + j] = uR + vR; imag[i + j] = uI + vI;
        real[i + j + len / 2] = uR - vR; imag[i + j + len / 2] = uI - vI;
        const nextWr = wr * wLenR - wi * wLenI;
        wi = wr * wLenI + wi * wLenR; wr = nextWr;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { real[i] /= n; imag[i] /= n; }
}

function autocorrelationPitch(samples, start, frameSize, sampleRate, minHz, maxHz) {
  const minLag = Math.max(2, Math.floor(sampleRate / maxHz));
  const maxLag = Math.min(frameSize - 2, Math.ceil(sampleRate / minHz));
  let energy = 0;
  for (let i = 0; i < frameSize; i++) {
    const x = samples[start + i] || 0;
    energy += x * x;
  }
  if (energy / frameSize < 1e-5) return 0;
  let bestLag = 0, best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0, left = 0, right = 0;
    for (let i = 0; i < frameSize - lag; i++) {
      const a = samples[start + i] || 0;
      const b = samples[start + i + lag] || 0;
      corr += a * b; left += a * a; right += b * b;
    }
    const score = corr / Math.sqrt((left * right) + 1e-12);
    if (score > best) { best = score; bestLag = lag; }
  }
  return best > 0.55 && bestLag ? sampleRate / bestLag : 0;
}

function decodePcm(pcm) {
  const meta = pcm.metadata;
  const view = new DataView(pcm.arrayBuffer);
  const count = meta.dataBytes / (meta.bitsPerSample / 8);
  const out = new Float32Array(count);
  const offset = meta.dataOffset;
  for (let i = 0; i < count; i++) {
    const p = offset + i * (meta.bitsPerSample / 8);
    let value;
    if (meta.bitsPerSample === 8) value = (view.getUint8(p) - 128) / 128;
    else if (meta.bitsPerSample === 16) value = view.getInt16(p, true) / 32768;
    else if (meta.bitsPerSample === 24) {
      let v = view.getUint8(p) | (view.getUint8(p + 1) << 8) | (view.getUint8(p + 2) << 16);
      if (v & 0x800000) v |= 0xff000000;
      value = v / 8388608;
    } else value = view.getInt32(p, true) / 2147483648;
    out[i] = value;
  }
  if (meta.channels === 1) return out;
  const mono = new Float32Array(out.length / meta.channels);
  for (let i = 0; i < mono.length; i++) {
    let sum = 0;
    for (let c = 0; c < meta.channels; c++) sum += out[i * meta.channels + c];
    mono[i] = sum / meta.channels;
  }
  return mono;
}

function resamplePitch(input, ratio) {
  const output = new Float32Array(Math.max(1, Math.round(input.length / ratio)));
  for (let i = 0; i < output.length; i++) {
    const p = i * ratio, left = Math.floor(p), frac = p - left;
    const a = input[Math.min(left, input.length - 1)] || 0;
    const b = input[Math.min(left + 1, input.length - 1)] || a;
    output[i] = a + (b - a) * frac;
  }
  return output;
}

function wsola(input, timeScale, frameSize, synthesisHop) {
  if (Math.abs(timeScale - 1) < 1e-4) return input.slice();
  const analysisHop = Math.max(32, Math.round(synthesisHop * timeScale));
  const search = Math.max(16, Math.floor(frameSize / 8));
  const outputLength = Math.max(frameSize, Math.round(input.length / timeScale));
  const output = new Float32Array(outputLength + frameSize);
  const weight = new Float32Array(outputLength + frameSize);
  const window = new Float32Array(frameSize);
  for (let i = 0; i < frameSize; i++) window[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (frameSize - 1));
  let inputPos = 0, outputPos = 0;
  while (outputPos < outputLength) {
    let best = Math.max(0, Math.min(inputPos, input.length - frameSize));
    if (outputPos > 0) {
      let bestScore = -Infinity;
      const lo = Math.max(0, inputPos - search), hi = Math.min(input.length - frameSize, inputPos + search);
      for (let candidate = lo; candidate <= hi; candidate += 4) {
        let dot = 0, aa = 0, bb = 0;
        for (let j = 0; j < synthesisHop; j++) {
          const a = output[outputPos + j] || 0, b = input[candidate + j] || 0;
          dot += a * b; aa += a * a; bb += b * b;
        }
        const score = dot / Math.sqrt(aa * bb + 1e-10);
        if (score > bestScore) { bestScore = score; best = candidate; }
      }
    }
    for (let j = 0; j < frameSize && outputPos + j < output.length; j++) {
      const w = window[j], index = outputPos + j;
      output[index] += (input[best + j] || 0) * w;
      weight[index] += w;
    }
    inputPos = best + analysisHop;
    outputPos += synthesisHop;
    if (best + frameSize >= input.length) break;
  }
  const result = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) result[i] = weight[i] > 1e-5 ? output[i] / weight[i] : 0;
  return result;
}

function applyFormantEnvelopeShift(samples, sampleRate, shift, frameSize, hop) {
  if (Math.abs(shift - 1) < 1e-4) return samples.slice();
  const n = nextPowerOfTwo(frameSize), half = n / 2;
  const output = new Float32Array(samples.length + n);
  const weights = new Float32Array(samples.length + n);
  const window = new Float32Array(n);
  for (let i = 0; i < n; i++) window[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
  for (let start = -n / 2; start < samples.length; start += hop) {
    const real = new Float64Array(n), imag = new Float64Array(n);
    for (let i = 0; i < n; i++) real[i] = (samples[start + i] || 0) * window[i];
    fft(real, imag);
    const mag = new Float64Array(half + 1), env = new Float64Array(half + 1);
    for (let k = 0; k <= half; k++) mag[k] = Math.hypot(real[k], imag[k]);
    const radius = Math.max(2, Math.floor(900 * n / sampleRate));
    for (let k = 0; k <= half; k++) {
      let sum = 0, count = 0;
      for (let j = Math.max(0, k - radius); j <= Math.min(half, k + radius); j++) { sum += Math.log(mag[j] + 1e-8); count++; }
      env[k] = Math.exp(sum / count);
    }
    for (let k = 0; k <= half; k++) {
      const sourceBin = Math.max(0, Math.min(half, Math.round(k / shift)));
      const oldEnv = env[k], newEnv = env[sourceBin];
      const gain = Math.max(0.35, Math.min(2.8, newEnv / (oldEnv + 1e-8)));
      real[k] *= gain; imag[k] *= gain;
      if (k > 0 && k < half) { real[n - k] = real[k]; imag[n - k] = -imag[k]; }
    }
    fft(real, imag, true);
    for (let i = 0; i < n; i++) {
      const index = start + i;
      if (index >= 0 && index < output.length) {
        output[index] += real[i] * window[i];
        weights[index] += window[i] * window[i];
      }
    }
  }
  const result = new Float32Array(samples.length);
  for (let i = 0; i < result.length; i++) result[i] = weights[i] > 1e-5 ? output[i] / weights[i] : samples[i];
  return result;
}

function smoothPitchContour(samples, sampleRate, opts, frameSize, hop) {
  const points = [];
  for (let start = 0; start + frameSize <= samples.length; start += hop) {
    points.push({ time: (start + frameSize / 2) / sampleRate,
      hz: autocorrelationPitch(samples, start, frameSize, sampleRate, opts.minPitchHz, opts.maxPitchHz) });
  }
  const voiced = points.filter(p => p.hz > 0).map(p => p.hz).sort((a,b)=>a-b);
  const median = voiced.length ? voiced[Math.floor(voiced.length / 2)] : 0;
  for (const p of points) if (!p.hz && median) p.hz = median;
  for (let i = 1; i < points.length - 1; i++) {
    if (points[i].hz && points[i - 1].hz && points[i + 1].hz) points[i].hz = (points[i - 1].hz + 2 * points[i].hz + points[i + 1].hz) / 4;
  }
  return points;
}

function targetFrequencyAt(time, opts, contour, duration) {
  if (Array.isArray(opts.melodyHz) && opts.melodyHz.length) {
    const position = Math.max(0, Math.min(opts.melodyHz.length - 1, time / duration * (opts.melodyHz.length - 1)));
    const i = Math.floor(position), frac = position - i;
    const a = finite(opts.melodyHz[i], 220, 55, 1200, 'melodyHz');
    const b = finite(opts.melodyHz[Math.min(i + 1, opts.melodyHz.length - 1)], a, 55, 1200, 'melodyHz');
    return a + (b - a) * frac;
  }
  if (opts.targetPitchHz > 0) return opts.targetPitchHz;
  const index = Math.min(contour.length - 1, Math.floor(time / duration * contour.length));
  return contour[index] && contour[index].hz ? contour[index].hz : 220;
}

function applyPitchContour(samples, sampleRate, opts, contour, frameSize, hop) {
  const output = new Float32Array(samples.length);
  const window = new Float32Array(frameSize);
  for (let i = 0; i < frameSize; i++) window[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (frameSize - 1));
  const inputDuration = samples.length / sampleRate;
  const sourceMedian = contour.filter(p=>p.hz>0).map(p=>p.hz).sort((a,b)=>a-b);
  const base = sourceMedian.length ? sourceMedian[Math.floor(sourceMedian.length/2)] : 0;
  const semitoneRatio = Math.pow(2, opts.pitchSemitones / 12);
  const sumWindow = new Float32Array(samples.length);
  for (let start = 0; start < samples.length; start += hop) {
    const time = start / sampleRate;
    const target = targetFrequencyAt(time, opts, contour, inputDuration);
    const ratio = base > 0 ? Math.max(0.5, Math.min(2, target / base)) : semitoneRatio;
    const finalRatio = Math.max(0.5, Math.min(2, ratio * semitoneRatio));
    const vibrato = 1 + Math.pow(2, opts.vibratoDepthCents / 1200) * 0.0 +
      (opts.vibratoDepthCents ? (Math.pow(2, Math.sin(2*Math.PI*opts.vibratoRateHz*time)*opts.vibratoDepthCents/1200)-1) : 0);
    const shift = finalRatio * vibrato;
    for (let j = 0; j < frameSize && start + j < samples.length; j++) {
      const source = start + Math.round(j * shift);
      const value = samples[Math.min(samples.length - 1, source)] || 0;
      output[start + j] += value * window[j];
      sumWindow[start + j] += window[j];
    }
  }
  for (let i = 0; i < output.length; i++) output[i] = sumWindow[i] > 1e-4 ? output[i] / sumWindow[i] : samples[i];
  return output;
}

function normalize(samples, gain) {
  let peak = 0;
  for (const x of samples) peak = Math.max(peak, Math.abs(x));
  const scale = peak > 0 ? Math.min(1.8, gain / peak) : 1;
  const out = new Float32Array(samples.length);
  for (let i = 0; i < out.length; i++) {
    const x = samples[i] * scale;
    out[i] = Math.max(-0.999, Math.min(0.999, x));
  }
  return out;
}

function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2), view = new DataView(buffer);
  const write = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0,'RIFF'); view.setUint32(4,36 + samples.length * 2,true); write(8,'WAVE');
  write(12,'fmt '); view.setUint32(16,16,true); view.setUint16(20,1,true);
  view.setUint16(22,1,true); view.setUint32(24,sampleRate,true);
  view.setUint32(28,sampleRate*2,true); view.setUint16(32,2,true); view.setUint16(34,16,true);
  write(36,'data'); view.setUint32(40,samples.length*2,true);
  for (let i = 0; i < samples.length; i++) view.setInt16(44+i*2,Math.round(samples[i]*32767),true);
  return buffer;
}

export function createPcmSpeechToSingingEngine({ nativeBridge, window: win, ...defaults } = {}) {
  if (!nativeBridge || typeof nativeBridge.synthesize !== 'function' || typeof nativeBridge.fetchPcm !== 'function') {
    fail('NATIVE_BRIDGE_REQUIRED','वास्तविक Native PCM Bridge आवश्यक है।');
  }
  const config = { ...DEFAULTS, ...defaults };
  async function sing({ text, voiceName, melodyHz, pitchSemitones, targetPitchHz, timeScale, formantShift, vibratoDepthCents, vibratoRateHz, outputGain, signal } = {}) {
    if (typeof text !== 'string' || !text.length) fail('SOURCE_TEXT_REQUIRED','मूल संस्कृत पाठ खाली नहीं हो सकता।');
    if (text.length > 4000) fail('SOURCE_TEXT_TOO_LONG','मूल पाठ Native TTS सीमा से अधिक है।');
    const opts = {
      ...config,
      melodyHz,
      pitchSemitones: finite(pitchSemitones,config.pitchSemitones,-12,12,'pitchSemitones'),
      targetPitchHz: finite(targetPitchHz,config.targetPitchHz,0,1200,'targetPitchHz'),
      timeScale: finite(timeScale,config.timeScale,0.65,1.6,'timeScale'),
      formantShift: finite(formantShift,config.formantShift,0.75,1.35,'formantShift'),
      vibratoDepthCents: finite(vibratoDepthCents,config.vibratoDepthCents,0,45,'vibratoDepthCents'),
      vibratoRateHz: finite(vibratoRateHz,config.vibratoRateHz,3,8,'vibratoRateHz'),
      outputGain: finite(outputGain,config.outputGain,0.1,0.98,'outputGain')
    };
    if (signal && signal.aborted) fail('ABORTED','Singing प्रक्रिया शुरू होने से पहले रद्द हुई।');
    const nativeResult = await nativeBridge.synthesize({ text, voiceName });
    if (signal && signal.aborted) fail('ABORTED','Native TTS के बाद Singing प्रक्रिया रद्द हुई।');
    const pcm = await nativeBridge.fetchPcm(nativeResult);
    const sampleRate = pcm.metadata.sampleRate;
    let audio = decodePcm(pcm);
    const inputSeconds = audio.length / sampleRate;
    if (inputSeconds <= 0 || inputSeconds > opts.maxInputSeconds) fail('INPUT_DURATION_LIMIT','इनपुट PCM अवधि सीमा से बाहर है।');
    const frameSize = opts.frameSize;
    const hop = opts.analysisHop;
    const contour = smoothPitchContour(audio,sampleRate,opts,frameSize,hop);
    const pitched = resamplePitch(audio,Math.pow(2,opts.pitchSemitones/12));
    const stretched = wsola(pitched,opts.timeScale,frameSize,opts.synthesisHop);
    const shifted = applyFormantEnvelopeShift(stretched,sampleRate,opts.formantShift,frameSize,hop);
    const shiftedContour = smoothPitchContour(shifted,sampleRate,opts,frameSize,hop);
    const melodic = applyPitchContour(shifted,sampleRate,opts,shiftedContour,frameSize,hop);
    const finalAudio = normalize(melodic,opts.outputGain);
    const outputSeconds = finalAudio.length / sampleRate;
    if (outputSeconds > opts.maxOutputSeconds) fail('OUTPUT_DURATION_LIMIT','गायन आउटपुट अवधि सीमा से बाहर है।');
    const wav = encodeWav(finalAudio,sampleRate);
    return Object.freeze({
      container:'wav',
      encoding:'pcm_s16le',
      channels:1,
      sampleRate,
      frames:finalAudio.length,
      durationSeconds:outputSeconds,
      sourceTextPreserved:true,
      accompaniment:false,
      processing:Object.freeze({
        f0AnalysisFrames:contour.length,
        pitchSemitones:opts.pitchSemitones,
        melodyContourApplied:Array.isArray(melodyHz) && melodyHz.length>0,
        timeScale:opts.timeScale,
        formantShift:opts.formantShift,
        vibratoDepthCents:opts.vibratoDepthCents,
        outputPeak:Math.max(...finalAudio.subarray(0,Math.min(100000,finalAudio.length)).map(Math.abs))
      }),
      arrayBuffer:wav,
      samples:finalAudio
    });
  }
  return Object.freeze({ version:ENGINE_VERSION, sing });
}
