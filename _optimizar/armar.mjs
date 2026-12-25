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

/* 2 · JS: mismo código, compacto */
for (const n of JS) salida[n + ".js"] = esbuild.transformSync(leer(`v2/js/${n}.js`), { loader: "js", minify: true, target: "esnext", charset: "utf8" }).code;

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
console.log("reglas sin uso quitadas de la copia:", muertas);
