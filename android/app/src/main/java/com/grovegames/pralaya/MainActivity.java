package com.grovegames.pralaya;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private WebView webView;
    private LocalAssetServer assetServer;
    private long lastBackPressMs = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        int port = 14891;
        assetServer = new LocalAssetServer(getAssets(), port);
        port = assetServer.start();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#080a08"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setVerticalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + " PralayaAndroid/1.0");

        final int boundPort = port;
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String host = request.getUrl().getHost();
                return !"127.0.0.1".equals(host) && !"localhost".equals(host);
            }
        });

        setContentView(webView);
        applyImmersiveMode();
        webView.loadUrl("http://127.0.0.1:" + boundPort + "/index.html");
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveMode();
        }
    }

    private void applyImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController ctrl = getWindow().getInsetsController();
            if (ctrl != null) {
                ctrl.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            @SuppressWarnings("deprecation")
            int flags = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN;
            getWindow().getDecorView().setSystemUiVisibility(flags);
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript(
                "(function(){if(window.game&&window.game.state&&window.game.state.screen==='playing'){window.game.pause();return 'paused';}return 'title';})()",
                result -> {
                    if (result != null && result.contains("paused")) {
                        return;
                    }
                    long now = System.currentTimeMillis();
                    if (now - lastBackPressMs < 2000L) {
                        finish();
                    } else {
                        lastBackPressMs = now;
                        Toast.makeText(this, "Press back again to exit PRALAYA", Toast.LENGTH_SHORT).show();
                    }
                }
        );
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "if(window.game&&window.game.state&&window.game.state.screen==='playing'){window.game.pause();}",
                    null
            );
            webView.onPause();
            webView.pauseTimers();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
        applyImmersiveMode();
    }

    @Override
    protected void onDestroy() {
        if (assetServer != null) {
            assetServer.stop();
            assetServer = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /**
     * Lightweight offline loopback asset server serving assets/www/* over http://127.0.0.1
     * so WebGL, WebAudio fetch(), <audio> Range streaming, and localStorage work reliably.
     */
    private static final class LocalAssetServer {
        private final AssetManager assets;
        private final int preferredPort;
        private ServerSocket serverSocket;
        private ExecutorService pool;
        private volatile boolean running = false;

        LocalAssetServer(AssetManager assets, int preferredPort) {
            this.assets = assets;
            this.preferredPort = preferredPort;
        }

        int start() {
            int chosenPort = preferredPort;
            for (int p = preferredPort; p <= preferredPort + 20; p++) {
                try {
                    ServerSocket ss = new ServerSocket();
                    ss.setReuseAddress(true);
                    ss.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), p));
                    serverSocket = ss;
                    chosenPort = p;
                    break;
                } catch (IOException ignored) {
                }
            }
            if (serverSocket == null) {
                return preferredPort;
            }
            running = true;
            pool = Executors.newCachedThreadPool();
            Thread acceptThread = new Thread(() -> {
                while (running && !serverSocket.isClosed()) {
                    try {
                        Socket client = serverSocket.accept();
                        pool.submit(() -> handleClient(client));
                    } catch (IOException ignored) {
                        break;
                    }
                }
            }, "PralayaAssetAccept");
            acceptThread.setDaemon(true);
            acceptThread.start();
            return chosenPort;
        }

        void stop() {
            running = false;
            try {
                if (serverSocket != null) serverSocket.close();
            } catch (IOException ignored) {
            }
            if (pool != null) {
                pool.shutdownNow();
            }
        }

        private void handleClient(Socket socket) {
            try (Socket s = socket;
                 BufferedReader reader = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.US_ASCII));
                 OutputStream out = s.getOutputStream()) {

                String requestLine = reader.readLine();
                if (requestLine == null || requestLine.isEmpty()) return;

                String[] parts = requestLine.split(" ");
                if (parts.length < 2) return;
                String method = parts[0].toUpperCase(Locale.ROOT);
                String rawTarget = parts[1];

                String rangeHeader = null;
                String line;
                while ((line = reader.readLine()) != null && !line.isEmpty()) {
                    if (line.regionMatches(true, 0, "Range:", 0, 6)) {
                        rangeHeader = line.substring(6).trim();
                    }
                }

                int qIdx = rawTarget.indexOf('?');
                String pathPart = qIdx >= 0 ? rawTarget.substring(0, qIdx) : rawTarget;
                pathPart = URLDecoder.decode(pathPart, "UTF-8");
                if ("/".equals(pathPart) || pathPart.isEmpty()) {
                    pathPart = "/index.html";
                }
                while (pathPart.startsWith("/")) {
                    pathPart = pathPart.substring(1);
                }
                if (pathPart.contains("..")) {
                    writeSimpleResponse(out, "403 Forbidden", "text/plain", new byte[0]);
                    return;
                }

                byte[] data = readAssetBytes("www/" + pathPart);
                if (data == null) {
                    writeSimpleResponse(out, "404 Not Found", "text/plain", new byte[0]);
                    return;
                }

                String mime = getMimeType(pathPart);
                if ("HEAD".equals(method)) {
                    String hdr = "HTTP/1.1 200 OK\r\nContent-Type: " + mime + "\r\nContent-Length: " + data.length + "\r\nAccept-Ranges: bytes\r\nConnection: close\r\n\r\n";
                    out.write(hdr.getBytes(StandardCharsets.US_ASCII));
                    out.flush();
                    return;
                }

                if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
                    String spec = rangeHeader.substring(6).trim();
                    String[] bounds = spec.split("-", -1);
                    int start = bounds[0].isEmpty() ? 0 : Math.max(0, Integer.parseInt(bounds[0]));
                    int end = (bounds.length > 1 && !bounds[1].isEmpty())
                            ? Math.min(data.length - 1, Integer.parseInt(bounds[1]))
                            : data.length - 1;
                    if (start <= end && start < data.length) {
                        int len = end - start + 1;
                        String hdr = "HTTP/1.1 206 Partial Content\r\n"
                                + "Content-Type: " + mime + "\r\n"
                                + "Content-Length: " + len + "\r\n"
                                + "Content-Range: bytes " + start + "-" + end + "/" + data.length + "\r\n"
                                + "Accept-Ranges: bytes\r\n"
                                + "Connection: close\r\n\r\n";
                        out.write(hdr.getBytes(StandardCharsets.US_ASCII));
                        out.write(data, start, len);
                        out.flush();
                        return;
                    }
                }

                String hdr = "HTTP/1.1 200 OK\r\n"
                        + "Content-Type: " + mime + "\r\n"
                        + "Content-Length: " + data.length + "\r\n"
                        + "Accept-Ranges: bytes\r\n"
                        + "Connection: close\r\n\r\n";
                out.write(hdr.getBytes(StandardCharsets.US_ASCII));
                out.write(data);
                out.flush();
            } catch (Exception ignored) {
            }
        }

        private byte[] readAssetBytes(String assetPath) {
            try (InputStream is = new BufferedInputStream(assets.open(assetPath));
                 ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
                byte[] buf = new byte[16384];
                int n;
                while ((n = is.read(buf)) != -1) {
                    bos.write(buf, 0, n);
                }
                return bos.toByteArray();
            } catch (IOException e) {
                return null;
            }
        }

        private static void writeSimpleResponse(OutputStream out, String status, String mime, byte[] body) throws IOException {
            String hdr = "HTTP/1.1 " + status + "\r\nContent-Type: " + mime + "\r\nContent-Length: " + body.length + "\r\nConnection: close\r\n\r\n";
            out.write(hdr.getBytes(StandardCharsets.US_ASCII));
            if (body.length > 0) out.write(body);
            out.flush();
        }

        private static String getMimeType(String path) {
            String lower = path.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".html")) return "text/html; charset=utf-8";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript; charset=utf-8";
            if (lower.endsWith(".css")) return "text/css; charset=utf-8";
            if (lower.endsWith(".json")) return "application/json; charset=utf-8";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".mp3")) return "audio/mpeg";
            if (lower.endsWith(".wav")) return "audio/wav";
            if (lower.endsWith(".ttf")) return "font/ttf";
            if (lower.endsWith(".woff2")) return "font/woff2";
            return "application/octet-stream";
        }
    }
}
