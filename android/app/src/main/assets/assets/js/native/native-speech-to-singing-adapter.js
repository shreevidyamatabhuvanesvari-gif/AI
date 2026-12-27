/**
 * Android Native TTS -> PCM -> chant-melody DSP -> local WebAudio playback.
 * The immutable Sanskrit source is passed as one exact string to Native TTS.
 */
const LANGUAGE_PATTERN = /^(hi|sa)(?:[-_]|$)/i;
const VOICE_AUDITION_TEXT = "ॐ नमः शिवाय";
const DEFAULT_SWAR_TEMPO_BPM = 90;
const DEFAULT_SWAR_TONIC_HZ = 196;

function requireElement(doc, id) {
  const element = doc.getElementById(id);
  if (!element) throw new Error("Speech-to-Singing UI element missing: " + id);
  return element;
}

function setStatus(element, message, warning = false) {
  element.textContent = String(message || "");
  element.className = "status" + (warning ? " warn" : "");
}

function validateVoice(voice) {
  return Boolean(voice &&
    typeof voice.name === "string" && voice.name.trim() &&
    typeof voice.language === "string" && LANGUAGE_PATTERN.test(voice.language) &&
    voice.networkRequired === false);
}

function createDefaultSwarScore(sourceDurationSeconds) {
  if (!Number.isFinite(sourceDurationSeconds) || sourceDurationSeconds <= 0) {
    throw new Error("मूल PCM की अवधि से Swar Score तैयार नहीं हो सका।");
  }
  // The score targets a gently extended rendition while remaining within the DSP duration contract.
  const targetDurationSeconds = Math.max(sourceDurationSeconds * 1.12, 0.5);
  const durationScale = targetDurationSeconds / sourceDurationSeconds;
  if (durationScale < 0.5 || durationScale > 2.5) {
    throw new Error("मूल PCM की अवधि सुरक्षित Swar Score सीमा के बाहर है।");
  }
  const totalBeats = targetDurationSeconds * DEFAULT_SWAR_TEMPO_BPM / 60;
  const noteCount = Math.max(3, Math.ceil(totalBeats / 8));
  if (noteCount > 512) throw new Error("मूल PCM के लिए आवश्यक Swar Score बहुत लंबा है।");
  const beatsPerNote = totalBeats / noteCount;
  if (!Number.isFinite(beatsPerNote) || beatsPerNote < 0.25 || beatsPerNote > 8) {
    throw new Error("Swar Score की स्वर-अवधि DSP सीमा से बाहर है।");
  }
  const motif = ["sa", "pa", "sa"];
  return Object.freeze({
    tempoBpm: DEFAULT_SWAR_TEMPO_BPM,
    tonicHz: DEFAULT_SWAR_TONIC_HZ,
    transitionSeconds: 0.08,
    notes: Object.freeze(Array.from({ length: noteCount }, (_, index) => Object.freeze({
      swara: motif[index % motif.length],
      octave: 0,
      beats: beatsPerNote
    })))
  });
}

function getPcmDurationSeconds(fetched) {
  const metadata = fetched && fetched.metadata;
  if (!metadata || !Number.isInteger(metadata.channels) || metadata.channels < 1 ||
      !Number.isInteger(metadata.sampleRate) || metadata.sampleRate <= 0 ||
      !Number.isInteger(metadata.bitsPerSample) || metadata.bitsPerSample <= 0 ||
      !Number.isSafeInteger(metadata.dataBytes) || metadata.dataBytes <= 0) {
    throw new Error("Native PCM Metadata से अवधि निकालना संभव नहीं है।");
  }
  const bytesPerSecond = metadata.sampleRate * metadata.channels * (metadata.bitsPerSample / 8);
  const durationSeconds = metadata.dataBytes / bytesPerSecond;
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new Error("Native PCM की अवधि अमान्य है।");
  }
  return durationSeconds;
}

function createWebAudioPlayback(win) {
  const AudioContextCtor = win.AudioContext || win.webkitAudioContext;
  if (typeof AudioContextCtor !== "function") {
    throw new Error("Android WebView में WebAudio AudioContext उपलब्ध नहीं है।");
  }
  const context = new AudioContextCtor();
  let buffer = null;
  let source = null;
  let state = "empty";
  let offset = 0;
  let startedAt = 0;
  let generation = 0;
  let closed = false;

  function ensureOpen() {
    if (closed) throw new Error("WebAudio Playback बंद हो चुका है।");
  }
  async function unlock() {
    ensureOpen();
    // Must be called synchronously from the user's Start button gesture.
    const pending = context.state === "suspended" ? context.resume() : Promise.resolve();
    await pending;
    if (context.state !== "running") throw new Error("WebAudio Context सक्रिय नहीं हो सका।");
    return true;
  }
  async function load(result) {
    ensureOpen();
    if (!result || !(result.wav instanceof ArrayBuffer)) {
      throw new Error("Playback के लिए Processed WAV आवश्यक है।");
    }
    const decoded = await context.decodeAudioData(result.wav.slice(0));
    if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) {
      throw new Error("Processed WAV का WebAudio decode अमान्य है।");
    }
    buffer = decoded;
    offset = 0;
    state = "loaded";
    return Object.freeze({ durationSeconds: decoded.duration, sampleRate: decoded.sampleRate, channels: decoded.numberOfChannels });
  }
  function detachSource(stopNode) {
    const node = source;
    source = null;
    if (node) {
      node.onended = null;
      try { if (stopNode) node.stop(); } catch (_) {}
      try { node.disconnect(); } catch (_) {}
    }
  }
  async function play() {
    ensureOpen();
    if (!buffer) throw new Error("पहले Processed WAV load करें।");
    await unlock();
    if (offset >= buffer.duration) offset = 0;
    const token = ++generation;
    detachSource(true);
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(context.destination);
    source = node;
    startedAt = context.currentTime;
    state = "playing";
    node.onended = () => {
      if (!closed && token === generation && state === "playing") {
        offset = buffer ? buffer.duration : 0;
        state = "ended";
        source = null;
        try { node.disconnect(); } catch (_) {}
      }
    };
    node.start(0, Math.max(0, Math.min(offset, buffer.duration)));
    return true;
  }
  function pause() {
    ensureOpen();
    if (state !== "playing" || !source) return false;
    offset = Math.min(buffer.duration, offset + Math.max(0, context.currentTime - startedAt));
    state = "paused";
    generation += 1;
    detachSource(true);
    return true;
  }
  async function resume() {
    ensureOpen();
    if (state !== "paused") return false;
    return play();
  }
  function stop() {
    ensureOpen();
    if (!buffer) return false;
    state = "stopped";
    offset = 0;
    generation += 1;
    detachSource(true);
    return true;
  }
  async function close() {
    if (closed) return;
    state = "closed";
    generation += 1;
    detachSource(true);
    buffer = null;
    closed = true;
    if (context.state !== "closed") await context.close();
  }
  return Object.freeze({
    unlock, load, play, pause, resume, stop, close,
    get state() { return state; },
    get duration() { return buffer ? buffer.duration : 0; },
    get currentTime() {
      return state === "playing"
        ? Math.min(buffer.duration, offset + Math.max(0, context.currentTime - startedAt))
        : offset;
    }
  });
}

export async function mountNativeSpeechToSingingAdapter({
  window: win = globalThis,
  document: doc = win.document,
  nativeBridge = win.SwarSadhikaNativeAudioBridge,
  dspOptions = {}
} = {}) {
  if (!doc || !win) throw new TypeError("Browser window/document required.");
  if (!nativeBridge || typeof nativeBridge.createSingingEngine !== "function" ||
      typeof nativeBridge.listVoices !== "function" ||
      typeof nativeBridge.getCapabilities !== "function" ||
      typeof nativeBridge.synthesize !== "function" ||
      typeof nativeBridge.fetchPcm !== "function" ||
      typeof nativeBridge.cancel !== "function") {
    throw new Error("Verified Android Native Audio Bridge unavailable.");
  }
  if (!dspOptions || typeof dspOptions !== "object" || Array.isArray(dspOptions)) {
    throw new TypeError("DSP Options Object आवश्यक है।");
  }

  const ui = {
    input: requireElement(doc, "tts-text"),
    voice: requireElement(doc, "voice-select"),
    speak: requireElement(doc, "speak-button"),
    pause: requireElement(doc, "pause-button"),
    resume: requireElement(doc, "resume-button"),
    stop: requireElement(doc, "stop-button"),
    status: requireElement(doc, "tts-status"),
    line: doc.getElementById("display-line"),
    counter: doc.getElementById("display-counter")
  };

  const capabilities = await nativeBridge.getCapabilities();
  if (!capabilities || capabilities.nativeTtsReady !== true ||
      capabilities.offlineSynthesis !== true ||
      capabilities.pcmFileOutput !== true) {
    throw new Error("Android offline TTS/PCM capabilities are not ready.");
  }

  const singing = await nativeBridge.createSingingEngine();
  const playback = createWebAudioPlayback(win);
  let closed = false;
  let generation = 0;
  let active = false;
  let paused = false;
  let selectedVoiceName = "";
  let lastResult = null;
  let activeTask = null;
  let activeOperationController = null;
  let auditioning = false;
  const listeners = [];

  function selectedVoice(voices) {
    return voices.find(voice => voice.name === selectedVoiceName) || null;
  }
  let voices = [];
  function updateButtons() {
    ui.speak.disabled = closed || active || !selectedVoice(voices);
    ui.voice.disabled = closed || active;
    ui.pause.disabled = closed || !active || paused;
    ui.resume.disabled = closed || !active || !paused;
    ui.stop.disabled = closed || !active;
  }
  function dispatchState() {
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-statechange", {
      detail: { speaking: active, paused }
    }));
  }
  function listen(element, type, handler) {
    element.addEventListener(type, handler, true);
    listeners.push(() => element.removeEventListener(type, handler, true));
  }
  function wait(ms) {
    return new Promise(resolve => win.setTimeout(resolve, ms));
  }
  async function refreshVoices() {
    if (closed) return [];
    const catalog = await nativeBridge.listVoices();
    voices = (Array.isArray(catalog) ? catalog : catalog && catalog.voices || [])
      .filter(validateVoice);
    const previous = selectedVoiceName;
    ui.voice.replaceChildren();
    const placeholder = doc.createElement("option");
    placeholder.value = "";
    placeholder.textContent = voices.length
      ? "स्थानीय Hindi/Sanskrit Voice चुनें — नमूना स्वतः बजेगा"
      : "Hindi/Sanskrit Offline Voice उपलब्ध नहीं";
    ui.voice.appendChild(placeholder);
    for (const voice of voices) {
      const option = doc.createElement("option");
      option.value = voice.name;
      option.textContent = voice.name + " · " + voice.language + " · " +
        (voice.networkRequired ? "🌐 Online · Internet आवश्यक" : "स्थानीय · Offline") +
        " · श्रवण-जाँच आवश्यक";
      ui.voice.appendChild(option);
    }
    // Never auto-select a voice or infer gender from Android's unknown metadata.
    selectedVoiceName = voices.some(voice => voice.name === previous) ? previous : "";
    ui.voice.value = selectedVoiceName;
    updateButtons();
    if (!voices.length) {
      setStatus(ui.status, "Android TTS में Hindi/Sanskrit Offline Voice उपलब्ध नहीं मिली। संबंधित Voice Data को डिवाइस पर डाउनलोड करके सक्रिय करें।", true);
    } else if (!selectedVoiceName) {
      setStatus(ui.status, "स्थानीय Hindi/Sanskrit Voices मिलीं। Voice चुनते ही ॐ नमः शिवाय का नमूना बजेगा; स्त्री-स्वर का निर्णय सुनकर करें।");
    }
    return voices.slice();
  }

  await refreshVoices();
  function currentVoice() {
    return selectedVoice(voices);
  }
  function failState(error, token) {
    if (token !== generation || closed) return;
    active = false;
    paused = false;
    auditioning = false;
    dispatchState();
    updateButtons();
    const message = "गायन त्रुटि: " + (error && error.message || error);
    setStatus(ui.status, message, true);
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
      detail: { message }
    }));
  }
  async function stopInternal() {
    const wasActive = active;
    generation += 1;
    active = false;
    paused = false;
    auditioning = false;
    if (activeOperationController) {
      try { activeOperationController.abort(); } catch (_) {}
    }
    try { await singing.cancel(); } catch (_) {}
    try { playback.stop(); } catch (_) {}
    dispatchState();
    updateButtons();
    return wasActive;
  }
  async function playUntilEnded(token) {
    while (!closed && active && token === generation) {
      if (paused) {
        await wait(120);
        continue;
      }
      if (playback.state === "ended") return;
      if (playback.state === "stopped") return;
      await wait(100);
    }
  }
  function isCurrentOperation(token, controller) {
    return !closed && active && token === generation && !controller.signal.aborted;
  }

  async function runSourceText(sourceText, token, voice, isAudition = false) {
    if (closed || !active || token !== generation) return;
    const AbortControllerCtor = win.AbortController ||
      (typeof AbortController === "function" ? AbortController : null);
    if (typeof AbortControllerCtor !== "function") {
      throw new Error("इस Android WebView में AbortController उपलब्ध नहीं है।");
    }
    const operationController = new AbortControllerCtor();
    activeOperationController = operationController;
    const signal = operationController.signal;
    try {
      if (ui.line) ui.line.textContent = sourceText;
      if (ui.counter) ui.counter.textContent = isAudition
        ? "आवाज़ का नमूना · मूल पाठ अपरिवर्तित"
        : "मूल पाठ · एकसाथ संरक्षित";
      setStatus(ui.status, isAudition
        ? "चुनी हुई स्थानीय Voice का नमूना तैयार हो रहा है…"
        : "Android Local TTS से मूल संस्कृत पाठ का PCM तैयार हो रहा है।");

      // The exact source string is sent once. No trim, normalization, splitting or rewriting occurs.
      const synthesis = await nativeBridge.synthesize({
        text: sourceText,
        voiceName: voice.name
      }, {
        synthesisOptions: { networkRequired: false }
      });
      if (!isCurrentOperation(token, operationController)) return;
      if (!synthesis || synthesis.sourceTextPreserved !== true) {
        throw new Error("Native TTS ने मूल पाठ की अक्षरशः सुरक्षा की पुष्टि नहीं की।");
      }

      const fetched = await nativeBridge.fetchPcm(synthesis);
      if (!isCurrentOperation(token, operationController)) return;
      const sourceDurationSeconds = getPcmDurationSeconds(fetched);
      const swarScore = dspOptions.swarScore ??
        (dspOptions.pitchContour == null
          ? createDefaultSwarScore(sourceDurationSeconds)
          : null);
      const processingOptions = {
        durationScale: 1.12,
        pitchSemitones: 0,
        formantAmount: 0.04,
        outputCeiling: 0.96,
        ...dspOptions,
        ...(swarScore ? { swarScore } : {}),
        signal
      };
      const processed = await singing.processFetchedPcm(fetched, processingOptions);
      if (!isCurrentOperation(token, operationController)) return;
      if (!processed || !(processed.wav instanceof ArrayBuffer)) {
        throw new Error("Speech-to-Singing DSP ने मान्य WAV आउटपुट नहीं दिया।");
      }
      const sourceResult = Object.freeze({
        ...processed,
        originalText: sourceText,
        sourceTextPreserved: true,
        sourceMetadata: fetched.metadata || null,
        engineVersion: singing.version || null
      });
      lastResult = sourceResult;
      await playback.load(sourceResult);
      if (!isCurrentOperation(token, operationController)) return;
      while (paused && active && token === generation && !signal.aborted) await wait(120);
      if (!isCurrentOperation(token, operationController)) return;
      await playback.play();
      await playUntilEnded(token);
    } finally {
      if (activeOperationController === operationController) activeOperationController = null;
    }
  }

  function startWithText(sourceText, voice, isAudition = false) {
    if (closed || active) return Promise.resolve(false);
    if (typeof sourceText !== "string" || !sourceText.trim()) {
      setStatus(ui.status, isAudition ? "आवाज़ नमूना खाली है।" : "पहले मंत्र / श्लोक लिखें।", true);
      return Promise.resolve(false);
    }
    if (sourceText.length > 4000) {
      setStatus(ui.status, "पाठ Android TTS की 4000-character सीमा से बड़ा है।", true);
      return Promise.resolve(false);
    }
    if (!validateVoice(voice)) {
      setStatus(ui.status, "केवल स्थानीय Hindi/Sanskrit Voice चुनी जा सकती है।", true);
      return Promise.resolve(false);
    }
    // AudioContext.resume() is invoked synchronously within the real user gesture.
    const unlockPromise = playback.unlock();
    generation += 1;
    const token = generation;
    active = true;
    paused = false;
    auditioning = isAudition;
    dispatchState();
    updateButtons();
    activeTask = (async () => {
      try {
        await unlockPromise;
        await runSourceText(sourceText, token, voice, isAudition);
        if (!closed && active && token === generation) {
          active = false;
          paused = false;
          auditioning = false;
          dispatchState();
          updateButtons();
          const scoreReport = lastResult && lastResult.processing && lastResult.processing.swarScore;
          const resultMessage = isAudition
            ? "Voice नमूना पूरा हुआ। आवाज़ सुनकर तय करें कि यह आपकी अपेक्षित स्त्री-स्वर गुणवत्ता से मेल खाती है या नहीं।"
            : "स्थानीय TTS और Swar Score Playback पूरा हुआ।";
          setStatus(ui.status, isAudition
            ? resultMessage
            : resultMessage + (scoreReport
              ? " Swar Score: " + scoreReport.tempoBpm + " BPM, " + scoreReport.notes + " स्वर।"
              : " Custom Pitch Contour लागू हुआ।"));
          doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
            detail: { message: resultMessage }
          }));
        }
      } catch (error) {
        failState(error, token);
      } finally {
        if (token === generation) activeTask = null;
      }
    })();
    return activeTask;
  }

  function start() {
    if (closed || active) return Promise.resolve(false);
    const sourceText = ui.input.value;
    if (typeof sourceText !== "string" || !sourceText.trim()) {
      setStatus(ui.status, "पहले मंत्र / श्लोक लिखें।", true);
      return Promise.resolve(false);
    }
    const voice = currentVoice();
    if (!voice) {
      setStatus(ui.status, "पहले स्वयं सुनकर स्थानीय Voice चुनें।", true);
      return Promise.resolve(false);
    }
    return startWithText(sourceText, voice, false);
  }
  async function onSpeak(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    await start(event);
  }
  function onPause(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!active || paused) return;
    paused = true;
    playback.pause();
    dispatchState();
    updateButtons();
    setStatus(ui.status, "गायन रोका गया है।");
  }
  async function onResume(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!active || !paused) return;
    paused = false;
    if (playback.state === "paused") {
      try { await playback.resume(); }
      catch (error) { paused = true; setStatus(ui.status, error.message, true); updateButtons(); return; }
    }
    dispatchState();
    updateButtons();
    setStatus(ui.status, "गायन फिर शुरू हुआ।");
  }
  async function onStop(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const wasAuditioning = auditioning;
    await stopInternal();
    setStatus(ui.status, wasAuditioning
      ? "Voice नमूना रोक दिया गया। दूसरी स्थानीय Voice चुनकर फिर सुनें।"
      : "गायन समाप्त किया गया।");
  }
  function onVoiceChange() {
    selectedVoiceName = String(ui.voice.value || "");
    updateButtons();
    const voice = currentVoice();
    if (!voice) {
      setStatus(ui.status, "पहले स्थानीय Hindi/Sanskrit Voice चुनें।");
      return;
    }
    setStatus(ui.status, voice.name + " · " + voice.language +
      " का नमूना स्वतः चल रहा है। Android Voice Metadata लिंग की पुष्टि नहीं करता; अंतिम निर्णय सुनकर करें।");
    void startWithText(VOICE_AUDITION_TEXT, voice, true);
  }

  listen(ui.voice, "change", onVoiceChange);
  // Capture at Document level so this adapter owns the controls before the
  // legacy Index target handlers can start a second, competing SpeechSynthesis path.
  listen(doc, "click", event => {
    const target = event.target;
    if (target === ui.speak) onSpeak(event);
    else if (target === ui.pause) onPause(event);
    else if (target === ui.resume) onResume(event);
    else if (target === ui.stop) onStop(event);
  });
  updateButtons();

  const api = Object.freeze({
    getStatus: () => Object.freeze({
      active, paused, closed, auditioning, voiceCount: voices.length,
      selectedVoice: currentVoice() && currentVoice().name || null,
      voiceGender: "unknown-user-audition-required",
      processed: Boolean(lastResult),
      swarScoreApplied: Boolean(lastResult && lastResult.processing && lastResult.processing.swarScore),
      swarScore: lastResult && lastResult.processing && lastResult.processing.swarScore || null,
      mode: "android-local-tts-pcm-dsp-webaudio",
      networkRequired: false
    }),
    refreshVoices,
    start: () => start(),
    pause: () => onPause({ preventDefault() {}, stopImmediatePropagation() {} }),
    resume: () => onResume({ preventDefault() {}, stopImmediatePropagation() {} }),
    stop: stopInternal,
    whenIdle: () => activeTask || Promise.resolve(),
    async close() {
      if (closed) return;
      await stopInternal();
      closed = true;
      listeners.splice(0).forEach(remove => remove());
      await playback.close();
      singing.close();
      if (win.SwarSadhikaSpeechToSinging === api) {
        try { delete win.SwarSadhikaSpeechToSinging; }
        catch (_) { win.SwarSadhikaSpeechToSinging = null; }
      }
      updateButtons();
    }
  });
  win.SwarSadhikaSpeechToSinging = api;
  return api;
}
