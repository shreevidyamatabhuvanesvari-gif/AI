package com.swarsadhika.ai

import android.os.ParcelFileDescriptor
import android.content.Intent
import android.speech.tts.TextToSpeech
import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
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
        if (::scenario.isInitialized) scenario.close()
    }

    /**
     * Android's public voice catalogue can include voices whose data is not installed.
     * Require both non-network voice metadata and absence of KEY_FEATURE_NOT_INSTALLED.
     */
    private fun installedOfflineHindiSanskritVoices(): Map<String, String> {
        val voices = AtomicReference<Map<String, String>>(emptyMap())
        scenario.onActivity { activity ->
            val bridgeField = MainActivity::class.java.getDeclaredField("nativeAudioBridge")
            bridgeField.isAccessible = true
            val bridge = bridgeField.get(activity)
            val ttsField = NativeAudioBridge::class.java.getDeclaredField("textToSpeech")
            ttsField.isAccessible = true
            val textToSpeech = ttsField.get(bridge) as TextToSpeech
            val notInstalledFeature = TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED
            voices.set(
                textToSpeech.voices.orEmpty()
                    .filter { voice ->
                        !voice.isNetworkConnectionRequired &&
                            !voice.features.orEmpty().contains(notInstalledFeature) &&
                            voice.locale.language.matches(Regex("^(hi|sa)$", RegexOption.IGNORE_CASE))
                    }
                    .sortedWith(
                        compareByDescending<android.speech.tts.Voice> { it.quality }
                            .thenBy { it.latency }
                            .thenBy { it.name }
                    )
                    .associate { it.name to it.locale.toLanguageTag() }
            )
        }
        return voices.get()
    }

    private fun launchTtsDataInstallerForEvidence() {
        val intent = Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).apply {
            putStringArrayListExtra(
                TextToSpeech.Engine.EXTRA_CHECK_VOICE_DATA_FOR,
                arrayListOf("hin-IND", "san-IND")
            )
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
            InstrumentationRegistry.getInstrumentation().context.startActivity(intent)
            Thread.sleep(2500)
            val dumpCommand = "uiautomator dump /sdcard/swar-tts-installer.xml >/dev/null 2>&1; cat /sdcard/swar-tts-installer.xml"
            val hierarchy = executeShellCommand(dumpCommand)
            android.util.Log.i(
                "SwarSadhikaRuntime",
                "TTS_DATA_INSTALLER_UI=" + hierarchy.take(12000)
            )
        } catch (error: Exception) {
            android.util.Log.w("SwarSadhikaRuntime", "TTS_DATA_INSTALLER_UNAVAILABLE=" + error.message)
        } finally {
            executeShellCommand("input keyevent 4")
            Thread.sleep(1000)
        }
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

        val hindiSanskritLanguages = (0 until voices.length()).map {
            voices.getJSONObject(it).optString("language")
        }.filter { it.matches(Regex("^(hi|sa)([-_].*)?$", RegexOption.IGNORE_CASE)) }
        android.util.Log.i("SwarSadhikaRuntime",
            "WEBMESSAGE_ROUND_TRIP=PASS; OFFLINE_VOICE_CATALOG=PASS; " +
                "TTS_READY_CAPABILITIES=PASS; voiceCount=" + voices.length() +
                "; hindiSanskritOfflineLanguages=" + hindiSanskritLanguages)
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
        var installedVoices = installedOfflineHindiSanskritVoices()
        if (installedVoices.isEmpty()) {
            launchTtsDataInstallerForEvidence()
            installedVoices = installedOfflineHindiSanskritVoices()
        }
        val hindiSanskritVoices = (0 until voices.length())
            .map { voices.getJSONObject(it) }
            .filter { voice ->
                val name = voice.optString("name")
                val language = voice.optString("language")
                !voice.optBoolean("networkRequired", true) &&
                    installedVoices[name] == language &&
                    language.matches(Regex("^(hi|sa)([-_].*)?$", RegexOption.IGNORE_CASE))
            }
        val selectedVoice = hindiSanskritVoices.firstOrNull {
            it.optString("language").startsWith("sa", ignoreCase = true)
        } ?: hindiSanskritVoices.firstOrNull()
        assertTrue(
            "RUNTIME_GATE_FAILURE: emulator has no installed, offline Hindi/Sanskrit voice. " +
                "Bridge catalogue languages=" +
                (0 until voices.length()).map { voices.getJSONObject(it).optString("language") }.distinct() +
                "; installed Android voices=" + installedVoices,
            selectedVoice != null
        )
        val voice = requireNotNull(selectedVoice)
        val voiceName = voice.getString("name")
        val voiceLanguage = voice.getString("language")
        assertFalse("Selected voice must not require a network.", voice.getBoolean("networkRequired"))
        assertEquals("Selected voice must be installed and locale-matched.", voiceLanguage, installedVoices[voiceName])
        assertTrue(voiceLanguage.matches(Regex("^(hi|sa)([-_].*)?$", RegexOption.IGNORE_CASE)))

        val sourceText = "ॐ नमः शिवाय"
        val payload = JSONObject().put("text", sourceText).put("voiceName", voiceName)
        try {
            setEmulatorAirplaneMode(true)
            assertEquals(
                "Airplane mode must be active before Native TTS starts.",
                "1",
                executeShellCommand("settings get global airplane_mode_on").trim()
            )

            val synthesis = awaitBridgeSuccess("tts.synthesize", payload, 90000)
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
                "OFFLINE_AIRPLANE_MODE=PASS; NATIVE_TTS_WAV=PASS; PCM_ASSET_FETCH=PASS; " +
                    "voice=" + voiceName + "; language=" + voiceLanguage +
                    "; networkRequired=false; gender=unknown; bytes=" + fetched.getInt("byteLength"))
        } finally {
            setEmulatorAirplaneMode(false)
        }
    }

    private fun executeShellCommand(command: String): String {
        val descriptor = InstrumentationRegistry.getInstrumentation().uiAutomation
            .executeShellCommand(command)
        return ParcelFileDescriptor.AutoCloseInputStream(descriptor)
            .bufferedReader()
            .use { it.readText() }
    }

    private fun setEmulatorAirplaneMode(enabled: Boolean) {
        val expected = if (enabled) "1" else "0"
        val state = if (enabled) "true" else "false"
        val wifiCommand = if (enabled) "disable" else "enable"
        val dataCommand = if (enabled) "disable" else "enable"

        // Keep each shell operation separate: UiAutomation can return an empty
        // stdout stream for a compound command even when its individual commands run.
        executeShellCommand("settings put global airplane_mode_on " + expected)
        executeShellCommand(
            "am broadcast -a android.intent.action.AIRPLANE_MODE --ez state " + state
        )
        executeShellCommand("svc wifi " + wifiCommand)
        executeShellCommand("svc data " + dataCommand)

        val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10)
        var observed = ""
        while (System.nanoTime() < deadline) {
            observed = executeShellCommand("settings get global airplane_mode_on").trim()
            if (observed == expected) {
                Thread.sleep(1000)
                return
            }
            Thread.sleep(250)
        }
        throw AssertionError(
            "Could not change emulator airplane mode. Expected " + expected +
                ", observed shell output: " + observed
        )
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
