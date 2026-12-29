/* Motor de simulación de eventos discretos de Grupo Amplifia.
   Tiempos en minutos, distancias en metros. Corre igual en la página, en un Worker y en Node. */
(function (raiz) {
'use strict';
/* ---------- Azar y distribuciones ---------- */
function azar(texto) { // mulberry32 sembrado con un texto: una secuencia propia por elemento
  let h = 2166136261; for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
/* Parámetros: fija a | uniforme a,b | triangular y pert a=mín b=común c=máx | normal, lognormal y gamma a=promedio b=desvío
   exponencial a=promedio | weibull a=promedio b=forma | erlang a=promedio b=etapas | datos lista */
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function lnG(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5]; let y = x, t = x + 5.5, q = 1.000000000190015; t -= (x + .5) * Math.log(t); for (const k of c) q += k / ++y; return -t + Math.log(2.5066282746310005 * q / x); }
function mGamma(k, r) { if (k < 1) return mGamma(k + 1, r) * Math.pow(1 - r(), 1 / k); const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { const x = gauss(r), v = (1 + c * x) ** 3; if (v > 0 && Math.log(1 - r()) < .5 * x * x + d - d * v + d * Math.log(v)) return d * v; } }
const escW = d => d.a / Math.exp(lnG(1 + 1 / d.b)), parL = d => { const s2 = Math.log(1 + (d.b / d.a) ** 2); return [Math.log(d.a) - s2 / 2, Math.sqrt(s2)]; }, parG = d => d.tipo === 'erlang' ? [Math.max(1, Math.round(d.b)), d.a / Math.max(1, Math.round(d.b))] : [(d.a / d.b) ** 2, d.b * d.b / d.a], parP = d => [1 + 4 * (d.b - d.a) / (d.c - d.a), 1 + 4 * (d.c - d.b) / (d.c - d.a)];
function muestra(d, r) {
  if (!(d.a > 0) && ['exponencial', 'lognormal', 'gamma', 'weibull', 'erlang'].includes(d.tipo)) return 0;
  switch (d.tipo) {
    case 'normal': for (let i = 0; i < 50; i++) { const x = d.a + d.b * gauss(r); if (x >= 0) return x; } return d.a;
    case 'exponencial': return -d.a * Math.log(1 - r());
    case 'uniforme': return d.a + (d.b - d.a) * r();
    case 'triangular': { const u = r(), { a, b, c } = d; if (c <= a) return a; const f = (b - a) / (c - a); return u < f ? a + Math.sqrt(u * (c - a) * (b - a)) : c - Math.sqrt((1 - u) * (c - a) * (c - b)); }
    case 'pert': { if (d.c <= d.a) return d.a; const [p, q] = parP(d), x = mGamma(p, r), y = mGamma(q, r); return d.a + (d.c - d.a) * x / (x + y); }
    case 'lognormal': { if (!(d.b > 0)) return d.a; const [m, q] = parL(d); return Math.exp(m + q * gauss(r)); }
    case 'gamma': if (!(d.b > 0)) return d.a; // sigue
    case 'erlang': { const [k, t] = parG(d); return mGamma(k, r) * t; }
    case 'weibull': return escW(d) * Math.pow(-Math.log(1 - r()), 1 / d.b);
    case 'datos': return d.lista && d.lista.length ? d.lista[Math.floor(r() * d.lista.length)] : 0;
    default: return d.a;
  }
}
const prL = L => L.reduce((x, y) => x + y, 0) / L.length;
function media(d) {
  switch (d.tipo) {
    case 'uniforme': return (d.a + d.b) / 2;
    case 'triangular': return (d.a + d.b + d.c) / 3;
    case 'pert': return (d.a + 4 * d.b + d.c) / 6;
    case 'datos': return d.lista && d.lista.length ? prL(d.lista) : 0;
    default: return d.a;
  }
}
function desvio(d) {
  switch (d.tipo) {
    case 'fija': return 0; case 'uniforme': return (d.b - d.a) / Math.sqrt(12); case 'exponencial': return d.a; case 'erlang': return d.a / Math.sqrt(Math.max(1, Math.round(d.b)));
    case 'triangular': return Math.sqrt((d.a ** 2 + d.b ** 2 + d.c ** 2 - d.a * d.b - d.a * d.c - d.b * d.c) / 18); case 'pert': { const m = media(d); return Math.sqrt(Math.max(0, (m - d.a) * (d.c - m) / 7)); }
    case 'weibull': { const l = escW(d); return Math.sqrt(Math.max(0, l * l * Math.exp(lnG(1 + 2 / d.b)) - d.a * d.a)); }
    case 'datos': { const L = d.lista || [], m = media(d); return L.length > 1 ? Math.sqrt(L.reduce((q, x) => q + (x - m) ** 2, 0) / (L.length - 1)) : 0; } default: return d.b;
  }
}
function densidad(d, x) { // altura de la curva en x
  const { a, b, c } = d; if (x < 0) return 0;
  switch (d.tipo) {
    case 'normal': return b > 0 ? Math.exp(-.5 * ((x - a) / b) ** 2) / (b * 2.5066282746) : 0; case 'exponencial': return Math.exp(-x / a) / a; case 'uniforme': return x >= a && x <= b && b > a ? 1 / (b - a) : 0;
    case 'triangular': return x < a || x > c || c <= a ? 0 : x < b ? 2 * (x - a) / ((c - a) * (b - a)) : c > b ? 2 * (c - x) / ((c - a) * (c - b)) : 2 / (c - a);
    case 'pert': { if (x <= a || x >= c) return 0; const [p, q] = parP(d), u = (x - a) / (c - a); return Math.exp((p - 1) * Math.log(u) + (q - 1) * Math.log(1 - u) + lnG(p + q) - lnG(p) - lnG(q)) / (c - a); }
    case 'lognormal': { if (x <= 0) return 0; const [m, q] = parL(d); return Math.exp(-.5 * ((Math.log(x) - m) / q) ** 2) / (x * q * 2.5066282746); }
    case 'gamma': case 'erlang': { if (x <= 0) return 0; const [k, t] = parG(d); return Math.exp((k - 1) * Math.log(x / t) - x / t - lnG(k)) / t; }
    case 'weibull': { if (x <= 0) return 0; const l = escW(d); return b / l * Math.pow(x / l, b - 1) * Math.exp(-Math.pow(x / l, b)); } default: return 0;
  }
}
function acum(d, x) { // probabilidad de tardar x o menos
  const { a, b, c } = d, fi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), q = .3989422804 * Math.exp(-z * z / 2) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q; };
  switch (d.tipo) {
    case 'fija': return x >= a ? 1 : 0; case 'normal': return b > 0 ? fi((x - a) / b) : x >= a ? 1 : 0; case 'exponencial': return x <= 0 ? 0 : 1 - Math.exp(-x / a); case 'uniforme': return Math.max(0, Math.min(1, (x - a) / ((b - a) || 1)));
    case 'triangular': return x <= a ? 0 : x >= c ? 1 : x < b ? (x - a) ** 2 / ((c - a) * (b - a)) : 1 - (c - x) ** 2 / ((c - a) * (c - b)); case 'lognormal': { if (x <= 0) return 0; const [m, q] = parL(d); return fi((Math.log(x) - m) / q); } case 'weibull': return x <= 0 ? 0 : 1 - Math.exp(-Math.pow(x / escW(d), b));
    case 'gamma': case 'erlang': { if (x <= 0) return 0; const [k, t] = parG(d), y = x / t; if (y > k + 40 * Math.sqrt(k) + 60) return 1; let q = 1 / k, z = q; for (let n = 1; n < 2000; n++) { q *= y / (k + n); z += q; if (q < z * 1e-10) break; } return Math.min(1, z * Math.exp(-y + k * Math.log(y) - lnG(k))); }
    case 'pert': { if (x <= a) return 0; if (x >= c) return 1; const N = 200, h = (x - a) / N; let q = 0; for (let i = 0; i < N; i++) q += densidad(d, a + (i + .5) * h) * h; return Math.min(1, q); }
    case 'datos': { const L = d.lista || []; return L.length ? L.filter(v => v <= x).length / L.length : 0; } default: return 0;
  }
}
function percentil(d, p) { if (d.tipo === 'fija') return d.a; if (d.tipo === 'datos') { const L = [...(d.lista || [])].sort((x, y) => x - y); return L.length ? L[Math.min(L.length - 1, Math.floor(p * L.length))] : 0; } let lo = 0, hi = Math.max(1e-6, media(d) + 12 * desvio(d)); for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; acum(d, m) < p ? lo = m : hi = m; } return (lo + hi) / 2; }
/* Busca qué curva se parece más a tus mediciones (distancia de Kolmogorov-Smirnov) */
function ajusta(lista) {
  const L = lista.filter(x => x > 0).sort((x, y) => x - y), n = L.length; if (n < 10) return null; const m = prL(L), s = desvio({ tipo: 'datos', lista: L }); if (!(s > m * 1e-4)) return null; const C = [{ tipo: 'exponencial', a: m }, { tipo: 'normal', a: m, b: s }, { tipo: 'gamma', a: m, b: s }];
  const G = L.map(Math.log), mu = prL(G), v = G.reduce((q, x) => q + (x - mu) ** 2, 0) / n, ml = Math.exp(mu + v / 2); C.push({ tipo: 'lognormal', a: ml, b: ml * Math.sqrt(Math.exp(v) - 1) });
  let k = Math.max(.2, 1.2 * m / s); for (let i = 0; i < 60; i++) { let A = 0, B = 0, D = 0; for (let j = 0; j < n; j++) { const w = Math.pow(L[j] / m, k), g = Math.log(L[j] / m); A += w; B += w * g; D += w * g * g; } const f = B / A - 1 / k - (mu - Math.log(m)), df = (D * A - B * B) / (A * A) + 1 / (k * k), kn = Math.max(.05, k - f / df); if (Math.abs(kn - k) < 1e-7) { k = kn; break; } k = kn; }
  { const l = m * Math.pow(L.reduce((q, x) => q + Math.pow(x / m, k), 0) / n, 1 / k); C.push({ tipo: 'weibull', a: l * Math.exp(lnG(1 + 1 / k)), b: k }); }
  const e = (L[n - 1] - L[0]) / n, lo = Math.max(0, L[0] - e), hi = L[n - 1] + e; C.push({ tipo: 'triangular', a: lo, b: Math.max(lo, Math.min(hi, 3 * m - lo - hi)), c: hi }, { tipo: 'uniforme', a: lo, b: hi });
  return C.map(d => { let D = 0; L.forEach((x, i) => { const F = acum(d, x); D = Math.max(D, Math.abs(F - i / n), Math.abs((i + 1) / n - F)); }); for (const q of ['a', 'b', 'c']) if (d[q] != null) d[q] = +d[q].toPrecision(4); return { d, ks: D, bueno: D < 1.0 / Math.sqrt(n) }; }).sort((x, y) => x.ks - (x.d.tipo === 'exponencial' ? .012 : 0) - y.ks + (y.d.tipo === 'exponencial' ? .012 : 0)); // a igualdad, la más simple
}
/* ---------- Fallas ---------- */
const conFallas = n => n.fallaTipo ? n.fallaTipo !== 'no' : n.mtbf > 0;
function entreFallas(n) { // minutos de marcha entre fallas
  if (!conFallas(n)) return null; if (!n.fallaTipo) return { tipo: 'exponencial', a: n.mtbf };
  if (n.fallaTipo === 'tiempo') return n.entreF; if (n.fallaTipo === 'pct') return n.fallaPct > 0 ? { tipo: 'exponencial', a: media(n.mttr) * (100 - n.fallaPct) / n.fallaPct } : null; return null;
}
/* ---------- Recorrido de las conexiones ---------- */
const PROC = { maquina: 1, lote: 1, ensamble: 1, separador: 1 };
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/* Equipos con medidas propias: [media longitud, ancho] */
const MED = { llenadora: [2.7, 5.6], sopladora: [2.3, 4.2], tapadora: [1.5, 3], etiquetadora: [1.8, 3.2], termo: [2.7, 3], paletizador: [2.2, 5], envolvedora: [1.8, 3.8], gondola: [5, 10], caja: [1.7, 2.9], autocaja: [1, 1.7], balanza: [1.8, 2.9], oficina: [1.5, 3] };
const lar = n => PROC[n.tipo] && MED[n.aspecto] ? MED[n.aspecto][0] : LARGO[n.tipo], anc = n => PROC[n.tipo] && MED[n.aspecto] ? MED[n.aspecto][1] : ANCHO[n.tipo];
const LARGO = { entrada: 1.3, almacen: 2, maquina: 1.7, lote: 2, ensamble: 1.9, separador: 1.7, salida: 1.5 }; // media longitud en el sentido del flujo
function ruta(m, e) {
  const A = m.nodos.find(n => n.id === e.de), B = m.nodos.find(n => n.id === e.a); if (!A || !B) return null;
  const dA = DIR[A.rot || 0], dB = DIR[B.rot || 0];
  const corr = (lista, d) => { const k = lista.indexOf(e), s = (k - (lista.length - 1) / 2) * Math.min(1, 2.4 / Math.max(1, lista.length - 1)); return [-d[1] * s, d[0] * s]; };
  const cA = corr(m.aristas.filter(x => x.de === e.de), dA), cB = corr(m.aristas.filter(x => x.a === e.a), dB), R = .9;
  const p0 = [A.x + dA[0] * lar(A) + cA[0], A.z + dA[1] * lar(A) + cA[1]], p1 = [B.x - dB[0] * lar(B) + cB[0], B.z - dB[1] * lar(B) + cB[1]];
  const a = [p0[0] + dA[0] * R, p0[1] + dA[1] * R], b = [p1[0] - dB[0] * R, p1[1] - dB[1] * R], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, op = [[p0, p1], [p0, a, [b[0], a[1]], b, p1], [p0, a, [a[0], b[1]], b, p1], [p0, a, [mx, a[1]], [mx, b[1]], b, p1], [p0, a, [a[0], mz], [b[0], mz], b, p1]];
  for (const s of [-3.4, 3.4]) { op.push([p0, a, [a[0], a[1] + s], [b[0], a[1] + s], b, p1]); op.push([p0, a, [a[0] + s, a[1]], [a[0] + s, b[1]], b, p1]); }
  let mejor = null, costo = 1e9;
  op.forEach((q, i) => {
    const p = [q[0]]; for (const v of q.slice(1)) { const u = p[p.length - 1]; if (Math.hypot(v[0] - u[0], v[1] - u[1]) > .02) p.push(v); }
    if (p.length < 2) return; let c = 0, ant = dA, L = 0;
    for (let k = 1; k < p.length; k++) { const l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]), d = [(p[k][0] - p[k - 1][0]) / l, (p[k][1] - p[k - 1][1]) / l]; L += l; const g = d[0] * ant[0] + d[1] * ant[1]; if (g < -.9) c += 100; else if (g < .9) c += 1; if (Math.abs(d[0] * d[1]) > .02) c += 60; ant = d; }
    if (ant[0] * dB[0] + ant[1] * dB[1] < .9) c += 60;
    if (c + L < costo) { costo = c + L; mejor = p; }
  });
  if (!mejor) mejor = [p0, [p0[0] + .1, p0[1]]];
  const pts = [mejor[0]]; // quita puntos alineados
  for (let k = 1; k < mejor.length - 1; k++) { const u = pts[pts.length - 1], v = mejor[k], w = mejor[k + 1]; if (Math.abs((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0])) > .001) pts.push(v); }
  pts.push(mejor[mejor.length - 1]);
  let largo = 0; for (let k = 1; k < pts.length; k++) largo += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return { pts, largo };
}
const ANCHO = { entrada: 2.6, almacen: 3.6, maquina: 3, lote: 3.4, ensamble: 3.2, separador: 3, salida: 3.2 };
const enMundo = (n, x, z) => { const [c, s] = DIR[n.rot || 0]; return [n.x + x * c - z * s, n.z + x * s + z * c]; };
const equipos = n => n.aspecto === 'gondola' ? 1 : PROC[n.tipo] ? Math.max(1, Math.min(8, n.cantidad || 1)) : 1;
/* Lugar donde se para el operario j del equipo i */
const alFrente = n => n.rot === 2 && ['oficina', 'espera', 'caja', 'autocaja', 'balanza'].includes(n.aspecto); // se dibujan siempre de cara a quien mira
function puesto(n, i, j) { const k = equipos(n), L = n.operarios || 1, s = alFrente(n) ? -1 : 1; return enMundo(n, s * ((j - (L - 1) / 2) * .8 - .3), ((i % k) - (k - 1) / 2) * anc(n) + s * (MED[n.aspecto] ? anc(n) / 2 + .1 : 1.45)); }
/* Mapa del piso para que personas y vehículos rodeen máquinas y crucen cintas solo si conviene */
let mapas = [];
function mapaDe(m) {
  const firma = JSON.stringify([m.nodos.map(n => [n.x, n.z, n.rot, n.tipo, n.aspecto, equipos(n)]), m.aristas.map(e => [e.de, e.a, e.transporte])]), y = mapas.find(q => q.firma === firma); if (y) return y;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const n of m.nodos) { const R = Math.max(lar(n), anc(n) * equipos(n) / 2) + 5; x0 = Math.min(x0, n.x - R); x1 = Math.max(x1, n.x + R); z0 = Math.min(z0, n.z - R); z1 = Math.max(z1, n.z + R); } if (x0 > x1) { x0 = z0 = -10; x1 = z1 = 10; }
  x0 = Math.floor(x0); z0 = Math.floor(z0); const W = Math.ceil(x1 - x0) + 1, H = Math.ceil(z1 - z0) + 1, C = new Float32Array(W * H).fill(1), pon = (x, z, c) => { const i = Math.round(x - x0), j = Math.round(z - z0); if (i >= 0 && j >= 0 && i < W && j < H) C[j * W + i] = Math.max(C[j * W + i], c); };
  for (const n of m.nodos) { const l = lar(n), w = anc(n) * equipos(n) / 2; for (let a = -l; a <= l; a += .5) for (let b = -w; b <= w - .5; b += .5) { const [x, z] = enMundo(n, a, b); pon(x, z, 30); } }
  for (const e of m.aristas) if (e.transporte === 'cinta') { const g = ruta(m, e); if (g) for (let k = 1; k < g.pts.length; k++) { const [a, b] = [g.pts[k - 1], g.pts[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s <= l; s += .4) pon(a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l, 9); } }
  const mp = { firma, x0, z0, W, H, C, memo: new Map(), base: [x0 + 2, z1 - 1.5] }; mapas.push(mp); if (mapas.length > 40) mapas.shift(); return mp;
}
function camina(mp, a, b) { // camino más corto entre dos puntos del piso
  const kk = `${a[0].toFixed(1)},${a[1].toFixed(1)}>${b[0].toFixed(1)},${b[1].toFixed(1)}`, y = mp.memo.get(kk); if (y) return y;
  const { W, H, C, x0, z0 } = mp, cel = p => Math.max(0, Math.min(H - 1, Math.round(p[1] - z0))) * W + Math.max(0, Math.min(W - 1, Math.round(p[0] - x0))), A = cel(a), B = cel(b), G = new Float32Array(W * H).fill(Infinity), de = new Int32Array(W * H).fill(-1), bx = B % W, bz = (B / W) | 0, q = [[0, A]]; G[A] = 0;
  const mete = v => { let i = q.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (q[p][0] <= v[0]) break; q[i] = q[p]; i = p; } q[i] = v; }, saca = () => { const r = q[0], x = q.pop(); if (q.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (x[0] <= q[c][0]) break; q[i] = q[c]; i = c; } q[i] = x; } return r; };
  while (q.length) { const u = saca()[1]; if (u === B) break; const ux = u % W, uz = (u / W) | 0; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; const x = ux + dx, z = uz + dz; if (x < 0 || z < 0 || x >= W || z >= H) continue; const v = z * W + x, g = G[u] + Math.hypot(dx, dz) * (C[u] + C[v]) / 2; if (g < G[v] - 1e-6) { G[v] = g; de[v] = u; mete([g + Math.hypot(x - bx, z - bz), v]); } } }
  const P = [b]; if (A !== B) for (let u = de[B]; u >= 0 && u !== A; u = de[u]) P.push([x0 + u % W, z0 + ((u / W) | 0)]); P.push(a); P.reverse(); const pts = [P[0]]; for (let k = 1; k < P.length - 1; k++) { const u = pts[pts.length - 1], v = P[k], w = P[k + 1]; if (Math.abs((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0])) > .01) pts.push(v); } pts.push(b);
  const libre = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); for (let q = 0; q <= l; q += .4) if (C[cel([u[0] + (v[0] - u[0]) * q / (l || 1), u[1] + (v[1] - u[1]) * q / (l || 1)])] > 1) return false; return true; };
  for (let i = 0; i < pts.length - 2; i++) for (let j = pts.length - 1; j > i + 1; j--) if (libre(pts[i], pts[j])) { pts.splice(i + 1, j - i - 1); break; } // camina derecho donde se puede
  let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); const res = { pts, L }; mp.memo.set(kk, res); return res;
}
const PASO = .62; // lugar que ocupa una pieza en la cinta
function capacidad(e, largo) { return e.capacidad > 0 ? Math.floor(e.capacidad) : e.transporte === 'cinta' ? Math.max(1, Math.floor(largo / (e.separacion > 0 ? e.separacion : PASO))) : 12; }
/* ---------- Simulación ---------- */
class Sim {
  constructor(m, semilla) {
    this.m = m; this.t = 0; this.cola = []; this.sec = 0; this.desp = new Set(); this.ids = 0; this.vivos = 0; this.t0 = 0;
    this.N = {}; this.A = [];
    this.mapa = mapaDe(m); let fila = 0; const rec = (total, z) => ({ total, uso: 0, area: 0, ult: 0, metros: 0, pausa: false, cola: [], un: Array.from({ length: total }, (_, i) => ({ i, x: this.mapa.base[0] + (fila + i) * z, z: this.mapa.base[1], ocup: false, v: null, en: null })) });
    this.grupos = {}; for (const g of m.grupos || []) { this.grupos[g.id] = rec(g.cantidad, .9); fila += g.cantidad; }
    fila = Math.ceil(fila * .9 / 2.4) + 1; this.flotas = { autoelevador: rec(m.vehiculos || 0, 2.4) }; fila += m.vehiculos || 0; this.flotas.agv = rec(m.agvs || 0, 2.4);
    this.vel = m.caminar > 0 ? m.caminar : 60; this.cal = 0; this.huellas = null;
    for (const d of m.nodos) {
      const n = this.N[d.id] = { d, ent: [], sal: [], r: azar(semilla + d.id + 't'), rf: azar(semilla + d.id + 'f'), rq: azar(semilla + d.id + 'q'), rr: azar(semilla + d.id + 'r'), turno: 0, hechas: 0, rech: 0, perd: 0, cambios: 0, area: 0, ult: 0 };
      if (PROC[d.tipo]) { n.fd = entreFallas(d); n.rm = azar(semilla + d.id + 'm'); n.maqs = []; for (let i = 0; i < Math.max(1, d.cantidad || 1); i++) n.maqs.push({ i, est: 'sinMaterial', desde: 0, tie: {}, items: [], fuera: [], prod: null, prox: d.prevCada > 0 ? d.prevCada * 60 * (1 + i / Math.max(1, d.cantidad || 1)) : Infinity, falla: n.fd ? muestra(n.fd, n.rf) : Infinity, micro: d.microCada > 0 ? muestra({ tipo: 'exponencial', a: d.microCada }, n.rm) : Infinity, ajuste: 0, porArista: new Map() }); }
      if (d.tipo === 'almacen') n.items = [];
      if (d.tipo === 'entrada') { n.pend = []; n.est = 'proceso'; }
      if (d.tipo === 'salida') n.salidas = 0;
    }
    for (const d of m.aristas) {
      const g = ruta(m, d); if (!g) continue;
      const e = { d, de: this.N[d.de], a: this.N[d.a], largo: g.largo, pts: g.pts, cap: capacidad(d, g.largo), tau: d.tiempo > 0 ? d.tiempo : g.largo / Math.max(.1, d.velocidad || 12), items: [], viajes: [], area: 0, ult: 0 };
      e.de.sal.push(e); e.a.ent.push(e); this.A.push(e);
    }
    this.ini();
    for (const id in this.N) { const n = this.N[id]; if (n.d.tipo === 'entrada') this.en(muestra(n.d.llegada, n.r), () => this.llega(n)); }
    const D = (m.horasDia || 8) * 60; for (const p of m.pausas || []) if (p.dura > 0 && p.desde * 60 < D) { const ini = () => { this.cal--; this.pausa(p.dura); this.cal++; this.en(D, ini); }; this.cal++; this.en(p.desde * 60, ini); }
  }
  pausa(dura) { const R = [...Object.values(this.grupos), this.flotas.autoelevador]; R.forEach(x => x.pausa = true); this.enPausa = true; for (const id in this.N) { const n = this.N[id]; if (n.maqs && n.d.operarios > 0) this.despierta(n); } this.cal++; this.en(dura, () => { this.cal--; this.enPausa = false; R.forEach(x => { x.pausa = false; }); R.forEach(x => this.libera(x)); }); }
  disp(R) { return !R || R.pausa ? 0 : R.total - R.uso; }
  va(R, u, pts, L, dur, carga) { u.v = { pts, L, t0: this.t, dur, carga }; const f = pts[pts.length - 1]; u.x = f[0]; u.z = f[1]; R.metros += L; if (this.huellas && L > .5) { this.huellas.push(pts); if (this.huellas.length > 260) this.huellas.shift(); } }
  donde(u) { const v = u.v; if (!v || this.t >= v.t0 + v.dur) return [u.x, u.z]; let q = (this.t - v.t0) / v.dur * v.L; for (let i = 1; i < v.pts.length; i++) { const a = v.pts[i - 1], b = v.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (q <= l) return l ? [a[0] + (b[0] - a[0]) * q / l, a[1] + (b[1] - a[1]) * q / l] : a; q -= l; } return [u.x, u.z]; }
  aBase(R, u) { const b = [this.mapa.base[0] + u.i * .9, this.mapa.base[1]]; if (Math.hypot(u.x - b[0], u.z - b[1]) < .5) return; const c = camina(this.mapa, [u.x, u.z], b); this.va(R, u, c.pts, c.L, c.L / this.vel); }
  ocupa(R, k, lugar) { // los más cercanos van caminando; devuelve cuánto tardan
    this.sumaArea(R, R.uso); R.uso += k; const us = []; let dur = 0;
    for (let j = 0; j < k; j++) { const p = lugar(j); let u = null, o = 1e18; let w = null; for (const x of R.un) if (!x.ocup) { const l = this.donde(x), d = (l[0] - p[0]) ** 2 + (l[1] - p[1]) ** 2; if (d < o) { o = d; u = x; w = l; } } u.ocup = true; u.en = null; us.push(u); if (o > .04) { const c = camina(this.mapa, w, p), T = c.L / this.vel; this.va(R, u, c.pts, c.L, T); dur = Math.max(dur, T); } }
    return { us, dur };
  }
  suelta(R, us) { this.sumaArea(R, R.uso); R.uso -= us.length; for (const u of us) u.ocup = false; }
  ini() { this.res = { tc: [], sal: 0, ciclo: 0, va: 0, prod: {} }; this.areaV = 0; this.ultV = this.t; }
  /* agenda: montículo binario */
  en(dt, f) { const q = this.cola, x = { t: this.t + dt, n: this.sec++, f }; let i = q.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (q[p].t < x.t || (q[p].t === x.t && q[p].n < x.n)) break; q[i] = q[p]; i = p; } q[i] = x; }
  sac() { const q = this.cola, r = q[0], x = q.pop(); if (q.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= q.length) break; if (c + 1 < q.length && (q[c + 1].t < q[c].t || (q[c + 1].t === q[c].t && q[c + 1].n < q[c].n))) c++; if (x.t < q[c].t || (x.t === q[c].t && x.n < q[c].n)) break; q[i] = q[c]; i = c; } q[i] = x; } return r; }
  hasta(T, tope) { let k = 0; while (this.cola.length && this.cola[0].t <= T) { const e = this.sac(); this.t = e.t; e.f(); this.propaga(); if (tope && ++k >= tope) return false; } this.t = T; return true; }
  trabada() { return this.cola.length <= this.cal && !this.enPausa && this.vivos > 0; }
  propaga() { let k = 0; while (this.desp.size && k++ < 1e5) { const n = this.desp.values().next().value; this.desp.delete(n); this.intenta(n); } }
  despierta(n) { this.desp.add(n); }
  sumaArea(o, v) { o.area += v * (this.t - o.ult); o.ult = this.t; }
  vive(d) { this.areaV += this.vivos * (this.t - this.ultV); this.ultV = this.t; this.vivos += d; }
  estado(q, est) { if (q.est === est) return; q.tie[q.est] = (q.tie[q.est] || 0) + this.t - q.desde; q.est = est; q.desde = this.t; }
  pieza(prod, creado) { this.vive(1); return { id: ++this.ids, prod, creado: creado == null ? this.t : creado, dest: null }; }
  /* conexiones */
  cabe(e) { return e.items.length < e.cap; }
  mete(e, it) {
    this.sumaArea(e, e.items.length); it.dest = null;
    if (e.d.transporte === 'cinta') { e.items.push({ it, t0: this.t, llega: this.t + e.tau }); this.en(e.tau, () => this.despierta(e.a)); }
    else { e.items.push({ it, t0: this.t, llega: Infinity }); this.viaja(e); }
  }
  lista(e) { const x = e.items[0]; return x && x.llega <= this.t + 1e-9 ? x : null; }
  toma(e) { this.sumaArea(e, e.items.length); const x = e.items.shift(); this.despierta(e.de); return x.it; }
  recurso(e) { return e.d.transporte === 'operario' ? this.grupos[e.d.grupo] : this.flotas[e.d.transporte]; }
  viaja(e) {
    const R = this.recurso(e); if (!R) return;
    for (;;) {
      if (this.disp(R) < 1) return; const esp = e.items.filter(x => x.llega === Infinity), q = Math.max(1, e.d.porViaje || 1); if (!esp.length) return;
      const o = e.pts[0], f = e.pts[e.pts.length - 1]; let u = null, D = 1e18; for (const x of R.un) if (!x.ocup) { const d = x.en === e ? 0 : (x.x - o[0]) ** 2 + (x.z - o[1]) ** 2; if (d < D) { D = d; u = x; } }
      this.sumaArea(R, R.uso); R.uso++; u.ocup = true; const pie = e.d.transporte === 'operario', vv = pie ? this.vel : Math.max(.1, e.d.velocidad || 60); let ida = 0;
      if (u.en === e) { ida = pie ? e.largo / vv : e.tau; this.va(R, u, [...e.pts].reverse(), e.largo, ida); } else if (Math.hypot(u.x - o[0], u.z - o[1]) > .2) { const c = camina(this.mapa, [u.x, u.z], o); ida = c.L / vv; this.va(R, u, c.pts, c.L, ida); }
      const v = { u, t1: this.t + ida, tau: e.tau, n: Math.min(q, esp.length) }; e.viajes.push(v); for (const x of esp.slice(0, q)) { x.llega = this.t + ida + e.tau; x.t0 = v.t1; x.v = v; }
      this.en(ida, () => { this.va(R, u, e.pts, e.largo, e.tau, true); });
      this.en(ida + e.tau, () => { u.x = f[0]; u.z = f[1]; u.en = e; e.viajes.splice(e.viajes.indexOf(v), 1); this.suelta(R, [u]); this.despierta(e.a); this.libera(R); });
    }
  }
  tecnico(R, p, f) { if (this.disp(R) >= 1) f(this.ocupa(R, 1, () => p)); else R.cola.push([p, f]); }
  esperaDe(n) { let d = Infinity; for (const q of n.maqs) if (q.est === 'sinOperario' || q.est === 'pausa') d = Math.min(d, q.desde); return d; }
  libera(R) {
    while (R.cola.length && this.disp(R) >= 1) { const [p, f] = R.cola.shift(); f(this.ocupa(R, 1, () => p)); }
    const p = e => (e.items.find(x => x.llega === Infinity) || { t0: 1e99 }).t0, L = this.A.filter(e => e.d.transporte !== 'cinta' && this.recurso(e) === R).sort((a, b) => p(a) - p(b)); for (const e of L) this.viaja(e);
    Object.values(this.N).filter(n => n.maqs && n.d.operarios > 0 && this.grupos[n.d.grupo] === R).sort((a, b) => this.esperaDe(a) - this.esperaDe(b)).forEach(n => this.despierta(n));
  }
  /* elige salida; devuelve true si la pieza salió */
  empuja(n, it, porta) {
    let S = n.sal.filter(e => (e.d.porta || 'ok') === porta); if (!S.length) return false;
    let e = it.dest;
    if (!e) {
      const r = n.d.ruteo || 'turnos';
      if (S.length === 1) e = S[0];
      else if (r === 'producto') e = S.find(x => x.d.producto === it.prod) || S.find(x => !x.d.producto) || null;
      else if (r === 'porcentaje') { const T = S.reduce((s, x) => s + (+x.d.pct || 0), 0); let u = n.rr() * (T || S.length); e = S[S.length - 1]; for (const x of S) { u -= T ? +x.d.pct || 0 : 1; if (u < 0) { e = x; break; } } }
      else if (r === 'libre') { e = null; let o = 1e9; for (const x of S) if (this.cabe(x) && x.items.length / x.cap < o) { o = x.items.length / x.cap; e = x; } if (!e) return false; }
      else e = S[n.turno++ % S.length];
      if (!e) return false; if (r !== 'libre') it.dest = e;
    }
    if (!this.cabe(e)) return false; this.mete(e, it); return true;
  }
  llega(n) {
    const d = n.d, mz = (this.m.productos || []).map(p => [p.id, d.mezcla && d.mezcla[p.id] != null ? +d.mezcla[p.id] : 1]).filter(x => x[1] > 0), T = mz.reduce((s, x) => s + x[1], 0);
    const L = Math.max(1, d.porLlegada || 1); let u = n.rq() * T, pr = mz.length ? mz[mz.length - 1][0] : 'A'; for (const [k, w] of mz) { u -= w; if (u < 0) { pr = k; break; } }
    for (let i = 0; i < L; i++) { const it = this.pieza(pr); it.forma = d.forma; n.pend.push(it); } n.hechas += L; this.despierta(n); this.propaga();
    if (d.siLleno === 'perder') { while (n.pend.length) { n.pend.pop(); this.vive(-1); n.perd++; } }
    if (!n.pend.length) this.en(muestra(d.llegada, n.r), () => this.llega(n)); else { n.est = 'bloqueada'; n.freno = true; }
  }
  intenta(n) {
    const d = n.d;
    if (d.tipo === 'entrada') { while (n.pend.length && this.empuja(n, n.pend[0], 'ok')) n.pend.shift(); if (!n.pend.length && n.freno) { n.freno = false; n.est = 'proceso'; this.en(muestra(d.llegada, n.r), () => this.llega(n)); } return; }
    if (d.tipo === 'salida') { for (const e of n.ent) while (this.lista(e)) { const it = this.toma(e); this.vive(-1); n.salidas++; n.forma = it.forma; n.hechas++; const c = this.t - it.creado, R = this.res; R.sal++; R.ciclo += c; if (R.tc.length < 40000) R.tc.push(c); R.va += it.va || 0; const p = R.prod[it.prod] || (R.prod[it.prod] = { n: 0, ciclo: 0 }); p.n++; p.ciclo += c; } return; }
    if (d.tipo === 'almacen') {
      const cap = d.capacidad > 0 ? d.capacidad : 1e6, saca = () => {
        for (let i = 0; i < n.items.length;) { if (!n.sal.some(e => this.cabe(e))) return; const k = d.orden === 'LIFO' ? n.items.length - 1 - i : i, x = n.items[k]; if (x.listo <= this.t + 1e-9 && this.empuja(n, x.it, 'ok')) { this.sumaArea(n, n.items.length); n.items.splice(k, 1); n.hechas++; } else i++; }
      };
      saca(); let e; while (n.items.length < cap && (e = this.elige(n))) { this.sumaArea(n, n.items.length); const it = this.toma(e), q = d.espera > 0 ? d.espera : 0; n.items.push({ it, listo: this.t + q }); if (q) this.en(q, () => this.despierta(n)); saca(); }
      return;
    }
    for (const q of n.maqs) { if (q.est === 'bloqueada') this.descarga(n, q); if (!q.ocup) this.carga(n, q); }
  }
  elige(n, filtro) { let m = null, x = null; for (const e of n.ent) { const y = this.lista(e); if (y && (!filtro || filtro(y.it)) && (!x || y.llega < x.llega)) { x = y; m = e; } } return m; }
  descarga(n, q) {
    while (q.fuera.length) { const [it, porta] = q.fuera[0]; if (!this.empuja(n, it, porta)) { this.estado(q, 'bloqueada'); return; } q.fuera.shift(); }
    q.ocup = false; q.items = []; this.estado(q, 'sinMaterial'); this.despierta(n);
  }
  carga(n, q) {
    const d = n.d, G = d.operarios > 0 ? this.grupos[d.grupo] : null, hay = !d.operarios || this.disp(G) >= d.operarios, sinOp = G && G.pausa ? 'pausa' : 'sinOperario';
    if (d.tipo === 'maquina' || d.tipo === 'separador') { const e = this.elige(n, d.tipo === 'maquina' && d.setup && media(d.setup) > 0 && d.agrupar && q.prod ? it => it.prod === q.prod : null) || this.elige(n); if (!e) return this.estado(q, 'sinMaterial'); if (!hay) return this.estado(q, sinOp); q.items = [this.toma(e)]; return this.arranca(n, q); }
    if (d.tipo === 'lote') {
      const L = Math.max(1, d.lote || 1); let e, tomo = false;
      while (q.items.length < L && (e = this.elige(n, d.mismo && q.items.length ? it => it.prod === q.items[0].prod : null))) { q.items.push(this.toma(e)); tomo = true; if (q.items.length === 1) { q.vence = false; if (d.maxEspera > 0) { const k = q.vez = (q.vez || 0) + 1; this.en(d.maxEspera, () => { if (q.vez === k && !q.ocup) { q.vence = true; this.despierta(n); } }); } } }
      if (!q.items.length) return this.estado(q, 'sinMaterial');
      const otro = d.mismo && q.items.length < L && n.ent.some(x => this.lista(x)); // llegó otro producto: el lote sale incompleto
      if (q.items.length < L && !q.vence && !otro) return this.estado(q, 'juntando'); if (!hay) return this.estado(q, sinOp); q.vez = (q.vez || 0) + 1; return this.arranca(n, q);
    }
    if (d.tipo === 'ensamble') {
      let falta = !n.ent.length;
      for (const e of n.ent) { const c = Math.max(1, e.d.piezas || 1), k = q.porArista.get(e) || []; while (k.length < c && this.lista(e)) k.push(this.toma(e)); q.porArista.set(e, k); if (k.length < c) falta = true; }
      q.items = [].concat(...q.porArista.values()); if (falta) return this.estado(q, q.items.length ? 'juntando' : 'sinMaterial'); if (!hay) return this.estado(q, sinOp); q.porArista.clear(); return this.arranca(n, q);
    }
  }
  arranca(n, q) {
    const d = n.d, pr = q.items[0].prod, F = []; q.ocup = true;
    if (d.operarios > 0) { const o = this.ocupa(this.grupos[d.grupo], d.operarios, j => puesto(d, q.i, j)); q.us = o.us; if (o.dur > 1e-9) F.push(['camina', o.dur]); }
    if (this.t >= q.prox) { F.push(['mantenimiento', Math.max(0, d.prevDura || 0)]); q.prox = this.t + d.prevCada * 60; }
    if (d.setup && q.prod != null && q.prod !== pr) { const s = muestra(d.setup, n.r); if (s > 0) { F.push(['cambio', s]); n.cambios++; q.ajuste = Math.round(d.scrapCambio || 0); } } q.prod = pr;
    let p = muestra(d.porProducto && d.porProducto[pr] ? d.porProducto[pr] : d.tiempo, n.r); q.dur = p; q.hecho = 0;
    if (d.velocidadPct > 0) { p *= 100 / d.velocidadPct; q.dur = p; }
    if (d.fallaTipo === 'ciclos' && d.fallaCiclos > 0 && n.rf() < 1 / d.fallaCiclos) q.falla = p * n.rf();
    for (let v = 0; v < 1e4; v++) { const x = Math.min(q.falla, q.micro); if (p <= x) { q.falla -= p; q.micro -= p; F.push(['proceso', p]); break; } F.push(['proceso', x]); p -= x; q.falla -= x; q.micro -= x;
      if (q.falla <= 1e-12) { F.push(['rota', muestra(d.mttr || { tipo: 'fija', a: 0 }, n.rf)]); q.falla = n.fd ? Math.max(1e-6, muestra(n.fd, n.rf)) : Infinity; } else { F.push(['micro', muestra({ tipo: 'exponencial', a: (d.microDura || 0) / 60 }, n.rm)]); q.micro = Math.max(1e-6, muestra({ tipo: 'exponencial', a: d.microCada }, n.rm)); } }
    const Tec = d.tecnico ? this.grupos[d.tecnico] : null;
    const sigue = () => { const f = F.shift(); if (!f) return this.termina(n, q);
      if (f[0] === 'rota' && Tec) { this.estado(q, 'esperaTecnico'); q.fase = f; const p = puesto(d, q.i, (d.operarios || 0) + .6); return this.tecnico(Tec, p, o => this.en(o.dur, () => { this.estado(q, 'rota'); this.en(f[1], () => { this.suelta(Tec, o.us); this.libera(Tec); if (!o.us[0].ocup && d.tecnico !== d.grupo) this.aBase(Tec, o.us[0]); sigue(); }); })); }
      this.estado(q, f[0]); q.fase = f; q.fase0 = this.t; this.en(f[1], () => { if (f[0] === 'proceso') q.hecho += f[1]; sigue(); }); }; sigue();
  }
  termina(n, q) {
    const d = n.d, G = d.operarios > 0 ? this.grupos[d.grupo] : null; if (G) { this.suelta(G, q.us); q.us = null; }
    // quien está en la máquina sigue ahí, salvo que otra lleve más de 5 minutos esperando
    let urge = false; if (G) for (const id in this.N) { const o = this.N[id]; if (o !== n && o.maqs && o.d.operarios > 0 && this.grupos[o.d.grupo] === G && this.t - this.esperaDe(o) > 5) urge = true; } if (urge || (G && G.cola.length)) this.libera(G);
    q.ciclos = (q.ciclos || 0) + 1; for (const it of q.items) it.va = (it.va || 0) + q.dur;
    if (d.tipo === 'ensamble') { const c = Math.min(...q.items.map(i => i.creado)), pr = q.items[0].prod; this.vive(-q.items.length); const w = Math.max(...q.items.map(i => i.va)); q.items = [this.pieza(d.sale || pr, c)]; q.items[0].va = w; }
    if (d.tipo === 'separador') { const o = q.items[0], k = Math.max(1, d.partes || 2); this.vive(-1); q.items = []; for (let i = 0; i < k; i++) { const h = this.pieza(o.prod, o.creado); h.va = o.va; q.items.push(h); } }
    if (d.forma) for (const it of q.items) it.forma = d.forma;
    q.fuera = []; const conR = n.sal.some(e => e.d.porta === 'rechazo');
    for (const it of q.items) { if (q.ajuste > 0) { q.ajuste--; n.rech++; n.ajus = (n.ajus || 0) + 1; this.vive(-1); } else if (d.rechazo > 0 && n.rq() * 100 < d.rechazo) { n.rech++; if (conR) q.fuera.push([it, 'rechazo']); else this.vive(-1); } else { n.hechas++; q.fuera.push([it, 'ok']); } }
    this.estado(q, 'bloqueada'); this.descarga(n, q); if (G && !urge) this.libera(G);
  }
  reinicia() { // borra estadísticas al terminar el calentamiento
    this.ini(); this.t0 = this.t; for (const id in this.N) { const n = this.N[id]; n.hechas = n.rech = n.perd = n.cambios = n.area = 0; n.ult = this.t; if (n.salidas != null) n.salidas = 0; for (const q of n.maqs || []) { q.tie = {}; q.desde = this.t; } }
    for (const o of [...this.A, ...Object.values(this.grupos), ...Object.values(this.flotas)]) { o.area = 0; o.metros = 0; o.ult = this.t; }
  }
  informe() {
    const h = Math.max(1e-9, this.t - this.t0), R = this.res, nodos = {}, aristas = {}; this.vive(0);
    for (const id in this.N) {
      const n = this.N[id], o = nodos[id] = { hechas: n.hechas, rech: n.rech, perd: n.perd, cambios: n.cambios };
      if (n.maqs) { o.est = {}; for (const q of n.maqs) { const T = { ...q.tie }; T[q.est] = (T[q.est] || 0) + this.t - q.desde; for (const k in T) o.est[k] = (o.est[k] || 0) + 100 * T[k] / h / n.maqs.length; } o.uso = OCUPA.reduce((s, k) => s + (o.est[k] || 0), 0); }
      if (n.items) { this.sumaArea(n, n.items.length); o.cola = n.area / h; }
    }
    for (const e of this.A) { this.sumaArea(e, e.items.length); aristas[e.d.id] = e.area / h; }
    const rec = {}, metros = {}; for (const [k, G] of [...Object.entries(this.grupos), ...Object.entries(this.flotas).map(([k, G]) => ['_' + k, G])]) { this.sumaArea(G, G.uso); rec[k] = G.total ? 100 * G.area / h / G.total : 0; metros[k] = G.metros / h * 60; }
    const prod = {}; for (const k in R.prod) prod[k] = R.prod[k].n / h * 60;
    return { porHora: R.sal / h * 60, sal: R.sal, ciclo: R.sal ? R.ciclo / R.sal : null, wip: this.areaV / h, prod, nodos, aristas, rec, metros, va: R.ciclo ? 100 * R.va / R.ciclo : null, trabada: this.trabada() };
  }
}
/* Estados que consumen capacidad del equipo */
const OCUPA = ['proceso', 'micro', 'cambio', 'rota', 'esperaTecnico', 'mantenimiento', 'camina'], EST = ['proceso', 'micro', 'cambio', 'mantenimiento', 'rota', 'esperaTecnico', 'camina', 'sinOperario', 'pausa', 'bloqueada', 'juntando', 'sinMaterial'];
/* Takt: minutos disponibles por día sobre la demanda diaria */
const disponible = m => Math.max(1, (m.horasDia || 8) * 60 - (m.pausas || []).filter(p => p.desde < (m.horasDia || 8)).reduce((s, p) => s + (+p.dura || 0), 0));
const takt = m => m.demanda > 0 ? disponible(m) / m.demanda : null;
/* ---------- Revisión del modelo ---------- */
const NOMBRE = { entrada: 'Entrada', almacen: 'Almacén', maquina: 'Máquina', lote: 'Proceso por lote', ensamble: 'Ensamble', separador: 'Separador', salida: 'Salida' };
function revisa(m) {
  const P = [], mal = (id, t) => P.push({ id, t }), ok = d => d && isFinite(media(d)) && media(d) >= 0;
  if (!m.nodos.some(n => n.tipo === 'entrada')) mal(null, 'Falta una entrada de material.'); if (!m.nodos.some(n => n.tipo === 'salida')) mal(null, 'Falta una salida.');
  const alc = new Set(), pila = m.nodos.filter(n => n.tipo === 'entrada').map(n => n.id); while (pila.length) { const x = pila.pop(); if (alc.has(x)) continue; alc.add(x); m.aristas.filter(e => e.de === x).forEach(e => pila.push(e.a)); }
  for (const n of m.nodos) {
    const N = n.nombre; if (n.tipo !== 'salida' && !m.aristas.some(e => e.de === n.id && (e.porta || 'ok') === 'ok')) mal(n.id, `${N} no tiene a dónde mandar las piezas.`); if (!alc.has(n.id)) mal(n.id, `A ${N} no le llega material.`);
    if (n.tipo === 'entrada' && !(ok(n.llegada) && media(n.llegada) > 0)) mal(n.id, `${N}: el tiempo entre llegadas tiene que ser mayor que cero.`);
    if (PROC[n.tipo]) { if (!ok(n.tiempo)) mal(n.id, `${N}: revisá el tiempo de proceso.`); if (['triangular', 'pert'].includes(n.tiempo.tipo) && !(n.tiempo.a <= n.tiempo.b && n.tiempo.b <= n.tiempo.c)) mal(n.id, `${N}: el mínimo, el más común y el máximo tienen que ir de menor a mayor.`); if (n.tiempo.tipo === 'datos' && !(n.tiempo.lista || []).length) mal(n.id, `${N}: pegá al menos un tiempo medido.`);
      if (n.operarios > 0) { const g = (m.grupos || []).find(g => g.id === n.grupo); if (!g || g.cantidad < n.operarios) mal(n.id, `${N} necesita ${n.operarios} operarios y el grupo no los tiene.`); }
      if (conFallas(n) && n.fallaTipo === 'pct' && !(n.fallaPct > 0 && n.fallaPct < 95)) mal(n.id, `${N}: el porcentaje de tiempo en falla tiene que estar entre 0 y 95.`);
      if (conFallas(n) && n.tecnico) { const g = (m.grupos || []).find(g => g.id === n.tecnico); if (!g || !g.cantidad) mal(n.id, `${N}: el grupo de técnicos no tiene personas.`); else if (n.tecnico === n.grupo && n.operarios > 0 && g.cantidad <= n.operarios * (n.cantidad || 1)) mal(n.id, `${N}: si el mismo grupo opera y repara, hace falta al menos una persona más.`); } }
    if (n.ruteo === 'producto') for (const p of m.productos) { const S = m.aristas.filter(e => e.de === n.id && (e.porta || 'ok') === 'ok'); if (S.length > 1 && !S.some(e => !e.producto || e.producto === p.id)) mal(n.id, `${N}: falta indicar por dónde sale ${p.nombre}.`); }
  }
  for (const e of m.aristas) { if (e.transporte === 'autoelevador' && !(m.vehiculos > 0)) mal(e.id, 'Hay conexiones con autoelevador, pero la planta no tiene ninguno.'); if (e.transporte === 'agv' && !(m.agvs > 0)) mal(e.id, 'Hay conexiones con AGV, pero la planta no tiene ninguno.'); if (e.transporte === 'operario' && !(m.grupos || []).some(g => g.id === e.grupo && g.cantidad > 0)) mal(e.id, 'Hay un traslado a mano sin un grupo de operarios asignado.'); }
  return P.filter((p, i) => P.findIndex(q => q.t === p.t) === i);
}
/* Piezas buenas por hora que podría hacer la estación si nunca le faltara nada */
function capacidadHora(m, n) {
  if (!PROC[n.tipo]) return null; const P = m.productos || [], t = n.porProducto && P.length ? prL(P.map(p => media(n.porProducto[p.id] || n.tiempo))) : media(n.tiempo), T = t * 100 / (n.velocidadPct > 0 ? n.velocidadPct : 100); if (!(T > 0)) return null;
  let c = T; const f = entreFallas(n); if (f && media(f) > 0) c += T / media(f) * media(n.mttr); if (n.fallaTipo === 'ciclos' && n.fallaCiclos > 0) c += media(n.mttr) / n.fallaCiclos; if (n.microCada > 0) c += T / n.microCada * (n.microDura || 0) / 60;
  const pz = n.tipo === 'lote' ? n.lote || 1 : n.tipo === 'separador' ? n.partes || 1 : 1; return (n.cantidad || 1) * 60 / c * pz * (1 - (n.rechazo || 0) / 100);
}
/* ---------- Experimento con réplicas ---------- */
/* Serie horaria: piezas terminadas, piezas en planta y minutos por estado de cada estación (acumulados) */
function corte(s) { const o = { sal: s.res.sal, wip: s.vivos, est: {} }; for (const id in s.N) { const n = s.N[id]; if (!n.maqs) continue; const e = o.est[id] = {}; for (const q of n.maqs) { for (const k in q.tie) e[k] = (e[k] || 0) + q.tie[k]; e[q.est] = (e[q.est] || 0) + s.t - q.desde; } } return o; }
const foto = s => [corte(s)];
function series(m, SE) {
  const N = SE[0].length - 1, hd = Math.max(1, Math.round(m.horasDia || 8)), dias = Math.max(1, Math.floor(N / hd)), z = f => SE.map(f), pm = v => v.reduce((a, b) => a + b, 0) / v.length;
  const porDia = Array.from({ length: dias }, (_, d) => { const v = z(f => f[Math.min(N, (d + 1) * hd)].sal - f[d * hd].sal); return { m: pm(v), a: Math.min(...v), b: Math.max(...v) }; });
  const porHora = [], wip = [], calor = {}; for (const n of m.nodos) if (SE[0][0].est[n.id]) calor[n.id] = [];
  for (let h = 0; h < hd; h++) { const v = [], u = []; for (const f of SE) { let a = 0, b = 0; for (let d = 0; d < dias; d++) { const i = d * hd + h; a += f[i + 1].sal - f[i].sal; b += f[i + 1].wip; } v.push(a / dias); u.push(b / dias); } porHora.push({ m: pm(v), a: Math.min(...v), b: Math.max(...v) }); wip.push(pm(u));
    for (const id in calor) { let p = 0, t = 0; for (const f of SE) for (let d = 0; d < dias; d++) { const A = f[d * hd + h].est[id], B = f[d * hd + h + 1].est[id]; for (const k in B) { const x = B[k] - (A[k] || 0); t += x; if (k === 'proceso') p += x; } } calor[id].push(t ? 100 * p / t : 0); } }
  let tc = []; for (const f of SE) tc = tc.concat(f.r.tc); tc.sort((a, b) => a - b); let hist = null; if (tc.length > 9) { const q = p => tc[Math.min(tc.length - 1, Math.floor(p * tc.length))], x0 = q(.002), x1 = Math.max(q(.985), x0 + .01), paso = lindo((x1 - x0) / 18), a = Math.floor(x0 / paso) * paso, k = Math.min(40, Math.ceil((x1 - a) / paso)), B = Array(k).fill(0); let fuera = 0; for (const v of tc) { const i = Math.floor((v - a) / paso); if (i < k) B[Math.max(0, i)]++; else fuera++; } hist = { a, paso, B: B.map(v => 100 * v / tc.length), fuera: 100 * fuera / tc.length, p50: q(.5), p90: q(.9), n: tc.length }; }
  return { porDia, porHora, wip, calor, hist };
}
const lindo = v => { const p = 10 ** Math.floor(Math.log10(v)), k = v / p; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 5 ? 5 : 10) * p; };
const T95 = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086];
function experimento(m, avance, rep) {
  const R = rep || Math.max(2, Math.min(20, m.replicas || 5)), w = (m.calentamiento || 0) * 60, T = w + Math.max(1, (m.dias || 5) * (m.horasDia || 8)) * 60, I = [], SE = [];
  for (let r = 0; r < R; r++) { const s = new Sim(m, 'r' + r + '|'); if (w) { s.hasta(w); s.reinicia(); } const f = foto(s); f.r = s.res; // se mide hora por hora para los gráficos; los cortes no cambian la simulación
    let eventos = 0; for (let t = w; t < T - 1e-6;) { t = Math.min(T, t + 60); const n0 = s.sec; if (!s.hasta(t, 4e6 - eventos)) return { error: 'El modelo genera demasiados eventos. Bajá los días o revisá los tiempos.' }; eventos = Math.min(3999999, eventos + s.sec - n0); f.push(corte(s)); } SE.push(f); I.push(s.informe()); if (avance) avance((r + 1) / R); }
  const prom = f => { const v = I.map(f).filter(x => x != null && isFinite(x)); if (!v.length) return null; const a = v.reduce((x, y) => x + y, 0) / v.length; const sd = v.length > 1 ? Math.sqrt(v.reduce((x, y) => x + (y - a) ** 2, 0) / (v.length - 1)) : 0; return { m: a, ic: v.length > 1 ? T95[v.length - 1] * sd / Math.sqrt(v.length) : 0 }; };
  const nodos = {}, aristas = {}, rec = {}, prod = {}; for (const n of m.nodos) { const o = nodos[n.id] = {}; for (const k of ['hechas', 'rech', 'perd', 'cambios', 'cola', 'uso']) { const p = prom(i => i.nodos[n.id][k]); if (p) o[k] = p.m; } if (I[0].nodos[n.id].est) { o.est = {}; for (const k of EST) o.est[k] = I.reduce((s, i) => s + (i.nodos[n.id].est[k] || 0), 0) / R; const E = o.est, carga = Math.max(.01, 100 - E.pausa - E.mantenimiento), marcha = Math.max(.01, carga - E.rota - E.esperaTecnico - E.cambio); o.disp = marcha / carga; o.rend = Math.min(1, E.proceso * Math.min(100, n.velocidadPct || 100) / 100 / marcha); o.cal = o.hechas + o.rech > 0 ? o.hechas / (o.hechas + o.rech) : 1; o.oee = o.disp * o.rend * o.cal; } }
  for (const e of m.aristas) aristas[e.id] = (prom(i => i.aristas[e.id]) || { m: 0 }).m; for (const k in I[0].rec) rec[k] = prom(i => i.rec[k]).m; const metros = {}; for (const k in I[0].metros) metros[k] = prom(i => i.metros[k]).m; for (const p of m.productos) prod[p.id] = prom(i => i.prod[p.id] || 0).m;
  const maq = m.nodos.filter(n => nodos[n.id].uso != null).sort((a, b) => nodos[b.id].uso - nodos[a.id].uso)[0];
  const H = prom(i => i.porHora).m; if (H > 0) for (const n of m.nodos) if (nodos[n.id].est) nodos[n.id].ciclo = nodos[n.id].uso * .6 / H * (n.operarios > 0 ? 1 : disponible(m) / ((m.horasDia || 8) * 60)); // minutos por pieza terminada; un equipo automático también produce en la pausa, y se descuenta para compararlo con el takt
  return { serie: series(m, SE), metros, va: (prom(i => i.va) || { m: null }).m, takt: takt(m), porHora: prom(i => i.porHora), ciclo: prom(i => i.ciclo), wip: prom(i => i.wip), prod, nodos, aristas, rec, cuello: maq ? maq.id : null, trabadas: I.filter(i => i.trabada).length, replicas: R, horas: (T - w) / 60 };
}
/* Prueba una mejora por vez y las ordena por piezas ganadas */
function mejoras(m, avance) {
  const base = experimento(m, null, 5); if (base.error) return base; const C = [], cop = f => { const x = JSON.parse(JSON.stringify(m)); f(x); return x; }, nd = (x, id) => x.nodos.find(n => n.id === id), por = (d, k) => d.tipo === 'datos' ? { ...d, lista: d.lista.map(v => v * k) } : { ...d, a: d.a * k, b: ['weibull', 'erlang'].includes(d.tipo) ? d.b : d.b * k, c: d.c * k };
  for (const n of m.nodos) if (PROC[n.tipo]) { const N = n.nombre;
    C.push([`Sumar un equipo en ${N}`, cop(x => { nd(x, n.id).cantidad = (n.cantidad || 1) + 1; })]);
    if (conFallas(n)) C.push([`Reparar ${N} en la mitad del tiempo`, cop(x => { const y = nd(x, n.id); if (n.fallaTipo === 'pct') { y.fallaTipo = 'tiempo'; y.entreF = entreFallas(n); } y.mttr = por(n.mttr, .5); })]);
    if (n.microCada > 0) C.push([`Eliminar las microparadas en ${N}`, cop(x => { nd(x, n.id).microCada = 0; })]);
    if (n.setup && media(n.setup) > 0 && m.productos.length > 1) C.push([`Bajar a la mitad el cambio de producto en ${N}`, cop(x => { nd(x, n.id).setup = por(n.setup, .5); })]);
    if (n.rechazo > 0) C.push([`Bajar a la mitad el rechazo en ${N}`, cop(x => { nd(x, n.id).rechazo = n.rechazo / 2; })]); }
  for (const g of m.grupos || []) if (m.nodos.some(n => (n.operarios > 0 && n.grupo === g.id) || (conFallas(n) && n.tecnico === g.id)) || m.aristas.some(e => e.transporte === 'operario' && e.grupo === g.id)) C.push([`Sumar una persona en ${g.nombre}`, cop(x => { x.grupos.find(y => y.id === g.id).cantidad++; })]);
  if (m.aristas.some(e => e.transporte === 'autoelevador')) C.push(['Sumar un autoelevador', cop(x => { x.vehiculos++; })]);
  if (m.aristas.some(e => e.transporte === 'agv')) C.push(['Sumar un AGV', cop(x => { x.agvs++; })]);
  for (const n of m.nodos) if (n.tipo === 'entrada') C.push([`Recibir material 10 % más seguido en ${n.nombre}`, cop(x => { nd(x, n.id).llegada = por(n.llegada, 1 / 1.1); })]);
  const L = C.map(([t, x], i) => { const r = experimento(x, null, 5); if (avance) avance((i + 1) / C.length); return { t, porHora: r.porHora.m, dif: r.porHora.m - base.porHora.m, pct: base.porHora.m ? 100 * (r.porHora.m / base.porHora.m - 1) : 0, ciclo: r.ciclo ? r.ciclo.m : null, modelo: x }; });
  return { base: base.porHora.m, ruido: base.porHora.ic, lista: L.sort((a, b) => b.dif - a.dif) };
}
const Motor = { alFrente, lar, anc, MED, desvio, densidad, acum, percentil, ajusta, conFallas, entreFallas, capacidadHora, ANCHO, EST, OCUPA, takt, disponible, puesto, equipos, enMundo, mapaDe, camina, Sim, media, muestra, azar, ruta, capacidad, revisa, experimento, mejoras, DIR, LARGO, PASO, NOMBRE, PROC };
if (typeof module !== 'undefined' && module.exports) module.exports = Motor; else raiz.Motor = Motor;
if (typeof WorkerGlobalScope !== 'undefined' && raiz instanceof WorkerGlobalScope) raiz.onmessage = e => { const { id, que, modelo } = e.data, av = a => raiz.postMessage({ id, avance: a }); try { raiz.postMessage({ id, res: Motor[que](modelo, av) }); } catch (x) { raiz.postMessage({ id, res: { error: String(x.message || x) } }); } };
})(typeof self !== 'undefined' ? self : globalThis);
