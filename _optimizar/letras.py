"""Tipografías recortadas de la web: exactamente los mismos dibujos, con menos peso (comprobado punto por punto el 31/12/2026).
   python _optimizar/letras.py      (necesita fontTools, que ya está instalado)
   - inter-web.woff2: Inter con todas sus letras y grosores; se le quitan las formas alternativas que la página no usa (fracciones, números chicos).
   - instrument-serif-logo.woff2: solo las letras de "Grupo Amplifia", porque lo único en cursiva de la página es el logo.
   Si se cambia el resultado hay que darle otro nombre al archivo: el navegador guarda las tipografías un año."""
import os
from fontTools import subset
from fontTools.ttLib import TTFont

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "v2", "fonts")


def recorta(origen, destino, quita=(), texto=None):
    origen, destino = os.path.join(D, origen), os.path.join(D, destino)
    f = TTFont(origen)
    op = subset.Options()
    op.flavor, op.hinting, op.notdef_outline, op.name_IDs = "woff2", True, True, ["*"]
    op.recalc_bounds = op.recalc_timestamp = op.glyph_names = False
    op.layout_features = sorted({x.FeatureTag for t in ("GSUB", "GPOS") if t in f for x in f[t].table.FeatureList.FeatureRecord} - set(quita))
    letras = list(f.getBestCmap())
    f = subset.load_font(origen, op)
    s = subset.Subsetter(op)
    s.populate(text=texto) if texto else s.populate(unicodes=letras)
    s.subset(f)
    subset.save_font(f, destino, op)
    print(os.path.basename(destino), os.path.getsize(origen), "->", os.path.getsize(destino))


recorta("inter-var.woff2", "inter-web.woff2", quita=("frac", "numr", "dnom", "pnum", "ccmp", "locl"))
recorta("instrument-serif-italic.woff2", "instrument-serif-logo.woff2", texto="Grupo Amplifia")
