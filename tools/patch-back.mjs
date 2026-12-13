// Añade a MainActivity de Android el manejo del botón atrás.
//
// Se ejecuta como beforeBuildCommand de Tauri, que corre tanto en escritorio
// como en Android. En escritorio no hay MainActivity y el script termina sin
// hacer nada.
//
// El WebView consume la tecla atrás antes de que llegue a onBackPressed, así que
// se intercepta en dispatchKeyEvent (y se deja también onBackPressed por si el
// sistema usa el gesto). En ambos casos se pregunta a la interfaz: si hay algo
// seleccionado se quita y no se cierra; si no, se cierra la actividad.
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.join('src-tauri', 'gen', 'android');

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
  console.log('[patch-back] sin MainActivity: compilación de escritorio, nada que hacer');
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
  'android.os.Bundle',
  'android.view.KeyEvent',
  'android.view.View',
  'android.view.ViewGroup',
  'android.webkit.WebView',
  'androidx.activity.OnBackPressedCallback',
]
  .filter((imp) => !new RegExp('import\\s+' + imp.replace(/\./g, '\\.') + '\\b').test(src));
const imports = faltan.length ? faltan.map((i) => 'import ' + i).join('\n') + '\n' : '';
src = src.slice(0, paquete.index + paquete[0].length + 1) + imports + src.slice(paquete.index + paquete[0].length + 1);

const extra = [
  '',
  '    // Se registra al final del ciclo para quedar por delante del manejador',
  '    // que instala Tauri: así decide si se cierra o solo se deselecciona.',
  '    override fun onPostCreate(savedInstanceState: Bundle?) {',
  '        super.onPostCreate(savedInstanceState)',
  '        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {',
  '            override fun handleOnBackPressed() {',
  '                avisarAtras()',
  '            }',
  '        })',
  '    }',
  '',
  '    private fun avisarAtras() {',
  '        val web = buscarWebView(window.decorView)',
  '        if (web == null) {',
  '            finish()',
  '            return',
  '        }',
  '        web.evaluateJavascript("(window.__atrasAndroid ? window.__atrasAndroid() : \'salir\')") { res ->',
  '            if (res == null || !res.contains("seleccion")) {',
  '                runOnUiThread { finish() }',
  '            }',
  '        }',
  '    }',
  '',
  '    override fun dispatchKeyEvent(event: KeyEvent): Boolean {',
  '        if (event.keyCode == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_UP) {',
  '            avisarAtras()',
  '            return true',
  '        }',
  '        return super.dispatchKeyEvent(event)',
  '    }',
  '',
  '    override fun onBackPressed() {',
  '        avisarAtras()',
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
