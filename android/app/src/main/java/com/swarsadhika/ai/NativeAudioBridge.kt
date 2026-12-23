package com.swarsadhika.ai

import android.annotation.SuppressLint
import android.app.Activity
import android.net.Uri
import android.os.Bundle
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
import org.json.JSONObject
import java.io.ByteArrayInputStream

/** Android entry point and origin-restricted WebMessage bridge for the packaged app. */
class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private var bridgeListenerInstalled = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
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
                    if (!isAllowedAssetUrl(request.url)) return blockedResponse()
                    return assetLoader.shouldInterceptRequest(request.url) ?: blockedResponse()
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean = !isAllowedAssetUrl(request.url)
            }
            webChromeClient = WebChromeClient()
        }

        // Inject the bridge only for the exact packaged-app origin.
        // Messages from subframes are ignored even when they share that origin.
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
                        replyProxy.postMessage(NativeAudioBridge().bridgeInfoJson())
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
        super.onDestroy()
    }

    private fun isAllowedAssetUrl(uri: Uri): Boolean =
        isTrustedOrigin(uri) && uri.path?.startsWith(ASSET_PATH_PREFIX) == true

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
        ByteArrayInputStream(BLOCKED_RESOURCE_BODY.toByteArray(Charsets.UTF_8))
    )

    private companion object {
        const val APP_SCHEME = "https"
        const val APP_ASSET_HOST = "appassets.androidplatform.net"
        const val APP_HTTPS_PORT = 443
        const val APP_ORIGIN = "https://appassets.androidplatform.net"
        const val ASSET_PATH_PREFIX = "/assets/"
        const val APP_ENTRY_URL = "$APP_ORIGIN/assets/index.html"
        const val BRIDGE_OBJECT_NAME = "SwarSadhikaAndroid"
        const val BLOCKED_RESOURCE_BODY = "Blocked by the local-only app policy."
    }
}

/** Capability handshake only; native TTS and PCM are not claimed before implementation. */
class NativeAudioBridge {
    fun bridgeInfoJson(): String = JSONObject()
        .put("name", "SwarSadhikaAndroid")
        .put("version", 1)
        .put("nativeTts", false)
        .put("pcmInput", false)
        .put("offlineAssetsRequired", true)
        .toString()
}
