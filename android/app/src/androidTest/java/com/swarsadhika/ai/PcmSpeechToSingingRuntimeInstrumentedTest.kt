package com.swarsadhika.ai

import android.speech.tts.TextToSpeech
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
    fun processedWavLoadsAndStartsInAndroidWebViewAudioPlayer() {
        val voice = installedOfflineEnglishVoice()
        val voiceLiteral = JSONObject.quote(voice)
        val result = runJsAwait("""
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
              await player.play();
              const report = {
                playerState: player.state,
                frames: metadata.frames,
                durationSeconds: metadata.durationSeconds,
                sampleRate: metadata.sampleRate
              };
              player.pause(); player.close(); engine.close(); native.close();
              return report;
            })()
        """.trimIndent())
        assertEquals("playing", result.getString("playerState"))
        assertTrue(result.getInt("frames") > 0)
        assertTrue(result.getDouble("durationSeconds") > 0.0)
        android.util.Log.i("SwarSadhikaRuntime", "PROCESSED_WAV_PLAYBACK=PASS; frames=" + result.getInt("frames"))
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
