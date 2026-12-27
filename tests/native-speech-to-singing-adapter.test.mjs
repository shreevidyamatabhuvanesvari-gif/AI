import test from 'node:test';
import assert from 'node:assert/strict';
import { mountNativeSpeechToSingingAdapter } from '../android/app/src/main/assets/assets/js/native/native-speech-to-singing-adapter.js';

const SOURCE_TEXT = '  ॐ नमः शिवाय ।\\nशिवताण्डवस्तोत्रम्  ';
const PCM_METADATA = Object.freeze({
  channels: 1,
  sampleRate: 48000,
  bitsPerSample: 16,
  dataBytes: 96000
});

function waitFor(predicate, label, timeoutMs = 3000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      if (predicate()) return resolve();
      if (Date.now() - started > timeoutMs) {
        return reject(new Error('Timed out waiting for ' + label));
      }
      setTimeout(check, 5);
    };
    check();
  });
}

function createEnvironment({ networkOnly = false } = {}) {
  const elements = new Map();
  const emittedEvents = [];
  const bridgeCalls = { synthesize: [], fetchPcm: 0, cancel: 0 };
  const dspCalls = [];
  const audioContexts = [];
  let nextDspGate = null;
  let singingCloseCount = 0;

  class MockElement {
    constructor(id = '') {
      this.id = id;
      this.value = id === 'tts-text' ? SOURCE_TEXT : '';
      this.disabled = false;
      this.hidden = false;
      this.textContent = '';
      this.className = '';
      this.children = [];
      this.listeners = new Map();
    }
    addEventListener(type, handler) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(handler);
    }
    removeEventListener(type, handler) {
      this.listeners.get(type)?.delete(handler);
    }
    replaceChildren(...children) {
      this.children = [...children];
    }
    appendChild(child) {
      this.children.push(child);
      return child;
    }
    dispatch(type, event = {}) {
      for (const handler of this.listeners.get(type) || []) handler(event);
    }
  }

  class MockAudioContext {
    constructor() {
      this.state = 'suspended';
      this.currentTime = 0;
      this.destination = {};
      this.sources = [];
      audioContexts.push(this);
    }
    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
    decodeAudioData() {
      return Promise.resolve({
        duration: 1.5,
        sampleRate: 48000,
        numberOfChannels: 1
      });
    }
    createBufferSource() {
      const node = {
        onended: null,
        stopped: false,
        connect() {},
        disconnect() {},
        start() { this.started = true; },
        stop() { this.stopped = true; }
      };
      this.sources.push(node);
      return node;
    }
    close() {
      this.state = 'closed';
      return Promise.resolve();
    }
  }

  class MockCustomEvent {
    constructor(type, options = {}) {
      this.type = type;
      this.detail = options.detail;
    }
  }

  const ids = [
    'tts-text', 'voice-select', 'speak-button', 'pause-button',
    'resume-button', 'stop-button', 'tts-status', 'display-line',
    'display-counter'
  ];
  for (const id of ids) elements.set(id, new MockElement(id));

  const win = {
    AudioContext: MockAudioContext,
    CustomEvent: MockCustomEvent,
    AbortController,
    setTimeout,
    clearTimeout,
    console
  };
  const doc = {
    getElementById(id) { return elements.get(id) || null; },
    createElement(tag) { return new MockElement(tag); },
    dispatchEvent(event) {
      emittedEvents.push(event);
      return true;
    },
    addEventListener(type, handler) {
      if (!this.listeners) this.listeners = new Map();
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(handler);
    },
    removeEventListener(type, handler) {
      this.listeners?.get(type)?.delete(handler);
    }
  };

  const voices = networkOnly ? [
    { name: 'Network Hindi', language: 'hi-IN', networkRequired: true, gender: 'unknown' }
  ] : [
    { name: 'Offline Hindi', language: 'hi-IN', networkRequired: false, gender: 'unknown' },
    { name: 'Network Hindi', language: 'hi-IN', networkRequired: true, gender: 'unknown' },
    { name: 'Offline English', language: 'en-US', networkRequired: false, gender: 'unknown' }
  ];

  const singing = {
    version: '1.3.0',
    async processFetchedPcm(fetched, options) {
      dspCalls.push({ fetched, options });
      const report = Object.freeze({
        tempoBpm: options.swarScore?.tempoBpm ?? null,
        tonicHz: options.swarScore?.tonicHz ?? null,
        notes: options.swarScore?.notes?.length ?? 0,
        voicedFrames: 120
      });
      const result = {
        wav: new ArrayBuffer(44),
        processing: { swarScore: options.swarScore ? report : null }
      };
      if (nextDspGate) {
        const gate = nextDspGate;
        nextDspGate = null;
        gate.entered();
        return new Promise((resolve, reject) => {
          const abort = () => reject(Object.assign(new Error('DSP operation aborted'), {
            name: 'AbortError'
          }));
          options.signal.addEventListener('abort', abort, { once: true });
          gate.release = () => {
            options.signal.removeEventListener('abort', abort);
            resolve(result);
          };
        });
      }
      return result;
    },
    async cancel() {
      bridgeCalls.cancel += 1;
      return true;
    },
    close() {
      singingCloseCount += 1;
      return true;
    }
  };

  const nativeBridge = {
    async getCapabilities() {
      return {
        nativeTtsReady: true,
        offlineSynthesis: !networkOnly,
        pcmFileOutput: true
      };
    },
    async listVoices() { return voices; },
    async synthesize(payload, options) {
      bridgeCalls.synthesize.push({ payload, options });
      return { sourceTextPreserved: true };
    },
    async fetchPcm() {
      bridgeCalls.fetchPcm += 1;
      return { metadata: PCM_METADATA };
    },
    async cancel() {
      bridgeCalls.cancel += 1;
      return true;
    },
    async createSingingEngine() { return singing; }
  };

  return {
    apiOptions: { window: win, document: doc, nativeBridge },
    elements,
    doc,
    emittedEvents,
    bridgeCalls,
    dspCalls,
    audioContexts,
    setNextDspGate() {
      let entered;
      const enteredPromise = new Promise(resolve => { entered = resolve; });
      const gate = { entered, enteredPromise, release: null };
      nextDspGate = gate;
      return gate;
    },
    get singingCloseCount() { return singingCloseCount; }
  };
}

test('offline voice audition, immutable Sanskrit source and default Swar Score reach DSP and playback', async () => {
  const env = createEnvironment();
  const api = await mountNativeSpeechToSingingAdapter(env.apiOptions);
  const voiceSelect = env.elements.get('voice-select');

  assert.equal(api.getStatus().voiceCount, 1,
    'Only installed local Hindi/Sanskrit voices should be selectable.');
  assert.equal(voiceSelect.children.length, 2,
    'The menu should contain one placeholder and one offline Hindi voice.');
  assert.equal(voiceSelect.children[1].value, 'Offline Hindi');
  assert.equal(api.getStatus().voiceGender, 'unknown-user-audition-required',
    'Android metadata must not be treated as proof of feminine voice gender.');
  assert.equal(api.getStatus().networkRequired, false,
    'The active Adapter must report an offline-only synthesis path.');

  voiceSelect.value = 'Offline Hindi';
  voiceSelect.dispatch('change');
  const auditionTask = api.whenIdle();
  await waitFor(() => env.audioContexts[0]?.sources.length === 1, 'voice audition playback');
  assert.equal(env.bridgeCalls.synthesize[0].payload.text, 'ॐ नमः शिवाय');
  assert.equal(env.bridgeCalls.synthesize[0].options.synthesisOptions.networkRequired, false);
  assert.ok(env.dspCalls[0].options.swarScore,
    'Voice audition must pass a real Swar Score into the DSP operation.');
  env.audioContexts[0].sources[0].onended();
  await auditionTask;

  env.elements.get('tts-text').value = SOURCE_TEXT;
  const singingTask = api.start();
  await waitFor(() => env.audioContexts[0].sources.length === 2, 'mantra playback');
  assert.equal(env.bridgeCalls.synthesize[1].payload.text, SOURCE_TEXT,
    'The original Sanskrit source must reach Native TTS byte-for-byte as a JavaScript string.');
  assert.equal(env.bridgeCalls.synthesize[1].options.synthesisOptions.networkRequired, false);
  assert.equal(env.dspCalls[1].options.swarScore.tempoBpm, 90);
  assert.equal(env.dspCalls[1].options.swarScore.tonicHz, 196);
  assert.equal(env.dspCalls[1].options.swarScore.notes.length, 3);
  assert.equal(api.getStatus().swarScoreApplied, true);

  api.pause();
  assert.equal(api.getStatus().paused, true);
  await api.resume();
  assert.equal(api.getStatus().paused, false);
  assert.equal(env.audioContexts[0].sources.length, 3,
    'Resume must create a fresh playback source from the paused offset.');
  env.audioContexts[0].sources[2].onended();
  await singingTask;
  assert.equal(api.getStatus().active, false);
  assert.ok(env.emittedEvents.some(event =>
    event.type === 'ai-index-tts-finished'
  ));

  await api.close();
  assert.equal(api.getStatus().closed, true);
  assert.equal(env.singingCloseCount, 1);
  assert.equal(env.audioContexts[0].state, 'closed');
});

test('Stop aborts in-flight DSP work and cancels Native TTS', async () => {
  const env = createEnvironment();
  const api = await mountNativeSpeechToSingingAdapter(env.apiOptions);
  const voiceSelect = env.elements.get('voice-select');

  voiceSelect.value = 'Offline Hindi';
  voiceSelect.dispatch('change');
  await waitFor(() => env.audioContexts[0]?.sources.length === 1, 'audition playback');
  env.audioContexts[0].sources[0].onended();
  await api.whenIdle();

  const gate = env.setNextDspGate();
  const task = api.start();
  await gate.enteredPromise;
  const operationSignal = env.dspCalls.at(-1).options.signal;
  assert.equal(operationSignal.aborted, false);

  await api.stop();
  assert.equal(operationSignal.aborted, true,
    'Stop must abort the active DSP operation.');
  assert.ok(env.bridgeCalls.cancel > 0,
    'Stop must send cancellation to the Native TTS Bridge.');
  await task;
  await api.close();
});

test('adapter refuses to mount when only network-dependent synthesis is available', async () => {
  const env = createEnvironment({ networkOnly: true });
  await assert.rejects(
    mountNativeSpeechToSingingAdapter(env.apiOptions),
    /offline TTS\/PCM capabilities are not ready/
  );
});


// Regression guard: caller-owned score objects must retain identity through adapter setup.
test('caller-supplied Swar Score is preserved and passed unchanged to DSP', async () => {
  const customScore = Object.freeze({
    tempoBpm: 90,
    tonicHz: 220,
    transitionSeconds: 0.06,
    notes: Object.freeze([
      Object.freeze({ swara: 'sa', beats: 1 }),
      Object.freeze({ swara: 're', beats: 1 }),
      Object.freeze({ swara: 'pa', beats: 1 })
    ])
  });
  const env = createEnvironment();
  const api = await mountNativeSpeechToSingingAdapter({
    ...env.apiOptions,
    dspOptions: { swarScore: customScore }
  });
  const voiceSelect = env.elements.get('voice-select');
  voiceSelect.value = 'Offline Hindi';
  voiceSelect.dispatch('change');

  await waitFor(() => env.audioContexts[0]?.sources.length === 1, 'custom-score voice audition');
  assert.strictEqual(env.dspCalls[0].options.swarScore, customScore,
    'A caller-provided Swar Score must not be replaced by the default score.');
  assert.equal(env.dspCalls[0].options.swarScore.tempoBpm, 90);
  assert.equal(env.dspCalls[0].options.swarScore.tonicHz, 220);
  env.audioContexts[0].sources[0].onended();
  await api.whenIdle();
  await api.close();
});
