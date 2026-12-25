/* =========================================================================
   Diagnóstico Grupo Amplifia 360 — motor de la aplicación
   ========================================================================= */
(() => {
'use strict';
const A = window.AMPLIFIA, G = A.reglas;
const CFG = window.AMPLIFIA_CONFIG || {};
const KEY = 'amplifia-diagnostico-v1';
const $app = document.getElementById('app');
const PARAMS = new URLSearchParams(location.search);
document.querySelector('.top .brand').innerHTML = window.AMPLIFIA_LOGO || 'Grupo Amplifia';

/* ------------------------------------------------------------------ estado */
let S = load() || nuevoEstado();
function nuevoEstado() {
  return { v: 1, idx: 0, perfil: {}, resp: {}, ctx: {}, dolores: [], comentario: '', lead: {}, start: null, done: false, res: null, sent: null, id: uid(), listo: false, cont: {} };
}
function uid() { return (crypto.randomUUID ? crypto.randomUUID() : 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2)); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!s || s.v !== 1) return null;
    s.cont = s.cont || {};
    if (!s.done && s.perfil.empleados === '1 a 5') s.perfil.empleados = '2 a 5';   // opción anterior
    if (s.done && s.res) G.completarViejo(s);                                       // hechos con las reglas anteriores: mismo puntaje
    if (s.sent === 'sending') s.sent = 'error';                                     // se cerró la página en medio del envío
    return s;
  } catch (e) { return null; }
}
function reset() { localStorage.removeItem(KEY); S = nuevoEstado(); steps = buildSteps(); go(0); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* -------------------------------------------------------------- recorrido */
const preguntasVisibles = a => G.preguntas(S, a);
function buildSteps() {
  const st = [{ t: 'intro' }];
  G.perfilVisible(S).forEach(q => st.push({ t: 'perfil', q }));
  G.areas(S).forEach((a, i) => {
    st.push({ t: 'area', a, n: i + 1 });
    preguntasVisibles(a).forEach(q => st.push({ t: 'q', a, q }));
  });
  st.push({ t: 'ctxIntro' });
  A.contexto.forEach(q => st.push({ t: 'ctx', q }));
  st.push({ t: 'dolores' }, { t: 'calc' }, { t: 'res' });
  return st;
}
let steps = buildSteps();

function respondida(s) {
  if (s.t === 'perfil') return S.perfil[s.q.id] != null;
  if (s.t === 'q') return G.resp(S, s.q) != null;
  if (s.t === 'ctx') return S.ctx[s.q.id] != null;
  if (s.t === 'dolores') return S.listo || S.dolores.length > 0 || !!S.comentario;
  return true;
}

/* ------------------------------------------------------------- navegación */
let rendering = false;
function go(i) {
  if (i < 0 || i >= steps.length) return;
  S.idx = i; S.enRes = steps[i].t === 'res'; save();
  const cur = $app.firstElementChild;
  if (cur && !rendering) {
    rendering = true;
    cur.classList.add('leave');
    setTimeout(() => { rendering = false; render(); }, 200);
  } else render();
}
const next = () => { if (!rendering) go(S.idx + 1); };
/* avanza una sola vez por pantalla, aunque toquen dos veces seguidas */
const sigue = ms => { const i = S.idx; setTimeout(() => { if (S.idx === i) next(); }, ms); };
const prev = () => {
  if (rendering) return;
  let i = S.idx - 1;
  while (i > 0 && ['calc'].includes(steps[i].t)) i--;
  go(i);
};

function progreso() {
  const ans = steps.filter(s => ['perfil', 'q', 'ctx', 'dolores'].includes(s.t));
  const done = steps.slice(0, S.idx).filter(s => ['perfil', 'q', 'ctx', 'dolores'].includes(s.t)).length;
  return Math.min(1, done / ans.length);
}
function updateTop(s) {
  const show = !['intro', 'res', 'calc'].includes(s.t);
  document.querySelector('.top-progress').classList.toggle('on', show);
  document.getElementById('progBar').style.width = (progreso() * 100).toFixed(1) + '%';
  let lbl = '';
  if (s.t === 'perfil') lbl = 'Tu empresa';
  else if (s.a) lbl = `${s.a.nombre} · ${G.areas(S).indexOf(s.a) + 1}/${G.areas(S).length}`;
  else if (s.t === 'ctx' || s.t === 'ctxIntro') lbl = 'Contexto';
  else if (s.t === 'dolores') lbl = 'Prioridades';
  document.getElementById('progLabel').textContent = lbl;
}

/* ---------------------------------------------------------------- render */
function render() {
  const s = steps[S.idx];
  const dark = ['intro', 'area', 'ctxIntro', 'calc'].includes(s.t);
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('en-intro', s.t === 'intro');
  updateTop(s);
  const fn = { intro: vIntro, perfil: vPerfil, area: vArea, q: vPregunta, ctxIntro: vCtxIntro, ctx: vCtx, dolores: vDolores, calc: vCalc, res: vResultado }[s.t];
  $app.innerHTML = '';
  const el = document.createElement('section');
  el.className = 'screen';
  $app.appendChild(el);
  fn(el, s);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function backBtn() { return `<button class="back" data-back><span>←</span> Anterior</button>`; }
function bindBack(el) { el.querySelectorAll('[data-back]').forEach(b => b.onclick = prev); }
function pilarTag(p) { const P = A.pilares[p]; return `<span class="pilar-tag" style="color:${P.color}"><i style="background:${P.color}"></i>${P.nombre}</span>`; }

/* Intro */
let introVista = false;
const menosMovimiento = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function vIntro(el) {
  if (!introVista && !menosMovimiento()) {
    el.classList.add('first');
    setTimeout(() => el.querySelectorAll('[data-count]').forEach(b => {
      const fin = +b.dataset.count, t0 = performance.now();
      const paso = t => { const k = Math.min(1, (t - t0) / 700); b.textContent = Math.round(fin * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(paso); };
      b.textContent = '0'; requestAnimationFrame(paso);
    }), 900);
  }
  introVista = true;
  const enCurso = S.idx === 0 && Object.keys(S.resp).length + Object.keys(S.perfil).length > 0 && !S.done;
  el.classList.add('intro');
  const muestra = [62, 48, 70, 35, 55, 40, 66, 30, 25, 58, 72, 45].map((score, i) => ({ score, pilar: A.areas[i].pilar }));
  el.innerHTML = `
    <div class="intro-bg" aria-hidden="true"><img class="ib-a" src="img/equipo-andriy.webp" alt=""><img class="ib-c" src="img/equipo-christian.webp" alt=""></div>
    <div class="intro-grid">
      <div>
        <h1 class="reveal"><span class="ln"><span>¿Dónde está parada</span></span><span class="ln"><span>tu <em>empresa</em>?</span></span></h1>
        <p class="lead">Una primera mirada a tus procesos, tu información y tu equipo, para saber dónde está parada tu empresa hoy.</p>
        <div class="intro-actions">
          ${S.done && S.res
            ? `<button class="btn lime big" data-nuevo>Empezar un diagnóstico nuevo <span class="arr">→</span></button>
               <button class="btn ghost" data-ver>Ver mi último resultado</button>`
            : S.listo
            ? `<button class="btn lime big" data-ver>Ver mi resultado <span class="arr">→</span></button>
               <button class="link" data-reset>Empezar de nuevo</button>`
            : enCurso
            ? `<button class="btn lime big" data-cont>Continuar donde lo dejé <span class="arr">→</span></button>
               <button class="link" data-reset>Empezar de nuevo</button>`
            : `<button class="btn lime big" data-start>Empezar el diagnóstico <span class="arr">→</span></button>
               <span class="cta-note">Gratis y sin compromiso</span>`}
          ${S.listo && !S.done ? '' : '<p class="aviso">Al terminar ves tu índice y tu mapa. Para el informe completo te pedimos nombre, empresa y email.</p>'}
        </div>
        <div class="firma">
          <span class="firma-fotos"><img src="img/avatar-andriy.webp?v=2" alt="Andriy"><img src="img/avatar-christian.webp?v=2" alt="Christian"></span>
          <span><b>Andriy y Christian</b>Grupo Amplifia · leemos personalmente cada diagnóstico que recibimos</span>
        </div>
      </div>
      <figure class="intro-preview" aria-hidden="true">
        ${radarSVG(muestra, { mini: true, barrido: true })}
        <figcaption><b>Así se ve tu resultado</b><span>Tu nivel en hasta 12 áreas</span></figcaption>
      </figure>
    </div>
    <div class="intro-stats">
      <div><b>15–20′</b>de tu tiempo</div>
      <div><b>Hasta <span data-count="12">12</span></b>áreas de la empresa</div>
      <div><b>Al instante</b>tu mapa de madurez</div>
    </div>
    <p class="fine">No pedimos ningún dato sensible de tu empresa. Conviene que lo responda alguien que conozca el funcionamiento de toda la organización. Se guarda solo: podés cortar y seguir después desde este dispositivo.</p>`;
  animaPortada(el.querySelector('.intro-preview .radar'), [muestra.map(m => m.score), [80, 72, 64, 40, 70, 84, 76, 58, 46, 38, 44, 34], [46, 34, 50, 74, 62, 40, 60, 48, 78, 68, 56, 72]]);
  const st = el.querySelector('[data-start]');
  if (st) st.onclick = () => { S.start = S.start || Date.now(); contar('inicio'); next(); };
  const c = el.querySelector('[data-cont]');
  if (c) c.onclick = () => { const i = steps.findIndex(s => !respondida(s)); go(i > 0 ? i : 1); };
  const r = el.querySelector('[data-reset]');
  if (r) r.onclick = reset;
  const nv = el.querySelector('[data-nuevo]');
  if (nv) nv.onclick = () => { reset(); S.start = Date.now(); contar('inicio'); next(); };
  const ver = el.querySelector('[data-ver]');
  if (ver) ver.onclick = () => go(steps.findIndex(s => s.t === (S.done ? 'res' : 'calc')));
}

/* Opciones genéricas (perfil / escala / contexto) */
function opcionesHTML(textos, sel, { niveles = false, grid = false } = {}) {
  return `<div class="opts ${grid ? 'grid2' : ''}">${textos.map((t, i) => `
    <button class="opt ${sel === i ? 'sel' : ''}" data-i="${i}">
      <span class="k">${i + 1}</span><span>${esc(t)}</span>
      ${niveles ? `<span class="lvl">${[0, 1, 2, 3, 4].map(j => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</span>` : ''}
    </button>`).join('')}</div>`;
}
function bindOpts(el, onPick) {
  el.querySelectorAll('.opt[data-i]').forEach(b => b.onclick = () => {
    el.querySelectorAll('.opt').forEach(o => o.classList.remove('sel'));
    b.classList.add('sel', 'pulse');
    onPick(+b.dataset.i);
    save();
    sigue(260);
  });
}

/* Perfil */
function vPerfil(el, s) {
  const q = s.q;
  const textos = q.opciones.map(o => o.v || o);
  const sel = textos.indexOf(S.perfil[q.id]);
  const vis = G.perfilVisible(S), n = vis.indexOf(q) + 1;
  el.innerHTML = `
    <div class="q-meta"><span></span><span class="q-count">${n} / ${vis.length}</span></div>
    <h2 class="q-title">${esc(q.texto)}</h2>
    ${opcionesHTML(textos, sel, { grid: textos.length > 4 })}
    <div class="q-foot"><div class="left">${backBtn()}</div><span class="kbd-hint">Tip: usá las teclas 1-${Math.min(9, textos.length)}</span></div>`;
  bindBack(el);
  bindOpts(el, i => {
    S.perfil[q.id] = textos[i];
    if (['rubro', 'empleados', 'familiar'].includes(q.id)) steps = buildSteps();
  });
}

/* Intro de área */
function vArea(el, s) {
  const a = s.a, P = A.pilares[a.pilar];
  const nq = preguntasVisibles(a).length;
  el.classList.add('area-intro');
  el.innerHTML = `
    <span class="pilar-tag" style="color:${a.pilar === 'procesos' ? 'var(--lime)' : P.color}"><i style="background:currentColor"></i>Pilar ${P.nombre}</span>
    <div class="area-num">${String(s.n).padStart(2, '0')}<span style="font-size:.3em;color:rgba(239,236,229,.35)"> / ${G.areas(S).length}</span></div>
    <h2>${esc(a.nombre)}</h2>
    <p class="lead">${esc(a.intro)} · ${nq} preguntas</p>
    <div class="intro-actions"><button class="btn lime" data-go>Vamos <span class="arr">→</span></button>${backBtn()}</div>`;
  el.querySelector('[data-go]').onclick = next;
  bindBack(el);
}

/* Pregunta de área */
function vPregunta(el, s) {
  const { a, q } = s;
  const vis = preguntasVisibles(a);
  const n = vis.indexOf(q) + 1;
  const cur = G.resp(S, q);
  const head = `
    <div class="q-meta">${pilarTag(a.pilar)}<span class="q-count">${esc(a.corto)} · ${n} / ${vis.length}</span></div>
    <h2 class="q-title">${esc(q.texto)}</h2>`;

  if (q.tipo === 'multi') {
    const sel = Array.isArray(cur) ? cur : [];
    el.innerHTML = head + `
      <div class="opts grid2">${q.opciones.map((t, i) => !G.opcionVisible(S, q, i) ? '' : `
        <button class="opt ${sel.includes(i) ? 'sel' : ''}" data-m="${i}"><span class="k">${sel.includes(i) ? '✓' : ''}</span><span>${esc(t)}</span></button>`).join('')}
        <button class="opt ${sel.includes('ninguno') ? 'sel' : ''}" data-m="ninguno"><span class="k">${sel.includes('ninguno') ? '✓' : ''}</span><span>${esc(q.ninguno)}</span></button>
      </div>
      <div class="q-foot"><div class="left">${backBtn()}<button class="nose ${cur === 'ns' ? 'sel' : ''}" data-ns>No sé</button></div><button class="btn" data-ok ${sel.length ? '' : 'disabled'}>Continuar <span class="arr">→</span></button></div>`;
    let tmp = sel.slice();
    const ok = el.querySelector('[data-ok]');
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      const v = b.dataset.m === 'ninguno' ? 'ninguno' : +b.dataset.m;
      if (v === 'ninguno') tmp = tmp.includes('ninguno') ? [] : ['ninguno'];
      else { tmp = tmp.filter(x => x !== 'ninguno'); tmp = tmp.includes(v) ? tmp.filter(x => x !== v) : tmp.concat(v); }
      el.querySelectorAll('[data-m]').forEach(o => {
        const ov = o.dataset.m === 'ninguno' ? 'ninguno' : +o.dataset.m;
        const on = tmp.includes(ov);
        o.classList.toggle('sel', on);
        o.querySelector('.k').textContent = on ? '✓' : '';
      });
      ok.disabled = !tmp.length;
    });
    ok.onclick = () => { S.resp[q.id] = tmp; save(); next(); };
    bindBack(el);
    bindNose(el, v => { S.resp[q.id] = v; });
    return;
  }

  const na = G.noAplica(S, q);
  el.innerHTML = head + opcionesHTML(q.opciones, typeof cur === 'number' ? cur : -1, { niveles: true }) + `
    <div class="q-foot">
      <div class="left">${backBtn()}<button class="nose ${cur === 'ns' ? 'sel' : ''}" data-ns>No sé</button>${na ? `<button class="nose ${cur === 'na' ? 'sel' : ''}" data-na>${esc(na)}</button>` : ''}</div>
      <span class="kbd-hint">Teclas 1-5 · N = No sé</span>
    </div>`;
  bindBack(el);
  // el control de stock decide si se preguntan faltantes e inventarios
  const guarda = v => { S.resp[q.id] = v; if (q.id === 'abs1') steps = buildSteps(); };
  bindOpts(el, guarda);
  bindNose(el, guarda);
}

/* Botones "No sé" y "No aplica" */
function bindNose(el, guarda) {
  ['ns', 'na'].forEach(v => {
    const b = el.querySelector(`[data-${v}]`);
    if (b) b.onclick = () => { guarda(v); save(); b.classList.add('sel'); sigue(200); };
  });
}

/* Contexto */
function vCtxIntro(el) {
  el.classList.add('area-intro');
  el.innerHTML = `
    <span class="pilar-tag" style="color:var(--lime)"><i style="background:currentColor"></i>Mirando hacia afuera</span>
    <div class="area-num" style="font-size:clamp(70px,12vw,140px)">Contexto</div>
    <h2 style="font-size:clamp(30px,4.4vw,52px)">Ya casi: 7 preguntas rápidas sobre <em>tu mercado</em>.</h2>
    <p class="lead">Con esto armamos las oportunidades y amenazas de tu FODA.</p>
    <div class="intro-actions"><button class="btn lime" data-go>Seguir <span class="arr">→</span></button>${backBtn()}</div>`;
  el.querySelector('[data-go]').onclick = next;
  bindBack(el);
}
function vCtx(el, s) {
  const q = s.q, n = A.contexto.indexOf(q) + 1;
  el.innerHTML = `
    <div class="q-meta"><span></span><span class="q-count">${n} / ${A.contexto.length}</span></div>
    <h2 class="q-title">${esc(q.texto)}</h2>
    ${opcionesHTML(q.opciones.map(o => o.v), typeof S.ctx[q.id] === 'number' ? S.ctx[q.id] : -1)}
    <div class="q-foot"><div class="left">${backBtn()}<button class="nose ${S.ctx[q.id] === 'ns' ? 'sel' : ''}" data-ns>No sé</button></div><span class="kbd-hint">Teclas 1-3 · N = No sé</span></div>`;
  bindBack(el);
  bindOpts(el, i => { S.ctx[q.id] = i; });
  bindNose(el, v => { S.ctx[q.id] = v; });
}

/* Dolores */
function vDolores(el) {
  const lista = G.doloresVisibles(S);
  S.dolores = G.dolores(S);
  el.innerHTML = `
    <div class="q-meta"><span></span><span class="q-count">Elegí hasta 3</span></div>
    <h2 class="q-title">¿Qué es lo que hoy más te <em>quita el sueño</em>?</h2>
    <div class="opts grid2">${lista.map((d, i) => `
      <button class="opt ${S.dolores.includes(d) ? 'sel' : ''}" data-d="${i}"><span class="k">${S.dolores.includes(d) ? '✓' : ''}</span><span>${esc(d)}</span></button>`).join('')}
    </div>
    <label style="display:block;margin-top:24px;font-size:14px;font-weight:500">¿Algo más que quieras resolver? <span style="color:var(--muted);font-weight:400">(opcional)</span>
      <textarea id="coment" style="margin-top:8px" maxlength="1200" placeholder="Contanos con tus palabras…">${esc(S.comentario)}</textarea>
    </label>
    <div class="q-foot"><div class="left">${backBtn()}</div><button class="btn" data-ok>Continuar <span class="arr">→</span></button></div>`;
  bindBack(el);
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
    const d = lista[+b.dataset.d];
    if (S.dolores.includes(d)) S.dolores = S.dolores.filter(x => x !== d);
    else if (S.dolores.length < 3) S.dolores.push(d);
    else { toast('Elegí hasta 3. Destildá uno para cambiar.'); return; }
    el.querySelectorAll('[data-d]').forEach(o => {
      const on = S.dolores.includes(lista[+o.dataset.d]);
      o.classList.toggle('sel', on); o.querySelector('.k').textContent = on ? '✓' : '';
    });
    save();
  });
  el.querySelector('#coment').oninput = e => { S.comentario = e.target.value; save(); };
  el.querySelector('[data-ok]').onclick = next;
}

/* Calculando */
function vCalc(el) {
  // si cambió el rubro o el tamaño, puede haber preguntas nuevas sin responder
  const falta = steps.findIndex(s => s.t !== 'dolores' && !respondida(s));
  if (falta > 0) { toast('Quedan preguntas por responder'); S.idx = falta; save(); return render(); }
  if (!S.done) { S.listo = true; save(); contar('resultado'); }
  el.classList.add('calc');
  el.innerHTML = `<div><div class="spin"></div><h2>Armando tu <em>mapa</em>…</h2><p class="lead" style="margin:14px auto 0" id="calcTxt">Revisando tus respuestas</p></div>`;
  const msgs = ['Revisando tus respuestas', 'Calculando tu índice', 'Dibujando tu mapa'];
  let i = 0;
  const t = setInterval(() => { i++; const x = el.querySelector('#calcTxt'); if (x && msgs[i]) x.textContent = msgs[i]; }, 600);
  setTimeout(() => { clearInterval(t); if (steps[S.idx].t === 'calc') next(); }, 1900);
}

/* ---------------------------------------------------------------- radar */
function radarSVG(areas, { mini = false, e = 1, barrido = false } = {}) {
  const R = 200, LH = 15 * e, n = areas.length, step = 2 * Math.PI / n;
  const ang = i => -Math.PI / 2 + i * step;
  const pt = (i, r) => [Math.cos(ang(i)) * r, Math.sin(ang(i)) * r];
  const f = v => v.toFixed(1);
  let s = '';
  // sectores por pilar
  if (!mini) areas.forEach((a, i) => {
    const c = A.pilares[a.pilar].color;
    const [x1, y1] = [Math.cos(ang(i) - step / 2) * R, Math.sin(ang(i) - step / 2) * R];
    const [x2, y2] = [Math.cos(ang(i) + step / 2) * R, Math.sin(ang(i) + step / 2) * R];
    s += `<path d="M0 0 L${f(x1)} ${f(y1)} A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)} Z" fill="${c}" fill-opacity="${mini ? .12 : .07}"/>`;
  });
  // anillos
  [20, 40, 60, 80, 100].forEach(v => {
    s += `<polygon class="ring ${v % 40 === 20 ? 'mid' : ''}" style="--d:${(v / 100 * 0.5).toFixed(2)}" points="${areas.map((_, i) => pt(i, R * v / 100).map(f).join(',')).join(' ')}"/>`;
  });
  areas.forEach((_, i) => { const [x, y] = pt(i, R); s += `<line class="axis" style="--i:${i}" x1="0" y1="0" x2="${f(x)}" y2="${f(y)}"/>`; });
  if (!mini) [20, 40, 60, 80].forEach(v => { s += `<text class="tick" x="4" y="${f(-R * v / 100 - 3)}">${v}</text>`; });
  if (!mini) {
    s += `<polygon class="ref" points="${areas.map((_, i) => pt(i, R * 0.6).map(f).join(',')).join(' ')}"/>`;
  }
  // forma
  const hay = a => a.score != null;   // sin puntaje ("No aplica" o "Por completar"): gris y fuera de la figura
  const pts = areas.map((a, i) => pt(i, R * Math.max(a.score || 0, 3) / 100));
  if (barrido) {
    // figura tallada tipo cristal: un gajo por área, cada uno con su luz. animaPortada() la va dibujando
    s += `<defs><linearGradient id="rdGem" gradientUnits="userSpaceOnUse" x1="${-R * .6}" y1="${-R * .6}" x2="${R * .6}" y2="${R * .6}"><stop offset="0" stop-color="#eeff8a"/><stop offset=".5" stop-color="#d7f24a"/><stop offset="1" stop-color="#5d6e12"/></linearGradient></defs><g class="gem">`;
    pts.forEach((p, i) => {
      const luz = 0.5 + 0.5 * Math.cos(ang(i) + step / 2 + Math.PI * 0.75);   // luz desde arriba a la izquierda
      s += `<path class="gajo" fill-opacity="${(0.14 + 0.66 * luz).toFixed(2)}"/>`;
    });
    s += '<path class="halo"/><path class="borde"/></g><g class="haz">';
    for (let w = 0; w < 18; w++) {
      const a0 = -Math.PI / 2 - w * .0314, a1 = a0 - .0332;
      s += `<path d="M0 0L${f(Math.cos(a0) * R)} ${f(Math.sin(a0) * R)}A${R} ${R} 0 0 0 ${f(Math.cos(a1) * R)} ${f(Math.sin(a1) * R)}Z" fill-opacity="${(.46 * (1 - w / 18) ** 1.6).toFixed(3)}"/>`;
    }
    s += `<line y2="${-R}"/></g>`;
  } else {
    const fig = pts.filter((_, i) => hay(areas[i]));
    if (fig.length > 2) s += `<polygon class="shape" points="${fig.map(p => p.map(f).join(',')).join(' ')}"/>`;
    areas.forEach((a, i) => {
      if (hay(a)) return;
      const h = step / 2, [x1, y1] = [Math.cos(ang(i) - h) * R, Math.sin(ang(i) - h) * R], [x2, y2] = [Math.cos(ang(i) + h) * R, Math.sin(ang(i) + h) * R];
      s += `<path d="M0 0 L${f(x1)} ${f(y1)} A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)} Z" fill="#dcd8ce"/>`;
    });
  }
  if (!mini) { const [rx, ry] = pt(1, R * 0.6); s += `<text class="ref-lbl" x="${f(rx + 8)}" y="${f(ry - 6)}">Gestionado</text>`; }
  if (barrido) s += pts.map(() => '<circle class="onda" r="0"/><circle class="dot" r="0"/>').join('');
  else if (mini) pts.forEach((p, i) => { s += `<circle class="dot" style="--i:${i}" cx="${f(p[0])}" cy="${f(p[1])}" r="4.5"/>`; });
  // nombres de las 12 áreas en la portada
  if (barrido) A.areas.forEach((a, i) => {
    // cada nombre centrado sobre sí mismo (las dos líneas alineadas al medio) y corrido hacia afuera según su ancho
    const cos = Math.cos(ang(i)), sin = Math.sin(ang(i));
    const lines = partir(a.corto), lh = 21, w = Math.max(...lines.map(l => l.length)) * 10.4;
    const x = cos * (R + 20) + cos * w / 2, yc = sin * (R + 20) + sin * (lines.length * lh) / 2 + 6;
    const y0 = yc - ((lines.length - 1) * lh) / 2;
    s += `<text class="lbl-intro" text-anchor="middle" >` + lines.map((l, k) => `<tspan x="${f(x)}" y="${f(y0 + k * lh)}">${esc(l)}</tspan>`).join('') + `</text>`;
  });
  if (!mini) {
    pts.forEach((p, i) => { if (hay(areas[i])) s += `<circle class="pt" cx="${f(p[0])}" cy="${f(p[1])}" r="5" fill="${A.pilares[areas[i].pilar].color}"/>`; });
    areas.forEach((a, i) => {
      const [x, y] = pt(i, R + 24);
      const cos = Math.cos(ang(i));
      const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
      const lines = partir(a.corto);
      const sin = Math.sin(ang(i));
      const y0 = y + (sin > 0.5 ? 8 * e : sin < -0.5 ? -8 - lines.length * LH : -(lines.length * LH) / 2 + 4);
      s += `<text class="lbl" text-anchor="${anchor}" fill="${hay(a) ? A.pilares[a.pilar].color : '#8b8881'}" style="font-size:${12.5 * e}px">` +
        lines.map((l, k) => `<tspan x="${f(x)}" y="${f(y0 + k * LH + 4 * e)}">${esc(l)}</tspan>`).join('') +
        `<tspan class="val" style="font-size:${11.5 * e}px" x="${f(x)}" y="${f(y0 + lines.length * LH + 4 * e)}">${hay(a) ? a.score : sinPuntaje(a.estado)}</tspan></text>`;
    });
  }
  const vb = barrido ? '-330 -262 660 524' : mini ? '-205 -205 410 410' : e > 1 ? '-350 -300 700 600' : '-330 -268 660 540';
  return `<svg class="radar${mini ? ' mini' : ''}" viewBox="${vb}" role="img" aria-label="Mapa radar de madurez por área">${s}</svg>`;
}
/* portada: el haz da una vuelta, enciende cada área y va llenando la figura; después cambia de ejemplo */
function animaPortada(svg, perfiles) {
  const R = 200, N = perfiles[0].length, G = 360 / N, VUELTA = 4.6, PAUSA = 4.2, SALE = .5;
  const q = s => [...svg.querySelectorAll(s)], gajos = q('.gajo'), ondas = q('.onda'), dots = q('.dot'), txt = q('.lbl-intro');
  const haz = svg.querySelector('.haz'), gem = svg.querySelector('.gem'), borde = svg.querySelector('.borde'), halo = svg.querySelector('.halo');
  const f = p => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  const pt = (v, i) => { const a = -Math.PI / 2 + i % N / N * Math.PI * 2, r = R * v[i % N] / 100; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const pinta = (v, g, gira) => {
    let d = 'M' + f(pt(v, 0));
    for (let i = 0; i < N; i++) {
      const k = Math.max(0, Math.min(1, g / G - i)), p = pt(v, i), z = pt(v, i + 1), m = [p[0] + (z[0] - p[0]) * k, p[1] + (z[1] - p[1]) * k];
      gajos[i].setAttribute('d', k ? `M0 0L${f(p)}L${f(m)}Z` : '');
      if (k) d += 'L' + f(m);
      const on = g >= i * G, e = Math.max(0, Math.min(1, (g - i * G) / 26));
      dots[i].setAttribute('cx', p[0]); dots[i].setAttribute('cy', p[1]); dots[i].setAttribute('r', on ? 4.5 + 3.5 * Math.sin(e * Math.PI) : 0);
      ondas[i].setAttribute('cx', p[0]); ondas[i].setAttribute('cy', p[1]); ondas[i].setAttribute('r', on ? 5 + e * 18 : 0); ondas[i].style.opacity = on ? 1 - e : 0;
      txt[i].setAttribute('class', 'lbl-intro' + (on && gira && g - i * G < 48 ? ' ya' : on ? ' vio' : ''));
    }
    if (g >= 360) d += 'Z';
    borde.setAttribute('d', d); halo.setAttribute('d', d);
  };
  const ver = o => { gem.style.opacity = o; dots.forEach(c => { c.style.opacity = o; }); };
  if (menosMovimiento()) { pinta(perfiles[0], 360); haz.style.opacity = 0; return; }
  pinta(perfiles[0], 0, true); haz.style.opacity = 0; dots[0].setAttribute('r', 0);
  let n = 0, t0 = 0, vis = false, raf = 0, listo = false;
  const cuadro = t => {
    raf = 0;
    if (!vis || !svg.isConnected) return;
    if (!t0) t0 = t;
    const u = (t - t0) / 1000, fin = u - VUELTA - PAUSA;
    // terminada la vuelta la figura queda quieta: no hace falta redibujar
    if (u < VUELTA + .4) { listo = false; pinta(perfiles[n], Math.min(360, u / VUELTA * 360), u < VUELTA + .3); haz.setAttribute('transform', `rotate(${Math.min(360, u / VUELTA * 360)})`); }
    else if (!listo) { listo = true; pinta(perfiles[n], 360); }
    haz.style.opacity = u < VUELTA ? Math.min(1, u * 4) : Math.max(0, 1 - (u - VUELTA) * 2.5);
    ver(fin > 0 ? Math.max(0, 1 - fin / SALE) : 1);
    if (fin > SALE) { n = (n + 1) % perfiles.length; t0 = 0; }
    raf = requestAnimationFrame(cuadro);
  };
  const io = new IntersectionObserver(e => {
    if (!svg.isConnected) return io.disconnect();
    vis = e[0].isIntersecting;
    if (vis && !raf) { t0 = 0; raf = requestAnimationFrame(cuadro); }
  }, { threshold: .35 });
  setTimeout(() => io.observe(svg), 700);
}
const sinPuntaje = estado => (estado === 'na' ? 'No aplica' : 'Por completar');
function partir(t) {
  if (t.length <= 12) return [t];
  const w = t.split(' '); let best = [t], diff = 1e9;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' '), b = w.slice(i).join(' ');
    if (Math.abs(a.length - b.length) < diff) { diff = Math.abs(a.length - b.length); best = [a, b]; }
  }
  return best;
}

/* ------------------------------------------------------------ resultado
   Al terminar se ve el resultado inicial (índice, nivel y mapa) sin pedir datos ni enviar nada.
   Con el formulario se abre el informe completo: recién ahí se guarda y salen los correos. */
const SIN_INDICE = 'Todavía falta información para calcular tu índice.';
const datosEmpresa = () => [S.perfil.rubro, S.perfil.empleados && (S.perfil.empleados === G.SOLO ? 'Trabaja solo/a' : S.perfil.empleados + ' personas')].filter(Boolean).join(' · ');

function vResultado(el) {
  const full = S.done;
  if (full && !S.res) S.res = G.calcular(S);
  const R = full ? S.res : G.calcular(S);
  const lv = G.nivel(R.general);
  const fecha = new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
  el.classList.add('res');
  const C = 2 * Math.PI * 54;
  el.innerHTML = `
    <div class="res-head">
      <div>
        <div class="eyebrow"><span class="dot" style="color:var(--olive)"></span>Metodología 4D · Diagnóstico</div>
        <h1 style="margin-top:14px">El mapa de <em>${esc((full && S.lead.empresa) || 'tu empresa')}</em></h1>
      </div>
      <div class="meta">${esc(datosEmpresa())}<br>${fecha}<br><button class="link restart" data-reset>Empezar un diagnóstico nuevo</button></div>
    </div>

    <div class="res-grid${full ? '' : ' inicial'}">
      <div class="card radar-card">
        <h3>Madurez por área</h3>
        <p class="sub">Cuanto más se expande la figura, más madura es la gestión en esa área (0 a 100).${R.evaluadas < R.areas.length ? ' En gris, las áreas que no aplican o quedaron por completar.' : ''}</p>
        <div class="radar-wrap">${radarSVG(R.areas, { e: window.innerWidth < 640 ? 1.75 : 1 })}</div>
        <div class="legend">${Object.values(A.pilares).map(p => `<span><i style="background:${p.color}"></i>${p.nombre}</span>`).join('')}</div>
      </div>

      <div class="card dark">
        ${lv ? `<div class="score-big">
          <svg class="ring-score" viewBox="0 0 128 128">
            <circle class="bg" cx="64" cy="64" r="54" fill="none" stroke-width="10"/>
            <circle class="fg" cx="64" cy="64" r="54" fill="none" stroke-width="10" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" transform="rotate(-90 64 64)"/>
            <text x="64" y="74" text-anchor="middle" font-size="44">${R.general}</text>
          </svg>
          <div>
            <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:rgba(239,236,229,.55)">${R.parcial ? 'Resultado parcial' : 'Índice de madurez'}</div>
            <div class="nivel-name" style="margin-top:8px">${lv.nombre}</div>
            <div class="nivel-desc">${lv.desc}</div>
            ${R.parcial ? `<div class="nivel-desc">Se calculó con ${R.evaluadas} de ${R.aplicables} áreas.</div>` : ''}
          </div>
        </div>
        <div class="nivel-scale">${A.niveles.map(n => `<div class="${n === lv ? 'on' : ''}">${n.nombre}</div>`).join('')}</div>`
        : `<div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:rgba(239,236,229,.55)">Índice de madurez</div>
          <div class="nivel-name" style="margin-top:12px">Por completar</div>
          <div class="nivel-desc">${SIN_INDICE} ${R.evaluadas ? `Hay respuestas suficientes en ${R.evaluadas} de ${R.aplicables} áreas.` : 'Lo podemos completar juntos.'}</div>`}
      </div>
      ${full ? pilaresHTML(R) : ''}
    </div>
    ${full ? informeHTML(R) : invitacionHTML(R)}
    <div style="text-align:center;margin-top:24px"><button class="link" data-reset>Hacer un nuevo diagnóstico</button></div>`;

  requestAnimationFrame(() => setTimeout(() => {
    el.querySelectorAll('.pbar i').forEach(i => i.style.width = i.dataset.w + '%');
    const fg = el.querySelector('.ring-score .fg');
    if (fg) fg.style.strokeDashoffset = (C * (1 - R.general / 100)).toFixed(1);
  }, 120));
  el.querySelectorAll('[data-reset]').forEach(btn => {
    const txt = btn.textContent;
    btn.onclick = () => {
      if (btn.dataset.armed) return reset();
      btn.dataset.armed = '1'; btn.textContent = '¿Seguro? Se borra el actual. Tocá de nuevo';
      setTimeout(() => { delete btn.dataset.armed; btn.textContent = txt; }, 5000);
    };
  });
  if (!full) return bindInvitacion(el);
  pintaEnvio();
  el.querySelector('[data-pdf]').onclick = descargarPDF;
  el.querySelector('[data-img]').onclick = descargarImagen;
  el.querySelector('[data-share]').onclick = compartir;
}

/* Resultado inicial: invitación al informe completo y formulario */
function invitacionHTML(R) {
  const L = S.lead || {}, v = k => esc(L[k]);
  const campo = (id, label, attrs, nota = '', cls = '') => `
      <label class="${cls}">${label}<input name="${id}" ${attrs} aria-describedby="e-${id}">${nota ? `<small>${nota}</small>` : ''}<span class="err" id="e-${id}" role="alert"></span></label>`;
  const tilde = (id, texto) => `
      <div class="full"><label class="checkline"><input type="checkbox" name="${id}" ${L[id] === true ? 'checked' : ''} aria-describedby="e-${id}"> <span>${texto}</span></label><span class="err" id="e-${id}" role="alert"></span></div>`;
  return `
    ${R.general == null && R.completar.length ? `<div class="foda una">${completarQ(R)}</div>` : ''}
    <div class="cta" id="invitacion">
      <div>
        ${R.general == null
          ? `<h2>Tu mapa se puede <em>completar</em>.</h2>
        <p>En el informe completo vas a ver lo que ya respondiste, tu FODA y los temas que faltan, para revisarlos juntos. Te mandamos una copia por email.</p>`
          : `<h2>Ya sabés dónde estás. Mirá por dónde <em>empezar</em>.</h2>
        <p>En el informe completo vas a ver ${R.prioridades.length === 3 ? 'tus tres prioridades' : 'tus prioridades'} con un primer paso para cada una, tu FODA y el detalle por área. Te mandamos una copia por email.</p>`}
      </div>
      <div class="acts"><button class="btn lime big" data-abrir aria-expanded="false" aria-controls="formInforme">Quiero el informe completo <span class="arr">→</span></button></div>
    </div>
    <form class="form card" id="formInforme" novalidate hidden>
      ${campo('nombre', 'Nombre y apellido *', `type="text" autocomplete="name" maxlength="120" required value="${v('nombre')}"`)}
      ${campo('empresa', 'Empresa *', `type="text" autocomplete="organization" maxlength="160" required value="${esc(L.empresa || PARAMS.get('empresa') || '')}"`)}
      ${campo('email', 'Email *', `type="email" autocomplete="email" maxlength="160" required value="${v('email')}"`)}
      ${campo('telefono', 'WhatsApp', `type="tel" autocomplete="tel" maxlength="40" placeholder="Ej: 2966 123456" value="${v('telefono')}"`, 'Opcional, si preferís que te contactemos por ahí')}
      ${campo('ciudad', 'Ciudad / provincia', `type="text" autocomplete="address-level2" maxlength="120" value="${v('ciudad')}"`, 'Opcional', 'full')}
      <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
      ${tilde('consentimiento', 'Acepto que Grupo Amplifia guarde mis respuestas para enviarme el resultado y contactarme sobre este diagnóstico (Ley 25.326 de Protección de Datos Personales). *')}
      ${tilde('novedades', 'Quiero recibir novedades, contenidos y talleres de Grupo Amplifia.')}
      <div class="q-foot full" style="margin-top:4px"><span class="q-count">* Obligatorio</span><button class="btn lime big" type="submit">Ver mi informe completo <span class="arr">→</span></button></div>
    </form>
    <div style="text-align:center;margin-top:24px"><button class="link" data-rev>Revisar mis respuestas</button></div>`;
}
/* Cada dato con su error; null = está bien */
const VALIDA = {
  nombre: d => (d.nombre ? null : 'Escribí tu nombre y apellido.'),
  empresa: d => (d.empresa ? null : 'Escribí el nombre de la empresa.'),
  email: d => (!d.email ? 'Escribí tu email: ahí te mandamos la copia.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email) ? null : 'Revisá el email: parece incompleto.'),
  telefono: d => {
    if (!d.telefono) return null;
    const n = d.telefono.replace(/\D/g, '').length;
    return /^[\d\s()+.\-]+$/.test(d.telefono) && n >= 10 && n <= 15 ? null : 'Revisá el número: va con código de área, por ejemplo 2966 123456.';
  },
  consentimiento: d => (d.consentimiento ? null : 'Necesitamos tu aceptación para guardar las respuestas y enviarte el informe.'),
};
function bindInvitacion(el) {
  const f = el.querySelector('#formInforme'), ab = el.querySelector('[data-abrir]');
  const leer = () => {
    const d = Object.fromEntries(new FormData(f)), t = k => (d[k] || '').trim();
    return { nombre: t('nombre'), empresa: t('empresa'), email: t('email'), telefono: t('telefono'), ciudad: t('ciudad'), consentimiento: !!d.consentimiento, novedades: !!d.novedades };
  };
  const marcar = (k, m) => { el.querySelector('#e-' + k).textContent = m || ''; if (m) f.elements[k].setAttribute('aria-invalid', 'true'); else f.elements[k].removeAttribute('aria-invalid'); };
  const abrir = foco => {
    f.hidden = false; S.form = true; save();
    ab.setAttribute('aria-expanded', 'true');
    contar('formulario');
    if (foco) { f.scrollIntoView({ behavior: menosMovimiento() ? 'auto' : 'smooth', block: 'start' }); f.elements.nombre.focus({ preventScroll: true }); }
  };
  ab.onclick = () => abrir(true);
  if (S.form) abrir(false);   // recargó con el formulario abierto: queda como estaba
  el.querySelector('[data-rev]').onclick = () => go(steps.findIndex(s => s.t === 'dolores'));
  f.oninput = e => { S.lead = leer(); save(); if (VALIDA[e.target.name] && f.elements[e.target.name].hasAttribute('aria-invalid')) marcar(e.target.name, VALIDA[e.target.name](S.lead)); };
  f.onsubmit = e => {
    e.preventDefault();
    const lead = leer(); let primero = null;
    Object.keys(VALIDA).forEach(k => { const m = VALIDA[k](lead); marcar(k, m); if (m && !primero) primero = f.elements[k]; });
    if (primero) return primero.focus();
    S.lead = lead;
    S.res = G.calcular(S);
    S.done = true; S.fin = Date.now();
    save();
    enviar(f.elements.website.value);
    contar('completo');
    render();
    const inf = document.getElementById('informe');
    inf.scrollIntoView({ behavior: 'auto', block: 'start' });
    inf.focus({ preventScroll: true });
  };
}

/* Informe completo */
const pilaresHTML = R => `
      <div class="card">
        <h3>${Object.values(R.pilaresEstado).includes('na') ? 'Tus pilares' : 'Tus tres pilares'}</h3>
        <p class="sub">Procesos, IA y datos, y personas: cuando funcionan conectados, la empresa se amplifica.</p>
        ${Object.entries(A.pilares).map(([k, p]) => { const x = R.pilares[k], hay = x != null; return `
          <div class="pilar-row">
            <span class="nm"><i style="background:${hay ? p.color : '#b5b1a7'}"></i>${p.nombre}</span>
            <span class="pbar"><i data-w="${x || 0}" style="background:${p.color}"></i></span>
            <b>${hay ? x : '–'}</b>
            <small>${hay ? G.nivel(x).nombre : sinPuntaje(R.pilaresEstado[k])}</small>
          </div>`; }).join('')}
      </div>`;
const completarQ = R => fodaQ('A', 'Para completar juntos', R.completar.map(c => `<b>${esc(c.area)}:</b> ${esc(c.temas.join(', '))}.`), 'respondiste “No sé”', R.completarNota);
function informeHTML(R) {
  const n = R.prioridades.length, afinar = n && R.prioridades.every(p => p.score >= 60);
  return `
    <div id="informe" tabindex="-1"><div class="note" id="sendStatus" role="status" hidden></div></div>
    ${R.lecturas.length ? `<section class="block">
      <div class="block-head"><h2>Lo que vemos en <em>tu mapa</em></h2></div>
      <div class="lecturas">${R.lecturas.map((t, i) => `<div class="lectura"><span>${String(i + 1).padStart(2, '0')}</span><p>${t}</p></div>`).join('')}</div>
    </section>` : ''}

    ${n ? `<section class="block">
      <div class="block-head"><h2>${afinar ? 'Para seguir <em>afinando</em>' : n === 1 ? 'Tu <em>prioridad</em>' : `Tus ${n === 2 ? 'dos' : 'tres'} <em>prioridades</em>`}</h2><p>Cruzamos tus áreas con menor puntaje con lo que te preocupa hoy.</p></div>
      <div class="prios">${R.prioridades.map((p, i) => `
        <article class="prio">
          <div class="prio-top"><span class="prio-n">${i + 1}</span><span class="prio-score" style="color:${A.pilares[p.pilar].color}">${p.score}<small>/100</small></span></div>
          <h3>${esc(p.area)}</h3>
          <div class="prio-meta">${G.nivel(p.score).nombre}${p.coincideConDolor ? ' · <b>coincide con lo que te preocupa</b>' : ''}</div>
          <p class="prio-step"><span>Primer paso sugerido</span>${esc(p.primerPaso)}</p>
        </article>`).join('')}
      </div>
    </section>` : ''}

    <div class="foda-axis"><span>FODA</span><span>Origen interno ↑ · Origen externo ↓</span></div>
    <div class="foda">
      ${fodaQ('F', 'Fortalezas', R.foda.F)}
      ${fodaQ('D', 'Debilidades', R.foda.D)}
      ${fodaQ('O', 'Oportunidades', R.foda.O)}
      ${fodaQ('A', 'Amenazas', R.foda.A)}
    </div>
    ${R.mejoras.length || R.completar.length ? `<div class="foda${R.mejoras.length && R.completar.length ? '' : ' una'}">
      ${R.mejoras.length ? fodaQ('O', 'Oportunidades de mejora', R.mejoras, 'interno') : ''}
      ${R.completar.length ? completarQ(R) : ''}
    </div>` : ''}

    <section class="block">
      <div class="block-head"><h2>${R.evaluadas ? 'Tus áreas, <em>de mayor a menor</em>' : 'Tus áreas, <em>por completar</em>'}</h2>${R.evaluadas ? '<p>Tocá cada área para ver qué respuestas le restan puntos.</p>' : ''}</div>
      <div class="ranking">${rankingHTML(R)}</div>
    </section>

    <div class="cta">
      <div>
        <h2>¿Lo revisamos <em>juntos</em>?</h2>
        <p>En una reunión de 30 minutos, sin cargo, repasamos tu mapa con vos: de dónde sale cada resultado y por dónde conviene empezar. Es el punto de partida de nuestra Metodología 4D: Diagnóstico, Diseño, Despliegue y Desempeño.</p>
      </div>
      <div class="acts">
        <a class="btn lime big" target="_blank" rel="noopener" href="${waAmplifia()}">Agendar mi devolución <span class="arr">→</span></a>
        <a class="btn ghost" href="${A.contacto.web}" target="_blank" rel="noopener">Conocer Grupo Amplifia</a>
      </div>
    </div>

    <div class="share">
      <button class="btn" data-pdf>⤓ Descargar PDF</button>
      <button class="btn ghost" data-img>⤓ Descargar imagen</button>
      <button class="btn ghost" data-share>Compartir</button>
      <a class="btn ghost" target="_blank" rel="noopener" href="${waCompartir()}">Enviar por WhatsApp</a>
      <a class="btn ghost" href="${mailCompartir()}">Enviar por email</a>
    </div>`;
}
function rankingHTML(R) {
  const conPuntaje = R.areas.filter(a => a.score != null).sort((a, b) => b.score - a.score).map(a => {
    const area = A.areas.find(x => x.id === a.id);
    const restan = preguntasVisibles(area).map(q => ({ q, v: G.valor(S, q) })).filter(x => typeof x.v === 'number' && x.v <= 1)
      .map(x => `<li><span>${esc(x.q.texto)}</span><b>${esc(G.textoResp(S, x.q))}</b></li>`).join('');
    const c = A.pilares[a.pilar].color;
    return `<details class="rk">
      <summary><span class="rk-nm"><i style="background:${c}"></i>${esc(a.nombre)}</span><span class="pbar"><i data-w="${a.score}" style="background:${c}"></i></span><b>${a.score}</b><span class="rk-lv">${G.nivel(a.score).nombre}</span></summary>
      <div class="rk-body">${restan ? `<p>Lo que más le resta:</p><ul>${restan}</ul>` : '<p>No hay respuestas en los niveles más bajos.</p>'}</div>
    </details>`;
  });
  const faltan = R.areas.filter(a => a.estado === 'completar').map(a => `<details class="rk">
      <summary><span class="rk-nm"><i style="background:#b5b1a7"></i>${esc(a.nombre)}</span><span class="pbar"></span><b>–</b><span class="rk-lv">Por completar</span></summary>
      <div class="rk-body"><p>${a.respondidas ? `Respondiste ${a.respondidas} de ${a.total} preguntas.` : 'Respondiste “No sé” en estas preguntas.'} Lo que falta lo podemos ver juntos.</p></div>
    </details>`);
  return conPuntaje.concat(faltan).join('');
}
function fodaQ(k, t, items, origen, nota) {
  return `<div class="foda-q f-${k}"><h4>${t}<span>${origen || (k === 'F' || k === 'D' ? 'interno' : 'externo')}</span></h4><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>${nota ? `<p class="foda-nota">${nota}</p>` : ''}</div>`;
}
function pintaEnvio() {
  const st = document.getElementById('sendStatus');
  if (!st) return;
  st.hidden = !S.sent;
  if (S.sent === 'ok') st.innerHTML = `Listo. Te enviamos una copia a <b>${esc(S.lead.email)}</b> (si no la ves, revisá Spam o Promociones).`;
  else if (S.sent === 'sending') st.textContent = 'Guardando tu diagnóstico y enviando la copia…';
  else if (S.sent === 'error') {
    st.innerHTML = 'Tu informe está completo acá abajo, pero <b>no pudimos confirmar el envío</b>: puede que la copia por email no llegue. <button class="link" data-reintentar>Reintentar</button>';
    st.querySelector('[data-reintentar]').onclick = () => enviar('');
  }
}


/* ----------------------------------------------------- compartir / enlaces */
function resumenTexto() {
  const R = S.res;
  const p = A.pilares;
  return `Hice el Diagnóstico Grupo Amplifia 360 de ${S.lead.empresa}: ${R.general == null ? 'mi mapa por área' : `índice de madurez ${R.general}/100 (${R.nivel})`}.\n` +
    Object.keys(p).filter(k => R.pilares[k] != null).map(k => `${p[k].nombre}: ${R.pilares[k]}`).join(' · ');
}
function waAmplifia() {
  const t = `Hola Grupo Amplifia, soy ${S.lead.nombre} de ${S.lead.empresa}. Hice el Diagnóstico 360${S.res.general == null ? '' : ` (índice ${S.res.general}/100, ${S.res.nivel})`} y me gustaría agendar la devolución.`;
  return `https://wa.me/${A.contacto.whatsapp}?text=${encodeURIComponent(t)}`;
}
function waCompartir() { return `https://wa.me/?text=${encodeURIComponent(resumenTexto() + '\n\nHacé el tuyo gratis: ' + CFG.urlPublica)}`; }
function mailCompartir() {
  return `mailto:?subject=${encodeURIComponent('Diagnóstico Grupo Amplifia 360 · ' + S.lead.empresa)}&body=${encodeURIComponent(resumenTexto() + '\n\nTe adjunto el PDF.\n\nHacé el tuyo: ' + CFG.urlPublica)}`;
}

/* ------------------------------------------------------- conteo anónimo */
/* Solo suma uno a la etapa del día (inicio, resultado, formulario, completo). No manda nada de la persona ni de sus respuestas. */
function contar(etapa) {
  if (!CFG.endpoint || S.demo || S.cont[etapa]) return;
  S.cont[etapa] = 1; save();
  try { fetch(CFG.endpoint, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ evento: etapa }) }).catch(() => {}); } catch (e) {}
}

/* ------------------------------------------------------- envío al servidor */
let enviando = false;
async function enviar(honeypot) {
  if (enviando) return;
  if (!CFG.endpoint || S.demo) { S.sent = null; save(); return; }
  enviando = true;
  S.sent = 'sending'; save(); pintaEnvio();
  const R = S.res, E = S;
  const contexto = A.contexto.map(q => ({ pregunta: q.texto, respuesta: S.ctx[q.id] === 'ns' ? 'No sé' : (q.opciones[S.ctx[q.id]] || {}).v || '' }));
  const respuestas = {};
  G.areas(S).forEach(a => preguntasVisibles(a).forEach(q => { const r = G.resp(S, q); if (r != null) respuestas[q.id] = r; }));
  const payload = {
    id: S.id, website: honeypot || '',
    lead: S.lead, perfil: G.perfil(S),
    respuestas, detalle: G.detalle(S), contexto, dolores: G.dolores(S), comentario: S.comentario,
    resultado: R,
    duracion_seg: S.start && S.fin ? Math.round((S.fin - S.start) / 1000) : null,
    origen: { utm_source: PARAMS.get('utm_source'), utm_medium: PARAMS.get('utm_medium'), utm_campaign: PARAMS.get('utm_campaign'), ref: PARAMS.get('ref'), referrer: document.referrer || null },
  };
  /* imagen de la ficha (mapa radar + índice + FODA) para el correo de Amplifia; si falla, se manda igual sin imagen */
  try {
    const c = await fichaCanvas({ silencioso: true, escala: 2, solo: '.row > div:first-child' });
    const url = c.toDataURL('image/jpeg', 0.82);
    if (url.length < 1400000) payload.mapa = url;
  } catch (e) {}
  let ok = false;
  try {
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 60000);
    const r = await fetch(CFG.endpoint, { method: 'POST', signal: corte.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    clearTimeout(reloj);
    ok = r.ok;
  } catch (e) {}
  enviando = false;
  if (S !== E) return;   // empezó otro diagnóstico mientras tanto
  S.sent = ok ? 'ok' : 'error';
  save(); pintaEnvio();
}

/* ---------------------------------------------------------- PDF / imagen */
const libs = {};
function loadScript(src) {
  return libs[src] || (libs[src] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }));
}
function fichaHTML() {
  const R = S.res, lv = G.nivel(R.general);
  const fecha = new Date().toLocaleDateString('es-AR');
  return `
    <div class="fh">
      ${window.AMPLIFIA_LOGO}
      <small>Diagnóstico Grupo Amplifia 360<br>${fecha}</small>
    </div>
    <h1>Mapa de madurez</h1>
    <div class="emp"><b style="color:var(--ink)">${esc(S.lead.empresa)}</b> · ${esc(datosEmpresa())}</div>
    <div class="row">
      <div>${radarSVG(R.areas)}</div>
      <div class="box">
        <div style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;opacity:.6">${R.parcial ? 'Resultado parcial' : 'Índice de madurez'}</div>
        ${lv ? `<div class="big">${R.general}<span style="font-size:24px;opacity:.5">/100</span></div>
        <div class="nivel-name">${lv.nombre}</div>
        <div style="font-size:12px;opacity:.7;margin-top:6px;line-height:1.45">${lv.desc}</div>` : `<div style="font-size:15px;margin-top:12px;line-height:1.45">${SIN_INDICE}</div>`}
        <div class="pil">${Object.entries(A.pilares).map(([k, p]) => `<div><span>${p.nombre}</span><span class="pbar"><i style="width:${R.pilares[k] || 0}%;background:${k === 'procesos' ? '#d7f24a' : p.color}"></i></span><b>${R.pilares[k] ?? '–'}</b></div>`).join('')}</div>
      </div>
    </div>
    <div class="foda">${fodaQ('F', 'Fortalezas', R.foda.F)}${fodaQ('D', 'Debilidades', R.foda.D)}${fodaQ('O', 'Oportunidades', R.foda.O.slice(0, 3))}${fodaQ('A', 'Amenazas', R.foda.A.slice(0, 3))}</div>
    <div class="ff"><span>Agendá tu devolución gratuita: WhatsApp +54 9 11 3327-8023 · grupoamplifia.com</span><b>Procesos · IA · Personas</b></div>`;
}
async function fichaCanvas({ silencioso = false, escala = 2, solo = '' } = {}) {
  if (!silencioso) toast('Generando…');
  await loadScript('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js');
  const f = document.getElementById('ficha');
  f.innerHTML = fichaHTML();
  await document.fonts.ready;
  // si el FODA es largo, se ajusta la letra para que nunca pise el pie de la hoja
  const pie = f.querySelector('.ff').offsetTop, q = f.querySelector('.foda');
  for (let s = 11.5; s > 8 && q.offsetTop + q.offsetHeight > pie - 10; s -= .3) q.querySelectorAll('li').forEach(li => { li.style.fontSize = s + 'px'; li.style.lineHeight = 1.35; });
  return window.html2canvas((solo && f.querySelector(solo)) || f, { scale: escala, backgroundColor: solo ? '#ffffff' : '#efece5', useCORS: true, logging: false });
}
const nombreArchivo = ext => `Informe-Diagnostico-360-${(S.lead.empresa || 'empresa').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '')}.${ext}`;
async function descargarPDF() {
  try {
    const [canvas] = await Promise.all([fichaCanvas(), loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')]);
    const pdf = new window.jspdf.jsPDF({ unit: 'px', format: [794, 1123], hotfixes: ['px_scaling'] });
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 794, 1123);
    if (await guardarArchivo(pdf.output('blob'), nombreArchivo('pdf'))) toast('PDF descargado');
  } catch (e) { console.error(e); toast('No se pudo generar el PDF'); }
}
/* Descarga: en claude.ai usa la capacidad "downloads"; en la web normal, un enlace de descarga */
async function guardarArchivo(blob, filename) {
  if (window.claude && window.claude.use) {
    try {
      const dl = await window.claude.use('downloads');
      if (dl) { await dl.save({ filename, data: blob }); return true; }
    } catch (e) { if (e && e.code === 'declined') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}
async function pngBlob() { const c = await fichaCanvas(); return new Promise(ok => c.toBlob(ok, 'image/png')); }
async function descargarImagen() {
  try {
    const b = await pngBlob();
    if (await guardarArchivo(b, nombreArchivo('png'))) toast('Imagen descargada');
  } catch (e) { toast('No se pudo generar la imagen'); }
}
async function compartir() {
  try {
    const b = await pngBlob();
    const file = new File([b], nombreArchivo('png'), { type: 'image/png' });
    const data = { title: 'Diagnóstico Grupo Amplifia 360', text: resumenTexto() + '\n\nHacé el tuyo: ' + CFG.urlPublica, files: [file] };
    if (navigator.canShare && navigator.canShare(data)) { await navigator.share(data); return; }
    if (navigator.share) { delete data.files; await navigator.share(data); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const l = document.createElement('a'); l.href = waCompartir(); l.target = '_blank'; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove();
}

/* ---------------------------------------------------------------- otros */
let toastT;
function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }

document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const s = steps[S.idx];
  if (/^[1-9]$/.test(e.key)) {
    const b = $app.querySelector(`.opt[data-i="${+e.key - 1}"]`);
    if (b) b.click();
  } else if ((e.key === 'n' || e.key === 'N') && (s.t === 'q' || s.t === 'ctx')) {
    const b = $app.querySelector('[data-ns]'); if (b) b.click();
  } else if (e.key === 'Enter' && ['intro', 'area', 'ctxIntro'].includes(s.t)) {
    const b = $app.querySelector('[data-start],[data-cont],[data-go],[data-ver]'); if (b) b.click();
  } else if (e.key === 'ArrowLeft' && !['intro', 'res', 'calc'].includes(s.t)) prev();
});

/* inicio */
// arranca en la portada ("Continuar" retoma); si recarga la página estando en el resultado, se queda ahí
const recarga = ((performance.getEntriesByType('navigation') || [])[0] || {}).type === 'reload';
S.idx = recarga && S.enRes && (S.done || S.listo) ? steps.length - 1 : 0;
if (location.hash === '#demo') demo();
render();

/* Modo demo: completa respuestas al azar (para probar). Abrí index.html#demo */
function demo() {
  S = nuevoEstado(); S.demo = true;
  S.perfil = { rubro: 'Industria / manufactura', empleados: '16 a 50', antiguedad: 'Más de 15 años', familiar: 'Sí, segunda generación o más', sedes: 'Una', rol: 'Dueño/a o socio/a' };
  steps = buildSteps();
  const sesgo = { est: 2, pro: 2, cal: 3, com: 1, abs: 2, fin: 1, seg: 3, dat: 1, tec: 0, lid: 2, equ: 3, tal: 1 };
  A.areas.forEach(a => preguntasVisibles(a).forEach(q => {
    S.resp[q.id] = q.tipo === 'multi' ? [0, 2, 3] : Math.max(0, Math.min(4, sesgo[a.id] + Math.round(Math.random() * 2 - 0.6)));
  }));
  A.contexto.forEach((q, i) => S.ctx[q.id] = [0, 2, 1, 1, 2, 1, 0][i]);
  S.dolores = [A.dolores[0], A.dolores[7]];
  S.lead = { nombre: 'Demo', empresa: 'Metalúrgica Ejemplo', email: 'demo@ejemplo.com', telefono: '2966000000', consentimiento: true };
  S.res = G.calcular(S); S.done = S.listo = true;
  S.idx = steps.findIndex(s => s.t === 'res');
  history.replaceState(null, '', location.pathname);
}
})();
