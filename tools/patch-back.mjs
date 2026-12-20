// Añade a MainActivity de Android el manejo del botón atrás y activa el
// "predictive back gesture" (Android 13+).
//
// Se ejecuta como beforeBuildCommand de Tauri, que corre tanto en escritorio
// como en Android. En escritorio no hay proyecto Android y el script termina
// sin hacer nada.
//
// Cómo funciona:
// - El manifiesto activa android:enableOnBackInvokedCallback="true" para que
//   Android 13+ use el gesto predictivo (previsualización al deslizar atrás).
// - MainActivity registra un OnBackPressedCallback y expone un puente JS
//   (window.prealertBack) para que la interfaz avise si hay algo que cerrar
//   (hoja, submenú, búsqueda, selección). Si no hay nada, se llama a finish()
//   de forma síncrona dentro del callback: así el sistema muestra la
//   animación predictiva de salida. Si hay algo, se cierra por JS y la app
//   sigue abierta.
// - Si el puente todavía no está listo (o es un WebView viejo), se comporta
//   como antes: se pregunta siempre a window.__atrasAndroid().
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.join('src-tauri', 'gen', 'android');

if (!fs.existsSync(RAIZ)) {
  console.log('[patch-back] sin proyecto Android: nada que hacer');
  process.exit(0);
}

/* ---------- 1) manifiesto: gesto predictivo, cámara, avisos y compartir ---------- */

function parchearManifiesto() {
  const manifiesto = path.join(RAIZ, 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!fs.existsSync(manifiesto)) {
    console.log('[patch-back] sin AndroidManifest: nada que hacer');
    return;
  }
  let m = fs.readFileSync(manifiesto, 'utf8');
  let cambios = 0;

  const permisos = [
    ['android.permission.CAMERA', '<uses-permission android:name="android.permission.CAMERA" />'],
    ['android.permission.POST_NOTIFICATIONS', '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />'],
    ['android.hardware.camera', '<uses-feature android:name="android.hardware.camera" android:required="false" />'],
  ];
  for (const [clave, linea] of permisos) {
    if (!m.includes(clave)) {
      if (!/<application\b/.test(m)) {
        console.error('[patch-back] no encontré la etiqueta <application>');
        process.exit(1);
      }
      m = m.replace(/<application\b/, linea + '\n    <application\n');
      cambios++;
    }
  }

  if (!m.includes('enableOnBackInvokedCallback')) {
    m = m.replace(
      /<application\b/,
      '<application\n        android:enableOnBackInvokedCallback="true"'
    );
    cambios++;
  }

  if (!m.includes('AvisosReceiver')) {
    if (!m.includes('</application>')) {
      console.error('[patch-back] no encontré </application>');
      process.exit(1);
    }
    m = m.replace(
      /<\/application>/,
      '        <receiver android:name=".AvisosReceiver" android:exported="false" />\n    </application>'
    );
    cambios++;
  }

  const bloqueAct = /<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*?(?:\/>|>[\s\S]*?<\/activity>)/;
  const hallado = m.match(bloqueAct);
  if (hallado) {
    let bloque = hallado[0];
    const etiqueta = bloque.match(/<activity\b[^>]*>/);
    if (etiqueta && !/android:launchMode=/.test(etiqueta[0])) {
      const nueva = etiqueta[0].replace(/>$/, '\n            android:launchMode="singleTop">');
      bloque = bloque.replace(etiqueta[0], nueva);
      cambios++;
    }
    if (!bloque.includes('android.intent.action.SEND')) {
      const filtro = `
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>`;
      const etiqueta2 = bloque.match(/<activity\b[^>]*>/);
      if (etiqueta2 && /\/>$/.test(etiqueta2[0])) {
        const abierta = etiqueta2[0].replace(/\/>$/, '>');
        bloque = abierta + filtro + '\n        </activity>';
      } else if (bloque.includes('</activity>')) {
        bloque = bloque.replace(/<\/activity>/, filtro + '\n        </activity>');
      }
      cambios++;
    }
    if (bloque !== hallado[0]) m = m.replace(hallado[0], bloque);
  } else {
    console.error('[patch-back] no encontré la activity MainActivity en el manifiesto');
    process.exit(1);
  }

  if (!cambios) {
    console.log('[patch-back] AndroidManifest ya estaba parcheado');
    return;
  }
  fs.writeFileSync(manifiesto, m);
  console.log('[patch-back] AndroidManifest parcheado (gesto, permisos, avisos, compartir)');
}

parchearManifiesto();

/* ---------- 1b) Gradle: AndroidX Activity y lector de códigos de barras ---------- */

function parchearGradle() {
  const gradle = path.join(RAIZ, 'app', 'build.gradle.kts');
  if (!fs.existsSync(gradle)) {
    console.log('[patch-back] sin build.gradle.kts: nada que hacer');
    return;
  }
  let g = fs.readFileSync(gradle, 'utf8');
  const faltan = [];
  if (!/androidx\.activity:activity(-ktx)?:/.test(g)) faltan.push('androidx.activity:activity-ktx:1.9.3');
  if (!/com\.journeyapps:zxing-android-embedded:/.test(g)) faltan.push('com.journeyapps:zxing-android-embedded:4.3.0');
  if (!faltan.length) {
    console.log('[patch-back] dependencias de Gradle ya estaban');
    return;
  }
  g = g.trimEnd() + '\n\ndependencies {\n' +
    faltan.map((d) => '    implementation("' + d + '")').join('\n') + '\n}\n';
  fs.writeFileSync(gradle, g);
  console.log('[patch-back] añadidas dependencias: ' + faltan.join(', '));
}

parchearGradle();

/* ---------- 2) MainActivity: atrás + puente JS ---------- */

function buscarMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, entrada.name);
    if (entrada.isDirectory()) {
      const hallado = buscarMainActivity(ruta);
      if (hallado) return hallado;
    } else if (entrada.name === 'MainActivity.kt') {
      return ruta;
    }
  }
  return null;
}

const archivo = buscarMainActivity(RAIZ);
if (!archivo) {
  console.log('[patch-back] sin MainActivity: nada que hacer');
  process.exit(0);
}

let src = fs.readFileSync(archivo, 'utf8');
if (src.includes('__atrasAndroid')) {
  console.log('[patch-back] MainActivity ya parcheado');
  process.exit(0);
}

const paquete = src.match(/^package .+$/m);
if (!paquete) {
  console.error('[patch-back] MainActivity sin declaración package');
  process.exit(1);
}

const faltan = [
  'android.Manifest',
  'android.app.AlarmManager',
  'android.app.Notification',
  'android.app.NotificationChannel',
  'android.app.NotificationManager',
  'android.app.PendingIntent',
  'android.content.Context',
  'android.content.Intent',
  'android.content.pm.PackageManager',
  'android.os.Build',
  'android.os.Bundle',
  'android.util.Log',
  'android.view.KeyEvent',
  'android.view.View',
  'android.view.ViewGroup',
  'android.webkit.JavascriptInterface',
  'android.webkit.WebView',
  'androidx.activity.BackEventCompat',
  'androidx.activity.OnBackPressedCallback',
  'com.google.zxing.integration.android.IntentIntegrator',
  'java.util.Calendar',
  'org.json.JSONObject',
]
  .filter((imp) => !new RegExp('import\\s+' + imp.replace(/\./g, '\\.') + '\\b').test(src));
const imports = faltan.length ? faltan.map((i) => 'import ' + i).join('\n') + '\n' : '';
src = src.slice(0, paquete.index + paquete[0].length + 1) + imports + src.slice(paquete.index + paquete[0].length + 1);

/* ---------- 2b) receptor de avisos de Android ---------- */

const rutaAvisos = path.join(path.dirname(archivo), 'AvisosReceiver.kt');
if (!fs.existsSync(rutaAvisos)) {
  const lineaPaquete = paquete[0].trim();
  const receptor = [
    lineaPaquete,
    '',
    'import android.app.Notification',
    'import android.app.NotificationChannel',
    'import android.app.NotificationManager',
    'import android.app.PendingIntent',
    'import android.content.BroadcastReceiver',
    'import android.content.Context',
    'import android.content.Intent',
    'import android.os.Build',
    '',
    '// Muestra el recordatorio diario que programa MainActivity.',
    'class AvisosReceiver : BroadcastReceiver() {',
    '    override fun onReceive(context: Context, intent: Intent) {',
    '        try {',
    '            val titulo = intent.getStringExtra("titulo") ?: "Prealertapp"',
    '            val texto = intent.getStringExtra("texto") ?: ""',
    '            if (texto.isBlank()) return',
    '            val id = 4201',
    '            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager',
    '            if (Build.VERSION.SDK_INT >= 26) {',
    '                nm.createNotificationChannel(NotificationChannel("prealertas", "Recordatorios", NotificationManager.IMPORTANCE_DEFAULT))',
    '            }',
    '            val abre = context.packageManager.getLaunchIntentForPackage(context.packageName)',
    '            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE',
    '            val pi = if (abre != null) PendingIntent.getActivity(context, id, abre, flags) else null',
    '            val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, "prealertas") else Notification.Builder(context)',
    '            b.setSmallIcon(android.R.drawable.ic_dialog_info)',
    '                .setContentTitle(titulo)',
    '                .setContentText(texto)',
    '                .setStyle(Notification.BigTextStyle().bigText(texto))',
    '                .setAutoCancel(true)',
    '            if (pi != null) b.setContentIntent(pi)',
    '            nm.notify(id, b.build())',
    '        } catch (e: Exception) {',
    '        }',
    '    }',
    '}',
    '',
  ].join('\n');
  fs.writeFileSync(rutaAvisos, receptor);
  console.log('[patch-back] creado AvisosReceiver.kt');
}

const extra = [
  '',
  '    // true = hay algo que cerrar en la interfaz (hoja, búsqueda, selección).',
  '    // Arranca en true para portarse como antes si el puente JS no responde.',
  '    private var puedeConsumirAtras = true',
  '    private var jsAtrasListo = false',
  '    @Volatile private var progresoAtras = 0f',
  '    @Volatile private var bordeAtras = 0',
  '    @Volatile private var usarLecturaJs = false',
  '    @Volatile private var ultimoEmpujeAtras = 0L',
  '    private var intentosAtras = 0',
  '    private var webAtras: WebView? = null',
  '    private var layoutAtrasPuesto = false',
  '    @Volatile private var webLista = false',
  '    private var compartidoPendiente: String? = null',
  '    private var avisosActivos = false',
  '',
  '    private inner class AtrasJs {',
  '        @JavascriptInterface',
  '        fun consumir(valor: Boolean) {',
  '            runOnUiThread { puedeConsumirAtras = valor }',
  '        }',
  '        @JavascriptInterface',
  '        fun progreso(): Double = progresoAtras.toDouble()',
  '        @JavascriptInterface',
  '        fun edge(): Int = bordeAtras',
  '        @JavascriptInterface',
  '        fun lectura(activo: Boolean) { usarLecturaJs = activo }',
  '        @JavascriptInterface',
  '        fun listo() {',
  '            webLista = true',
  '            runOnUiThread { entregarCompartido() }',
  '        }',
  '        @JavascriptInterface',
  '        fun compartir(texto: String) {',
  '            runOnUiThread {',
  '                try {',
  '                    val send = Intent(Intent.ACTION_SEND)',
  '                    send.type = "text/plain"',
  '                    send.putExtra(Intent.EXTRA_TEXT, texto)',
  '                    startActivity(Intent.createChooser(send, "Compartir resumen"))',
  '                } catch (e: Exception) {',
  '                }',
  '            }',
  '        }',
  '        @JavascriptInterface',
  '        fun escanear() { runOnUiThread { escanearCodigo() } }',
  '        @JavascriptInterface',
  '        fun avisos(datos: String) { runOnUiThread { aplicarAvisos(datos) } }',
  '        @JavascriptInterface',
  '        fun probarAviso() { runOnUiThread { probarAvisoAhora() } }',
  '    }',
  '',
  '    private fun prepararAtras(web: WebView) {',
  '        if (webAtras === web) { jsAtrasListo = true; return }',
  '        try {',
  '            web.addJavascriptInterface(AtrasJs(), "prealertBack")',
  '            webAtras = web',
  '            jsAtrasListo = true',
  '            Log.d("PrealertBack", "interfaz JS adjuntada")',
  '            verificarPuente(web)',
  '        } catch (e: Exception) {',
  '            Log.d("PrealertBack", "error puente: " + e.message)',
  '        }',
  '    }',
  '',
  '    private fun verificarPuente(web: WebView) {',
  '        web.postDelayed({',
  '            try {',
  '                web.evaluateJavascript("(typeof window.prealertBack)") { v ->',
  '                    Log.d("PrealertBack", "tipo en pagina: " + v)',
  '                    if (v == null || v == "undefined" || v == "\\"undefined\\"") {',
  '                        Log.d("PrealertBack", "recargando para activar el puente")',
  '                        try { web.reload() } catch (e: Exception) {}',
  '                    }',
  '                }',
  '            } catch (e: Exception) {}',
  '        }, 1500)',
  '    }',
  '',
  '    private fun intentarPrepararAtras() {',
  '        if (jsAtrasListo && webAtras != null) return',
  '        if (intentosAtras == 0 || intentosAtras == 20) Log.d("PrealertBack", "buscando WebView, intento " + intentosAtras)',
  '        val w = buscarWebView(window.decorView)',
  '        if (w != null) {',
  '            Log.d("PrealertBack", "WebView encontrado en intento " + intentosAtras)',
  '            prepararAtras(w)',
  '            if (jsAtrasListo) return',
  '        }',
  '        if (intentosAtras >= 80) return',
  '        intentosAtras++',
  '        window.decorView.postDelayed({ intentarPrepararAtras() }, 250)',
  '    }',
  '',
  '    private fun asegurarListenerAtras() {',
  '        if (layoutAtrasPuesto) return',
  '        layoutAtrasPuesto = true',
  '        try {',
  '            window.decorView.viewTreeObserver.addOnGlobalLayoutListener {',
  '                if (!jsAtrasListo) intentarPrepararAtras()',
  '            }',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    override fun onNewIntent(intent: Intent) {',
  '        super.onNewIntent(intent)',
  '        setIntent(intent)',
  '        capturarCompartido(intent)',
  '    }',
  '',
  '    private fun capturarCompartido(intent: Intent?) {',
  '        if (intent == null) return',
  '        if (intent.action == Intent.ACTION_SEND) {',
  '            val t = intent.getStringExtra(Intent.EXTRA_TEXT) ?: intent.getStringExtra(Intent.EXTRA_SUBJECT)',
  '            if (!t.isNullOrBlank()) {',
  '                compartidoPendiente = t',
  '                if (webLista) entregarCompartido()',
  '            }',
  '        }',
  '    }',
  '',
  '    private fun entregarCompartido() {',
  '        val t = compartidoPendiente ?: return',
  '        compartidoPendiente = null',
  '        ejecutarJs("window.__textoCompartido && window.__textoCompartido(" + JSONObject.quote(t) + ")")',
  '    }',
  '',
  '    private fun escanearCodigo() {',
  '        try {',
  '            if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {',
  '                requestPermissions(arrayOf(Manifest.permission.CAMERA), 4243)',
  '                return',
  '            }',
  '            lanzarEscaner()',
  '        } catch (e: Exception) {',
  '            ejecutarJs("window.__toast && window.__toast(\'No se pudo abrir la cámara\')")',
  '        }',
  '    }',
  '',
  '    private fun lanzarEscaner() {',
  '        try {',
  '            val integrador = IntentIntegrator(this)',
  '            integrador.setPrompt("Escanea el código de barras")',
  '            integrador.setBeepEnabled(false)',
  '            integrador.setOrientationLocked(false)',
  '            integrador.initiateScan()',
  '        } catch (e: Exception) {',
  '            ejecutarJs("window.__toast && window.__toast(\'No se pudo abrir la cámara\')")',
  '        }',
  '    }',
  '',
  '    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {',
  '        super.onActivityResult(requestCode, resultCode, data)',
  '        try {',
  '            val r = IntentIntegrator.parseActivityResult(requestCode, resultCode, data)',
  '            if (r != null) {',
  '                val texto = r.contents',
  '                if (!texto.isNullOrEmpty()) {',
  '                    ejecutarJs("window.__trackingEscaneado && window.__trackingEscaneado(" + JSONObject.quote(texto) + ")")',
  '                }',
  '            }',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {',
  '        super.onRequestPermissionsResult(requestCode, permissions, grantResults)',
  '        if (requestCode == 4243 && grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {',
  '            lanzarEscaner()',
  '        }',
  '    }',
  '',
  '    private fun aplicarAvisos(datos: String) {',
  '        try {',
  '            val j = JSONObject(datos)',
  '            avisosActivos = j.optBoolean("activo", false)',
  '            val titulo = j.optString("titulo", "Prealertapp")',
  '            val texto = j.optString("texto", "")',
  '            if (!avisosActivos || texto.isBlank()) {',
  '                cancelarAlarmaAvisos()',
  '                if (!avisosActivos) {',
  '                    try {',
  '                        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager',
  '                        nm.cancel(4201)',
  '                    } catch (e: Exception) {',
  '                    }',
  '                }',
  '                return',
  '            }',
  '            programarAlarmaAvisos(j.optInt("hora", 9), titulo, texto)',
  '            pedirPermisoNotificaciones()',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    private fun programarAlarmaAvisos(hora: Int, titulo: String, texto: String) {',
  '        val am = getSystemService(Context.ALARM_SERVICE) as AlarmManager',
  '        val intent = Intent(this, AvisosReceiver::class.java)',
  '        intent.action = "com.kryptale.prealertapp.AVISO"',
  '        intent.putExtra("titulo", titulo)',
  '        intent.putExtra("texto", texto)',
  '        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE',
  '        val pi = PendingIntent.getBroadcast(this, 4201, intent, flags)',
  '        val cal = Calendar.getInstance()',
  '        cal.set(Calendar.HOUR_OF_DAY, hora.coerceIn(0, 23))',
  '        cal.set(Calendar.MINUTE, 0)',
  '        cal.set(Calendar.SECOND, 0)',
  '        cal.set(Calendar.MILLISECOND, 0)',
  '        if (cal.timeInMillis <= System.currentTimeMillis()) cal.add(Calendar.DAY_OF_YEAR, 1)',
  '        am.setInexactRepeating(AlarmManager.RTC_WAKEUP, cal.timeInMillis, AlarmManager.INTERVAL_DAY, pi)',
  '    }',
  '',
  '    private fun cancelarAlarmaAvisos() {',
  '        try {',
  '            val am = getSystemService(Context.ALARM_SERVICE) as AlarmManager',
  '            val intent = Intent(this, AvisosReceiver::class.java)',
  '            intent.action = "com.kryptale.prealertapp.AVISO"',
  '            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE',
  '            val pi = PendingIntent.getBroadcast(this, 4201, intent, flags)',
  '            am.cancel(pi)',
  '            pi.cancel()',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    private fun pedirPermisoNotificaciones() {',
  '        try {',
  '            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {',
  '                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 4244)',
  '            }',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    private fun mostrarAviso(titulo: String, texto: String) {',
  '        try {',
  '            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager',
  '            if (Build.VERSION.SDK_INT >= 26) {',
  '                nm.createNotificationChannel(NotificationChannel("prealertas", "Recordatorios", NotificationManager.IMPORTANCE_DEFAULT))',
  '            }',
  '            val abre = packageManager.getLaunchIntentForPackage(packageName)',
  '            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE',
  '            val pi = if (abre != null) PendingIntent.getActivity(this, 4201, abre, flags) else null',
  '            val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, "prealertas") else Notification.Builder(this)',
  '            b.setSmallIcon(android.R.drawable.ic_dialog_info)',
  '                .setContentTitle(titulo)',
  '                .setContentText(texto)',
  '                .setStyle(Notification.BigTextStyle().bigText(texto))',
  '                .setAutoCancel(true)',
  '            if (pi != null) b.setContentIntent(pi)',
  '            nm.notify(4201, b.build())',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    private fun probarAvisoAhora() {',
  '        pedirPermisoNotificaciones()',
  '        mostrarAviso("Prealertapp", "Recordatorio de prueba: así se verán tus avisos.")',
  '    }',
  '',
  '    override fun onResume() {',
  '        super.onResume()',
  '        asegurarListenerAtras()',
  '        intentarPrepararAtras()',
  '        pedirTasaMaxima()',
  '    }',
  '',
  '    // Pide la tasa de refresco maxima de la pantalla (120 Hz): sin esto el',
  '    // WebView puede quedarse a 60 Hz y el gesto atras se ve a tirones.',
  '    private fun pedirTasaMaxima() {',
  '        try {',
  '            val d = if (Build.VERSION.SDK_INT >= 30) display else windowManager.defaultDisplay',
  '            val tasa = d.supportedModes.maxByOrNull { it.refreshRate }?.refreshRate ?: return',
  '            if (tasa <= 60f) return',
  '            val lp = window.attributes',
  '            if (lp.preferredRefreshRate == tasa) return',
  '            lp.preferredRefreshRate = tasa',
  '            window.attributes = lp',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    // Se registra al final del ciclo para quedar por delante del manejador',
  '    // que instala Tauri: así decide si se cierra o solo se deselecciona.',
  '    override fun onPostCreate(savedInstanceState: Bundle?) {',
  '        super.onPostCreate(savedInstanceState)',
  '        asegurarListenerAtras()',
  '        capturarCompartido(intent)',
  '        intentarPrepararAtras()',
  '        // Predictive back (AndroidX): mientras se mantiene el gesto se mueve la',
  '        // capa superior (hoja, submenú, búsqueda) y queda visible la pantalla',
  '        // anterior. Al soltar se cierra o se sale con finish() síncrono.',
  '        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {',
  '            override fun handleOnBackStarted(backEvent: BackEventCompat) {',
  '                bordeAtras = backEvent.swipeEdge',
  '                progresoAtras = 0f',
  '                usarLecturaJs = false',
  '                ultimoEmpujeAtras = 0L',
  '                ejecutarJs("window.__atrasInicio && window.__atrasInicio()")',
  '            }',
  '',
  '            override fun handleOnBackProgressed(backEvent: BackEventCompat) {',
  '                val p = backEvent.progress.coerceIn(0f, 1f)',
  '                progresoAtras = p',
  '                // Lo normal es que la interfaz lea este valor por frame. Si',
  '                // el puente no responde, se lo empujamos por evaluateJavascript.',
  '                if (!usarLecturaJs) {',
  '                    val ahora = System.currentTimeMillis()',
  '                    if (ahora - ultimoEmpujeAtras >= 4) {',
  '                        ultimoEmpujeAtras = ahora',
  '                        ejecutarJs("window.__atrasProgreso && window.__atrasProgreso(" + p + ")")',
  '                    }',
  '                }',
  '            }',
  '',
  '            override fun handleOnBackCancelled() {',
  '                ejecutarJs("window.__atrasCancela && window.__atrasCancela()")',
  '            }',
  '',
  '            override fun handleOnBackPressed() {',
  '                ejecutarJs("window.__atrasFin && window.__atrasFin()")',
  '                decidirAtras()',
  '            }',
  '        })',
  '    }',
  '',
  '    private fun ejecutarJs(script: String) {',
  '        val web = buscarWebView(window.decorView) ?: return',
  '        web.evaluateJavascript(script, null)',
  '    }',
  '',
  '    private fun decidirAtras() {',
  '        if (puedeConsumirAtras) {',
  '            avisarAtras()',
  '        } else {',
  '            finish()',
  '        }',
  '    }',
  '',
  '    private fun avisarAtras() {',
  '        val web = buscarWebView(window.decorView)',
  '        if (web == null) {',
  '            finish()',
  '            return',
  '        }',
  '        prepararAtras(web)',
  '        web.evaluateJavascript("(window.__atrasAndroid ? window.__atrasAndroid() : \'salir\')") { res ->',
  '            if (res == null || !res.contains("seleccion")) {',
  '                runOnUiThread { finish() }',
  '            }',
  '        }',
  '    }',
  '',
  '    override fun dispatchKeyEvent(event: KeyEvent): Boolean {',
  '        if (event.keyCode == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_UP) {',
  '            decidirAtras()',
  '            return true',
  '        }',
  '        return super.dispatchKeyEvent(event)',
  '    }',
  '',
  '    override fun onBackPressed() {',
  '        decidirAtras()',
  '    }',
  '',
  '    private fun buscarWebView(v: View?): WebView? {',
  '        if (v == null) return null',
  '        if (v is WebView) return v',
  '        if (v is ViewGroup) {',
  '            for (i in 0 until v.childCount) {',
  '                val encontrado = buscarWebView(v.getChildAt(i))',
  '                if (encontrado != null) return encontrado',
  '            }',
  '        }',
  '        return null',
  '    }',
  '',
].join('\n');

const cierre = src.trimEnd().lastIndexOf('}');
if (cierre < 0) {
  console.error('[patch-back] no se encontró el cierre de la clase');
  process.exit(1);
}
src = src.slice(0, cierre) + extra + src.slice(cierre) + '\n';
fs.writeFileSync(archivo, src);
console.log('[patch-back] parcheado ' + archivo);
