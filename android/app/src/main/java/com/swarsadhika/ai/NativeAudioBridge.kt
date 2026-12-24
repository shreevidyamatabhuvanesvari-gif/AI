package com.swarsadhika.ai

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileInputStream
import java.io.RandomAccessFile
import java.nio.charset.StandardCharsets
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/** Android entry point and origin-restricted WebMessage bridge for the packaged app. */
class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private lateinit var nativeAudioBridge: NativeAudioBridge
    private var bridgeListenerInstalled = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        nativeAudioBridge = NativeAudioBridge(applicationContext)
        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler(ASSET_PATH_PREFIX, WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler(
                PCM_PATH_PREFIX,
                object : WebViewAssetLoader.PathHandler {
                    override fun handle(path: String): WebResourceResponse? =
                        nativeAudioBridge.openPcmAsset(path)
                }
            )
            .build()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    if (!isAllowedAppResource(request.url)) return blockedResponse()
                    return assetLoader.shouldInterceptRequest(request.url) ?: blockedResponse()
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean = !isAllowedAppResource(request.url)
            }
            webChromeClient = WebChromeClient()
        }

        // WebMessageListener is restricted to the packaged origin and top-level frame.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(
                webView,
                BRIDGE_OBJECT_NAME,
                setOf(APP_ORIGIN),
                object : WebViewCompat.WebMessageListener {
                    override fun onPostMessage(
                        view: WebView,
                        message: WebMessageCompat,
                        sourceOrigin: Uri,
                        isMainFrame: Boolean,
                        replyProxy: JavaScriptReplyProxy
                    ) {
                        if (!isMainFrame || !isTrustedOrigin(sourceOrigin)) return
                        if (message.type != WebMessageCompat.TYPE_STRING) return
                        val data = message.data ?: return
                        nativeAudioBridge.handleMessage(data, replyProxy)
                    }
                }
            )
            bridgeListenerInstalled = true
        }

        setContentView(webView)
        webView.loadUrl(APP_ENTRY_URL)
    }

    override fun onPause() {
        if (::webView.isInitialized) webView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            if (bridgeListenerInstalled) {
                WebViewCompat.removeWebMessageListener(webView, BRIDGE_OBJECT_NAME)
            }
            webView.stopLoading()
            webView.loadUrl("about:blank")
            webView.destroy()
        }
        if (::nativeAudioBridge.isInitialized) nativeAudioBridge.close()
        super.onDestroy()
    }

    private fun isAllowedAppResource(uri: Uri): Boolean {
        if (!isTrustedOrigin(uri)) return false
        val path = uri.path ?: return false
        return path.startsWith(ASSET_PATH_PREFIX) || path.startsWith(PCM_PATH_PREFIX)
    }

    private fun isTrustedOrigin(uri: Uri): Boolean =
        uri.scheme == APP_SCHEME &&
            uri.host == APP_ASSET_HOST &&
            (uri.port == -1 || uri.port == APP_HTTPS_PORT)

    private fun blockedResponse(): WebResourceResponse = WebResourceResponse(
        "text/plain",
        "UTF-8",
        403,
        "Forbidden",
        mapOf("Cache-Control" to "no-store"),
        ByteArrayInputStream(BLOCKED_RESOURCE_BODY.toByteArray(StandardCharsets.UTF_8))
    )

    private companion object {
        const val APP_SCHEME = "https"
        const val APP_ASSET_HOST = "appassets.androidplatform.net"
        const val APP_HTTPS_PORT = 443
        const val APP_ORIGIN = "https://appassets.androidplatform.net"
        const val ASSET_PATH_PREFIX = "/assets/"
        const val PCM_PATH_PREFIX = "/native-pcm/"
        const val APP_ENTRY_URL = APP_ORIGIN + ASSET_PATH_PREFIX + "index.html"
        const val BRIDGE_OBJECT_NAME = "SwarSadhikaAndroid"
        const val BLOCKED_RESOURCE_BODY = "Blocked by the local-only app policy."
    }
}

/**
 * Local Android TTS-to-WAV bridge. Only explicitly selected voices that report
 * isNetworkConnectionRequired == false are accepted. The bridge does not guess
 * a voice's gender; the user must audition and select the desired voice.
 */
class NativeAudioBridge(context: Context) {
    private data class PendingSynthesis(
        val requestId: String,
        val replyProxy: JavaScriptReplyProxy,
        val file: File
    )

    private data class WavMetadata(
        val encoding: Int,
        val channels: Int,
        val sampleRate: Long,
        val bitsPerSample: Int,
        val dataBytes: Long
    )

    private val mainHandler = Handler(Looper.getMainLooper())
    private val pending = ConcurrentHashMap<String, PendingSynthesis>()
    private val pcmFiles = ConcurrentHashMap<String, File>()
    private val appCacheDir = File(context.cacheDir, "native-pcm")
    @Volatile private var isReady = false
    @Volatile private var isClosed = false
    private lateinit var textToSpeech: TextToSpeech

    init {
        appCacheDir.mkdirs()
        textToSpeech = TextToSpeech(context.applicationContext) { status ->
            mainHandler.post {
                if (isClosed || !::textToSpeech.isInitialized) return@post
                isReady = status == TextToSpeech.SUCCESS
                if (isReady) textToSpeech.setOnUtteranceProgressListener(progressListener)
            }
        }
    }

    private val progressListener = object : UtteranceProgressListener() {
        override fun onStart(utteranceId: String) {
            // Synthesis progress is completed asynchronously by onDone or onError.
        }

        override fun onDone(utteranceId: String) {
            val operation = pending.remove(utteranceId) ?: return
            val metadata = inspectPcmWav(operation.file)
            if (metadata == null) {
                operation.file.delete()
                sendError(
                    operation.replyProxy,
                    operation.requestId,
                    "PCM_WAV_INVALID",
                    "स्थानीय TTS ने मान्य PCM WAV फ़ाइल नहीं बनाई।"
                )
                return
            }

            pcmFiles[utteranceId] = operation.file
            trimPcmCache()
            val result = JSONObject()
                .put("fileId", utteranceId)
                .put("pcmUrl", APP_ORIGIN + PCM_PATH_PREFIX + utteranceId + ".wav")
                .put("container", "wav")
                .put("encoding", "pcm")
                .put("channels", metadata.channels)
                .put("sampleRate", metadata.sampleRate)
                .put("bitsPerSample", metadata.bitsPerSample)
                .put("dataBytes", metadata.dataBytes)
                .put("sourceTextPreserved", true)
            sendSuccess(operation.replyProxy, operation.requestId, result)
        }

        override fun onError(utteranceId: String) {
            val operation = pending.remove(utteranceId) ?: return
            operation.file.delete()
            sendError(
                operation.replyProxy,
                operation.requestId,
                "TTS_SYNTHESIS_FAILED",
                "Android स्थानीय TTS ऑडियो तैयार नहीं कर सका।"
            )
        }
    }

    fun handleMessage(rawMessage: String, replyProxy: JavaScriptReplyProxy) {
        if (isClosed) return
        if (rawMessage.length > MAX_MESSAGE_CHARS) {
            sendError(replyProxy, "invalid", "MESSAGE_TOO_LARGE", "Bridge संदेश सीमा से बड़ा है।")
            return
        }

        val request = try {
            JSONObject(rawMessage)
        } catch (_: Exception) {
            sendError(replyProxy, "invalid", "INVALID_JSON", "Bridge संदेश मान्य JSON नहीं है।")
            return
        }

        val requestId = request.optString("id", "")
        if (requestId.isBlank() || requestId.length > MAX_REQUEST_ID_CHARS) {
            sendError(replyProxy, "invalid", "INVALID_REQUEST_ID", "Request ID मान्य नहीं है।")
            return
        }

        when (request.optString("command", "")) {
            "bridge.capabilities" -> sendSuccess(replyProxy, requestId, capabilitySnapshot())
            "tts.listVoices" -> listOfflineVoices(replyProxy, requestId)
            "tts.synthesize" -> synthesize(request, replyProxy, requestId)
            "tts.cancel" -> cancelSynthesis(replyProxy, requestId)
            else -> sendError(replyProxy, requestId, "UNKNOWN_COMMAND", "Bridge command समर्थित नहीं है।")
        }
    }

    private fun capabilitySnapshot(): JSONObject {
        val voices = offlineVoices()
        return JSONObject()
            .put("name", BRIDGE_OBJECT_NAME)
            .put("protocolVersion", PROTOCOL_VERSION)
            .put("nativeTtsReady", isReady)
            .put("offlineVoiceCount", voices.size)
            .put("offlineSynthesis", isReady && voices.isNotEmpty())
            .put("pcmFileOutput", isReady)
            .put("pcmUrlPrefix", PCM_PATH_PREFIX)
            .put("genderDetection", false)
            .put("genderSelection", "user-audition-required")
            .put("sourceTextMutation", false)
            .put("networkVoiceSelection", false)
    }

    private fun listOfflineVoices(replyProxy: JavaScriptReplyProxy, requestId: String) {
        if (!isReady) {
            sendError(replyProxy, requestId, "TTS_NOT_READY", "Android TextToSpeech अभी तैयार नहीं है।")
            return
        }

        val voices = JSONArray()
        offlineVoices().forEach { voice ->
            voices.put(
                JSONObject()
                    .put("name", voice.name)
                    .put("language", voice.locale.toLanguageTag())
                    .put("quality", voice.quality)
                    .put("latency", voice.latency)
                    .put("networkRequired", false)
                    .put("gender", "unknown")
            )
        }
        sendSuccess(replyProxy, requestId, JSONObject().put("voices", voices))
    }

    private fun offlineVoices(): List<Voice> {
        if (!isReady) return emptyList()
        return try {
            textToSpeech.voices
                .orEmpty()
                .filter { !it.isNetworkConnectionRequired }
                .sortedWith(compareBy<Voice>({ it.locale.toLanguageTag() }, { it.name }))
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun synthesize(
        request: JSONObject,
        replyProxy: JavaScriptReplyProxy,
        requestId: String
    ) {
        if (!isReady) {
            sendError(replyProxy, requestId, "TTS_NOT_READY", "Android TextToSpeech अभी तैयार नहीं है।")
            return
        }

        val payload = request.optJSONObject("payload") ?: JSONObject()
        val sourceText = payload.optString("text", "")
        if (sourceText.isBlank()) {
            sendError(replyProxy, requestId, "EMPTY_TEXT", "Synthesize करने के लिए मूल पाठ आवश्यक है।")
            return
        }
        if (sourceText.length > TextToSpeech.getMaxSpeechInputLength()) {
            sendError(replyProxy, requestId, "TEXT_TOO_LONG", "पाठ Android TTS की अधिकतम सीमा से बड़ा है।")
            return
        }

        val voiceName = payload.optString("voiceName", "")
        if (voiceName.isBlank()) {
            sendError(replyProxy, requestId, "VOICE_SELECTION_REQUIRED", "पहले सुनकर सत्यापित स्थानीय Voice चुनें।")
            return
        }
        val voice = offlineVoices().firstOrNull { it.name == voiceName }
        if (voice == null) {
            sendError(replyProxy, requestId, "OFFLINE_VOICE_NOT_FOUND", "चुनी हुई Voice उपलब्ध या ऑफलाइन नहीं है।")
            return
        }

        if (pending.isNotEmpty()) {
            sendError(replyProxy, requestId, "SYNTHESIS_BUSY", "एक स्थानीय TTS synthesis पहले से चल रहा है।")
            return
        }
        if (textToSpeech.setVoice(voice) != TextToSpeech.SUCCESS) {
            sendError(replyProxy, requestId, "VOICE_REJECTED", "Android TTS चुनी हुई Voice स्वीकार नहीं कर सका।")
            return
        }

        val fileId = UUID.randomUUID().toString()
        val outputFile = File(appCacheDir, fileId + ".wav")
        val operation = PendingSynthesis(requestId, replyProxy, outputFile)
        pending[fileId] = operation

        val status = try {
            // sourceText is passed verbatim: no normalization, spacing, or transliteration.
            textToSpeech.synthesizeToFile(sourceText, Bundle(), outputFile, fileId)
        } catch (_: Exception) {
            TextToSpeech.ERROR
        }
        if (status != TextToSpeech.SUCCESS) {
            pending.remove(fileId)
            outputFile.delete()
            sendError(replyProxy, requestId, "TTS_QUEUE_REJECTED", "Android TTS synthesis queue ने अनुरोध अस्वीकार किया।")
        }
    }

    private fun cancelSynthesis(replyProxy: JavaScriptReplyProxy, requestId: String) {
        if (isReady) textToSpeech.stop()
        val active = pending.entries.toList()
        active.forEach { entry ->
            if (pending.remove(entry.key) != null) {
                entry.value.file.delete()
                sendError(entry.value.replyProxy, entry.value.requestId, "CANCELLED", "स्थानीय TTS synthesis रद्द किया गया।")
            }
        }
        sendSuccess(replyProxy, requestId, JSONObject().put("cancelled", active.size))
    }

    fun openPcmAsset(path: String): WebResourceResponse {
        val token = path.removeSuffix(".wav")
        if (!UUID_TOKEN.matches(token)) return notFoundResponse()
        val file = pcmFiles[token] ?: return notFoundResponse()
        if (!file.isFile || file.length() <= WAV_HEADER_MIN_BYTES || file.length() > MAX_PCM_FILE_BYTES) {
            pcmFiles.remove(token)
            file.delete()
            return notFoundResponse()
        }

        return try {
            WebResourceResponse(
                "audio/wav",
                null,
                200,
                "OK",
                mapOf(
                    "Cache-Control" to "no-store",
                    "X-Content-Type-Options" to "nosniff"
                ),
                FileInputStream(file)
            )
        } catch (_: Exception) {
            notFoundResponse()
        }
    }

    private fun inspectPcmWav(file: File): WavMetadata? {
        if (!file.isFile || file.length() < WAV_HEADER_MIN_BYTES || file.length() > MAX_PCM_FILE_BYTES) {
            return null
        }

        return try {
            RandomAccessFile(file, "r").use { input ->
                val riff = readFourCc(input)
                val riffSize = readUInt32Le(input)
                val wave = readFourCc(input)
                if (riff != "RIFF" || wave != "WAVE" || riffSize + 8L > input.length()) return null

                var format = -1
                var channels = 0
                var sampleRate = 0L
                var bitsPerSample = 0
                var dataBytes = 0L

                while (input.filePointer + 8L <= input.length()) {
                    val chunkId = readFourCc(input)
                    val chunkSize = readUInt32Le(input)
                    val chunkStart = input.filePointer
                    if (chunkSize > input.length() - chunkStart) return null

                    if (chunkId == "fmt " && chunkSize >= 16L) {
                        format = readUInt16Le(input)
                        channels = readUInt16Le(input)
                        sampleRate = readUInt32Le(input)
                        readUInt32Le(input) // byte rate
                        readUInt16Le(input) // block alignment
                        bitsPerSample = readUInt16Le(input)
                    } else if (chunkId == "data") {
                        dataBytes = chunkSize
                    }

                    val nextChunk = chunkStart + chunkSize + (chunkSize and 1L)
                    if (nextChunk > input.length()) return null
                    input.seek(nextChunk)
                }

                val validBits = bitsPerSample == 8 || bitsPerSample == 16 ||
                    bitsPerSample == 24 || bitsPerSample == 32
                val bytesPerFrame = channels.toLong() * bitsPerSample.toLong() / 8L
                if (
                    format != PCM_FORMAT_INTEGER ||
                    channels !in 1..2 ||
                    sampleRate !in MIN_SAMPLE_RATE..MAX_SAMPLE_RATE ||
                    !validBits ||
                    bytesPerFrame <= 0L ||
                    dataBytes <= 0L ||
                    dataBytes % bytesPerFrame != 0L
                ) {
                    return null
                }

                WavMetadata(format, channels, sampleRate, bitsPerSample, dataBytes)
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun readFourCc(input: RandomAccessFile): String {
        val bytes = ByteArray(4)
        input.readFully(bytes)
        return String(bytes, StandardCharsets.US_ASCII)
    }

    private fun readUInt16Le(input: RandomAccessFile): Int =
        input.readUnsignedByte() or (input.readUnsignedByte() shl 8)

    private fun readUInt32Le(input: RandomAccessFile): Long =
        input.readUnsignedByte().toLong() or
            (input.readUnsignedByte().toLong() shl 8) or
            (input.readUnsignedByte().toLong() shl 16) or
            (input.readUnsignedByte().toLong() shl 24)

    private fun trimPcmCache() {
        while (pcmFiles.size > MAX_CACHED_PCM_FILES) {
            val oldest = pcmFiles.keys().asSequence().firstOrNull() ?: break
            pcmFiles.remove(oldest)?.delete()
        }
    }

    private fun notFoundResponse(): WebResourceResponse = WebResourceResponse(
        "text/plain",
        "UTF-8",
        404,
        "Not Found",
        mapOf("Cache-Control" to "no-store"),
        ByteArrayInputStream(ByteArray(0))
    )

    private fun sendSuccess(replyProxy: JavaScriptReplyProxy, requestId: String, result: JSONObject) {
        sendReply(replyProxy, JSONObject().put("id", requestId).put("ok", true).put("result", result))
    }

    private fun sendError(
        replyProxy: JavaScriptReplyProxy,
        requestId: String,
        code: String,
        message: String
    ) {
        sendReply(
            replyProxy,
            JSONObject()
                .put("id", requestId)
                .put("ok", false)
                .put("error", JSONObject().put("code", code).put("message", message))
        )
    }

    private fun sendReply(replyProxy: JavaScriptReplyProxy, response: JSONObject) {
        val encoded = response.toString()
        mainHandler.post {
            if (!isClosed) {
                try {
                    replyProxy.postMessage(encoded)
                } catch (_: Exception) {
                    // A navigated or destroyed WebView must not crash the Android Activity.
                }
            }
        }
    }

    fun close() {
        if (isClosed) return
        isClosed = true
        isReady = false
        if (::textToSpeech.isInitialized) {
            try {
                textToSpeech.stop()
                textToSpeech.shutdown()
            } catch (_: Exception) {
                // Shutdown is best-effort during Activity destruction.
            }
        }
        pending.values.forEach { it.file.delete() }
        pending.clear()
        pcmFiles.values.forEach { it.delete() }
        pcmFiles.clear()
        appCacheDir.deleteRecursively()
    }

    private companion object {
        const val BRIDGE_OBJECT_NAME = "SwarSadhikaAndroid"
        const val PROTOCOL_VERSION = 1
        const val APP_ORIGIN = "https://appassets.androidplatform.net"
        const val PCM_PATH_PREFIX = "/native-pcm/"
        const val PCM_FORMAT_INTEGER = 1
        const val MIN_SAMPLE_RATE = 8000L
        const val MAX_SAMPLE_RATE = 192000L
        const val MAX_MESSAGE_CHARS = 128 * 1024
        const val MAX_REQUEST_ID_CHARS = 96
        const val MAX_PCM_FILE_BYTES = 32L * 1024L * 1024L
        const val MAX_CACHED_PCM_FILES = 8
        const val WAV_HEADER_MIN_BYTES = 44L
        val UUID_TOKEN = Regex("^[0-9a-fA-F-]{36}$")
    }
}
