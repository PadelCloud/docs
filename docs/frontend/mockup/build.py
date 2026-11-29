"""Genera un único HTML autocontenido del mockup, que funciona sin internet.

Mete dentro: CSS, fuente Archivo, iconos Lucide, datos, JS y los dos logos.

Uso (desde esta carpeta):  python build.py [salida.html]
Por defecto escribe ../../entregas/01-diseno/mockup-padelcloud.html
"""
import base64
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here.parent.parent / "entregas" / "01-diseno" / "mockup-padelcloud.html"


def read(name):
    return (here / name).read_text(encoding="utf-8")


def data_uri(name, mime):
    return f"data:{mime};base64,{base64.b64encode((here / name).read_bytes()).decode()}"


def inline(tag, code):
    assert f"</{tag}" not in code.lower(), f"</{tag} dentro del código: rompería el HTML"
    return f"<{tag}>\n{code}\n</{tag}>"


fonts = read("vendor/fonts.css").replace("url(archivo-latin.woff2)", f"url({data_uri('vendor/archivo-latin.woff2', 'font/woff2')})")
mark = data_uri("assets/logo-mark.png", "image/png")
mark_light = data_uri("assets/logo-mark-light.png", "image/png")

app = read("app.js")
for path, uri in (("assets/logo-mark.png", mark), ("assets/logo-mark-light.png", mark_light)):
    assert f"'{path}'" in app, f"No encuentro {path} en app.js"
    app = app.replace(f"'{path}'", f"'{uri}'")

html = read("index.html")
replacements = {
    '<link rel="icon" type="image/png" href="assets/logo-mark.png" />': f'<link rel="icon" type="image/png" href="{mark}" />',
    '<link rel="stylesheet" href="vendor/fonts.css" />': inline("style", fonts),
    '<link rel="stylesheet" href="styles.css" />': inline("style", read("styles.css")),
    '<script src="vendor/lucide.min.js"></script>': inline("script", read("vendor/lucide.min.js")),
    '<script src="data.js"></script>': inline("script", read("data.js")),
    '<script src="app.js"></script>': inline("script", app),
}
for old, new in replacements.items():
    assert old in html, f"No encuentro {old} en index.html"
    html = html.replace(old, new)

leftover = [u for u in ("http://", "https://") if f'src="{u}' in html or f'href="{u}' in html]
assert not leftover, "Queda algún recurso externo en el HTML"

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding="utf-8")
print(f"OK -> {out} ({out.stat().st_size // 1024} KB)")
