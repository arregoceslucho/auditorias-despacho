package com.luis.auditorias;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Auditorías de Despacho para Android: la pantalla (carpeta movil/ del repositorio) viene DENTRO del APK en assets/movil
 * y se sirve desde https://app.auditorias.local/ (dirección interna, nunca sale a internet).
 * La página habla con la nube (Apps Script) y usa el puente AuditoriasAndroid para:
 * guardar archivos (Excel) en Descargas, abrir enlaces fuera (WhatsApp, PDF en Drive) y actualizarse.
 * Las fotos se toman con la cámara o se eligen de la galería; la página las comprime antes de subirlas.
 */
public class MainActivity extends Activity {

    private static final String HOST = "app.auditorias.local";
    private static final String INICIO = "https://" + HOST + "/index.html";
    private static final int REQ_ARCHIVO = 7;
    private static final int REQ_GUARDAR = 12;

    private WebView web;
    private ValueCallback<Uri[]> archivoCallback;
    private Uri fotoCamara;
    private Uri videoCamara;      // video grabado con la cámara (sección «Evidencia»)
    private File archivoVideo;
    private final ExecutorService hilos = Executors.newFixedThreadPool(2);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        limpiarFotosViejas();

        web = new WebView(this);
        web.setBackgroundColor(0xFFF3F5F8);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportMultipleWindows(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        // La página reproduce (sin sonido por el parlante) el video de la evidencia para comprimirlo antes de subirlo
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " AuditoriasAndroid/" + version());

        web.addJavascriptInterface(new Puente(), "AuditoriasAndroid");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                return desdeAssets(u.getPath());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                String e = u.getScheme() == null ? "" : u.getScheme();
                if (e.equals("about") || e.equals("data") || e.equals("blob")) return false;
                abrirFuera(u);
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && HOST.equals(request.getUrl().getHost())) pantallaError();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                WebView.HitTestResult r = view.getHitTestResult();
                String url = r != null ? r.getExtra() : null;
                if (url != null) abrirFuera(Uri.parse(url));
                return false;
            }

            // <input type="file" accept="image/*"> o "video/*": ofrece la cámara (foto a tamaño completo o video de
            // máx. 30 s) y la galería (varias a la vez si el input es «multiple»)
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (archivoCallback != null) archivoCallback.onReceiveValue(null);
                archivoCallback = callback;
                try {
                    boolean imagen = esImagen(params.getAcceptTypes());
                    boolean video = esVideo(params.getAcceptTypes());
                    boolean varios = params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE;
                    Intent elegir = new Intent(Intent.ACTION_GET_CONTENT);
                    elegir.addCategory(Intent.CATEGORY_OPENABLE);
                    if (imagen && video) {
                        elegir.setType("*/*");
                        elegir.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"});
                    } else elegir.setType(imagen ? "image/*" : video ? "video/*" : "*/*");
                    if (varios) elegir.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    Intent menu = Intent.createChooser(elegir, video && !imagen ? "Video de la evidencia" : imagen ? "Foto de la evidencia" : "Elegir archivo");
                    fotoCamara = null;
                    videoCamara = null;
                    archivoVideo = null;
                    List<Intent> camaras = new ArrayList<>();
                    if (imagen) {
                        Intent camara = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        if (camara.resolveActivity(getPackageManager()) != null) {
                            File d = new File(getCacheDir(), "fotos");
                            d.mkdirs();
                            File f = new File(d, "foto-" + System.currentTimeMillis() + ".jpg");
                            fotoCamara = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".archivos", f);
                            camara.putExtra(MediaStore.EXTRA_OUTPUT, fotoCamara);
                            camara.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            camaras.add(camara);
                        }
                    }
                    if (video) {
                        // La app de cámara graba con su propio permiso: esta app no pide permiso de cámara
                        Intent grabar = new Intent(MediaStore.ACTION_VIDEO_CAPTURE);
                        if (grabar.resolveActivity(getPackageManager()) != null) {
                            File d = new File(getCacheDir(), "videos");
                            d.mkdirs();
                            archivoVideo = new File(d, "video-" + System.currentTimeMillis() + ".mp4");
                            videoCamara = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".archivos", archivoVideo);
                            grabar.putExtra(MediaStore.EXTRA_OUTPUT, videoCamara);
                            grabar.putExtra(MediaStore.EXTRA_DURATION_LIMIT, 30);
                            grabar.putExtra(MediaStore.EXTRA_VIDEO_QUALITY, 0);
                            grabar.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            camaras.add(grabar);
                        }
                    }
                    if (!camaras.isEmpty()) menu.putExtra(Intent.EXTRA_INITIAL_INTENTS, camaras.toArray(new Intent[0]));
                    startActivityForResult(menu, REQ_ARCHIVO);
                } catch (Exception e) {
                    archivoCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(INICIO);
    }

    private static boolean esImagen(String[] aceptados) {
        if (aceptados == null) return false;
        for (String a : aceptados) if (a != null && a.toLowerCase(Locale.ROOT).contains("image")) return true;
        return false;
    }

    private static boolean esVideo(String[] aceptados) {
        if (aceptados == null) return false;
        for (String a : aceptados) if (a != null && a.toLowerCase(Locale.ROOT).contains("video")) return true;
        return false;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_ARCHIVO || archivoCallback == null) return;
        Uri[] r = null;
        if (resultCode == RESULT_OK) {
            ClipData varios = data != null ? data.getClipData() : null;
            if (varios != null && varios.getItemCount() > 0) { // varias fotos de la galería
                r = new Uri[varios.getItemCount()];
                for (int i = 0; i < r.length; i++) r[i] = varios.getItemAt(i).getUri();
            }
            else if (data != null && data.getData() != null) r = new Uri[]{data.getData()};
            else if (archivoVideo != null && archivoVideo.length() > 0) r = new Uri[]{videoCamara};
            else if (fotoCamara != null) r = new Uri[]{fotoCamara};
        }
        archivoCallback.onReceiveValue(r);
        archivoCallback = null;
    }

    /** Las fotos de la cámara son temporales: la página ya las guardó comprimidas. */
    private void limpiarFotosViejas() {
        File d = new File(getCacheDir(), "fotos");
        File[] l = d.listFiles();
        if (l == null) return;
        long limite = System.currentTimeMillis() - 24L * 3600 * 1000;
        for (File f : l) if (f.lastModified() < limite) f.delete();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        hilos.shutdownNow();
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    // ---------- pantalla ----------
    private String version() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
        catch (Exception e) { return "1"; }
    }

    private void pantallaError() {
        String html = "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>" +
            "<style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;" +
            "background:#f3f5f8;color:#1b2733;font-family:sans-serif;text-align:center;padding:24px;box-sizing:border-box}" +
            "h1{color:#16324f;margin:0;font-size:1.4rem}p{margin:0;max-width:320px;line-height:1.5}" +
            "button{background:#16324f;color:#fff;border:0;border-radius:10px;padding:12px 22px;font-weight:bold;font-size:1rem}</style></head>" +
            "<body><h1>La app no pudo abrir</h1><p>No se cargó la pantalla. Vuelve a intentar; si sigue, reinstala la app.</p>" +
            "<button onclick=\"location.href='" + INICIO + "'\">Reintentar</button></body></html>";
        web.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", null);
    }

    /** Entrega un archivo de assets/movil con su tipo. */
    private WebResourceResponse desdeAssets(String ruta) {
        String r = ruta == null || ruta.equals("/") || ruta.isEmpty() ? "/index.html" : ruta;
        if (r.contains("..")) return new WebResourceResponse("text/plain", "utf-8", 404, "No", null, null);
        try {
            InputStream in = getAssets().open("movil" + r);
            String l = r.toLowerCase(Locale.ROOT);
            String tipo = l.endsWith(".html") ? "text/html" : l.endsWith(".js") || l.endsWith(".mjs") ? "application/javascript" : l.endsWith(".css") ? "text/css"
                : l.endsWith(".svg") ? "image/svg+xml" : l.endsWith(".png") ? "image/png" : l.endsWith(".jpg") || l.endsWith(".jpeg") ? "image/jpeg"
                : l.endsWith(".md") ? "text/markdown" : l.endsWith(".json") || l.endsWith(".webmanifest") ? "application/json" : "application/octet-stream";
            Map<String, String> cab = new HashMap<>();
            cab.put("Cache-Control", "no-cache");
            return new WebResourceResponse(tipo, "utf-8", 200, "OK", cab, in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "No existe", null, null);
        }
    }

    /** Enlaces externos (WhatsApp, PDF de Drive, la nube) van a la app que corresponda o al navegador. */
    private void abrirFuera(Uri u) {
        String esq = u.getScheme() == null ? "" : u.getScheme().toLowerCase(Locale.ROOT);
        if (!esq.equals("https") && !esq.equals("http") && !esq.equals("mailto") && !esq.equals("tel") && !esq.equals("whatsapp")) { aviso("Enlace no permitido"); return; }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
        } catch (Exception e) { aviso("No hay una app para abrir ese enlace"); }
    }

    private void aviso(String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show()); }
    private void js(String codigo) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(codigo, null); }); }
    private static String comillas(String t) { return JSONObject.quote(t == null ? "" : t); }

    // ---------- guardar en Descargas/Auditorias ----------
    private String guardarEnDescargas(String nombre, byte[] datos, String tipo) throws Exception {
        String limpio = (nombre == null || nombre.isEmpty() ? "archivo" : nombre).replaceAll("[\\\\/:*?\"<>|]", "_");
        String t = tipo == null || tipo.isEmpty() ? "application/octet-stream" : tipo.split(";")[0].trim();
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, limpio);
            v.put(MediaStore.MediaColumns.MIME_TYPE, t);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Auditorias");
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("Android no dejó crear el archivo");
            try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(datos); }
            ContentValues listo = new ContentValues();
            listo.put(MediaStore.MediaColumns.IS_PENDING, 0);
            getContentResolver().update(u, listo, null, null);
            return "Descargas/Auditorias/" + limpio;
        }
        if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_GUARDAR));
            throw new Exception("Acepta el permiso para guardar y vuelve a intentar");
        }
        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Auditorias");
        if (!dir.exists() && !dir.mkdirs()) throw new Exception("No pude crear la carpeta Auditorias");
        File dest = new File(dir, limpio);
        for (int k = 2; dest.exists(); k++) dest = new File(dir, k + "-" + limpio);
        try (OutputStream o = new FileOutputStream(dest)) { o.write(datos); }
        return "Descargas/Auditorias/" + dest.getName();
    }

    // ---------- puente con la página ----------
    private class Puente {
        @JavascriptInterface public String version() { return MainActivity.this.version(); }
        @JavascriptInterface public String codigo() { return String.valueOf(Actualizador.codigoActual(MainActivity.this)); }
        @JavascriptInterface public void abrir(String url) { runOnUiThread(() -> abrirFuera(Uri.parse(url))); }

        /** Guarda un archivo que la página arma (Excel del tablero) en Descargas/Auditorias. */
        @JavascriptInterface
        public void guardarArchivo(String nombre, String base64, String tipo) {
            hilos.execute(() -> {
                try {
                    String donde = guardarEnDescargas(nombre, Base64.decode(base64, Base64.DEFAULT), tipo);
                    aviso("Guardado en " + donde);
                } catch (Throwable e) {
                    aviso("No se pudo guardar: " + e.getMessage());
                }
            });
        }

        /** Descarga la versión nueva (enlace de la nube), revisa la firma oficial e instala encima. */
        @JavascriptInterface
        public void actualizar(String url) {
            if (!Actualizador.puedeInstalar(MainActivity.this)) {
                aviso("Dale permiso a Auditorías para instalar actualizaciones y vuelve a tocar el botón.");
                runOnUiThread(() -> Actualizador.pedirPermiso(MainActivity.this));
                return;
            }
            hilos.execute(() -> {
                String r = Actualizador.descargarEInstalar(MainActivity.this, url, p ->
                    js("window.__actualizacion&&window.__actualizacion(" + comillas(p >= 0 ? "Descargando… " + p + " %" : "Descargando…") + ")"));
                js("window.__actualizacion&&window.__actualizacion(" + comillas(r.isEmpty() ? "Android te pedirá confirmar la instalación." : r) + ")");
            });
        }
    }
}
