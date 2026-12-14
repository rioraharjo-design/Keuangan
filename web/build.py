"""Gabungkan web/index.src.html + font jadi app/src/main/assets/index.html."""
import base64, pathlib
here = pathlib.Path(__file__).parent
s = (here / "index.src.html").read_text()
for w in ("500", "600", "700", "800"):
    b = base64.b64encode((here / "fonts" / f"pjs-{w}.woff2").read_bytes()).decode()
    s = s.replace(f"url(FONT{w})", f"url(data:font/woff2;base64,{b})")
assert "FONT" not in s
(here.parent / "app/src/main/assets/index.html").write_text(s)
print("ok")
