/**
 * Native Android TTS -> PCM -> local Speech-to-Singing adapter.
 *
 * This module is intentionally separate from the immutable Sanskrit TTS engine.
 * It binds the existing Index controls only when the Android WebMessage bridge
 * is available and a user-selected, local Hindi/Sanskrit voice is present.
 * Original source text is passed verbatim to Android TTS.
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

export async function mountNativeSpeechToSingingAdapter({
  window: win = globalThis,
  document: doc = win.document,
  nativeBridge = win.SwarSadhikaNativeAudioBridge,
  dspOptions = {}
} = {}) {
  if (!doc || !win) throw new TypeError("Browser window/document required.");
  if (!nativeBridge || typeof nativeBridge.createSingingEngine !== "function" ||
      typeof nativeBridge.listVoices !== "function") {
    throw new Error("Verified Android Native Audio Bridge unavailable.");
  }

  const ui = {
    input: requireElement(doc, "tts-text"),
    voice: requireElement(doc, "voice-select"),
    rate: requireElement(doc, "speech-rate"),
    speak: requireElement(doc, "speak-button"),
    pause: requireElement(doc, "pause-button"),
    resume: requireElement(doc, "resume-button"),
    stop: requireElement(doc, "stop-button"),
    status: requireElement(doc, "tts-status"),
    line: doc.getElementById("display-line"),
    counter: doc.getElementById("display-counter")
  };

  const [catalog, capabilities] = await Promise.all([
    nativeBridge.listVoices(),
    nativeBridge.getCapabilities()
  ]);
  if (!capabilities || capabilities.nativeTtsReady !== true ||
      capabilities.pcmFileOutput !== true) {
    throw new Error("Android offline TTS/PCM capabilities are not ready.");
  }
  const voices = (Array.isArray(catalog) ? catalog : catalog && catalog.voices || [])
    .filter(validateVoice);
  if (!voices.length) {
    setStatus(ui.status, "स्थानीय Hindi/Sanskrit Voice उपलब्ध नहीं है। Android TTS Settings में Voice Data स्थापित करें।", true);
    throw new Error("No installed offline Hindi/Sanskrit voice.");
  }

  const singing = await nativeBridge.createSingingEngine(dspOptions);
  const playback = singing.createPlaybackController();
  let closed = false;
  let generation = 0;
  let active = false;
  let paused = false;
  let currentLine = 0;
  let lines = [];
  let lastResult = null;

  ui.voice.replaceChildren();
  for (const voice of voices) {
    const option = doc.createElement("option");
    option.value = voice.name;
    option.textContent = voice.name + " · " + voice.language;
    ui.voice.appendChild(option);
  }
  const saved = voices.find(voice => voice.name === ui.voice.value);
  if (!saved) ui.voice.value = voices[0].name;

  function selectedVoice() {
    const name = ui.voice.value;
    return voices.find(voice => voice.name === name) || null;
  }
  function updateButtons() {
    ui.speak.disabled = closed || active;
    ui.pause.disabled = closed || !active || paused;
    ui.resume.disabled = closed || !active || !paused;
    ui.stop.disabled = closed || !active;
  }
  function dispatchState() {
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-statechange", {
      detail: { speaking: active, paused }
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
  async function processNext(token) {
    if (closed || !active || paused || token !== generation) return;
    if (currentLine >= lines.length) {
      active = false;
      dispatchState();
      updateButtons();
      setStatus(ui.status, "Speech-to-Singing पूरा हुआ।");
      doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
        detail: { message: "Speech-to-Singing पूरा हुआ।" }
      }));
      return;
    }
    const sourceText = lines[currentLine];
    if (ui.line) ui.line.textContent = sourceText;
    if (ui.counter) ui.counter.textContent = "पंक्ति " + (currentLine + 1) + " / " + lines.length;
    setStatus(ui.status, "स्थानीय PCM गायन तैयार हो रहा है: " + (currentLine + 1) + " / " + lines.length);
    const voice = selectedVoice();
    if (!voice) throw new Error("Voice selection required.");
    const result = await singing.synthesizeAndSing({
      text: sourceText,
      voiceName: voice.name
    }, {
      pitchSemitones: 0,
      timeScale: 1,
      formantScale: 1,
      ...(dspOptions || {})
    });
    if (closed || !active || token !== generation) return;
    if (result.sourceTextPreserved !== true || result.originalText !== sourceText) {
      throw new Error("Original Sanskrit source text was not preserved.");
    }
    lastResult = result;
    playback.load(result);
    await playback.play();
    if (closed || !active || token !== generation) return;
    const duration = Math.max(0, Number(playback.duration) || 0);
    await new Promise(resolve => {
      let settled = false;
      const finish = () => { if (settled) return; settled = true; resolve(); };
      const timer = win.setTimeout(finish, Math.max(1500, duration * 1000 + 500));
      const poll = () => {
        if (closed || !active || paused || token !== generation || playback.state === "ended") {
          win.clearTimeout(timer);
          finish();
          return;
        }
        win.setTimeout(poll, 120);
      };
      poll();
    });
    if (closed || !active || paused || token !== generation) return;
    currentLine += 1;
    await processNext(token);
  }
  async function start(event) {
    if (closed || active) return;
    const source = ui.input.value;
    if (!source.trim()) {
      setStatus(ui.status, "पहले मंत्र / श्लोक लिखें।", true);
      return;
    }
    if (source.length > 4000) {
      setStatus(ui.status, "पाठ Android TTS की 4000-character सीमा से बड़ा है।", true);
      return;
    }
    const voice = selectedVoice();
    if (!voice) {
      setStatus(ui.status, "पहले स्थानीय Hindi/Sanskrit Voice चुनें।", true);
      return;
    }
    // Preserve every source character; line boundaries are used only as playback units.
    lines = source.split(/\r?\n/u).filter(line => line.length > 0);
    currentLine = 0;
    generation += 1;
    const token = generation;
    active = true;
    paused = false;
    dispatchState();
    updateButtons();
    try {
      await processNext(token);
    } catch (error) {
      if (token !== generation || closed) return;
      active = false;
      paused = false;
      dispatchState();
      updateButtons();
      setStatus(ui.status, "गायन त्रुटि: " + (error && error.message || error), true);
    }
  }
  async function onSpeak(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    await start(event);
  }
  async function onPause(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!active || paused) return;
    paused = true;
    try { playback.pause(); } catch (_) {}
    dispatchState();
    updateButtons();
    setStatus(ui.status, "गायन रोका गया है।");
  }
  async function onResume(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!active || !paused) return;
    paused = false;
    try { await playback.resume(); }
    catch (error) { setStatus(ui.status, "गायन फिर शुरू नहीं हुआ: " + error.message, true); return; }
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
  ui.speak.addEventListener("click", onSpeak, true);
  ui.pause.addEventListener("click", onPause, true);
  ui.resume.addEventListener("click", onResume, true);
  ui.stop.addEventListener("click", onStop, true);
  updateButtons();
  setStatus(ui.status, "स्थानीय PCM Speech-to-Singing सक्रिय। चुनी हुई Voice: " + selectedVoice().name);

  const api = Object.freeze({
    getStatus: () => Object.freeze({
      active, paused, closed, voiceCount: voices.length,
      selectedVoice: selectedVoice() && selectedVoice().name,
      processed: Boolean(lastResult)
    }),
    start: () => start(),
    pause: () => onPause({ preventDefault() {}, stopImmediatePropagation() {} }),
    resume: () => onResume({ preventDefault() {}, stopImmediatePropagation() {} }),
    stop: stopInternal,
    close: async () => {
      if (closed) return;
      await stopInternal();
      closed = true;
      ui.speak.removeEventListener("click", onSpeak, true);
      ui.pause.removeEventListener("click", onPause, true);
      ui.resume.removeEventListener("click", onResume, true);
      ui.stop.removeEventListener("click", onStop, true);
      playback.close();
      singing.close();
      updateButtons();
    }
  });
  win.SwarSadhikaSpeechToSinging = api;
  return api;
}
