/* Genera las copias compactas que usa la página (v2/min/) a partir de los originales.
   Los originales NO se tocan: se editan v2/css/*.css y v2/js/*.js y después se corre
     node _optimizar/armar.mjs
   También actualiza el ?v= en index.html, así el navegador toma siempre la versión nueva. */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
/* se usan herramientas que ya están instaladas en otros proyectos: no se instala nada */
const base = ["C:/Proyectos/reels-amplifia/", "C:/Proyectos/sistema-padel/"].find(p => existsSync(p + "node_modules/esbuild") && existsSync(p + "node_modules/postcss"));
if (!base) throw new Error("No encuentro esbuild y postcss en C:/Proyectos. La página no se modificó.");
const req = createRequire(base), esbuild = req("esbuild"), postcss = req("postcss");
const leer = p => readFileSync(join(raiz, p), "utf8");
/* si Cloudflare guardó un archivo viejo con la dirección nueva (pasa si alguien entra justo durante la publicación), se cambia este número y se vuelve a armar */
const SAL = "2";
const JS = ["v2", "soluciones", "mapa"], CSS = ["v2/css/v2.css", "v2/css/mapa.css"];

/* 1 · CSS: se juntan en el mismo orden y se sacan las reglas cuya clase o id no existe en ningún lado */
const fuentes = ["index.html", ...JS.map(n => `v2/js/${n}.js`), "v2/vendor/lenis.min.js", "v2/vendor/ScrollTrigger.min.js", "v2/vendor/SplitText.min.js"].map(leer).join("\n");
const css = postcss.parse(CSS.map(leer).join("\n"));
const viva = sel => {
  let s = sel, p; do { p = s; s = s.replace(/:(not|is|where|has)\([^()]*\)/g, ""); } while (s !== p);
  return [...s.replace(/\[[^\]]*\]/g, "").matchAll(/[.#]([A-Za-z_][\w-]*)/g)].every(m => fuentes.includes(m[1]));
};
let muertas = 0;
css.walkRules(r => {
  if (r.parent.type === "atrule" && /keyframes$/.test(r.parent.name)) return;
  const ok = r.selectors.filter(viva);
  if (!ok.length) { muertas++; r.remove(); } else if (ok.length < r.selectors.length) r.selectors = ok;
});
css.walkAtRules(a => { if (a.nodes && !a.nodes.length) a.remove(); });
const salida = { "web.css": esbuild.transformSync(css.toString(), { loader: "css", minifyWhitespace: true, target: "esnext", charset: "utf8" }).code };

/* 1b · monitores de más de 1920 px (v2/min/grande.css): las mismas reglas con todas las medidas en proporción.
   --u es lo que ahí mide "1 px" y --w lo que mide "1 vw": la página se ve igual que en 1920, solo que más grande, y en los ultra anchos queda centrada.
   Hasta 1920 px esta hoja no se aplica. No se tocan los anchos completos (100vw) ni lo que está en unidades de un dibujo. */
const esc = v => v.replace(/url\([^)]*\)|(^|[^\w.#-])(-?\d*\.?\d+)(px|vw)\b/g, (m, p, n, u) => !u || !+n || (u === "vw" && Math.abs(n) >= 100) ? m : `${p}calc(${n}*var(--${u === "px" ? "u" : "w"}))`);
const familia = p => { p = p.replace(/^-(webkit|moz|ms)-/, ""); return p.startsWith("--") ? p : /^(top|right|bottom|left|inset)/.test(p) ? "inset" : /gap$/.test(p) ? "gap" : p === "line-height" ? "font" : /^(min|max)-/.test(p) ? p : p.split("-")[0]; };
function agranda(texto, dibujo) {
const grande = postcss.parse(texto), tocadas = new Set();
grande.walkAtRules(r => { if (r.name === "font-face" || (r.name === "media" && [...r.params.matchAll(/max-width:\s*([\d.]+)px/g)].some(m => +m[1] <= 1920))) r.remove(); });
grande.walkComments(r => r.remove());
grande.walkDecls(d => { if (dibujo.test(d.parent.selector || "")) return; const v = esc(d.value); if (v !== d.value) { d.value = v; d._m = 1; tocadas.add(familia(d.prop)); } });
grande.walkAtRules(/keyframes$/, r => { let m = 0; r.walkDecls(d => { m |= d._m || 0; }); if (!m) r.remove(); });
grande.walkDecls(d => { if (!tocadas.has(familia(d.prop)) && !/keyframes$/.test(d.parent.parent?.name || "")) d.remove(); });
for (let q = 1; q;) { q = 0; grande.walk(n => { if (n.nodes && !n.nodes.length) { n.remove(); q = 1; } }); }
return grande;
}
const grande = agranda(css.toString(), /\.dx-map (text|\.aro)/), pad = /--pad:\s*([^;]+);/.exec(leer(CSS[0]))[1];
grande.append(`:root{--u:max(1px,min(100vw/1920,100vh/945));--w:calc(19.2*var(--u));--pad:calc(${esc(pad)} + max(0px,(100vw - 1920*var(--u))/2))}`);
salida["grande.css"] = esbuild.transformSync(grande.toString(), { loader: "css", minifyWhitespace: true, target: "esnext", charset: "utf8" }).code;

/* 1c · lo mismo para el diagnóstico (diagnostico/css/grande.css). La hoja A4 del PDF conserva sus medidas; los dibujos (radar, anillo) ya crecen solos y las fotos del fondo van pegadas a los bordes */
const DX = "diagnostico/", dx = agranda(leer(DX + "css/diagnostico.css"), /\.radar[\w.]* |\.ring-score |#ficha|\.intro-bg/);
dx.append(":root{--u:max(1px,min(100vw/1920,100vh/945));--w:calc(19.2*var(--u))}#ficha{--u:1px;--w:1vw}");
const dxCss = esbuild.transformSync(dx.toString(), { loader: "css", minifyWhitespace: true, target: "esnext", charset: "utf8" }).code;

/* 1d · y para la simulación (simulacion/grande.css), que lleva sus estilos adentro de la página */
const SM = "simulacion/", smEstilo = /<style>([\s\S]*?)<\/style>/.exec(leer(SM + "index.html"));
if (!smEstilo) throw new Error("simulacion/index.html: no encuentro los estilos");
const sm = agranda(smEstilo[1], /^$/);
sm.append(":root{--u:max(1px,min(100vw/1920,100vh/945));--w:calc(19.2*var(--u))}");
const smCss = esbuild.transformSync(sm.toString(), { loader: "css", minifyWhitespace: true, target: "esnext", charset: "utf8" }).code;

/* 2 · JS: mismo código, compacto */
for (const n of JS) salida[n + ".js"] = esbuild.transformSync(n === "soluciones" ? poda(leer(`v2/js/${n}.js`)) : leer(`v2/js/${n}.js`), { loader: "js", minify: true, target: "esnext", charset: "utf8" }).code;

/* 2b · "Lo que construimos" lleva sus estilos adentro del código (dos textos largos): de esa copia también se sacan las reglas de piezas que ya no existen */
function poda(src) {
  const hojas = [["var css=", 8], ['"<style>" + ', 12]].map(([m, k]) => {
    const i = src.indexOf(m) + k, c = src[i]; if (i < k || !/["']/.test(c)) throw new Error("soluciones.js: no encuentro los estilos (" + m + ")");
    let j = i + 1; while (src[j] !== c) j += src[j] === "\\" ? (src[j + 1] === "\r" ? 3 : 2) : 1;
    return { i, j: j + 1, css: new Function("return " + src.slice(i, j + 1))() };
  });
  let resto = src; for (const h of [...hojas].sort((x, y) => y.i - x.i)) resto = resto.slice(0, h.i) + resto.slice(h.j);
  const usado = new Set([...(resto + leer("v2/js/v2.js")).matchAll(/[A-Za-z_][\w-]*/g)].map(m => m[0]));
  const armadas = [...resto.matchAll(/["' ]([a-z][\w-]*-)["']\s*\+/g)].map(m => m[1]);   /* clases que se arman uniendo textos, como px-odoo */
  const queda = c => usado.has(c) || armadas.some(a => c.startsWith(a));
  for (const h of hojas) {
    const t = postcss.parse(h.css);
    t.walkRules(r => {
      if (r.parent.type === "atrule" && /keyframes$/.test(r.parent.name)) return;
      const ok = r.selectors.filter(sel => { let x = sel, p; do { p = x; x = x.replace(/:(not|is|where|has)\([^()]*\)/g, ""); } while (x !== p); return [...x.replace(/\[[^\]]*\]/g, "").matchAll(/[.#]([A-Za-z_][\w-]*)/g)].every(m => queda(m[1])); });
      if (!ok.length) { muertas++; r.remove(); } else if (ok.length < r.selectors.length) r.selectors = ok;
    });
    t.walkAtRules(q => { if (q.nodes && !q.nodes.length) q.remove(); });
    h.sale = JSON.stringify(esbuild.transformSync(t.toString(), { loader: "css", minifyWhitespace: true, target: "esnext", charset: "utf8" }).code);
  }
  for (const h of [...hojas].sort((x, y) => y.i - x.i)) src = src.slice(0, h.i) + h.sale + src.slice(h.j);
  return src;
}

/* 3 · se guardan y se actualiza la versión en index.html */
mkdirSync(join(raiz, "v2/min"), { recursive: true });
let html = leer("index.html");
for (const [n, c] of Object.entries(salida)) {
  writeFileSync(join(raiz, "v2/min", n), c);
  const h = createHash("sha1").update(SAL + c).digest("hex").slice(0, 8), re = new RegExp("v2/min/" + n.replace(".", "\\.") + "\\?v=\\w+", "g");
  if (!re.test(html)) throw new Error("index.html no usa v2/min/" + n);
  html = html.replace(re, `v2/min/${n}?v=${h}`);
  console.log(n, Math.round(c.length / 1024) + " KB");
}
writeFileSync(join(raiz, "index.html"), html);
writeFileSync(join(raiz, DX + "css/grande.css"), dxCss);
const dxHtml = leer(DX + "index.html"), dxRe = /css\/grande\.css\?v=\w+/;
if (!dxRe.test(dxHtml)) throw new Error("diagnostico/index.html no usa css/grande.css");
writeFileSync(join(raiz, SM + "grande.css"), smCss);
writeFileSync(join(raiz, DX + "index.html"), dxHtml.replace(dxRe, "css/grande.css?v=" + createHash("sha1").update(SAL + dxCss).digest("hex").slice(0, 8)));
console.log("reglas sin uso quitadas de la copia:", muertas);
