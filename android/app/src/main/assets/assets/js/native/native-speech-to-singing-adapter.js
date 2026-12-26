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
    voice.networkRequired === false);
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

function createChantContour(durationSeconds, durationScale) {
  const duration = durationSeconds * durationScale;
  if (!Number.isFinite(duration) || duration < 0.08) return null;
  // A conservative, time-varying chant contour; it is not a phoneme-aligned score.
  const semitones = [0, 2, 4, 3, 1, -1, 0];
  return semitones.map((value, index) => ({
    timeSeconds: duration * index / (semitones.length - 1),
    semitones: value
  }));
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
      ? "पहले अपनी सुनी-परखी स्थानीय Voice चुनें"
      : "स्थानीय Hindi/Sanskrit Voice उपलब्ध नहीं";
    ui.voice.appendChild(placeholder);
    for (const voice of voices) {
      const option = doc.createElement("option");
      option.value = voice.name;
      option.textContent = voice.name + " · " + voice.language + " · श्रवण-जाँच आवश्यक";
      ui.voice.appendChild(option);
    }
    // Never auto-select a voice or infer gender from Android's unknown metadata.
    selectedVoiceName = voices.some(voice => voice.name === previous) ? previous : "";
    ui.voice.value = selectedVoiceName;
    updateButtons();
    if (!voices.length) {
      setStatus(ui.status, "स्थानीय Offline Hindi/Sanskrit Voice नहीं मिली। Android TTS Settings में Voice Data स्थापित करें, फिर App दोबारा खोलें।", true);
    } else if (!selectedVoiceName) {
      setStatus(ui.status, "स्थानीय Voices मिलीं। स्त्री-स्वर का नमूना स्वयं सुनकर Voice चुनें; लिंग स्वतः अनुमानित नहीं किया जाएगा।");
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
    setStatus(ui.status, "मूल संस्कृत पाठ से स्थानीय PCM गायन तैयार हो रहा है।");
    const sourceResult = await singing.synthesizeAndSing({
      text: sourceText,
      voiceName: voice.name
    }, {
      durationScale: 1.12,
      pitchSemitones: 0,
      formantAmount: 0.04,
      outputCeiling: 0.96,
      ...(dspOptions || {})
    });
    if (closed || !active || token !== generation) return;
    if (sourceResult.sourceTextPreserved !== true || sourceResult.originalText !== sourceText) {
      throw new Error("मूल संस्कृत पाठ अक्षरशः संरक्षित होने की पुष्टि नहीं हुई।");
    }
    lastResult = sourceResult;
    const duration = sourceResult.sourceMetadata && sourceResult.sourceMetadata.durationSeconds;
    const durationScale = Number(dspOptions.durationScale || 1.12);
    const contour = Array.isArray(dspOptions.pitchContour)
      ? dspOptions.pitchContour
      : createChantContour(Number(duration), durationScale);
    const processed = contour
      ? await singing.processFetchedPcm(
          // The original fetch result is already reflected in sourceMetadata; use the
          // same native request path only once via synthesizeAndSing. Its processed
          // result is already final, so a second PCM pass is deliberately omitted.
          sourceResult._fetchedPcm,
          { ...dspOptions, pitchContour: contour }
        )
      : sourceResult;
    if (processed && processed.wav instanceof ArrayBuffer && processed !== sourceResult) {
      lastResult = processed;
    }
    if (closed || !active || token !== generation) return;
    await playback.load(lastResult);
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
          setStatus(ui.status, "स्थानीय Speech-to-Singing Playback पूरा हुआ।");
          doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
            detail: { message: "स्थानीय Speech-to-Singing Playback पूरा हुआ।" }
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
      ? "चुनी हुई Voice: " + voice.name + " · " + voice.language + "। स्त्री-स्वर की पुष्टि सुनकर करें।"
      : "पहले सुनी-परखी स्थानीय Hindi/Sanskrit Voice चुनें।");
  }

  listen(ui.voice, "change", onVoiceChange);
  listen(ui.speak, "click", onSpeak);
  listen(ui.pause, "click", onPause);
  listen(ui.resume, "click", onResume);
  listen(ui.stop, "click", onStop);
  updateButtons();

  const api = Object.freeze({
    getStatus: () => Object.freeze({
      active, paused, closed, voiceCount: voices.length,
      selectedVoice: currentVoice() && currentVoice().name || null,
      processed: Boolean(lastResult),
      mode: "offline-native-tts-pcm-chant-contour-webaudio"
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
