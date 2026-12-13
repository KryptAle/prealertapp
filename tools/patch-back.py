"""Añade a MainActivity de Android el manejo del botón atrás.

Tauri cierra la actividad sin avisar a la interfaz, así que se sobrescribe
onBackPressed: se pregunta a la web si había algo seleccionado y, si lo hay,
se quita y no se cierra; si no, se deja que el sistema cierre la app.

Se ejecuta en el flujo de Android después de generar el proyecto.
"""
import re
import sys


def main() -> int:
    ruta = sys.argv[1] if len(sys.argv) > 1 else (
        "src-tauri/gen/android/app/src/main/java/com/kryptale/prealertapp/MainActivity.kt"
    )
    with open(ruta, encoding="utf-8") as f:
        src = f.read()

    if "__atrasAndroid" in src:
        print("ya estaba parcheado")
        return 0

    imports = (
        "import android.view.View\n"
        "import android.view.ViewGroup\n"
        "import android.webkit.WebView\n"
    )
    m = re.search(r"^package .+$", src, re.M)
    if not m:
        print("no se encontró la declaración package")
        return 1
    src = src[: m.end() + 1] + imports + src[m.end() + 1:]

    extra = """
    override fun onBackPressed() {
        val web = buscarWebView(window.decorView)
        if (web == null) {
            super.onBackPressed()
            return
        }
        web.evaluateJavascript("(window.__atrasAndroid ? window.__atrasAndroid() : 'salir')") { res ->
            if (res == null || !res.contains("seleccion")) {
                runOnUiThread { super.onBackPressed() }
            }
        }
    }

    private fun buscarWebView(v: View?): WebView? {
        if (v == null) return null
        if (v is WebView) return v
        if (v is ViewGroup) {
            for (i in 0 until v.childCount) {
                val encontrado = buscarWebView(v.getChildAt(i))
                if (encontrado != null) return encontrado
            }
        }
        return null
    }
"""

    i = src.rstrip().rfind("}")
    if i < 0:
        print("no se encontró el cierre de la clase")
        return 1
    src = src[:i] + extra + src[i:] + "\n"

    with open(ruta, "w", encoding="utf-8") as f:
        f.write(src)

    print("MainActivity parcheado:")
    for linea in src.splitlines():
        if "atrasAndroid" in linea or "onBackPressed" in linea:
            print("  " + linea.strip())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
