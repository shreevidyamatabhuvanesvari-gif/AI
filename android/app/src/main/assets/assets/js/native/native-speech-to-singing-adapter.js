/**
 * Android Native TTS -> PCM -> chant-melody DSP -> local WebAudio playback.
 * The immutable Sanskrit source is passed as one exact string to Native TTS.
 */
const LANGUAGE_PATTERN = /^(hi|sa)(?:[-_]|$)/i;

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
    typeof voice.networkRequired === "boolean");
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
      typeof nativeBridge.getCapabilities !== "function") {
    throw new Error("Verified Android Native Audio Bridge unavailable.");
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
  const listeners = [];

  function selectedVoice(voices) {
    return voices.find(voice => voice.name === selectedVoiceName) || null;
  }
  let voices = [];
  function updateButtons() {
    ui.speak.disabled = closed || active || !selectedVoice(voices);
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
      ? "पहले सुनी-परखी Hindi/Sanskrit Voice चुनें"
      : "Hindi/Sanskrit Local या Network Voice उपलब्ध नहीं";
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
      setStatus(ui.status, "Android TTS में Hindi/Sanskrit Local या Network Voice उपलब्ध नहीं मिली। TTS Engine में संबंधित Voice Data उपलब्ध/सक्रिय करें।", true);
    } else if (!selectedVoiceName) {
      setStatus(ui.status, "Hindi/Sanskrit Voices मिलीं। Local या Network Voice का नमूना स्वयं सुनकर चुनें; Android लिंग की पुष्टि नहीं करता।");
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
    dispatchState();
    updateButtons();
    setStatus(ui.status, "गायन त्रुटि: " + (error && error.message || error), true);
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
      detail: { message: "गायन त्रुटि: " + (error && error.message || error) }
    }));
  }
  async function stopInternal() {
    generation += 1;
    active = false;
    paused = false;
    try { await singing.cancel(); } catch (_) {}
    try { playback.stop(); } catch (_) {}
    dispatchState();
    updateButtons();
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
  async function runSourceText(sourceText, token, voice) {
    if (closed || !active || token !== generation) return;
    if (ui.line) ui.line.textContent = sourceText;
    if (ui.counter) ui.counter.textContent = "मूल पाठ · एकसाथ संरक्षित";
    setStatus(ui.status, voice.networkRequired
      ? "Android Network TTS से मूल संस्कृत पाठ का PCM तैयार हो रहा है। इंटरनेट आवश्यक है।"
      : "Android Local TTS से मूल संस्कृत पाठ का PCM तैयार हो रहा है।");
    const sourceResult = await singing.synthesizeAndSing({
      // Pass the entire immutable source verbatim; no splitting, trimming or normalization.
      text: sourceText,
      voiceName: voice.name
    }, {
      synthesisOptions: { networkRequired: voice.networkRequired },
      durationScale: 1.12,
      pitchSemitones: 2,
      formantAmount: 0.04,
      outputCeiling: 0.96,
      ...(dspOptions || {})
    });
    if (closed || !active || token !== generation) return;
    if (!sourceResult || sourceResult.sourceTextPreserved !== true || sourceResult.originalText !== sourceText) {
      throw new Error("मूल संस्कृत पाठ की अक्षरशः सुरक्षा सत्यापित नहीं हुई।");
    }
    lastResult = sourceResult;
    await playback.load(sourceResult);
    if (closed || !active || token !== generation) return;
    while (paused && active && token === generation) await wait(120);
    if (!active || token !== generation || closed) return;
    await playback.play();
    await playUntilEnded(token);
  }
  async function start(event) {
    if (closed || active) return;
    const sourceText = ui.input.value;
    if (typeof sourceText !== "string" || !sourceText.trim()) {
      setStatus(ui.status, "पहले मंत्र / श्लोक लिखें।", true);
      return;
    }
    if (sourceText.length > 4000) {
      setStatus(ui.status, "पाठ Android TTS की 4000-character सीमा से बड़ा है।", true);
      return;
    }
    const voice = currentVoice();
    if (!voice) {
      setStatus(ui.status, "पहले स्वयं सुनकर स्थानीय Voice चुनें।", true);
      return;
    }
    // Call resume synchronously during the real tap before the first async operation.
    let unlockPromise;
    try { unlockPromise = playback.unlock(); }
    catch (error) { setStatus(ui.status, error.message, true); return; }
    generation += 1;
    const token = generation;
    active = true;
    paused = false;
    dispatchState();
    updateButtons();
    activeTask = (async () => {
      try {
        await unlockPromise;
        await runSourceText(sourceText, token, voice);
        if (!closed && active && token === generation) {
          active = false;
          paused = false;
          dispatchState();
          updateButtons();
          setStatus(ui.status, voice.networkRequired
            ? "Android Network TTS से प्राप्त PCM का Playback पूरा हुआ।"
            : "Android Local TTS से प्राप्त PCM का Playback पूरा हुआ।");
          doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
            detail: { message: voice.networkRequired
              ? "Android Network TTS Playback पूरा हुआ।"
              : "Android Local TTS Playback पूरा हुआ।" }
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
    await stopInternal();
    setStatus(ui.status, "गायन समाप्त किया गया।");
  }
  function onVoiceChange() {
    selectedVoiceName = String(ui.voice.value || "");
    updateButtons();
    const voice = currentVoice();
    setStatus(ui.status, voice
      ? "चुनी हुई " + (voice.networkRequired ? "Network Voice (Internet आवश्यक): " : "Local Voice: ") +
        voice.name + " · " + voice.language + "। स्त्री-स्वर की पुष्टि स्वयं सुनकर करें।"
      : "पहले सुनी-परखी Hindi/Sanskrit Local या Network Voice चुनें।");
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
      active, paused, closed, voiceCount: voices.length,
      selectedVoice: currentVoice() && currentVoice().name || null,
      processed: Boolean(lastResult),
      mode: currentVoice() && currentVoice().networkRequired
        ? "android-network-tts-pcm-dsp-webaudio"
        : "android-local-tts-pcm-dsp-webaudio",
      networkRequired: Boolean(currentVoice() && currentVoice().networkRequired)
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
      updateButtons();
    }
  });
  win.SwarSadhikaSpeechToSinging = api;
  return api;
}
