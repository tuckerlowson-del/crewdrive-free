package app.roadroom;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

/** A small, local-first host for the existing Roadroom web application. */
public final class MainActivity extends Activity {
    private static final int LOCATION_REQUEST = 4107;
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = AppOriginPolicy.APP_ORIGIN + "/assets/www/index.html";

    private WebView webView;
    private GeolocationPermissions.Callback pendingLocationCallback;
    private String pendingLocationOrigin;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(16, 21, 17));
        getWindow().setNavigationBarColor(Color.rgb(16, 21, 17));

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        webView = new WebView(this);
        setContentView(webView);
        ViewCompat.setOnApplyWindowInsetsListener(webView, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(APP_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true); // Required by Roadroom's existing app.mjs.
        settings.setDomStorageEnabled(true); // Garage and trips stay in this WebView's localStorage.
        settings.setGeolocationEnabled(true); // Requests are gated below, per trip and per origin.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) settings.setSafeBrowsingEnabled(true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse local = assetLoader.shouldInterceptRequest(request.getUrl());
                return local != null ? local : super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleNavigation(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNavigation(Uri.parse(url));
            }

            @Override
            public void onReceivedSslError(WebView view, android.webkit.SslErrorHandler handler,
                                           android.net.http.SslError error) {
                handler.cancel();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                requestLocationForThisTrip(origin, callback);
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                // Roadroom has no camera, microphone, USB, or other web permission features.
                request.deny();
            }
        });

        webView.loadUrl(START_URL);
    }

    private boolean handleNavigation(Uri uri) {
        String scheme = uri.getScheme();
        if ("https".equalsIgnoreCase(scheme)
                && APP_HOST.equalsIgnoreCase(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443)) {
            return false;
        }
        if ("https".equalsIgnoreCase(scheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) {
                // Fail closed if no browser can handle the link.
            }
        }
        return true; // Never load arbitrary or cleartext pages inside this privileged WebView.
    }

    private void requestLocationForThisTrip(String origin, GeolocationPermissions.Callback callback) {
        if (!AppOriginPolicy.isTrusted(origin)) {
            callback.invoke(origin, false, false);
            return;
        }
        clearPendingLocation(false);
        pendingLocationCallback = callback;
        pendingLocationOrigin = origin;

        new AlertDialog.Builder(this)
                .setTitle("Allow Roadroom to use GPS?")
                .setMessage("Roadroom uses your location when you request it, including for the map or an active trip. Recorded routes stay on this device and are not uploaded. Map tile requests reveal the viewed area and your IP to the map provider.")
                .setNegativeButton("Not now", (dialog, which) -> clearPendingLocation(false))
                .setPositiveButton("Continue", (dialog, which) -> continueLocationOptIn())
                .setOnCancelListener(dialog -> clearPendingLocation(false))
                .show();
    }

    private void continueLocationOptIn() {
        if (pendingLocationCallback == null) return;
        if (hasLocationPermission()) {
            clearPendingLocation(true);
        } else {
            requestPermissions(new String[]{
                    Manifest.permission.ACCESS_COARSE_LOCATION,
                    Manifest.permission.ACCESS_FINE_LOCATION
            }, LOCATION_REQUEST);
        }
    }

    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != LOCATION_REQUEST || pendingLocationCallback == null) return;
        clearPendingLocation(hasLocationPermission());
    }

    private void clearPendingLocation(boolean allow) {
        GeolocationPermissions.Callback callback = pendingLocationCallback;
        String origin = pendingLocationOrigin;
        pendingLocationCallback = null;
        pendingLocationOrigin = null;
        if (callback != null && origin != null) callback.invoke(origin, allow, false);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        clearPendingLocation(false);
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
