package com.luis.auditorias;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * Actualizaciones de Auditorías: la app compilada en GitHub se guarda en el Drive de Luis por la nube de auditorías (apk_subir).
 * La pantalla pregunta a la nube (apk_ultima) y, si hay versión nueva, llama aquí con el enlace de descarga.
 * Solo se instala si el APK trae la firma oficial de Auditorías; se instala ENCIMA (los borradores y la sesión se conservan).
 * Android siempre pide confirmar la instalación.
 */
public final class Actualizador {
    private static final String TAG = "Auditorias";
    /** Huella SHA-256 del certificado oficial de Auditorías (auditorias.keystore). */
    public static final String FIRMA_OFICIAL = "E8ECA26AD3EEAF2C7F429F7C33154E9AB5DED692AE6C84058EC77476569E566D";

    private Actualizador() { }

    public interface Avance { void en(int porcentaje); }

    public static long codigoActual(Context c) {
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) { return 0; }
    }

    /** Android pide permiso (solo la primera vez) para que Auditorías instale su propia actualización. */
    public static boolean puedeInstalar(Context c) {
        return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls();
    }

    public static void pedirPermiso(Activity a) {
        try {
            a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName())));
        } catch (Exception e) {
            a.startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));
        }
    }

    /** Descarga e instala (llamar en otro hilo). Devuelve "" si Android ya mostró la confirmación, o el problema. */
    public static String descargarEInstalar(Context c, String url, Avance avance) {
        if (url == null || !url.startsWith("https://")) return "El enlace de la actualización no es válido.";
        File apk = new File(new File(c.getCacheDir(), "actualizacion"), "Auditorias.apk");
        try {
            apk.getParentFile().mkdirs();
            HttpURLConnection con = abrir(url);
            String tipo = con.getContentType() == null ? "" : con.getContentType();
            if (tipo.startsWith("text/html")) { con.disconnect(); return "Drive no entregó el APK (pidió confirmar). Ábrelo desde el enlace en el navegador."; }
            long total = con.getContentLengthLong(), va = 0;
            try (InputStream in = con.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                byte[] b = new byte[64 * 1024];
                int n, ultimo = -1;
                while ((n = in.read(b)) > 0) {
                    out.write(b, 0, n);
                    va += n;
                    int p = total > 0 ? (int) (va * 100 / total) : -1;
                    if (p != ultimo && avance != null) { ultimo = p; avance.en(p); }
                }
            } finally { con.disconnect(); }

            // seguridad: solo se instala si viene con la firma oficial de Auditorías
            if (!firmaDelArchivo(c, apk).contains(FIRMA_OFICIAL)) return "La descarga no tiene la firma oficial de Auditorías: no se instaló.";

            PackageInstaller pi = c.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            sp.setAppPackageName(c.getPackageName());
            if (Build.VERSION.SDK_INT >= 31) sp.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
            int id = pi.createSession(sp);
            try (PackageInstaller.Session s = pi.openSession(id)) {
                try (InputStream in = new FileInputStream(apk); OutputStream out = s.openWrite("Auditorias.apk", 0, apk.length())) {
                    byte[] b = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(b)) > 0) out.write(b, 0, n);
                    s.fsync(out);
                }
                Intent i = new Intent(c, Resultado.class);
                int banderas = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                PendingIntent pend = PendingIntent.getBroadcast(c, 41, i, banderas);
                s.commit(pend.getIntentSender());
            }
            return "";
        } catch (Throwable t) {
            Log.w(TAG, "Actualizar", t);
            return "No se pudo actualizar: " + t.getMessage();
        }
    }

    /** Respuesta de Android al instalar: si pide confirmación, se le muestra al usuario. */
    public static class Resultado extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            int estado = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (estado == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirmar = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirmar != null) {
                    confirmar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    try { c.startActivity(confirmar); } catch (Exception e) { Log.w(TAG, "Confirmar instalación", e); }
                }
            } else if (estado != PackageInstaller.STATUS_SUCCESS) {
                String m = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                Log.w(TAG, "Instalación: " + estado + " " + m);
                try {
                    android.widget.Toast.makeText(c, "No se instaló la actualización" + (m != null ? ": " + m : ""), android.widget.Toast.LENGTH_LONG).show();
                } catch (Exception ignorado) { }
            }
        }
    }

    // ---------- ayudantes ----------
    private static String firmaDelArchivo(Context c, File apk) {
        try {
            PackageManager pm = c.getPackageManager();
            Signature[] firmas;
            if (Build.VERSION.SDK_INT >= 28) {
                PackageInfo pi = pm.getPackageArchiveInfo(apk.getAbsolutePath(), PackageManager.GET_SIGNING_CERTIFICATES);
                if (pi == null || pi.signingInfo == null) return "";
                firmas = pi.signingInfo.hasMultipleSigners() ? pi.signingInfo.getApkContentsSigners() : pi.signingInfo.getSigningCertificateHistory();
            } else {
                PackageInfo pi = pm.getPackageArchiveInfo(apk.getAbsolutePath(), PackageManager.GET_SIGNATURES);
                if (pi == null) return "";
                firmas = pi.signatures;
            }
            StringBuilder todas = new StringBuilder();
            for (Signature s : firmas) {
                byte[] d = MessageDigest.getInstance("SHA-256").digest(s.toByteArray());
                StringBuilder h = new StringBuilder();
                for (byte x : d) h.append(String.format("%02X", x));
                todas.append(h).append(';');
            }
            return todas.toString();
        } catch (Exception e) { return ""; }
    }

    /** Abre el enlace siguiendo redirecciones (Drive redirige a drive.usercontent.google.com). */
    private static HttpURLConnection abrir(String url) throws Exception {
        String dir = url;
        for (int saltos = 0; saltos < 8; saltos++) {
            HttpURLConnection con = (HttpURLConnection) new URL(dir).openConnection();
            con.setConnectTimeout(15000);
            con.setReadTimeout(60000);
            con.setInstanceFollowRedirects(false);
            con.setRequestProperty("User-Agent", "Auditorias/1 (Android)");
            int c = con.getResponseCode();
            if (c >= 300 && c < 400 && con.getHeaderField("Location") != null) {
                dir = new URL(new URL(dir), con.getHeaderField("Location")).toString();
                con.disconnect();
                if (!dir.startsWith("https://")) throw new Exception("redirección insegura");
                continue;
            }
            if (c != 200) throw new Exception("la descarga respondió " + c);
            return con;
        }
        throw new Exception("demasiadas redirecciones");
    }
}
