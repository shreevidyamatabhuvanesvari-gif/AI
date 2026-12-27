package com.swarsadhika.ai

import android.webkit.WebView
import android.speech.tts.TextToSpeech
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

@RunWith(AndroidJUnit4::class)
class NativeBridgeInstrumentedTest {
    private lateinit var scenario: ActivityScenario<MainActivity>
    private lateinit var webView: WebView
    private var restoreEmulatorNetwork = false

    @Before
    fun launchMainApp() {
        scenario = ActivityScenario.launch(MainActivity::class.java)
        scenario.onActivity { activity ->
            val field = MainActivity::class.java.getDeclaredField("webView")
            field.isAccessible = true
            webView = field.get(activity) as WebView
        }
        waitForMainPage()
    }

    @After
    fun closeMainApp() {
        if (restoreEmulatorNetwork) {
            setEmulatorNetworkEnabled(true)
            restoreEmulatorNetwork = false
        }
        if (::scenario.isInitialized) scenario.close()
    }

    /**
     * The public bridge catalogue only marks network-required voices. Android also
     * exposes KEY_FEATURE_NOT_INSTALLED, which must be checked before a voice is
     * selected for a genuinely local synthesis test.
     */
    private fun installedOfflineEnglishVoiceNames(): List<String> {
        val names = AtomicReference<List<String>>(emptyList())
        scenario.onActivity { activity ->
            val bridgeField = MainActivity::class.java.getDeclaredField("nativeAudioBridge")
            bridgeField.isAccessible = true
            val bridge = bridgeField.get(activity)
            val ttsField = NativeAudioBridge::class.java.getDeclaredField("textToSpeech")
            ttsField.isAccessible = true
            val textToSpeech = ttsField.get(bridge) as TextToSpeech
            val notInstalledFeature = TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED
            names.set(
                textToSpeech.voices.orEmpty()
                    .filter { voice ->
                        !voice.isNetworkConnectionRequired &&
                            !voice.features.orEmpty().contains(notInstalledFeature) &&
                            voice.locale.language == "en"
                    }
                    .sortedWith(
                        compareByDescending<android.speech.tts.Voice> { it.quality }
                            .thenBy { it.latency }
                    )
                    .map { it.name }
            )
        }
        return names.get()
    }

    private fun setEmulatorNetworkEnabled(enabled: Boolean) {
        val command = if (enabled) {
            "svc wifi enable; svc data enable"
        } else {
            "svc wifi disable; svc data disable"
        }
        InstrumentationRegistry.getInstrumentation().uiAutomation
            .executeShellCommand(command).close()
        Thread.sleep(1500)
    }

    private fun runPackagedPcmFetchCancellationScenario(action: String): JSONObject {
        val script = """
            (async function(action) {
              const module = await import('./assets/js/native/native-audio-bridge.js');
              const originalHost = window.SwarSadhikaAndroid;
              let messageListener = null;
              const nativeHost = {
                addEventListener: function(type, listener) {
                  if (type === 'message') messageListener = listener;
                },
                removeEventListener: function(type, listener) {
                  if (type === 'message' && messageListener === listener) messageListener = null;
                },
                postMessage: function(encoded) {
                  const request = JSON.parse(encoded);
                  if (request.command === 'tts.cancel') {
                    setTimeout(function() {
                      if (messageListener) {
                        messageListener({
                          origin: location.origin,
                          data: JSON.stringify({
                            id: request.id,
                            ok: true,
                            result: { cancelled: true }
                          })
                        });
                      }
                    }, 0);
                  }
                }
              };
              window.SwarSadhikaAndroid = nativeHost;
              let fetchStarted = false;
              let fetchAborted = false;
              const bridge = module.mountNativeAudioBridge({
                window: window,
                document: document,
                nativeHost: nativeHost,
                expectedOrigin: location.origin,
                fetchImpl: function(url, options) {
                  fetchStarted = true;
                  return new Promise(function(resolve, reject) {
                    if (options.signal.aborted) {
                      fetchAborted = true;
                      reject(new DOMException('Aborted', 'AbortError'));
                      return;
                    }
                    options.signal.addEventListener('abort', function() {
                      fetchAborted = true;
                      reject(new DOMException('Aborted', 'AbortError'));
                    }, { once: true });
                  });
                }
              });
              const pcmUrl = location.origin +
                '/native-pcm/123e4567-e89b-42d3-a456-426614174000.wav';
              const fetchTask = bridge.fetchPcm(pcmUrl, {
                timeoutMs: action === 'timeout' ? 50 : 10000
              }).then(function() {
                return { resolved: true, code: null };
              }).catch(function(error) {
                return { resolved: false, code: error && error.code, name: error && error.name };
              });
              for (let attempt = 0; attempt < 50 && !fetchStarted; attempt++) {
                await new Promise(resolve => setTimeout(resolve, 10));
              }
              if (!fetchStarted) throw new Error('PCM_FETCH_DID_NOT_START');
              if (action === 'cancel') {
                await bridge.cancel();
              } else if (action === 'close') {
                bridge.close();
              }
              const fetchResult = await fetchTask;
              if (action !== 'close') bridge.close();
              if (originalHost) window.SwarSadhikaAndroid = originalHost;
              return JSON.stringify({
                action: action,
                fetchStarted: fetchStarted,
                fetchAborted: fetchAborted,
                fetchResult: fetchResult
              });
            })(${orgLiteral}).then(function(value) {
              window.__swarPcmAbortTest = { state: 'done', value: value };
            }).catch(function(error) {
              window.__swarPcmAbortTest = {
                state: 'error',
                message: String(error && error.stack || error)
              };
            });
            'STARTED'
        """.trimIndent().replace("}) action)", "}) " + org.json.JSONObject.quote(action) + ")")
        assertEquals("STARTED", evaluateJavaScriptString(script))
        val encoded = awaitJavaScriptString(
            "window.__swarPcmAbortTest && window.__swarPcmAbortTest.state !== 'pending' " +
                "? JSON.stringify(window.__swarPcmAbortTest) : ''",
            30000
        )
        val outer = JSONObject(encoded)
        assertEquals("done", outer.getString("state"))
        return JSONObject(outer.getString("value"))
    }

    @Test
    fun packagedNativeAudioBridgeStopAbortsActivePcmFetch() {
        val result = runPackagedPcmFetchCancellationScenario("cancel")
        assertTrue("The actual packaged bridge must start the PCM fetch.", result.getBoolean("fetchStarted"))
        assertTrue("Stop must abort the active fetch signal.", result.getBoolean("fetchAborted"))
        val fetchResult = result.getJSONObject("fetchResult")
        assertFalse("Cancelled PCM fetch must not resolve successfully.", fetchResult.getBoolean("resolved"))
        assertEquals("PCM_FETCH_ABORTED", fetchResult.getString("code"))
        android.util.Log.i("SwarSadhikaRuntime", "PACKAGED_PCM_FETCH_ABORT=PASS; ERROR=PCM_FETCH_ABORTED")
    }

    @Test
    fun packagedNativeAudioBridgeCloseAbortsActivePcmFetch() {
        val result = runPackagedPcmFetchCancellationScenario("close")
        assertTrue(result.getBoolean("fetchStarted"))
        assertTrue("Bridge close must abort the active fetch signal.", result.getBoolean("fetchAborted"))
        val fetchResult = result.getJSONObject("fetchResult")
        assertFalse(fetchResult.getBoolean("resolved"))
        assertEquals("BRIDGE_CLOSED", fetchResult.getString("code"))
        android.util.Log.i("SwarSadhikaRuntime", "PACKAGED_PCM_FETCH_CLOSE_ABORT=PASS; ERROR=BRIDGE_CLOSED")
    }

    @Test
    fun packagedNativeAudioBridgeClassifiesPcmFetchTimeoutSeparately() {
        val result = runPackagedPcmFetchCancellationScenario("timeout")
        assertTrue(result.getBoolean("fetchStarted"))
        assertTrue("Timeout must abort the active fetch signal.", result.getBoolean("fetchAborted"))
        val fetchResult = result.getJSONObject("fetchResult")
        assertFalse(fetchResult.getBoolean("resolved"))
        assertEquals("PCM_FETCH_TIMEOUT", fetchResult.getString("code"))
        android.util.Log.i("SwarSadhikaRuntime", "PACKAGED_PCM_FETCH_TIMEOUT=PASS; ERROR=PCM_FETCH_TIMEOUT")
    }

    @Test
    fun mainActivityLoadsTrustedPackagedPageAndInjectedBridge() {
        val page = JSONObject(
            awaitJavaScriptString(
                "JSON.stringify({href:location.href,origin:location.origin,ready:document.readyState,bridge:typeof window.SwarSadhikaAndroid})",
                30000
            )
        )
        assertEquals("https://appassets.androidplatform.net/assets/index.html", page.getString("href"))
        assertEquals("https://appassets.androidplatform.net", page.getString("origin"))
        assertEquals("complete", page.getString("ready"))
        assertEquals("object", page.getString("bridge"))
    }

    @Test
    fun trustedMainFrameWebMessageRoundTripAndOfflineVoiceCatalog() {
        val capabilities = awaitBridgeSuccess("bridge.capabilities", null, 30000)
        val capabilityResult = capabilities.getJSONObject("result")
        assertEquals("SwarSadhikaAndroid", capabilityResult.getString("name"))
        assertTrue(capabilityResult.getInt("protocolVersion") > 0)
        assertTrue(capabilityResult.getBoolean("networkVoiceSelection"))
        assertTrue(capabilityResult.has("networkVoiceCount"))
        assertTrue(capabilityResult.has("networkSynthesis"))
        assertFalse(capabilityResult.getBoolean("genderDetection"))
        assertEquals("user-audition-required", capabilityResult.getString("genderSelection"))

        val catalog = awaitBridgeSuccess("tts.listVoices", null, 30000)
        val voices = catalog.getJSONObject("result").getJSONArray("voices")
        var observedNetworkVoices = 0
        var observedOfflineVoices = 0
        for (index in 0 until voices.length()) {
            val voice = voices.getJSONObject(index)
            if (voice.getBoolean("networkRequired")) observedNetworkVoices++ else observedOfflineVoices++
        }

        // Voice discovery can complete after the first capability snapshot.
        // Read a fresh snapshot after the catalog is returned; do not compare
        // an initialization-time count with a later, fully initialized catalog.
        val readyCapabilities = awaitBridgeSuccess("bridge.capabilities", null, 30000)
            .getJSONObject("result")
        assertTrue(readyCapabilities.getBoolean("nativeTtsReady"))
        assertEquals(observedOfflineVoices, readyCapabilities.getInt("offlineVoiceCount"))
        assertEquals(observedNetworkVoices, readyCapabilities.getInt("networkVoiceCount"))
        assertEquals(observedOfflineVoices > 0, readyCapabilities.getBoolean("offlineSynthesis"))
        assertEquals(observedNetworkVoices > 0, readyCapabilities.getBoolean("networkSynthesis"))
        assertTrue(readyCapabilities.getBoolean("pcmFileOutput"))

        android.util.Log.i("SwarSadhikaRuntime",
            "WEBMESSAGE_ROUND_TRIP=PASS; OFFLINE_VOICE_CATALOG=PASS; " +
                "TTS_READY_CAPABILITIES=PASS; voiceCount=" + voices.length())
    }

    @Test
    fun networkVoiceSelectionRequiresExplicitMatchingModeAndPreservesSanskritPcm() {
        val catalog = awaitBridgeSuccess("tts.listVoices", null, 30000)
            .getJSONObject("result").getJSONArray("voices")
        val networkVoices = (0 until catalog.length()).map { catalog.getJSONObject(it) }
            .filter { it.getBoolean("networkRequired") }
        val hindiSanskritNetworkVoices = networkVoices.filter {
            val language = it.optString("language").lowercase()
            language.startsWith("hi") || language.startsWith("sa")
        }
        if (hindiSanskritNetworkVoices.isEmpty()) {
            android.util.Log.w("SwarSadhikaRuntime", "NETWORK_TTS_GATE_PENDING: Android provider exposes no Hindi/Sanskrit network-required voice in this emulator.")
            return
        }

        val selected = hindiSanskritNetworkVoices.first()
        val voiceName = selected.getString("name")
        val language = selected.getString("language")
        val sourceText = "ॐ नमः शिवाय"

        val mismatch = JSONObject().put("text", sourceText).put("voiceName", voiceName)
            .put("synthesisOptions", JSONObject().put("networkRequired", false))
        val rejected = sendBridgeRequest("tts.synthesize", mismatch, 30000)
        assertFalse("Network voice must never be accepted as offline.", rejected.optBoolean("ok"))
        assertEquals("VOICE_MODE_MISMATCH", rejected.optJSONObject("error")?.optString("code"))

        restoreEmulatorNetwork = true
        setEmulatorNetworkEnabled(true)
        val payload = JSONObject().put("text", sourceText).put("voiceName", voiceName)
            .put("synthesisOptions", JSONObject().put("networkRequired", true))
        val response = sendBridgeRequest("tts.synthesize", payload, 120000)
        assertTrue("Android Network TTS synthesis failed for $voiceName ($language): $response", response.optBoolean("ok"))
        val result = response.getJSONObject("result")
        assertTrue(result.getBoolean("sourceTextPreserved"))
        assertEquals("wav", result.getString("container"))
        assertEquals("pcm", result.getString("encoding"))
        assertTrue(result.getLong("dataBytes") > 0L)
        val fetched = fetchPcmFromWebView(result.getString("pcmUrl"))
        assertTrue(fetched.getBoolean("ok"))
        assertEquals("RIFF", fetched.getString("riff"))
        assertEquals("WAVE", fetched.getString("wave"))
        android.util.Log.i("SwarSadhikaRuntime", "NETWORK_TTS_PCM=PASS; voice=" + voiceName + "; language=" + language + "; bytes=" + fetched.getInt("byteLength"))
    }

    @Test
    fun offlineTtsProducesFetchablePcmWavThroughWebViewAssetLoader() {
        val catalog = awaitBridgeSuccess("tts.listVoices", null, 30000)
        val voices = catalog.getJSONObject("result").getJSONArray("voices")
        assumeTrue(
            "RUNTIME_GATE_PENDING: emulator has no installed offline TTS voice; no gender is inferred.",
            voices.length() > 0
        )

        val bridgeVoiceNames = (0 until voices.length()).map { index ->
            voices.getJSONObject(index).getString("name")
        }.toSet()
        val candidates = installedOfflineEnglishVoiceNames()
            .filter { it in bridgeVoiceNames }
        assertTrue(
            "No installed, network-independent Hindi/Sanskrit voice is available. " +
                "The catalogue alone is not proof that voice data is installed.",
            candidates.isNotEmpty()
        )

        // Exercise local synthesis with Wi-Fi/mobile data disabled; @After restores it.
        restoreEmulatorNetwork = true
        setEmulatorNetworkEnabled(false)

        val sourceText = "This is a local offline audio pipeline test."
        var successfulSynthesis: JSONObject? = null
        var selectedVoiceName = ""
        val synthesisFailures = mutableListOf<String>()
        for (voiceName in candidates) {
            val payload = JSONObject().put("text", sourceText).put("voiceName", voiceName)
            val response = sendBridgeRequest("tts.synthesize", payload, 90000)
            if (response.optBoolean("ok")) {
                successfulSynthesis = response
                selectedVoiceName = voiceName
                break
            }
            val error = response.optJSONObject("error")
            val code = error?.optString("code") ?: "UNKNOWN"
            synthesisFailures += voiceName + ":" + code
        }
        val synthesis = successfulSynthesis
            ?: throw AssertionError(
                "Every installed offline English voice failed native TTS synthesis: " +
                    synthesisFailures.joinToString()
            )
        val result = synthesis.getJSONObject("result")

        assertTrue(result.getBoolean("sourceTextPreserved"))
        assertEquals("wav", result.getString("container"))
        assertEquals("pcm", result.getString("encoding"))
        assertTrue(result.getInt("channels") in 1..2)
        assertTrue(result.getInt("sampleRate") in 8000..192000)
        assertTrue(result.getInt("bitsPerSample") in listOf(8, 16, 24, 32))
        assertTrue(result.getLong("dataBytes") > 0L)

        val pcmUrl = result.getString("pcmUrl")
        assertTrue(pcmUrl.startsWith("https://appassets.androidplatform.net/native-pcm/"))
        val fetched = fetchPcmFromWebView(pcmUrl)
        assertTrue(fetched.getBoolean("ok"))
        assertEquals(200, fetched.getInt("status"))
        assertTrue(fetched.getString("contentType").startsWith("audio/wav"))
        assertTrue(fetched.getInt("byteLength") > 44)
        assertEquals("RIFF", fetched.getString("riff"))
        assertEquals("WAVE", fetched.getString("wave"))

        android.util.Log.i("SwarSadhikaRuntime",
            "OFFLINE_ENGLISH_TTS_WAV=PASS; NETWORK_DISABLED_REQUESTED=PASS; PCM_ASSET_FETCH=PASS; voice=" +
                selectedVoiceName + "; gender=unknown; bytes=" + fetched.getInt("byteLength"))
    }

    private fun waitForMainPage() {
        val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(45)
        var lastState = "not evaluated"
        while (System.nanoTime() < deadline) {
            lastState = awaitJavaScriptString(
                "JSON.stringify({ready:document.readyState,origin:location.origin,bridge:typeof window.SwarSadhikaAndroid})",
                10000
            )
            val state = JSONObject(lastState)
            if (state.optString("ready") == "complete" &&
                state.optString("origin") == "https://appassets.androidplatform.net" &&
                state.optString("bridge") == "object") return
            Thread.sleep(250)
        }
        throw AssertionError("Main packaged WebView page/bridge did not become ready: " + lastState)
    }

    private fun awaitBridgeSuccess(
        command: String,
        payload: JSONObject?,
        timeoutMillis: Long
    ): JSONObject {
        val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMillis)
        var lastResponse = JSONObject()
        do {
            lastResponse = sendBridgeRequest(command, payload, minOf(timeoutMillis, 15000L))
            if (lastResponse.optBoolean("ok")) return lastResponse
            val code = lastResponse.optJSONObject("error")?.optString("code").orEmpty()
            if (code != "TTS_NOT_READY") {
                throw AssertionError("Native Bridge command " + command + " failed: " + lastResponse)
            }
            Thread.sleep(500)
        } while (System.nanoTime() < deadline)
        throw AssertionError("Native Bridge command " + command + " stayed TTS_NOT_READY: " + lastResponse)
    }

    private fun sendBridgeRequest(
        command: String,
        payload: JSONObject?,
        timeoutMillis: Long
    ): JSONObject {
        val requestId = UUID.randomUUID().toString()
        val request = JSONObject().put("id", requestId).put("command", command)
        if (payload != null) request.put("payload", payload)
        val requestLiteral = JSONObject.quote(request.toString())
        val idLiteral = JSONObject.quote(requestId)
        val sendScript = """
            (function() {
              var bridge = window.SwarSadhikaAndroid;
              if (!bridge || typeof bridge.postMessage !== "function") return "NO_BRIDGE";
              window.__swarNativeReplies = window.__swarNativeReplies || {};
              var requestId = $idLiteral;
              var listener = function(event) {
                var data = event.data;
                if (typeof data === "string") {
                  try { data = JSON.parse(data); } catch (ignored) {}
                }
                if (data && data.id === requestId) {
                  bridge.removeEventListener("message", listener);
                  window.__swarNativeReplies[requestId] = data;
                }
              };
              bridge.addEventListener("message", listener);
              bridge.postMessage($requestLiteral);
              return "SENT";
            })()
        """.trimIndent()
        assertEquals("SENT", evaluateJavaScriptString(sendScript))

        val responseScript =
            "window.__swarNativeReplies && window.__swarNativeReplies[" +
                idLiteral + "] ? JSON.stringify(window.__swarNativeReplies[" + idLiteral + "]) : ''"
        return JSONObject(awaitJavaScriptString(responseScript, timeoutMillis))
    }

    private fun fetchPcmFromWebView(url: String): JSONObject {
        val urlLiteral = JSONObject.quote(url)
        val script = """
            (function() {
              window.__swarPcmFetch = {state:"pending"};
              fetch($urlLiteral, {cache:"no-store"}).then(async function(response) {
                var buffer = await response.arrayBuffer();
                var bytes = new Uint8Array(buffer);
                var ascii = function(start, length) {
                  var value = "";
                  for (var index = start; index < start + length; index++) {
                    value += String.fromCharCode(bytes[index] || 0);
                  }
                  return value;
                };
                window.__swarPcmFetch = {
                  state:"done",
                  ok:response.ok,
                  status:response.status,
                  contentType:response.headers.get("Content-Type") || "",
                  byteLength:bytes.length,
                  riff:ascii(0, 4),
                  wave:ascii(8, 4)
                };
              }).catch(function(error) {
                window.__swarPcmFetch = {state:"error",message:String(error)};
              });
              return "STARTED";
            })()
        """.trimIndent()
        assertEquals("STARTED", evaluateJavaScriptString(script))
        val encoded = awaitJavaScriptString(
            "window.__swarPcmFetch && window.__swarPcmFetch.state !== 'pending' " +
                "? JSON.stringify(window.__swarPcmFetch) : ''",
            30000
        )
        val result = JSONObject(encoded)
        assertEquals("done", result.getString("state"))
        return result
    }

    private fun evaluateJavaScriptString(script: String): String {
        val result = AtomicReference<String?>()
        val latch = CountDownLatch(1)
        InstrumentationRegistry.getInstrumentation().runOnMainSync {
            webView.evaluateJavascript(script) { value ->
                result.set(value)
                latch.countDown()
            }
        }
        assertTrue("WebView JavaScript evaluation timed out.", latch.await(10, TimeUnit.SECONDS))
        val raw = result.get() ?: "null"
        if (raw == "null" || raw == "undefined") return ""
        return try {
            JSONArray("[" + raw + "]").getString(0)
        } catch (_: Exception) {
            raw
        }
    }

    private fun awaitJavaScriptString(script: String, timeoutMillis: Long): String {
        val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMillis)
        var lastValue = ""
        do {
            lastValue = evaluateJavaScriptString(script)
            if (lastValue.isNotBlank() && lastValue != "null" && lastValue != "undefined") return lastValue
            Thread.sleep(200)
        } while (System.nanoTime() < deadline)
        throw AssertionError("Timed out waiting for JavaScript condition; last value=" + lastValue)
    }
}
