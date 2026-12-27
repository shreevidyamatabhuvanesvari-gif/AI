const BRIDGE_OBJECT_NAME = "SwarSadhikaAndroid";
const PROTOCOL_VERSION = 1;
const APP_ORIGIN = "https://appassets.androidplatform.net";
const PCM_PATH_PREFIX = "/native-pcm/";
const PCM_URL_PATTERN = /^\/native-pcm\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.wav$/i;
const DEFAULT_REQUEST_TIMEOUT_MS = 15000;
const SYNTHESIS_TIMEOUT_MS = 120000;
const PCM_FETCH_TIMEOUT_MS = 30000;
const MAX_MESSAGE_CHARS = 128 * 1024;
const MAX_PCM_FILE_BYTES = 32 * 1024 * 1024;
const VALID_PCM_BITS = new Set([8, 16, 24, 32]);

export class NativeAudioBridgeError extends Error {
  constructor(code, message, details = undefined) {
    super(message || code || "Native Audio Bridge error");
    this.name = "NativeAudioBridgeError";
    this.code = code || "NATIVE_BRIDGE_ERROR";
    if (details !== undefined) this.details = details;
  }
}

function fail(code, message, details) {
  return new NativeAudioBridgeError(code, message, details);
}

function requirePositiveInteger(value, fieldName, maximum) {
  if (!Number.isSafeInteger(value) || value <= 0 || value > maximum) {
    throw fail("INVALID_ARGUMENT", `${fieldName} का मान मान्य सीमा में नहीं है।`);
  }
  return value;
}

function createRequestId(win) {
  const cryptoApi = win && win.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") {
    throw fail("SECURE_RANDOM_UNAVAILABLE", "सुरक्षित Request ID बनाने के लिए Web Crypto उपलब्ध नहीं है।");
  }
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function parseMessageData(data) {
  if (typeof data === "string") {
    if (data.length > MAX_MESSAGE_CHARS) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (data && typeof data === "object" && !ArrayBuffer.isView(data)) return data;
  return null;
}

function validateExpectedOrigin(win, document, expectedOrigin) {
  if (typeof expectedOrigin !== "string" || expectedOrigin !== APP_ORIGIN) {
    throw fail("UNTRUSTED_ORIGIN", `Native Bridge केवल ${APP_ORIGIN} पर उपलब्ध है।`);
  }
  if (!win || !win.location || win.location.origin !== expectedOrigin) {
    throw fail("UNTRUSTED_ORIGIN", "वर्तमान WebView Origin स्वीकृत स्थानीय App Origin से मेल नहीं खाता।");
  }
  if (document && document.defaultView && document.defaultView !== win) {
    throw fail("INVALID_WINDOW_CONTEXT", "Document और Window एक ही WebView Context के नहीं हैं।");
  }
}

function validateNativeHost(win, nativeHost) {
  if (!nativeHost || typeof nativeHost.postMessage !== "function" ||
      typeof nativeHost.addEventListener !== "function" ||
      typeof nativeHost.removeEventListener !== "function") {
    throw fail("NATIVE_BRIDGE_UNAVAILABLE", "Android WebMessage Host उपलब्ध नहीं है।");
  }
  if (win.SwarSadhikaAndroid !== nativeHost) {
    throw fail("NATIVE_BRIDGE_MISMATCH", "Native Host वर्तमान Packaged Main Frame से मेल नहीं खाता।");
  }
}

function validatePcmUrl(win, expectedOrigin, candidate) {
  if (typeof candidate !== "string" || candidate.length > 512) {
    throw fail("INVALID_PCM_URL", "Native PCM URL मान्य नहीं है।");
  }
  let parsed;
  try {
    parsed = new win.URL(candidate, expectedOrigin);
  } catch {
    throw fail("INVALID_PCM_URL", "Native PCM URL parse नहीं हो सका।");
  }
  if (parsed.origin !== expectedOrigin || parsed.username || parsed.password ||
      parsed.search || parsed.hash || !PCM_URL_PATTERN.test(parsed.pathname)) {
    throw fail("UNTRUSTED_PCM_URL", "PCM URL स्वीकृत स्थानीय Origin/Path से मेल नहीं खाता।");
  }
  return parsed.href;
}

function validateCapabilities(result) {
  if (!result || typeof result !== "object" ||
      result.name !== BRIDGE_OBJECT_NAME || result.protocolVersion !== PROTOCOL_VERSION ||
      typeof result.nativeTtsReady !== "boolean" ||
      !Number.isInteger(result.offlineVoiceCount) || result.offlineVoiceCount < 0 ||
      !Number.isInteger(result.networkVoiceCount) || result.networkVoiceCount < 0 ||
      typeof result.offlineSynthesis !== "boolean" ||
      typeof result.networkSynthesis !== "boolean" ||
      typeof result.pcmFileOutput !== "boolean" ||
      result.pcmUrlPrefix !== PCM_PATH_PREFIX ||
      result.genderDetection !== false ||
      result.genderSelection !== "user-audition-required" ||
      result.sourceTextMutation !== false ||
      result.networkVoiceSelection !== true) {
    throw fail("CAPABILITY_CONTRACT_MISMATCH", "Kotlin Native Bridge का capability contract अपेक्षित रूप से मेल नहीं खाता।");
  }
  return Object.freeze({ ...result });
}

function validateVoiceCatalog(result) {
  if (!result || !Array.isArray(result.voices)) {
    throw fail("VOICE_CATALOG_INVALID", "Native Voice Catalog का प्रारूप अमान्य है।");
  }
  const seen = new Set();
  const voices = result.voices.map((voice, index) => {
    if (!voice || typeof voice.name !== "string" || !voice.name.trim() ||
        typeof voice.language !== "string" || !voice.language.trim() ||
        typeof voice.networkRequired !== "boolean" || voice.gender !== "unknown" ||
        !Number.isInteger(voice.quality) || !Number.isInteger(voice.latency)) {
      throw fail("VOICE_CATALOG_INVALID", `Voice Catalog का ${index + 1}वाँ record असंगत है।`);
    }
    if (seen.has(voice.name)) {
      throw fail("VOICE_CATALOG_DUPLICATE", "Voice Catalog में Duplicate Voice Name मिला।");
    }
    seen.add(voice.name);
    return Object.freeze({
      name: voice.name,
      language: voice.language,
      quality: voice.quality,
      latency: voice.latency,
      networkRequired: voice.networkRequired,
      gender: "unknown"
    });
  });
  return Object.freeze(voices);
}

function validateSynthesisResult(result, expectedOrigin, win) {
  if (!result || typeof result !== "object" ||
      typeof result.fileId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(result.fileId) ||
      result.container !== "wav" || result.encoding !== "pcm" ||
      result.sourceTextPreserved !== true) {
    throw fail("SYNTHESIS_RESULT_INVALID", "Native TTS का PCM परिणाम अपेक्षित Contract से मेल नहीं खाता।");
  }
  const channels = result.channels;
  const sampleRate = result.sampleRate;
  const bitsPerSample = result.bitsPerSample;
  const dataBytes = result.dataBytes;
  if (!Number.isInteger(channels) || channels < 1 || channels > 2 ||
      !Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000 ||
      !VALID_PCM_BITS.has(bitsPerSample) ||
      !Number.isSafeInteger(dataBytes) || dataBytes <= 0 || dataBytes > MAX_PCM_FILE_BYTES) {
    throw fail("SYNTHESIS_METADATA_INVALID", "Native TTS PCM Metadata सीमा से बाहर है।");
  }
  const pcmUrl = validatePcmUrl(win, expectedOrigin, result.pcmUrl);
  if (!pcmUrl.endsWith(`/${result.fileId}.wav`)) {
    throw fail("SYNTHESIS_FILE_MISMATCH", "PCM URL और File ID एक-दूसरे से मेल नहीं खाते।");
  }
  return Object.freeze({
    fileId: result.fileId,
    pcmUrl,
    container: "wav",
    encoding: "pcm",
    channels,
    sampleRate,
    bitsPerSample,
    dataBytes,
    sourceTextPreserved: true
  });
}

function readFourCC(bytes, offset) {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

function parsePcmWav(arrayBuffer) {
  if (!(arrayBuffer instanceof ArrayBuffer) || arrayBuffer.byteLength < 44 ||
      arrayBuffer.byteLength > MAX_PCM_FILE_BYTES) {
    throw fail("PCM_SIZE_INVALID", "PCM WAV का आकार स्वीकार्य सीमा से बाहर है।");
  }
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  if (readFourCC(bytes, 0) !== "RIFF" || readFourCC(bytes, 8) !== "WAVE") {
    throw fail("PCM_WAV_HEADER_INVALID", "PCM फ़ाइल में RIFF/WAVE Header मान्य नहीं है।");
  }
  const riffSize = view.getUint32(4, true);
  const riffEnd = riffSize + 8;
  if (riffSize < 36 || riffEnd > bytes.byteLength || riffEnd < 44) {
    throw fail("PCM_RIFF_SIZE_INVALID", "RIFF की घोषित लंबाई वास्तविक फ़ाइल से मेल नहीं खाती।");
  }

  let format = null;
  let data = null;
  let offset = 12;
  while (offset + 8 <= riffEnd) {
    const chunkId = readFourCC(bytes, offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkSize;
    const paddedEnd = chunkEnd + (chunkSize & 1);
    if (chunkEnd > riffEnd || paddedEnd > riffEnd) {
      throw fail("PCM_CHUNK_BOUNDS_INVALID", `WAV ${chunkId} Chunk घोषित सीमा से बाहर है।`);
    }
    if (chunkId === "fmt ") {
      if (format !== null || chunkSize < 16) {
        throw fail("PCM_FORMAT_CHUNK_INVALID", "WAV Format Chunk अनुपस्थित, Duplicate या अधूरा है।");
      }
      format = {
        encoding: view.getUint16(chunkStart, true),
        channels: view.getUint16(chunkStart + 2, true),
        sampleRate: view.getUint32(chunkStart + 4, true),
        byteRate: view.getUint32(chunkStart + 8, true),
        blockAlign: view.getUint16(chunkStart + 12, true),
        bitsPerSample: view.getUint16(chunkStart + 14, true)
      };
    } else if (chunkId === "data") {
      if (data !== null) throw fail("PCM_DATA_CHUNK_DUPLICATE", "WAV में एक से अधिक Data Chunk मिले।");
      data = { offset: chunkStart, byteLength: chunkSize };
    }
    offset = paddedEnd;
  }
  if (offset !== riffEnd || !format || !data) {
    throw fail("PCM_WAV_CHUNKS_INVALID", "WAV के Format/Data Chunks पूर्ण नहीं हैं।");
  }

  const { encoding, channels, sampleRate, byteRate, blockAlign, bitsPerSample } = format;
  const bytesPerSample = bitsPerSample / 8;
  const expectedBlockAlign = channels * bytesPerSample;
  const expectedByteRate = sampleRate * expectedBlockAlign;
  if (encoding !== 1 || channels < 1 || channels > 2 ||
      sampleRate < 8000 || sampleRate > 192000 || !VALID_PCM_BITS.has(bitsPerSample) ||
      !Number.isSafeInteger(expectedByteRate) || blockAlign !== expectedBlockAlign ||
      byteRate !== expectedByteRate || data.byteLength <= 0 ||
      data.byteLength % expectedBlockAlign !== 0) {
    throw fail("PCM_FORMAT_UNSUPPORTED", "WAV PCM Format/ByteRate/BlockAlign मान्य सीमाओं से मेल नहीं खाते।");
  }
  return Object.freeze({
    encoding: "pcm",
    pcmFormatCode: encoding,
    channels,
    sampleRate,
    byteRate,
    blockAlign,
    bitsPerSample,
    dataOffset: data.offset,
    dataBytes: data.byteLength,
    frames: data.byteLength / blockAlign,
    riffBytes: riffEnd,
    trailingBytes: bytes.byteLength - riffEnd
  });
}

async function readResponseBounded(response, maximumBytes) {
  const contentLength = response.headers && response.headers.get("Content-Length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maximumBytes) {
    throw fail("PCM_TOO_LARGE", "Native PCM Response घोषित अधिकतम आकार से बड़ा है।");
  }
  if (response.body && typeof response.body.getReader === "function") {
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!(value instanceof Uint8Array)) throw fail("PCM_STREAM_INVALID", "PCM Stream ने Bytes की जगह असंगत Data दिया।");
        total += value.byteLength;
        if (total > maximumBytes) {
          try { await reader.cancel(); } catch {}
          throw fail("PCM_TOO_LARGE", "Native PCM Response अधिकतम आकार से बड़ा है।");
        }
        chunks.push(value);
      }
    } finally {
      try { reader.releaseLock(); } catch {}
    }
    const combined = new Uint8Array(total);
    let cursor = 0;
    for (const chunk of chunks) {
      combined.set(chunk, cursor);
      cursor += chunk.byteLength;
    }
    return combined.buffer;
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > maximumBytes) throw fail("PCM_TOO_LARGE", "Native PCM Response अधिकतम आकार से बड़ा है।");
  return buffer;
}

/**
 * Mounts the AndroidX WebMessage bridge supplied by NativeAudioBridge.kt.
 * All native commands use the exact Kotlin JSON contract and local-only PCM URL.
 */
export function mountNativeAudioBridge({
  window: win,
  document,
  nativeHost,
  expectedOrigin,
  requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  synthesisTimeoutMs = SYNTHESIS_TIMEOUT_MS,
  pcmFetchTimeoutMs = PCM_FETCH_TIMEOUT_MS,
  maximumPcmBytes = MAX_PCM_FILE_BYTES,
  fetchImpl
} = {}) {
  validateExpectedOrigin(win, document, expectedOrigin);
  validateNativeHost(win, nativeHost);
  requirePositiveInteger(requestTimeoutMs, "requestTimeoutMs", 120000);
  requirePositiveInteger(synthesisTimeoutMs, "synthesisTimeoutMs", 600000);
  requirePositiveInteger(pcmFetchTimeoutMs, "pcmFetchTimeoutMs", 120000);
  requirePositiveInteger(maximumPcmBytes, "maximumPcmBytes", MAX_PCM_FILE_BYTES);
  const fetchFunction = fetchImpl || (typeof win.fetch === "function" ? win.fetch.bind(win) : null);
  if (!fetchFunction) throw fail("FETCH_UNAVAILABLE", "स्थानीय PCM Fetch के लिए Fetch API उपलब्ध नहीं है।");

  const pending = new Map();
  const activePcmFetches = new Set();
  const callerCancelledPcmFetches = new WeakSet();
  let closed = false;
  let activeSynthesisId = null;

  function settlePending(requestId, response) {
    const entry = pending.get(requestId);
    if (!entry) return;
    pending.delete(requestId);
    win.clearTimeout(entry.timer);
    if (response.ok === true && response.result && typeof response.result === "object") {
      entry.resolve(response.result);
      return;
    }
    const error = response.error && typeof response.error === "object" ? response.error : {};
    entry.reject(fail(
      typeof error.code === "string" ? error.code : "NATIVE_RESPONSE_ERROR",
      typeof error.message === "string" ? error.message : "Native Bridge ने अमान्य Error Response दिया।",
      { command: entry.command }
    ));
  }

  function onNativeMessage(event) {
    if (closed) return;
    if (event && typeof event.origin === "string" && event.origin && event.origin !== expectedOrigin) return;
    const response = parseMessageData(event && event.data);
    if (!response || typeof response.id !== "string" || response.id.length > 96) return;
    settlePending(response.id, response);
  }

  nativeHost.addEventListener("message", onNativeMessage);

  function sendRequest(command, payload, timeoutMs = requestTimeoutMs) {
    if (closed) return Promise.reject(fail("BRIDGE_CLOSED", "Native Audio Bridge बंद हो चुका है।"));
    const requestId = createRequestId(win);
    const request = { id: requestId, command };
    if (payload !== undefined) request.payload = payload;
    let encoded;
    try {
      encoded = JSON.stringify(request);
    } catch {
      return Promise.reject(fail("REQUEST_SERIALIZATION_FAILED", "Native Bridge Request JSON नहीं बनाया जा सका।"));
    }
    if (encoded.length > MAX_MESSAGE_CHARS) {
      return Promise.reject(fail("MESSAGE_TOO_LARGE", "Native Bridge Request अनुमत आकार से बड़ा है।"));
    }
    return new Promise((resolve, reject) => {
      const timer = win.setTimeout(() => {
        pending.delete(requestId);
        if (command === "tts.synthesize") sendCancellationWithoutWaiting();
        reject(fail("REQUEST_TIMEOUT", `Native Bridge ${command} Request समय-सीमा के भीतर पूरा नहीं हुआ।`, { command, timeoutMs }));
      }, timeoutMs);
      pending.set(requestId, { resolve, reject, timer, command });
      try {
        nativeHost.postMessage(encoded);
      } catch (error) {
        pending.delete(requestId);
        win.clearTimeout(timer);
        reject(fail("POST_MESSAGE_FAILED", "Native WebMessage Request भेजा नहीं जा सका।", { command, cause: String(error) }));
      }
    });
  }

  function sendCancellationWithoutWaiting() {
    if (closed) return;
    try {
      const id = createRequestId(win);
      nativeHost.postMessage(JSON.stringify({ id, command: "tts.cancel" }));
    } catch {
      // The active request has already timed out; best-effort native cancellation must not mask it.
    }
  }

  async function getCapabilities() {
    const result = await sendRequest("bridge.capabilities");
    return validateCapabilities(result);
  }

  async function listVoices() {
    const result = await sendRequest("tts.listVoices");
    return validateVoiceCatalog(result);
  }

  async function synthesize(payload, options = {}) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw fail("INVALID_ARGUMENT", "Synthesize के लिए { text, voiceName } Object आवश्यक है।");
    }
    const { text, voiceName } = payload;
    if (typeof text !== "string" || text.trim().length === 0) {
      throw fail("EMPTY_TEXT", "Synthesize के लिए मूल संस्कृत पाठ आवश्यक है।");
    }
    if (text.length > 4000) throw fail("TEXT_TOO_LONG", "पाठ Android TTS की अधिकतम अनुमत सीमा से बड़ा है।");
    if (typeof voiceName !== "string" || !voiceName.trim()) {
      throw fail("VOICE_SELECTION_REQUIRED", "पहले सुनकर चुनी गई Android TTS Voice का नाम आवश्यक है।");
    }
    const requestedSynthesisOptions = options.synthesisOptions === undefined
      ? { networkRequired: false }
      : options.synthesisOptions;
    if (!requestedSynthesisOptions || typeof requestedSynthesisOptions !== "object" || Array.isArray(requestedSynthesisOptions) ||
        (requestedSynthesisOptions.networkRequired !== undefined && typeof requestedSynthesisOptions.networkRequired !== "boolean")) {
      throw fail("VOICE_MODE_INVALID", "Voice का Local/Network mode boolean होना चाहिए।");
    }
    const synthesisOptions = Object.freeze({ networkRequired: requestedSynthesisOptions.networkRequired === true });
    const catalog = await listVoices();
    const selectedVoice = catalog.find(voice => voice.name === voiceName);
    if (!selectedVoice || selectedVoice.networkRequired !== synthesisOptions.networkRequired) {
      throw fail("VOICE_MODE_MISMATCH", "चुनी हुई Voice के Local/Network मोड से अनुरोध मेल नहीं खाता।");
    }
    if (activeSynthesisId !== null) throw fail("SYNTHESIS_BUSY", "एक स्थानीय TTS Synthesis पहले से चल रहा है।");
    const timeoutMs = options.timeoutMs === undefined ? synthesisTimeoutMs :
      requirePositiveInteger(options.timeoutMs, "synthesis timeout", 600000);
    const requestPromise = sendRequest("tts.synthesize", { text, voiceName, synthesisOptions }, timeoutMs);
    const current = [...pending.entries()].find(([, entry]) => entry.command === "tts.synthesize");
    activeSynthesisId = current ? current[0] : "pending";
    try {
      const result = await requestPromise;
      return validateSynthesisResult(result, expectedOrigin, win);
    } finally {
      activeSynthesisId = null;
    }
  }

  async function cancel() {
    if (closed) throw fail("BRIDGE_CLOSED", "Native Audio Bridge बंद हो चुका है।");
    // Stop cancels Android TTS and PCM fetch/body reads for the active operation.
    for (const fetchController of activePcmFetches) {
      callerCancelledPcmFetches.add(fetchController);
      try { fetchController.abort(); } catch (_) {}
    }
    return sendRequest("tts.cancel");
  }

  async function fetchPcm(source, options = {}) {
    if (closed) throw fail("BRIDGE_CLOSED", "Native Audio Bridge बंद हो चुका है।");
    const candidate = typeof source === "string" ? source : source && source.pcmUrl;
    const url = validatePcmUrl(win, expectedOrigin, candidate);
    const timeoutMs = options.timeoutMs === undefined ? pcmFetchTimeoutMs :
      requirePositiveInteger(options.timeoutMs, "PCM fetch timeout", 120000);
    const maxBytes = options.maximumBytes === undefined ? maximumPcmBytes :
      requirePositiveInteger(options.maximumBytes, "maximumBytes", maximumPcmBytes);
    const AbortControllerCtor = win.AbortController || (typeof AbortController === "function" ? AbortController : null);
    if (!AbortControllerCtor) throw fail("ABORT_CONTROLLER_UNAVAILABLE", "Bounded PCM Fetch के लिए AbortController उपलब्ध नहीं है।");
    const controller = new AbortControllerCtor();
    let timedOut = false;
    const timer = win.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    activePcmFetches.add(controller);
    let response;
    let arrayBuffer;
    let contentType;
    try {
      if (closed) throw fail("BRIDGE_CLOSED", "Native Audio Bridge बंद होने के कारण PCM Fetch रद्द हुआ।");
      response = await fetchFunction(url, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        redirect: "error",
        mode: "same-origin",
        signal: controller.signal
      });
      if (!response || response.status !== 200 || response.ok !== true) {
        throw fail("PCM_HTTP_ERROR", `स्थानीय PCM Resource ने HTTP ${response ? response.status : "unknown"} लौटाया।`);
      }
      contentType = response.headers && response.headers.get("Content-Type");
      if (typeof contentType !== "string" || !/^audio\/wav(?:\s*;|$)/i.test(contentType)) {
        throw fail("PCM_CONTENT_TYPE_INVALID", "स्थानीय Resource का Content-Type audio/wav नहीं है।");
      }
      if (response.url) {
        let responseUrl;
        try { responseUrl = new win.URL(response.url); } catch {
          throw fail("PCM_RESPONSE_URL_INVALID", "PCM Response URL मान्य नहीं है।");
        }
        if (responseUrl.origin !== expectedOrigin || responseUrl.href !== url) {
          throw fail("PCM_RESPONSE_URL_MISMATCH", "PCM Response अपेक्षित स्थानीय Resource URL से मेल नहीं खाता।");
        }
      }
      arrayBuffer = await readResponseBounded(response, maxBytes);
    } catch (error) {
      if (closed) throw fail("BRIDGE_CLOSED", "Native Audio Bridge बंद होने के कारण PCM Fetch रद्द हुआ।", { cause: String(error) });
      if (callerCancelledPcmFetches.has(controller)) {
        throw fail("PCM_FETCH_ABORTED", "Stop के कारण सक्रिय PCM Fetch रद्द हुआ।", { cause: String(error) });
      }
      if (error instanceof NativeAudioBridgeError) throw error;
      throw fail(timedOut ? "PCM_FETCH_TIMEOUT" : "PCM_FETCH_FAILED",
        timedOut ? "स्थानीय PCM Fetch समय-सीमा के भीतर पूरा नहीं हुआ।" : "स्थानीय PCM Resource प्राप्त नहीं हुआ।",
        { cause: String(error) });
    } finally {
      activePcmFetches.delete(controller);
      win.clearTimeout(timer);
    }
    if (closed) throw fail("BRIDGE_CLOSED", "Native Audio Bridge बंद होने के कारण PCM परिणाम अस्वीकार हुआ।");
    const metadata = parsePcmWav(arrayBuffer);
    if (source && typeof source === "object") {
      if ((source.channels !== undefined && source.channels !== metadata.channels) ||
          (source.sampleRate !== undefined && source.sampleRate !== metadata.sampleRate) ||
          (source.bitsPerSample !== undefined && source.bitsPerSample !== metadata.bitsPerSample) ||
          (source.dataBytes !== undefined && source.dataBytes !== metadata.dataBytes)) {
        throw fail("PCM_METADATA_MISMATCH", "प्राप्त WAV Metadata, Native TTS Synthesis Metadata से मेल नहीं खाता।");
      }
    }
    const bytes = new Uint8Array(arrayBuffer);
    return Object.freeze({
      url,
      contentType,
      byteLength: bytes.byteLength,
      metadata,
      arrayBuffer,
      bytes,
      pcmBytes: bytes.subarray(metadata.dataOffset, metadata.dataOffset + metadata.dataBytes)
    });
  }

  function closeNativeBridge() {
    if (closed) return false;
    if (activeSynthesisId !== null) sendCancellationWithoutWaiting();
    closed = true;
    nativeHost.removeEventListener("message", onNativeMessage);
    for (const fetchController of activePcmFetches) {
      try { fetchController.abort(); } catch (_) {}
    }
    activePcmFetches.clear();
    for (const [requestId, entry] of pending) {
      pending.delete(requestId);
      win.clearTimeout(entry.timer);
      entry.reject(fail("BRIDGE_CLOSED", "Native Audio Bridge बंद होने के कारण Request रद्द हुआ।", { command: entry.command }));
    }
    return true;
  }

  let controller;
  async function createSingingEngine(options = {}) {
    if (closed) throw fail("BRIDGE_CLOSED", "Native Audio Bridge बंद हो चुका है।");
    const module = await import("./pcm-speech-to-singing-engine.js");
    if (!module || typeof module.createPcmSpeechToSingingEngine !== "function") {
      throw fail("SINGING_ENGINE_UNAVAILABLE", "PCM Speech-to-Singing DSP Engine export उपलब्ध नहीं है।");
    }
    return module.createPcmSpeechToSingingEngine({
      nativeBridge: controller,
      window: win,
      ...options
    });
  }

  let adapterApi = null;
  let adapterReady = Promise.resolve(null);
  function close() {
    if (adapterApi) {
      try { Promise.resolve(adapterApi.close()).catch(() => {}); } catch (_) {}
      adapterApi = null;
    }
    return closeNativeBridge();
  }
  controller = Object.freeze({
    getCapabilities,
    listVoices,
    synthesize,
    cancel,
    fetchPcm,
    createSingingEngine,
    close,
    get adapterReady() { return adapterReady; }
  });
  // Adapter bootstrap is kept inside the existing native bridge entry path.
  adapterReady = import("./native-speech-to-singing-adapter.js")
    .then(module => {
      if (!module || typeof module.mountNativeSpeechToSingingAdapter !== "function") {
        throw fail("SINGING_ADAPTER_UNAVAILABLE", "Native Speech-to-Singing Adapter export उपलब्ध नहीं है।");
      }
      return module.mountNativeSpeechToSingingAdapter({ window: win, document, nativeBridge: controller });
    })
    .then(api => {
      if (closed) {
        if (api && typeof api.close === "function") {
          try { Promise.resolve(api.close()).catch(() => {}); } catch (_) {}
        }
        return null;
      }
      adapterApi = api;
      win.SwarSadhikaSpeechToSinging = api;
      win.SwarSadhikaNativeAudioBridgeState = "singing-ready";
      return api;
    })
    .catch(error => {
      if (closed) return null;
      win.SwarSadhikaNativeAudioBridgeState = "bridge-ready-adapter-unavailable";
      if (win.console && typeof win.console.warn === "function") {
        win.console.warn("[Swar-Sadhika] Speech-to-Singing Adapter mount विफल।", error);
      }
      return null;
    });
  return controller;
}
