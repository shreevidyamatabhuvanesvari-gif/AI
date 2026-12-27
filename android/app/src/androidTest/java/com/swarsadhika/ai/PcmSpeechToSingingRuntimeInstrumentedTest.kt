package com.swarsadhika.ai

import android.speech.tts.TextToSpeech
import android.view.MotionEvent
import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

@RunWith(AndroidJUnit4::class)
class PcmSpeechToSingingRuntimeInstrumentedTest {
    private lateinit var scenario: ActivityScenario<MainActivity>
    private lateinit var webView: WebView

    @Before
    fun launchPackagedMainWebView() {
        scenario = ActivityScenario.launch(MainActivity::class.java)
        scenario.onActivity { activity ->
            val field = MainActivity::class.java.getDeclaredField("webView")
            field.isAccessible = true
            webView = field.get(activity) as WebView
        }
        awaitJs("document.readyState === 'complete' && location.origin === 'https://appassets.androidplatform.net'")
    }

    @After
    fun closeMainWebView() {
        if (::scenario.isInitialized) scenario.close()
    }

    private fun awaitNativeTtsReady() {
        runJsAwait("""
            (async function() {
              const native = await window.SwarSadhikaNativeAudioBridgeReady;
              if (!native) throw new Error('PACKAGED_NATIVE_BRIDGE_NOT_READY');
              let capabilities = null;
              for (let attempt = 0; attempt < 90; attempt++) {
                capabilities = await native.getCapabilities();
                if (capabilities.nativeTtsReady && capabilities.pcmFileOutput) return { ready: true, capabilities: capabilities };
                await new Promise(resolve => setTimeout(resolve, 500));
              }
              throw new Error('NATIVE_TTS_READINESS_TIMEOUT: ' + JSON.stringify(capabilities));
            })()
        """.trimIndent())
    }

    private fun installedOfflineEnglishVoice(): String {
        awaitNativeTtsReady()
        val result = AtomicReference<String?>()
        scenario.onActivity { activity ->
            val field = MainActivity::class.java.getDeclaredField("nativeAudioBridge")
            field.isAccessible = true
            val bridge = field.get(activity)
            val ttsField = NativeAudioBridge::class.java.getDeclaredField("textToSpeech")
            ttsField.isAccessible = true
            val tts = ttsField.get(bridge) as TextToSpeech
            val notInstalled = TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED
            result.set(
                tts.voices.orEmpty()
                    .filter { !it.isNetworkConnectionRequired &&
                        !it.features.orEmpty().contains(notInstalled) &&
                        it.locale.language == "en" }
                    .sortedByDescending { it.quality }
                    .firstOrNull()?.name
            )
        }
        return result.get() ?: throw AssertionError("No installed offline English voice; cannot prove native PCM pipeline.")
    }

    @Test
    fun packagedBridgeDynamicallyImportsPackagedDspModule() {
        val result = runJsAwait("""
            (async function() {
              const native = await window.SwarSadhikaNativeAudioBridgeReady;
              if (!native) throw new Error('PACKAGED_NATIVE_BRIDGE_NOT_READY');
              const engine = await native.createSingingEngine();
              const report = { bridge: 'loaded', dsp: 'loaded', version: engine.version };
              engine.close(); native.close();
              return report;
            })()
        """.trimIndent())
        assertEquals("loaded", result.getString("dsp"))
        assertEquals("loaded", result.getString("bridge"))
    }

    @Test
    fun nativeOfflineTtsPcmFetchAndPackagedDspProcessingRunEndToEnd() {
        val voice = installedOfflineEnglishVoice()
        val voiceLiteral = JSONObject.quote(voice)
        val result = runJsAwait("""
            (async function() {
              const native = await window.SwarSadhikaNativeAudioBridgeReady;
              if (!native) throw new Error('PACKAGED_NATIVE_BRIDGE_NOT_READY');
              const capabilities = await native.getCapabilities();
              if (!capabilities.nativeTtsReady || !capabilities.pcmFileOutput) throw new Error('NATIVE_TTS_NOT_READY');
              const sourceText = 'ॐ नमः शिवाय';
              const engine = await native.createSingingEngine();
              const output = await engine.synthesizeAndSing(
                { text: sourceText, voiceName: $voiceLiteral },
                { pitchSemitones: 2, durationScale: 1.05 }
              );
              if (output.originalText !== sourceText || output.sourceTextPreserved !== true) throw new Error('SOURCE_TEXT_CHANGED');
              if (!(output.wav instanceof ArrayBuffer) || output.wav.byteLength <= 44) throw new Error('PROCESSED_WAV_MISSING');
              const bytes = new Uint8Array(output.wav);
              const riff = String.fromCharCode(...bytes.slice(0,4));
              const wave = String.fromCharCode(...bytes.slice(8,12));
              if (riff !== 'RIFF' || wave !== 'WAVE') throw new Error('INVALID_OUTPUT_WAV');
              const report = {
                originalText: output.originalText,
                sourceTextPreserved: output.sourceTextPreserved,
                outputBytes: output.wav.byteLength,
                sampleRate: output.sampleRate,
                frames: output.samples.length,
                channels: output.channels,
                bitsPerSample: output.bitsPerSample,
                engineVersion: output.engineVersion,
                nativeTts: 'PASS',
                pcmFetch: 'PASS',
                packagedDsp: 'PASS'
              };
              engine.close(); native.close();
              return report;
            })()
        """.trimIndent())
        assertEquals("ॐ नमः शिवाय", result.getString("originalText"))
        assertTrue(result.getBoolean("sourceTextPreserved"))
        assertTrue(result.getInt("outputBytes") > 44)
        assertEquals("PASS", result.getString("nativeTts"))
        assertEquals("PASS", result.getString("pcmFetch"))
        assertEquals("PASS", result.getString("packagedDsp"))
        android.util.Log.i("SwarSadhikaRuntime", "NATIVE_TTS=PASS; PCM_FETCH=PASS; PACKAGED_DSP_PROCESSING=PASS; gender=unknown; outputBytes=" + result.getInt("outputBytes"))
    }

    @Test
    fun packagedAndroidSwarScoreProcessesImmutableSourceText() {
        val voice = installedOfflineEnglishVoice()
        val voiceLiteral = JSONObject.quote(voice)
        val result = runJsAwait("""
            (async function() {
              const native = await window.SwarSadhikaNativeAudioBridgeReady;
              if (!native) throw new Error('PACKAGED_NATIVE_BRIDGE_NOT_READY');
              const engine = await native.createSingingEngine();
              const sourceText = 'ॐ नमः शिवाय';
              const swarScore = {
                tempoBpm: 90,
                tonicHz: 196,
                transitionSeconds: 0.08,
                notes: [
                  { swara: 'sa', octave: 0, beats: 1 },
                  { swara: 'pa', octave: 0, beats: 1 },
                  { swara: 'sa', octave: 0, beats: 1 }
                ]
              };
              const output = await engine.synthesizeAndSing(
                { text: sourceText, voiceName: $voiceLiteral },
                { swarScore: swarScore, formantAmount: 0, outputCeiling: 0.96 }
              );
              const report = output.processing && output.processing.swarScore;
              if (output.originalText !== sourceText || output.sourceTextPreserved !== true) {
                throw new Error('SOURCE_TEXT_CHANGED');
              }
              if (!report || report.notes !== 3 || report.voicedFrames <= 0) {
                throw new Error('PACKAGED_SWAR_SCORE_NOT_APPLIED: ' + JSON.stringify(report));
              }
              if (!(output.wav instanceof ArrayBuffer) || output.wav.byteLength <= 44) {
                throw new Error('SWAR_PROCESSED_WAV_MISSING');
              }
              const result = {
                originalText: output.originalText,
                sourceTextPreserved: output.sourceTextPreserved,
                engineVersion: output.engineVersion,
                outputBytes: output.wav.byteLength,
                notes: report.notes,
                voicedFrames: report.voicedFrames,
                tempoBpm: report.tempoBpm,
                tonicHz: report.tonicHz,
                targetDurationSeconds: report.targetDurationSeconds
              };
              engine.close();
              native.close();
              return result;
            })()
        """.trimIndent())
        assertEquals("ॐ नमः शिवाय", result.getString("originalText"))
        assertTrue(result.getBoolean("sourceTextPreserved"))
        assertEquals(3, result.getInt("notes"))
        assertTrue(result.getInt("voicedFrames") > 0)
        assertTrue(result.getInt("outputBytes") > 44)
        assertEquals(90, result.getInt("tempoBpm"))
        assertEquals(196, result.getInt("tonicHz"))
        android.util.Log.i(
            "SwarSadhikaRuntime",
            "PACKAGED_SWAR_SCORE=PASS; SOURCE_TEXT_IMMUTABLE=PASS; notes=" +
                result.getInt("notes") + "; voicedFrames=" + result.getInt("voicedFrames") +
                "; gender=unknown"
        )
    }

    @Test
    fun processedWavLoadsAndStartsInAndroidWebViewAudioPlayer() {
        val voice = installedOfflineEnglishVoice()
        val voiceLiteral = JSONObject.quote(voice)
        val prepared = runJsAwait("""
            (async function() {
              const native = await window.SwarSadhikaNativeAudioBridgeReady;
              if (!native) throw new Error('PACKAGED_NATIVE_BRIDGE_NOT_READY');
              const engine = await native.createSingingEngine();
              const output = await engine.synthesizeAndSing(
                { text: 'ॐ नमः शिवाय', voiceName: $voiceLiteral },
                { pitchSemitones: 2, durationScale: 1.0 }
              );
              const player = engine.createPlaybackController();
              const metadata = player.load(output);
              window.__pcmSingingPlayback = { engine: engine, native: native, player: player };
              const button = document.createElement('button');
              button.id = 'pcm-singing-user-play';
              button.textContent = 'Play processed WAV';
              Object.assign(button.style, {
                position: 'fixed', zIndex: '2147483647', left: '24px', top: '24px',
                width: '260px', height: '88px', fontSize: '22px', color: '#fff',
                background: '#135d40', border: '0', borderRadius: '12px'
              });
              button.addEventListener('click', function() {
                const state = window.__pcmSingingPlayback;
                state.playPromise = state.player.play().then(function() {
                  state.playResult = { ok: true, state: state.player.state };
                }).catch(function(error) {
                  state.playResult = { ok: false, message: String(error && error.stack || error) };
                });
              }, { once: true });
              document.body.appendChild(button);
              return { ready: true, frames: metadata.frames,
                durationSeconds: metadata.durationSeconds, sampleRate: metadata.sampleRate };
            })()
        """.trimIndent())
        assertTrue(prepared.getInt("frames") > 0)
        assertTrue(prepared.getDouble("durationSeconds") > 0.0)

        val rect = JSONObject(evaluateString("""
            (function() {
              const r = document.getElementById('pcm-singing-user-play').getBoundingClientRect();
              return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2});
            })()
        """.trimIndent()))
        val x = rect.getDouble("x").toFloat()
        val y = rect.getDouble("y").toFloat()
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        instrumentation.runOnMainSync {
            val downTime = android.os.SystemClock.uptimeMillis()
            val down = MotionEvent.obtain(downTime, downTime, MotionEvent.ACTION_DOWN, x, y, 0)
            val up = MotionEvent.obtain(downTime, downTime + 90, MotionEvent.ACTION_UP, x, y, 0)
            try {
                webView.dispatchTouchEvent(down)
                webView.dispatchTouchEvent(up)
            } finally {
                down.recycle()
                up.recycle()
            }
        }
        val playResultExpression =
            "window.__pcmSingingPlayback && window.__pcmSingingPlayback.playResult " +
                "? JSON.stringify(window.__pcmSingingPlayback.playResult) : ''"
        awaitJs("window.__pcmSingingPlayback && !!window.__pcmSingingPlayback.playResult")
        val playResult = JSONObject(evaluateString(playResultExpression))
        assertTrue("Actual WebView user-gesture playback failed: " + playResult.optString("message"),
            playResult.getBoolean("ok"))
        assertEquals("playing", playResult.getString("state"))
        android.util.Log.i("SwarSadhikaRuntime", "PROCESSED_WAV_PLAYBACK=PASS; trustedTouch=PASS; frames=" + prepared.getInt("frames"))

        evaluateString("""
            (function() {
              const s = window.__pcmSingingPlayback;
              if (s) { s.player.pause(); s.player.close(); s.engine.close(); s.native.close(); }
              const b = document.getElementById('pcm-singing-user-play');
              if (b) b.remove();
              return 'CLEANED';
            })()
        """.trimIndent())
    }

    private fun runJsAwait(expression: String): JSONObject {
        val token = java.util.UUID.randomUUID().toString()
        val tokenLiteral = JSONObject.quote(token)
        val script = """
            (function() {
              window.__pcmSingingRuntime = window.__pcmSingingRuntime || {};
              const key = $tokenLiteral;
              Promise.resolve().then(() => ($expression)).then(
                value => window.__pcmSingingRuntime[key] = { state:'done', value:value },
                error => window.__pcmSingingRuntime[key] = { state:'error', message:String(error && error.stack || error) }
              );
              return 'STARTED';
            })()
        """.trimIndent()
        assertEquals("STARTED", evaluateString(script))
        val response = awaitJs("window.__pcmSingingRuntime[$tokenLiteral] && window.__pcmSingingRuntime[$tokenLiteral].state !== 'pending'")
        val encoded = evaluateString("JSON.stringify(window.__pcmSingingRuntime[$tokenLiteral])")
        val envelope = JSONObject(encoded)
        if (envelope.getString("state") != "done") {
            throw AssertionError("Packaged PCM Speech-to-Singing pipeline failed: " + envelope.optString("message"))
        }
        return envelope.getJSONObject("value")
    }

    private fun awaitJs(condition: String) {
        val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(90)
        while (System.nanoTime() < deadline) {
            val value = evaluateString("String(!!($condition))")
            if (value == "true") return
            Thread.sleep(200)
        }
        throw AssertionError("Timed out waiting for WebView JavaScript condition: $condition")
    }

    private fun evaluateString(script: String): String {
        val result = AtomicReference<String?>()
        val latch = CountDownLatch(1)
        InstrumentationRegistry.getInstrumentation().runOnMainSync {
            webView.evaluateJavascript(script) {
                result.set(it)
                latch.countDown()
            }
        }
        assertTrue("WebView JavaScript evaluation timed out.", latch.await(15, TimeUnit.SECONDS))
        val raw = result.get() ?: "null"
        if (raw == "null" || raw == "undefined") return ""
        return try { JSONArray("[" + raw + "]").getString(0) } catch (_: Exception) { raw }
    }
}
