/*
 * Swar-Sadhika Android-only Speech-to-Singing adapter.
 * The Chrome/Web Speech TTS bundle remains in the immutable root file.
 * Original Sanskrit text is sent verbatim to Native TTS; G2P is read-only.
 */
const mountRegistry = new WeakMap();

function createError(message, code) {
  const error = new Error(message);
  error.code = code || "ANDROID_SINGING_ERROR";
  return error;
}

export async function mountAndroidSpeechToSingingIndex(options = {}) {
  const doc = options.document || (typeof document !== "undefined" ? document : null);
  const win = options.window || (doc && doc.defaultView);
  if (!doc || !win) throw new TypeError("Android Singing Adapter को document और window आवश्यक हैं।");
  if (mountRegistry.has(doc)) return mountRegistry.get(doc);

  const byId = id => doc.getElementById(id);
  const ui = {
    input: byId("tts-text"),
    voice: byId("voice-select"),
    rate: byId("speech-rate"),
    speak: byId("speak-button"),
    pause: byId("pause-button"),
    resume: byId("resume-button"),
    stop: byId("stop-button"),
    status: byId("tts-status"),
    overlay: byId("display-overlay"),
    line: byId("display-line"),
    counter: byId("display-counter")
  };
  const required = ["input", "voice", "rate", "speak", "pause", "resume", "stop", "status"];
  const missing = required.filter(key => !ui[key]);
  if (missing.length) {
    throw createError("Android Singing UI में तत्व अनुपस्थित हैं: " + missing.join(", "), "ANDROID_UI_MISSING");
  }

  const state = {
    initialized: false,
    starting: false,
    active: false,
    paused: false,
    prepared: false,
    destroyed: false,
    generation: 0,
    voices: [],
    selectedVoice: null,
    nativeBridge: null,
    singingEngine: null,
    playback: null,
    abortController: null,
    sourceText: "",
    lastG2PAnalysis: null
  };

  const status = (message, warning = false) => {
    ui.status.textContent = String(message || "");
    ui.status.className = "status" + (warning ? " warn" : "");
  };

  const dispatchState = () => {
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-statechange", {
      detail: {
        speaking: state.active || state.starting,
        paused: state.paused,
        starting: state.starting,
        prepared: state.prepared,
        mode: "android-native-pcm-dsp"
      }
    }));
  };

  const dispatchFinished = message => {
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
      detail: { message: String(message || "वाचन समाप्त हुआ।") }
    }));
  };

  const setDisplay = text => {
    if (ui.line) ui.line.textContent = String(text || "");
    if (ui.overlay) ui.overlay.hidden = !String(text || "").trim();
    if (ui.counter) ui.counter.textContent = "मूल संस्कृत पाठ · अपरिवर्तित";
  };

  const updateButtons = () => {
    ui.speak.disabled = !state.initialized || !state.selectedVoice || state.active || state.starting;
    ui.speak.textContent = state.prepared ? "▶ संसाधित गायन सुनें" : "▶ गायन तैयार करें";
    ui.pause.disabled = !state.active || state.paused || state.starting;
    ui.resume.disabled = !state.active || !state.paused;
    ui.stop.disabled = !(state.active || state.paused || state.starting || state.prepared);
  };

  function closePlayback() {
    const player = state.playback;
    state.playback = null;
    state.prepared = false;
    if (player) {
      try { player.stop(); } catch (_) {}
      try { player.close(); } catch (_) {}
    }
  }

  function finishPlayback(generation) {
    if (generation !== state.generation || state.destroyed) return;
    closePlayback();
    state.active = false;
    state.paused = false;
    state.starting = false;
    state.abortController = null;
    dispatchState();
    updateButtons();
    status("Processed WAV Playback पूरा हुआ।");
    dispatchFinished("संसाधित Audio Playback पूरा हुआ।");
  }

  function monitorPlayback(generation) {
    const poll = () => {
      if (generation !== state.generation || state.destroyed || !state.active) return;
      if (!state.playback) return;
      if (state.playback.state === "ended") {
        finishPlayback(generation);
        return;
      }
      win.setTimeout(poll, 120);
    };
    win.setTimeout(poll, 120);
  }

  function buildChantContour(durationSeconds) {
    const duration = Number(durationSeconds);
    if (!Number.isFinite(duration) || duration < 0.16) {
      throw createError("Native PCM अवधि लयबद्ध Pitch Processing के लिए बहुत छोटी है।", "PCM_DURATION_TOO_SHORT");
    }
    // A gentle time-based chant contour. It is not phoneme/syllable aligned singing.
    const positions = [0, 0.16, 0.32, 0.50, 0.68, 0.84, 0.98];
    const semitones = [0, 2, 4, 2, 1, -1, 0];
    return positions.map((position, index) => ({
      timeSeconds: duration * position,
      semitones: semitones[index]
    }));
  }

  async function loadNativeVoices() {
    const voices = await state.nativeBridge.listVoices();
    state.voices = Array.isArray(voices)
      ? voices.filter(voice =>
          voice &&
          voice.networkRequired === false &&
          /^(hi|sa)(?:[-_]|$)/i.test(String(voice.language || "")))
        .map(voice => ({
          name: String(voice.name),
          lang: String(voice.language),
          voiceURI: "android-native:" + String(voice.name),
          localService: true,
          networkRequired: false,
          gender: "unknown",
          quality: voice.quality,
          latency: voice.latency
        }))
      : [];

    ui.voice.replaceChildren();
    state.voices.forEach((voice, index) => {
      const option = doc.createElement("option");
      option.value = String(index);
      option.textContent = voice.name + " · " + voice.lang + " · लिंग अज्ञात";
      ui.voice.appendChild(option);
    });

    // A voice is never auto-labelled as female. The user must audition and select it.
    ui.voice.value = "";
    state.selectedVoice = null;
    if (state.voices.length) {
      status("Installed Offline Hindi/Sanskrit Voices मिलीं। Voice चुनें और उसकी ध्वनि स्वयं सुनकर स्त्री-स्वर सत्यापित करें।", false);
    } else {
      const option = doc.createElement("option");
      option.value = "";
      option.textContent = "Installed Offline Hindi/Sanskrit Voice उपलब्ध नहीं";
      ui.voice.appendChild(option);
      status("इस Android में Installed Offline Hindi/Sanskrit Voice नहीं मिली। English Voice को शुद्ध संस्कृत का विकल्प नहीं माना जाएगा।", true);
    }
    updateButtons();
  }

  async function prepareSinging() {
    if (!state.initialized || !state.nativeBridge || !state.singingEngine) {
      status("Native PCM Singing Pipeline तैयार नहीं है।", true);
      return;
    }
    if (!state.selectedVoice) {
      status("पहले स्थानीय Hindi/Sanskrit Voice चुनें।", true);
      return;
    }

    // Keep the exact textarea value. trim() is used only for the empty-input check.
    const originalText = String(ui.input.value);
    if (!originalText.trim()) {
      status("पहले मंत्र / श्लोक लिखें।", true);
      ui.input.focus();
      return;
    }
    if (originalText.length > 4000) {
      status("Android Native TTS की 4000-character सीमा से अधिक पाठ स्वीकार नहीं है।", true);
      return;
    }

    state.generation += 1;
    const generation = state.generation;
    closePlayback();
    state.active = false;
    state.paused = false;
    state.starting = true;
    state.sourceText = originalText;
    setDisplay(originalText);
    dispatchState();
    updateButtons();

    const AbortControllerCtor = win.AbortController ||
      (typeof AbortController === "function" ? AbortController : null);
    if (!AbortControllerCtor) {
      state.starting = false;
      dispatchState();
      updateButtons();
      status("इस WebView में सुरक्षित AbortController उपलब्ध नहीं है।", true);
      return;
    }
    const abortController = new AbortControllerCtor();
    state.abortController = abortController;

    try {
      await state.singingEngine.cancel();
      if (generation !== state.generation || state.destroyed) return;

      // NativeAudioBridge.kt sends this original string verbatim to Android TTS.
      const synthesis = await state.nativeBridge.synthesize({
        text: originalText,
        voiceName: state.selectedVoice.name
      });
      if (!synthesis || synthesis.sourceTextPreserved !== true) {
        throw createError("Native TTS ने मूल पाठ अक्षरशः सुरक्षित होने की पुष्टि नहीं की।", "SOURCE_TEXT_NOT_PRESERVED");
      }
      if (generation !== state.generation || state.destroyed || abortController.signal.aborted) return;

      const fetched = await state.nativeBridge.fetchPcm(synthesis);
      if (generation !== state.generation || state.destroyed || abortController.signal.aborted) return;
      const metadata = fetched && fetched.metadata;
      if (!metadata || !metadata.sampleRate || !metadata.channels ||
          !metadata.bitsPerSample || !metadata.dataBytes) {
        throw createError("Native PCM Metadata अपूर्ण है।", "PCM_METADATA_MISSING");
      }

      const bytesPerFrame = metadata.channels * (metadata.bitsPerSample / 8);
      const sourceDuration = metadata.dataBytes / (metadata.sampleRate * bytesPerFrame);
      if (!Number.isFinite(sourceDuration) || sourceDuration <= 0) {
        throw createError("Native PCM की वास्तविक अवधि निर्धारित नहीं हुई।", "PCM_DURATION_INVALID");
      }

      // G2P is read-only diagnostics; it is never allowed to rewrite speech text.
      if (options.bundle && options.bundle.g2p && typeof options.bundle.g2p.analyze === "function") {
        state.lastG2PAnalysis = options.bundle.g2p.analyze(originalText);
      } else {
        state.lastG2PAnalysis = null;
      }

      const requestedRate = Math.max(0.65, Math.min(1.15, Number(ui.rate.value) || 0.9));
      const durationScale = Math.max(0.8, Math.min(1.5, 1 / requestedRate));
      const outputDuration = sourceDuration * durationScale;
      const pitchContour = buildChantContour(outputDuration);

      status("Offline Native PCM प्राप्त हुआ। अब स्थानीय Pitch/Duration DSP चल रहा है…");
      const processed = await state.singingEngine.processFetchedPcm(fetched, {
        durationScale,
        pitchSemitones: 0,
        pitchContour,
        formantAmount: 0,
        signal: abortController.signal
      });
      if (generation !== state.generation || state.destroyed || abortController.signal.aborted) return;
      if (!processed || !(processed.wav instanceof ArrayBuffer) || processed.wav.byteLength <= 44) {
        throw createError("DSP ने मान्य Processed WAV उत्पन्न नहीं किया।", "PROCESSED_WAV_MISSING");
      }

      const output = Object.freeze({
        ...processed,
        originalText,
        sourceTextPreserved: true,
        engineVersion: state.singingEngine.version
      });
      const player = state.singingEngine.createPlaybackController();
      const playbackMetadata = player.load(output);
      state.playback = player;
      state.prepared = true;
      state.starting = false;
      state.active = false;
      state.paused = false;
      state.abortController = null;
      dispatchState();
      updateButtons();

      const languageWarning = /^sa(?:[-_]|$)/i.test(state.selectedVoice.lang)
        ? "संस्कृत-टैग वाली Voice"
        : "Hindi Voice";
      status(
        "मूल पाठ सुरक्षित; " + languageWarning +
        " से Native WAV और DSP Processing सफल। अब संसाधित Audio सुनने के लिए Play फिर दबाएँ। " +
        "Voice का लिंग Android API में अज्ञात है; स्त्री-स्वर का दावा बिना सुनकर सत्यापन के नहीं किया जाएगा।"
      );
      doc.dispatchEvent(new win.CustomEvent("ai-index-tts-prepared", {
        detail: {
          sourceTextPreserved: true,
          sampleRate: playbackMetadata.sampleRate,
          frames: playbackMetadata.frames,
          durationSeconds: playbackMetadata.durationSeconds,
          voiceName: state.selectedVoice.name,
          voiceLanguage: state.selectedVoice.lang,
          voiceGender: "unknown",
          g2pReadOnly: Boolean(state.lastG2PAnalysis)
        }
      }));
    } catch (error) {
      if (generation !== state.generation || state.destroyed) return;
      closePlayback();
      try { await state.nativeBridge.cancel(); } catch (_) {}
      state.starting = false;
      state.active = false;
      state.paused = false;
      state.abortController = null;
      dispatchState();
      updateButtons();
      status("Android Speech-to-Singing त्रुटि: " + (error && error.message ? error.message : String(error)), true);
      dispatchFinished("Native Speech-to-Singing विफल।");
    }
  }

  async function playPrepared() {
    const generation = state.generation;
    if (!state.prepared || !state.playback) {
      status("पहले Audio Processing पूरा होना आवश्यक है।", true);
      return;
    }
    try {
      // Called directly by the next tap, satisfying WebView's user-gesture policy.
      await state.playback.play();
      if (generation !== state.generation || state.destroyed) return;
      state.active = true;
      state.paused = false;
      state.starting = false;
      dispatchState();
      updateButtons();
      status("Processed Sanskrit Audio चल रहा है।");
      monitorPlayback(generation);
    } catch (error) {
      state.active = false;
      state.paused = false;
      dispatchState();
      updateButtons();
      status("Processed WAV Playback विफल: " + error.message, true);
      dispatchFinished("Playback विफल।");
    }
  }

  async function pause() {
    if (!state.active || state.paused || !state.playback) return;
    try {
      if (!state.playback.pause()) throw new Error("Playback Pause अस्वीकार हुआ।");
      state.paused = true;
      dispatchState();
      updateButtons();
      status("संसाधित गायन रोक दिया गया है।");
    } catch (error) {
      status("Pause विफल: " + error.message, true);
    }
  }

  async function resume() {
    if (!state.active || !state.paused || !state.playback) return;
    try {
      await state.playback.resume();
      state.paused = false;
      dispatchState();
      updateButtons();
      status("संसाधित गायन फिर से जारी है।");
    } catch (error) {
      status("Resume विफल: " + error.message, true);
    }
  }

  async function stop(message = "संसाधित गायन समाप्त किया गया।") {
    if (!state.active && !state.paused && !state.starting && !state.prepared) return;
    state.generation += 1;
    state.active = false;
    state.paused = false;
    state.starting = false;
    if (state.abortController) {
      try { state.abortController.abort(); } catch (_) {}
      state.abortController = null;
    }
    closePlayback();
    dispatchState();
    try { if (state.singingEngine) await state.singingEngine.cancel(); } catch (_) {}
    try { if (state.nativeBridge) await state.nativeBridge.cancel(); } catch (_) {}
    updateButtons();
    status(message, true);
    dispatchFinished(message);
  }

  const handlers = [];
  const bind = (node, name, handler) => {
    const listener = event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      void handler();
    };
    node.addEventListener("click", listener, true);
    handlers.push(() => node.removeEventListener("click", listener, true));
  };
  bind(ui.speak, "speak", () => state.prepared ? playPrepared() : prepareSinging());
  bind(ui.pause, "pause", pause);
  bind(ui.resume, "resume", resume);
  bind(ui.stop, "stop", () => stop());

  const onVoiceChange = event => {
    event.stopImmediatePropagation();
    const raw = String(ui.voice.value || "");
    const index = raw === "" ? -1 : Number(raw);
    state.selectedVoice = Number.isInteger(index) && index >= 0 ? state.voices[index] || null : null;
    if (state.selectedVoice) {
      status(
        "Voice चयनित: " + state.selectedVoice.name + " · " + state.selectedVoice.lang +
        " · Gender: unknown. नमूना सुनकर ही महिला-स्वर सत्यापित करें।"
      );
    } else {
      status("कृपया स्थानीय Hindi/Sanskrit Voice चुनें।", true);
    }
    updateButtons();
  };
  ui.voice.addEventListener("change", onVoiceChange, true);

  try {
    const bridgePromise = win.SwarSadhikaNativeAudioBridgeReady;
    if (!bridgePromise || typeof bridgePromise.then !== "function") {
      throw createError("Android Native Bridge इस Packaged App में Bootstrap नहीं हुआ।", "NATIVE_BRIDGE_BOOTSTRAP_MISSING");
    }
    state.nativeBridge = await bridgePromise;
    if (!state.nativeBridge) {
      throw createError("Android Native Bridge उपलब्ध नहीं हुआ।", "NATIVE_BRIDGE_UNAVAILABLE");
    }
    const capabilities = await state.nativeBridge.getCapabilities();
    if (!capabilities || capabilities.nativeTtsReady !== true || capabilities.pcmFileOutput !== true) {
      throw createError("Android Offline TTS/PCM क्षमता तैयार नहीं है।", "NATIVE_TTS_NOT_READY");
    }
    const selfTests = typeof options.runSelfTests === "function" ? options.runSelfTests() : null;
    if (!selfTests || selfTests.status !== "PASSED" || selfTests.failedSuites !== 0) {
      throw createError("संस्कृत Vedic/G2P/Compiler/TTS Self-Tests सफल नहीं हुए।", "SANSKRIT_SELF_TEST_FAILED");
    }
    state.singingEngine = await state.nativeBridge.createSingingEngine();
    if (!state.singingEngine || typeof state.singingEngine.processFetchedPcm !== "function" ||
        typeof state.singingEngine.createPlaybackController !== "function") {
      throw createError("Native PCM Singing Engine का API Contract अधूरा है।", "SINGING_ENGINE_CONTRACT_INVALID");
    }
    state.initialized = true;
    await loadNativeVoices();
    updateButtons();
    if (!state.voices.length) {
      status("Engine और DSP तैयार हैं, पर इस Android में Installed Offline Hindi/Sanskrit Voice उपलब्ध नहीं है।", true);
    }
  } catch (error) {
    state.initialized = false;
    status("Android Speech-to-Singing शुरू नहीं हुआ: " + (error && error.message ? error.message : String(error)), true);
    updateButtons();
  }

  const publicApi = Object.freeze({
    engine: state.singingEngine,
    getStatus: () => Object.freeze({
      initialized: state.initialized,
      speaking: state.active,
      paused: state.paused,
      starting: state.starting,
      prepared: state.prepared,
      localVoiceCount: state.voices.length,
      selectedVoiceName: state.selectedVoice && state.selectedVoice.name || null,
      selectedVoiceLanguage: state.selectedVoice && state.selectedVoice.lang || null,
      voiceGender: "unknown",
      sourceTextPreserved: state.prepared || state.active,
      voiceSelectionRequired: !state.selectedVoice,
      mode: "android-native-offline-tts-pcm-dsp-melodic-contour"
    }),
    refreshVoices: loadNativeVoices,
    start: () => state.prepared ? playPrepared() : prepareSinging(),
    pause,
    resume,
    stop,
    async unmount() {
      if (state.destroyed) return;
      state.destroyed = true;
      state.generation += 1;
      state.active = false;
      state.paused = false;
      state.starting = false;
      if (state.abortController) {
        try { state.abortController.abort(); } catch (_) {}
        state.abortController = null;
      }
      for (const remove of handlers) remove();
      ui.voice.removeEventListener("change", onVoiceChange, true);
      closePlayback();
      try { if (state.singingEngine) state.singingEngine.close(); } catch (_) {}
      try { if (state.nativeBridge) state.nativeBridge.close(); } catch (_) {}
      dispatchState();
      mountRegistry.delete(doc);
    }
  });

  mountRegistry.set(doc, publicApi);
  return publicApi;
}
