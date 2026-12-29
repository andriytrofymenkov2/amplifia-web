/* Cinco casos, antes y después de rediseñarlos. Cada problema numerado tiene su solución con el mismo número. Los números salen de correr el motor (ver resultados.js). */
import { EJEMPLOS, BASE, ARISTA, normaliza } from './ejemplos.js';
const nd = (r, id) => r.nodos.find(n => n.id === id), logn = (a, b) => ({ tipo: 'lognormal', a, b }), normal = (a, b) => ({ tipo: 'normal', a, b }), expo = a => ({ tipo: 'exponencial', a }), fija = a => ({ tipo: 'fija', a });
const nodo = (id, tipo, nombre, p) => ({ ...structuredClone(BASE[tipo]), id, tipo, nombre, x: null, z: null, ...p }), saca = (r, ...ids) => { r.nodos = r.nodos.filter(n => !ids.includes(n.id)); r.aristas = r.aristas.filter(e => !ids.includes(e.de) && !ids.includes(e.a)); };
const cadena = (L, p) => L.slice(1).map((b, i) => ({ ...structuredClone(ARISTA), id: 'z' + i, de: L[i], a: b, ...p })), PAP = { velocidad: 40, separacion: .4, capacidad: 500 }, ofi = (tiempo, grupo, color, p) => ({ aspecto: 'oficina', tiempo, operarios: 1, grupo, color, ...p }), esp = (espera, color) => ({ aspecto: 'espera', capacidad: 0, espera, color });
const suma = (r, id, k) => { const n = nd(r, id), d = k * (n.rot === 2 ? -1 : 1); if (n.z != null) n.z += d * window.Motor.anc(n) / 2; n.cantidad = (n.cantidad || 1) + k; };
const B = '#2f8fd0', N = '#d9622b', P = '#c9569b', V = '#46a36a';
const obvia = { compras: r => { CASOS.compras.antes(r); r.grupos.find(g => g.id === 'c').cantidad++; }, agua: r => { CASOS.agua.antes(r); suma(r, 'f', 1); r.grupos[0].cantidad++; }, muebles: r => { CASOS.muebles.antes(r); r.grupos.find(g => g.id === 'arm').cantidad++; }, pan: r => { CASOS.pan.antes(r); suma(r, 'o', 1); r.grupos[0].cantidad++; } };
/* supermercado: una fila por caja, o fila única con la balanza en la verdulería */
const CX = 31, filas = (r, k) => { nd(r, 'i').llegada = expo(60 / 52); const c = nd(r, 'c'), f = nd(r, 'f'), e0 = r.aristas.find(e => e.de === 'f' && e.a === 'c'); nd(r, 'g').ruteo = 'turnos'; nd(r, 's').x = 42; saca(r, 'a', 'f', 'c'); r.grupos[0].cantidad = k; for (let i = 1; i <= k; i++) { const z = (i - (k + 1) / 2) * 4.4; r.nodos.push({ ...structuredClone(f), id: 'f' + i, nombre: 'Fila ' + i, aspecto: 'filarecta', x: CX - 5.2, z }, { ...structuredClone(c), id: 'c' + i, nombre: 'Caja ' + i, cantidad: 1, x: CX, z, tiempo: logn(3.25, 1.4) }); for (const [a, b] of [['g', 'f' + i], ['f' + i, 'c' + i], ['c' + i, 's']]) r.aristas.push({ ...structuredClone(e0), id: a + b, de: a, a: b, capacidad: b === 'c' + i ? 1 : 500 }); } };
const unica = (r, z) => { nd(r, 'i').llegada = expo(60 / 52); Object.assign(nd(r, 'f'), { nombre: 'Fila única', x: 24 }); Object.assign(nd(r, 'c'), { cantidad: 2, x: CX, z, tiempo: logn(2.05, .9) }); nd(r, 'a').x = CX; nd(r, 's').x = 42; r.grupos[0].cantidad = 2; nd(r, 'g').ruteo = 'porcentaje'; const e = r.aristas.find(e => e.de === 'g' && e.a === 'f'); e.pct = 40;
  /* 6 de cada 10 clientes llevan fruta o verdura y la pesan en la verdulería */
  r.nodos.push(nodo('b', 'maquina', 'Balanza en verdulería', { x: 17.5, z: -6.5, aspecto: 'balanza', tiempo: logn(1.6, .6), cantidad: 2, color: '#4fa35a' })); r.aristas.push({ ...structuredClone(e), id: 'gb', a: 'b', pct: 60, capacidad: 500 }, { ...structuredClone(e), id: 'bf', de: 'b', a: 'f', capacidad: 500 }); };
export const PASOS = ['antes', 'orden', 'suma'];
export const CASOS = {
  super: { i: 4, tab: 'Supermercado', vel: .1, calienta: 135, vuelta: 25, semilla: 'd7|',
    /* el tiempo de caja se abre en tres: escanear, cobrar y pesar fruta y verdura */
    cajero: { antes: [['Escanear productos', 1.25], ['Cobrar', .8], ['Pesar fruta y verdura', 1.2]], orden: [['Escanear productos', 1.25], ['Cobrar', .8], ['Pesar fruta y verdura', 0]] },
    antes: r => filas(r, 2), obvia: r => filas(r, 3), orden: r => { unica(r, 0); saca(r, 'a'); }, suma: r => { unica(r, -3.4); nd(r, 'a').cantidad = 3; }, nuevo: { orden: ['b', 2], suma: ['a', 3] } },
  compras: { i: 5, tab: 'Proceso de compras', vel: 12, estados: { rota: 'Persona ausente' },
    /* cinco lugares fijos en una sola línea: al ordenar se ve qué etapa desaparece */
    antes: r => { r.replicas = 10; const L = (id, x, t, n, p) => nodo(id, t, n, { x, z: 0, ...p });
      r.nodos = [L('i', 0, 'entrada', 'Pedido', { llegada: expo(42), forma: 'documento' }), L('c', 7, 'maquina', 'Compras', ofi(logn(35, 14), 'c', B)), L('e', 14.5, 'almacen', 'Presupuestos', esp(1440, B)), L('v', 22, 'maquina', 'Gerencia', ofi(logn(10, 6), 'g', N, { fallaTipo: 'pct', fallaPct: 60, mttr: logn(200, 90) })), L('w', 29.5, 'almacen', 'Proveedor', esp(2400, '#7a5bd0')), L('p', 37, 'maquina', 'Recepción y pago', ofi(logn(30, 12), 'a', P)), L('s', 44, 'salida', 'Compra lista', {})]; r.aristas = cadena([...'icevwps'], PAP); },
    orden: r => { CASOS.compras.antes(r); r.nodos = r.nodos.filter(n => n.id !== 'e'); r.aristas = cadena([...'icvwps'], PAP); nd(r, 'c').tiempo = logn(15, 6); Object.assign(nd(r, 'v'), { fallaPct: 5, mttr: logn(30, 15) }); nd(r, 'w').espera = 1440; },
    suma: r => { CASOS.compras.orden(r); r.nodos = r.nodos.filter(n => n.id !== 'v'); r.aristas = cadena([...'icwps'], PAP); nd(r, 'i').nombre = 'Stock mínimo'; Object.assign(nd(r, 'c'), { nombre: 'Compra automática', tiempo: logn(3, 1) }); nd(r, 'p').tiempo = logn(15, 6); } },
  agua: { i: 0, tab: 'Embotelladora de agua', vel: .25,
    antes: r => { r.replicas = 6; r.grupos.push({ id: 'm', nombre: 'Armadores', cantidad: 5 }); Object.assign(nd(r, 'q'), { nombre: 'Armado de packs', aspecto: 'armado', cantidad: 3, operarios: 1, grupo: 'm', tiempo: normal(.75, .12), microCada: 0, color: '#c98a5a' }); Object.assign(nd(r, 'r'), { nombre: 'Apilado de pallets', aspecto: 'manual', operarios: 2, grupo: 'm', tiempo: normal(4, .5), color: '#c98a5a' }); },
    orden: r => { CASOS.agua.antes(r); Object.assign(nd(r, 'q'), { cantidad: 4 }); Object.assign(nd(r, 'r'), { operarios: 1, tiempo: normal(6.5, .7) }); r.aristas.find(e => e.de === 'q').capacidad = 48; r.pausas = []; },
    suma: r => { r.replicas = 6; r.pausas = []; }, nuevo: { suma: ['q', 1, 'r'] } },
  muebles: { i: 1, tab: 'Fábrica de muebles', vel: .5, calienta: 2700,
    /* la capacidad alcanza: el problema es cortar más de lo que se vende. "orden" libera una placa por cada mueble vendido */
    antes: r => { r.demanda = 60; r.replicas = 10; r.agvs = 0; nd(r, 'e').cantidad = 1; nd(r, 'c').setup = fija(6); Object.assign(r.aristas.find(e => e.de === 'a'), { transporte: 'autoelevador', velocidad: 60, porViaje: 2, capacidad: 4 }); },
    orden: r => { CASOS.muebles.antes(r); nd(r, 't').llegada = fija(9); nd(r, 'a').capacidad = 6; },
    suma: r => { CASOS.muebles.orden(r); suma(r, 'c', 1); }, nuevo: { suma: ['c', 1] } },
  pan: { i: 2, tab: 'Panificadora', vel: .5,
    antes: r => { r.demanda = 1000; r.replicas = 10; nd(r, 'h').llegada = fija(4.4); Object.assign(nd(r, 'o'), { lote: 20, tiempo: normal(24, 1) }); },
    orden: r => { r.demanda = 1000; r.replicas = 10; nd(r, 'h').llegada = fija(5.9); Object.assign(nd(r, 'o'), { lote: 46, tiempo: normal(21, 1) }); },
    suma: r => { CASOS.pan.orden(r); r.horasDia = 8 + 1 / 3; } } };
export function modeloDe(k, paso) { const C = CASOS[k], r = EJEMPLOS[C.i][2](); (C[paso] || obvia[k])(r); const ids = r.nodos.map(n => n.id), m = normaliza(r); m._id = Object.fromEntries(ids.map((a, i) => [a, m.nodos[i].id])); return m; }
