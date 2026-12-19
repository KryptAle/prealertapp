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

/* ---------- 1) manifiesto: activar el gesto predictivo ---------- */

function parchearManifiesto() {
  const manifiesto = path.join(RAIZ, 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!fs.existsSync(manifiesto)) {
    console.log('[patch-back] sin AndroidManifest: nada que hacer');
    return;
  }
  let m = fs.readFileSync(manifiesto, 'utf8');
  if (m.includes('enableOnBackInvokedCallback')) {
    console.log('[patch-back] el gesto predictivo ya estaba activado');
    return;
  }
  const antes = m;
  m = m.replace(
    /<application\b/,
    '<application\n        android:enableOnBackInvokedCallback="true"'
  );
  if (m === antes) {
    console.error('[patch-back] no encontré la etiqueta <application>');
    process.exit(1);
  }
  fs.writeFileSync(manifiesto, m);
  console.log('[patch-back] gesto predictivo activado en AndroidManifest.xml');
}

parchearManifiesto();

/* ---------- 1b) Gradle: asegurar AndroidX Activity con gestos predictivos ---------- */

function parchearGradle() {
  const gradle = path.join(RAIZ, 'app', 'build.gradle.kts');
  if (!fs.existsSync(gradle)) {
    console.log('[patch-back] sin build.gradle.kts: nada que hacer');
    return;
  }
  let g = fs.readFileSync(gradle, 'utf8');
  if (/androidx\.activity:activity(-ktx)?:/.test(g)) {
    console.log('[patch-back] androidx.activity ya está declarada');
    return;
  }
  g = g.trimEnd() + '\n\ndependencies {\n    implementation("androidx.activity:activity-ktx:1.9.3")\n}\n';
  fs.writeFileSync(gradle, g);
  console.log('[patch-back] añadida androidx.activity:activity-ktx:1.9.3');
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
  'android.graphics.Color',
  'android.graphics.drawable.Drawable',
  'android.os.Bundle',
  'android.view.KeyEvent',
  'android.view.View',
  'android.view.ViewGroup',
  'android.webkit.JavascriptInterface',
  'android.webkit.WebView',
  'androidx.activity.BackEventCompat',
  'androidx.activity.OnBackPressedCallback',
]
  .filter((imp) => !new RegExp('import\\s+' + imp.replace(/\./g, '\\.') + '\\b').test(src));
const imports = faltan.length ? faltan.map((i) => 'import ' + i).join('\n') + '\n' : '';
src = src.slice(0, paquete.index + paquete[0].length + 1) + imports + src.slice(paquete.index + paquete[0].length + 1);

const extra = [
  '',
  '    // true = hay algo que cerrar en la interfaz (hoja, búsqueda, selección).',
  '    // Arranca en true para portarse como antes si el puente JS no responde.',
  '    private var puedeConsumirAtras = true',
  '    private var jsAtrasListo = false',
  '    private var fondoAtras: Drawable? = null',
  '    private var bordeAtras = 0',
  '',
  '    private inner class AtrasJs {',
  '        @JavascriptInterface',
  '        fun consumir(valor: Boolean) {',
  '            runOnUiThread { puedeConsumirAtras = valor }',
  '        }',
  '    }',
  '',
  '    private fun prepararAtras(web: WebView) {',
  '        if (jsAtrasListo) return',
  '        try {',
  '            web.addJavascriptInterface(AtrasJs(), "prealertBack")',
  '            jsAtrasListo = true',
  '        } catch (e: Exception) {',
  '        }',
  '    }',
  '',
  '    override fun onResume() {',
  '        super.onResume()',
  '        buscarWebView(window.decorView)?.let { prepararAtras(it) }',
  '    }',
  '',
  '    // Se registra al final del ciclo para quedar por delante del manejador',
  '    // que instala Tauri: así decide si se cierra o solo se deselecciona.',
  '    override fun onPostCreate(savedInstanceState: Bundle?) {',
  '        super.onPostCreate(savedInstanceState)',
  '        buscarWebView(window.decorView)?.let { prepararAtras(it) }',
  '        // Predictive back (AndroidX): mientras se mantiene el gesto, la vista',
  '        // se desplaza y se encoge un poco; al soltar se cierra lo que haya o',
  '        // se sale con finish() síncrono para la animación del sistema.',
  '        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {',
  '            override fun handleOnBackStarted(backEvent: BackEventCompat) {',
  '                bordeAtras = if (backEvent.swipeEdge == 1) 1 else 0',
  '                val web = buscarWebView(window.decorView) ?: return',
  '                web.animate().cancel()',
  '                if (fondoAtras == null) {',
  '                    fondoAtras = window.decorView.background',
  '                    window.decorView.setBackgroundColor(Color.rgb(10, 13, 18))',
  '                }',
  '                web.translationX = 0f',
  '                web.scaleX = 1f',
  '                web.scaleY = 1f',
  '            }',
  '',
  '            override fun handleOnBackProgressed(backEvent: BackEventCompat) {',
  '                val web = buscarWebView(window.decorView) ?: return',
  '                val p = backEvent.progress.coerceIn(0f, 1f)',
  '                val dir = if (bordeAtras == 1) -1f else 1f',
  '                web.scaleX = 1f - 0.055f * p',
  '                web.scaleY = 1f - 0.055f * p',
  '                web.translationX = web.width * 0.10f * p * dir',
  '            }',
  '',
  '            override fun handleOnBackCancelled() {',
  '                val web = buscarWebView(window.decorView)',
  '                if (web != null) {',
  '                    web.animate().translationX(0f).scaleX(1f).scaleY(1f).setDuration(140).start()',
  '                }',
  '                restaurarFondoAtras()',
  '            }',
  '',
  '            override fun handleOnBackPressed() {',
  '                val web = buscarWebView(window.decorView)',
  '                if (web != null) {',
  '                    web.animate().cancel()',
  '                    web.translationX = 0f',
  '                    web.scaleX = 1f',
  '                    web.scaleY = 1f',
  '                }',
  '                restaurarFondoAtras()',
  '                decidirAtras()',
  '            }',
  '        })',
  '    }',
  '',
  '    private fun restaurarFondoAtras() {',
  '        val f = fondoAtras ?: return',
  '        window.decorView.background = f',
  '        fondoAtras = null',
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
