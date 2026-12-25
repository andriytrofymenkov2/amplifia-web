/* =========================================================================
   Diagnóstico Grupo Amplifia 360 — Reglas
   -------------------------------------------------------------------------
   Qué pregunta ve cada empresa y cómo se arma el resultado. No dibuja nada:
   la pantalla, el PDF, la imagen, los correos y la base usan lo que sale de acá.
   Si cambia una regla, cambiar también VERSION.
   ========================================================================= */
(() => {
'use strict';
const A = window.AMPLIFIA;
const VERSION = '2026-12-25';

/* ------------------------------------------------ rubros y tamaños */
const R = {
  ind: 'Industria / manufactura', con: 'Construcción', pet: 'Petróleo, gas y minería (incluye contratistas)',
  tra: 'Transporte y logística', com: 'Comercio (mayorista o minorista)', gas: 'Gastronomía, hotelería o turismo',
  pro: 'Servicios profesionales o técnicos', sal: 'Salud, educación u otros servicios', agr: 'Agro / agroindustria', otr: 'Otro',
};
const SOLO = 'Trabajo solo/a', CHICA = ['2 a 5', '1 a 5'], HASTA5 = [SOLO, ...CHICA], HASTA15 = [...HASTA5, '6 a 15'], MAS50 = ['51 a 200', 'Más de 200'];
const esSolo = S => S.perfil.empleados === SOLO;

/* Preguntas que solo ven algunos rubros */
const SOLO_RUBRO = {
  pro6: [R.ind, R.con, R.agr, R.pet, R.tra],
  pro7: [R.ind],
  pro8: [R.com],
  pro9: [R.gas, R.pro, R.sal, R.pet, R.tra, R.otr],
};
/* Lo que no ve quien trabaja solo/a, ni una empresa de 2 a 5 personas */
const AREAS_NO_SOLO = ['seg', 'lid', 'equ', 'tal'];
const NO_SOLO = ['est3', 'est5', 'pro2', 'cal4'];
const NO_CHICA = ['est3', 'lid4', 'equ1', 'equ4', 'tal5', 'tal6'];
const PERFIL_NO_SOLO = ['familiar', 'sedes', 'rol'];

/* Botón "No aplica" */
const NO_APLICA = {
  abs1: { texto: 'No manejamos stock', si: p => [R.pro, R.sal, R.pet, R.tra, R.otr].includes(p.rubro) },
  pro4: { texto: 'No aplica', si: p => [R.pro, R.otr].includes(p.rubro) },
  seg6: { texto: 'No aplica', si: p => [R.pro, R.otr].includes(p.rubro) },
  cal5: { texto: 'No aplica', si: p => HASTA15.includes(p.empleados) },
};
const noAplica = (S, q) => (NO_APLICA[q.id] && NO_APLICA[q.id].si(S.perfil) ? NO_APLICA[q.id].texto : '');
const sinStock = S => S.resp.abs1 === 'na' && NO_APLICA.abs1.si(S.perfil);

/* ------------------------------------------------ qué se pregunta */
const perfilVisible = S => A.perfil.filter(q => !(esSolo(S) && PERFIL_NO_SOLO.includes(q.id)));
function areaVisible(S, a) { return !(esSolo(S) && AREAS_NO_SOLO.includes(a.id)); }
function visible(S, q) {
  const p = S.perfil, id = q.id;
  if (SOLO_RUBRO[id] && !SOLO_RUBRO[id].includes(p.rubro)) return false;
  if (esSolo(S) && NO_SOLO.includes(id)) return false;
  if (CHICA.includes(p.empleados) && NO_CHICA.includes(id)) return false;
  if ((id === 'abs2' || id === 'abs5') && sinStock(S)) return false;
  if (id === 'fin5' && MAS50.includes(p.empleados) && p.familiar === 'No') return false;
  return true;
}
const areas = S => A.areas.filter(a => areaVisible(S, a));
const preguntas = (S, a) => (areaVisible(S, a) ? a.preguntas.filter(q => visible(S, q)) : []);
/* Opciones que se ocultan en la pregunta de indicadores */
function opcionVisible(S, q, i) {
  if (q.id !== 'dat2') return true;
  const t = q.opciones[i];
  if (t === 'Stock') return !sinStock(S);
  if (t === 'Ausentismo' || t === 'Rotación de personal') return !HASTA5.includes(S.perfil.empleados);
  if (t === 'Accidentes') return !esSolo(S);
  return true;
}
const doloresVisibles = S => A.dolores.filter((d, i) => !esSolo(S) || A.doloresArea[i].some(id => !AREAS_NO_SOLO.includes(id)));
const dolores = S => S.dolores.filter(d => doloresVisibles(S).includes(d));
/* Perfil que se guarda: quien trabaja solo/a es el dueño o la dueña */
function perfil(S) {
  const p = {};
  perfilVisible(S).forEach(q => { if (S.perfil[q.id] != null) p[q.id] = S.perfil[q.id]; });
  if (esSolo(S)) p.rol = 'Dueño/a o socio/a';
  return p;
}
const conduce = S => ['Dueño/a o socio/a', 'Gerente general'].includes(perfil(S).rol);

/* ------------------------------------------------ respuestas y puntos */
/* Respuesta que vale hoy: si cambió el rubro o el tamaño y ya no corresponde, es como no haber respondido */
function resp(S, q) {
  const r = S.resp[q.id];
  if (r == null) return null;
  if (r === 'na') return noAplica(S, q) ? r : null;
  if (q.tipo === 'multi' && Array.isArray(r)) { const v = r.filter(i => i === 'ninguno' || opcionVisible(S, q, i)); return v.length ? v : null; }
  return r;
}
/* 'ns' = No sé · 'na' = no aplica · null = sin responder · 0 a 4 = puntos */
function valor(S, q) {
  const r = resp(S, q);
  if (r == null || r === 'ns' || r === 'na') return r;
  if (q.tipo === 'multi') return A.puntajeMulti(r.filter(x => x !== 'ninguno').length);
  if (q.id === 'lid4' && r === 0 && S.perfil.empleados === '6 a 15') return 'na';
  return r;
}
function textoResp(S, q) {
  const r = resp(S, q);
  if (r == null) return '';
  if (r === 'ns') return 'No sé';
  if (r === 'na') return noAplica(S, q);
  if (q.tipo === 'multi') return r.includes('ninguno') ? q.ninguno : r.slice().sort((a, b) => a - b).map(i => q.opciones[i]).join(', ');
  return q.opciones[r] || '';
}
const nombreArea = (S, a) => (a.id === 'abs' && sinStock(S) ? { nombre: 'Compras y proveedores', corto: 'Compras' } : { nombre: a.nombre, corto: a.corto });
const nivel = p => (p == null ? null : A.niveles.find(n => p < n.hasta));
const prom = xs => (xs.length ? Math.round(xs.reduce((x, y) => x + y, 0) / xs.length) : null);

function detalle(S) {
  const out = [];
  areas(S).forEach(a => preguntas(S, a).forEach(q => {
    const v = valor(S, q);
    if (v == null) return;
    const d = { area: nombreArea(S, a).nombre, pregunta: q.texto, respuesta: textoResp(S, q), puntos: typeof v === 'number' ? v : null };
    if (typeof v !== 'number') d.tipo = v;
    out.push(d);
  }));
  return out;
}

/* ------------------------------------------------ resultado */
function calcular(S) {
  const evaluadas = {};   // respuestas con puntaje, por área
  const noSabe = {};
  const as = A.areas.map(a => {
    const base = { id: a.id, ...nombreArea(S, a), pilar: a.pilar };
    const vs = preguntas(S, a).map(q => ({ q, v: valor(S, q) })).filter(x => x.v !== 'na');
    const pts = vs.filter(x => typeof x.v === 'number');
    evaluadas[a.id] = pts;
    noSabe[a.id] = vs.filter(x => x.v === 'ns').map(x => x.q);
    if (!vs.length) return { ...base, score: null, estado: 'na' };
    if (pts.length < 2 || pts.length * 2 < vs.length) return { ...base, score: null, estado: 'completar', respondidas: pts.length, total: vs.length };
    return { ...base, score: Math.round(pts.reduce((x, y) => x + y.v, 0) / (pts.length * 4) * 100), estado: 'ok' };
  });
  const ok = as.filter(a => a.estado === 'ok'), faltan = as.filter(a => a.estado === 'completar');
  const pilares = {}, pilaresEstado = {};
  Object.keys(A.pilares).forEach(p => {
    const del = as.filter(a => a.pilar === p);
    pilares[p] = prom(del.filter(a => a.estado === 'ok').map(a => a.score));
    pilaresEstado[p] = pilares[p] != null ? 'ok' : del.every(a => a.estado === 'na') ? 'na' : 'completar';
  });
  // con menos de la mitad de las áreas evaluadas no hay índice
  const general = ok.length && ok.length * 2 >= ok.length + faltan.length ? prom(ok.map(a => a.score)) : null;
  const n = nivel(general);
  const res = {
    reglas: VERSION, general, nivel: n ? n.nombre : null, parcial: general != null && faltan.length >= 4,
    evaluadas: ok.length, aplicables: ok.length + faltan.length,
    pilares, pilaresEstado, areas: as,
    noSe: Object.values(noSabe).reduce((x, y) => x + y.length, 0),
  };
  res.prioridades = prioridades(S, res, evaluadas);
  res.foda = foda(S, res, evaluadas);
  res.mejoras = mejoras(S, res, evaluadas);
  res.completar = as.filter(a => noSabe[a.id].length).map(a => ({ area: a.nombre, temas: noSabe[a.id].map(q => A.textos[q.id].tema) }));
  res.completarNota = res.noSe >= 4 && conduce(S) ? 'Puede ser información que hoy no está a la vista de quien conduce.' : '';
  res.lecturas = lecturas(S, res);
  return res;
}

const paso = (S, id) => (esSolo(S) && A.textos[id].pasoSolo) || A.textos[id].paso;
const doloresDeArea = (S, id) => dolores(S).filter(d => (A.doloresArea[A.dolores.indexOf(d)] || []).includes(id));
/* de menor a mayor puntaje; la IA, las automatizaciones y las normas ceden el lugar a temas más básicos */
const DESPUES = ['tec4', 'tec5', 'cal5'];
const orden = x => x.v + (DESPUES.includes(x.q.id) && x.v < 4 ? 1.5 : 0);
const minimas = pts => pts.slice().sort((x, y) => orden(x) - orden(y));

function prioridades(S, res, ev) {
  return res.areas.filter(a => a.estado === 'ok')
    .map(a => ({ ...a, dolor: doloresDeArea(S, a.id).length > 0 }))
    .sort((x, y) => (100 - y.score + (y.dolor ? 25 : 0)) - (100 - x.score + (x.dolor ? 25 : 0))).slice(0, 3)
    .map(a => {
      const m = minimas(ev[a.id])[0];
      return { id: a.id, area: a.nombre, pilar: a.pilar, score: a.score, coincideConDolor: a.dolor, q: m.v < 4 ? m.q.id : null,
        primerPaso: m.v < 4 ? paso(S, m.q.id) : 'Sostener lo que ya funciona y revisarlo una vez por año.' };
    });
}
/* Otros pasos posibles: respuestas bajas que no están ya en las prioridades */
function mejoras(S, res, ev) {
  const usadas = res.prioridades.map(p => p.q), out = [];
  res.areas.filter(a => a.estado === 'ok').forEach(a => {
    const m = minimas(ev[a.id]).filter(x => x.v <= 1 && !usadas.includes(x.q.id))[0];
    if (m) out.push({ s: a.score, v: m.v, t: `<b>${a.nombre}:</b> ${paso(S, m.q.id)}` });
  });
  return out.sort((x, y) => x.s - y.s).slice(0, 4).map(x => x.t);
}

/* FODA: fortalezas y debilidades se arman con las propias respuestas; oportunidades y amenazas, solo con el contexto */
const FUERTE = 60;
const cita = s => `“${s.replace(/"([^"]*)"/g, '‘$1’')}”`;
function foda(S, res, ev) {
  const ok = res.areas.filter(a => a.estado === 'ok');
  const citas = xs => xs.map(x => `sobre ${A.textos[x.q.id].tema}, ${cita(textoResp(S, x.q))}`).join('; ');
  const linea = (a, xs) => `<b>${a.nombre} (${a.score}/100):</b> ${citas(xs)}.`;
  const F = ok.filter(a => a.score >= FUERTE).sort((x, y) => y.score - x.score).slice(0, 3)
    .map(a => linea(a, ev[a.id].filter(x => x.v >= 3).sort((x, y) => y.v - x.v).slice(0, 2)));

  // debilidades puntuales, aunque el área no esté entre las más bajas
  const PUNTUAL = { est5: 'Dependencia del dueño o gerente', tal7: 'Conocimiento concentrado', fin6: 'Información financiera', tec6: 'Datos con poco respaldo' };
  const bajas = ok.filter(a => a.score < FUERTE).sort((x, y) => x.score - y.score);
  const elegidas = bajas.slice(0, 3);
  const seg = bajas.find(a => a.id === 'seg' && a.score < 40);
  if (seg && !elegidas.includes(seg)) elegidas.push(seg);
  const puntuales = Object.keys(PUNTUAL).map(id => Object.values(ev).flat().find(x => x.q.id === id)).filter(x => x && x.v <= 1).sort((x, y) => x.v - y.v).slice(0, 5 - elegidas.length);
  const yaDichas = puntuales.map(x => x.q.id);
  const D = elegidas.map(a => {
    const m = minimas(ev[a.id]).filter(x => x.v <= 2), sin = m.filter(x => !yaDichas.includes(x.q.id));
    return linea(a, (sin.length ? sin : m).slice(0, 2));
  }).concat(puntuales.map(x => `<b>${PUNTUAL[x.q.id]}:</b> ${{
    est5: 'si se ausenta dos semanas', tal7: 'si se va una persona clave', fin6: 'llega actualizada', tec6: 'sobre copias, accesos y contraseñas' }[x.q.id]}, ${cita(textoResp(S, x.q))}.`));

  const O = [], Am = [];
  A.contexto.forEach(q => {
    const o = q.opciones[S.ctx[q.id]];
    if (o && o.O) O.push(o.O);
    if (o && o.A) Am.push(o.A);
  });
  const falta = 'Falta información para completar este punto.';
  if (!F.length) F.push(ok.length ? 'Por ahora, ninguna de las áreas evaluadas llega a 60 puntos.' : falta);
  if (!D.length) D.push(ok.length ? 'Ninguna de las áreas evaluadas quedó por debajo de 60 puntos.' : falta);
  if (!O.length) O.push('No surgieron oportunidades externas en tus respuestas.');
  if (!Am.length) Am.push('No surgieron amenazas externas en tus respuestas.');
  return { F, D: D.slice(0, 5), O: O.slice(0, 5), A: Am.slice(0, 5) };
}

function lecturas(S, res) {
  const out = [], P = Object.keys(A.pilares).filter(k => res.pilares[k] != null).map(k => [A.pilares[k].nombre, res.pilares[k]]).sort((a, b) => b[1] - a[1]);
  const ok = res.areas.filter(a => a.estado === 'ok');
  if (P.length > 1) {
    const [fn, fv] = P[0], [dn, dv] = P[P.length - 1];
    if (fv - dv >= 20) out.push(`Hay diferencia entre tus pilares: <b>${fn}</b> (${fv}) está más desarrollado que <b>${dn}</b> (${dv}). La mejora rinde más cuando avanzan juntos.`);
    else out.push(`Tus pilares están <b>parejos</b> (${fv === dv ? fv + ' puntos' : `entre ${dv} y ${fv} puntos`}): ninguno queda muy atrás de los otros.`);
  }
  const d = dolores(S);
  if (d.length && ok.length) {
    const bajas = ok.slice().sort((a, b) => a.score - b.score).slice(0, 4);
    const de = x => A.doloresArea[A.dolores.indexOf(x)] || [];
    const c = d.find(x => bajas.some(a => de(x).includes(a.id)));
    if (c) {
      const a = bajas.find(a => de(c).includes(a.id));
      out.push(`Elegiste “${c}” y <b>${a.nombre}</b> (${a.score}/100) está entre tus áreas con menor puntaje: puede ser un buen lugar para empezar.`);
    } else if (de(d[0]).some(id => ok.some(a => a.id === id))) out.push(`Elegiste “${d[0]}”, pero esa área <b>no está</b> entre las de menor puntaje. Vale la pena revisar juntos de dónde viene.`);
    else out.push(`Elegiste “${d[0]}”, un tema que quedó <b>por completar</b>: lo podemos ver juntos.`);
  }
  const bajo40 = ok.filter(a => a.score < 40).length;
  if (bajo40) out.push(`<b>${bajo40} de ${ok.length} áreas evaluadas</b> ${bajo40 === 1 ? 'está' : 'están'} en nivel Inicial o Básico: según tus respuestas, ahí hay más espacio para mejorar.`);
  else if (ok.length) out.push('Ninguna de las áreas evaluadas está por debajo de 40 puntos.');
  if (res.general != null && res.general < 60 && !res.parcial) out.push(`Para llegar al nivel <b>Gestionado</b> (60 puntos) ${res.general === 59 ? 'te falta <b>1 punto</b>' : `te faltan <b>${60 - res.general} puntos</b>`} de índice.`);
  if (res.parcial || (res.general == null && ok.length)) out.push(`Este resultado se armó con <b>${ok.length} de ${res.aplicables} áreas</b>. Al completar las otras, puede cambiar.`);
  return out.slice(0, 4);
}

/* ------------------------------------------------ diagnósticos hechos con las reglas anteriores
   Los puntajes no se tocan: solo se completan los campos nuevos para poder mostrarlos. */
function completarViejo(S) {
  const res = S.res;
  if (res.reglas) return res;
  const nuevo = calcular(S), ev = {};
  res.areas.forEach(a => { a.estado = 'ok'; });
  A.areas.forEach(a => { ev[a.id] = preguntas(S, a).map(q => ({ q, v: valor(S, q) })).filter(x => typeof x.v === 'number'); });
  res.areas.forEach(a => { if (!ev[a.id].length) ev[a.id] = [{ q: { id: a.id + '1' }, v: 0 }]; });
  return Object.assign(res, { reglas: 'anterior', parcial: false, evaluadas: res.areas.length, aplicables: res.areas.length, pilaresEstado: { procesos: 'ok', ia: 'ok', personas: 'ok' },
    prioridades: prioridades(S, res, ev), mejoras: [], completar: nuevo.completar, completarNota: '', lecturas: lecturas(S, res) });
}

A.reglas = { VERSION, SOLO, esSolo, noAplica, perfilVisible, perfil, areas, preguntas, opcionVisible, doloresVisibles, dolores, resp, valor, textoResp, nombreArea, nivel, detalle, calcular, completarViejo };
})();
