/* AMPLIFIA v2 — capítulos inmersivos.
   Carga → hero → manifiesto (palabras que se encienden) → problema (una frase por vez)
   → paneles que se abren (clip-path) → recorrido horizontal → roadmap → láminas que suben.
   Scroll suave con Lenis en escritorio; nativo en celular. Un video decodificando por vez. */
(function () {
  "use strict";
  var root = document.documentElement, body = document.body;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove("js"); body.classList.remove("is-loading"); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: "visibilitychange,resize" });

  var WA = "5491133278023", EMAIL = "grupoamplifia@gmail.com";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia("(max-width: 860px), (hover: none) and (any-hover: none)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var pad2 = function (n) { return ("0" + n).slice(-2); };
  /* monitores de más de 1920 px: la página entera crece en proporción (v2/min/grande.css, lo genera _optimizar/armar.mjs). Es la misma cuenta que --u */
  var escala = function () { return window.innerWidth > 1920 ? Math.max(1, Math.min(window.innerWidth / 1920, window.innerHeight / 945)) : 1; };

  /* ---------- scroll suave ---------- */
  var lenis = null;
  if (!phone && !reduce && window.Lenis && !/[?&]native=1/.test(location.search)) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  function scrollToY(y) {
    if (lenis) lenis.scrollTo(y, { duration: 1.9, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  }

  /* ---------- menú y anclas ---------- */
  var menuBtn = $(".menu-btn"), menu = $("#menu");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    else body.style.overflow = open ? "hidden" : "";
  }
  /* la sección "Trabajos" (v2/js/soluciones.js) abre paneles a pantalla completa: mientras están abiertos se pausa el desplazamiento suave */
  window.addEventListener("sa:lock", function (e) { if (lenis) { if (e.detail) lenis.stop(); else lenis.start(); } });
  menuBtn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  /* si la ventana se agranda con el menú abierto, se cierra: en compu no hay botón para cerrarlo */
  window.matchMedia("(min-width: 861px)").addEventListener("change", function (e) { if (e.matches && root.classList.contains("menu-open")) setMenu(false); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href"), t = id.length > 1 ? $(id) : null;
    if (!t && id !== "#top") return;
    e.preventDefault();
    var wasOpen = root.classList.contains("menu-open");
    setMenu(false);
    var y = t && id !== "#top" ? t.getBoundingClientRect().top + window.pageYOffset : 0;
    setTimeout(function () { scrollToY(y); }, wasOpen ? 250 : 0);
  });

  /* ---------- video: uno decodifica, el vecino espera, el resto se libera ---------- */
  /* nivel del equipo: si es flojo, con poca memoria o con datos limitados, se usa el video liviano; si es muy limitado, solo la imagen */
  var nav = navigator, conn = nav.connection || {}, cores = nav.hardwareConcurrency || 8, mem = nav.deviceMemory || 8;
  var saveData = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
  var lowTier = phone || cores <= 4 || mem <= 4 || /3g/.test(conn.effectiveType || "");
  var noVideo = saveData || reduce;
  /* con internet lento (menos de 2 megas) va directo la versión liviana: la grande se frenaba varias veces en la primera vuelta */
  var redLenta = conn.downlink > 0 && conn.downlink < 2;
  if (lowTier) root.classList.add("lowtier");
  try { var q = /[?&]tier=(low|high|none)/.exec(location.search); if (q) { lowTier = q[1] === "low"; noVideo = q[1] === "none"; root.classList.toggle("lowtier", lowTier); } } catch (e) {}
  /* portada: solo un celular táctil y parado recibe el video vertical; una computadora, aunque sea lenta o tenga la ventana angosta, nunca (misma regla que la imagen de carga en index.html) */
  var vertical = window.matchMedia("(max-width: 600px) and (orientation: portrait) and (pointer: coarse)");
  function vsrc(v) { if (vertical.matches && v.getAttribute("data-vertical")) return v.getAttribute("data-vertical"); return lowTier || redLenta || v._lite ? (v.getAttribute("data-lite") || v.getAttribute("data-phone") || v.getAttribute("data-src")) : v.getAttribute("data-src"); }
  function vload(v) {
    if (noVideo || v.getAttribute("src")) return;
    var s = vsrc(v); if (!s) return;
    v.src = s; v.load();
    v.addEventListener("loadeddata", function () { v.classList.add("is-ready"); }, { once: true });
  }

  /* cambia a la versión liviana en el mismo punto; mientras llega queda a la vista el último cuadro, así no se nota */
  function aLiviana(v) {
    var t = v.currentTime; v._lite = true; freeze(v); v.src = vsrc(v); v.load();
    v.addEventListener("playing", function () { if (!scrolling) unfreeze(v); }, { once: true });
    v.addEventListener("loadeddata", function () { try { v.currentTime = t; } catch (e) {} if (v._s !== "play" || scrolling) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }, { once: true });
  }

  /* gobernador de fluidez: si el video pierde cuadros, baja a la versión liviana; si aun así no da, queda la imagen fija (siempre se ve bien y nunca hay lag) */
  function watchVideo(v) {
    if (!v || v._watched || !v.getVideoPlaybackQuality) return; v._watched = true;
    /* lo mismo si internet no llega a alimentarlo: a la segunda vez que se queda esperando datos en plena reproducción */
    var esperas = 0;
    v.addEventListener("waiting", function () {
      if (lowTier || redLenta || v._lite || v.seeking || scrolling || document.hidden || v.currentTime < 0.2 || !v.buffered.length) return;
      if (v.buffered.end(v.buffered.length - 1) < v.duration - 0.3 && ++esperas > 1) aLiviana(v);   /* solo mientras se está bajando */
    });
    var lastT = 0, lastD = 0, bad = 0, checks = 0;
    var iv = setInterval(function () {
      if (document.hidden || v.paused || !v.readyState) return;
      var q = v.getVideoPlaybackQuality(); checks++;
      var dt = q.totalVideoFrames - lastT, dd = q.droppedVideoFrames - lastD; lastT = q.totalVideoFrames; lastD = q.droppedVideoFrames;
      if (dt > 8 && dd / dt > 0.14) bad++; else bad = Math.max(0, bad - 1);
      if (bad >= 2) {
        bad = 0;
        if (!lowTier && !redLenta && !v._lite) aLiviana(v);
        else { clearInterval(iv); noVideo = true; v.pause(); v.classList.remove("is-ready"); v.removeAttribute("src"); v.load(); root.classList.add("novideo"); }
      }
      if (checks > 40) clearInterval(iv);
    }, 1500);
  }
  function vplay(v) { vload(v); if (v._s === "play") return; v._s = "play"; if (scrolling) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); watchVideo(v); }
  function vwait(v) { vload(v); if (v._s === "wait") return; v._s = "wait"; v.pause(); }
  function vfree(v) {
    if (v._s === "free") return; v._s = "free"; v.pause();
    /* en compu el video queda cargado (pausado): descargarlo trababa un cuadro al bajar; en celular se libera para ahorrar memoria */
    if (phone && v.getAttribute("src")) { v.removeAttribute("src"); v.load(); v.classList.remove("is-ready"); }
  }
  /* mientras se scrollea, el video se cambia por una foto fija de su cuadro actual (dibujar un video en movimiento es lo más caro) */
  function freeze(v) {
    try {
      if (!v.videoWidth) return;
      var cv = v._cv;
      if (!cv) { cv = v._cv = document.createElement("canvas"); cv.className = "vfreeze"; cv.width = v.hasAttribute("data-vertical") ? Math.min(1280, v.videoWidth) : 640; cv.height = Math.round(cv.width * v.videoHeight / v.videoWidth); v.parentNode.insertBefore(cv, v.nextSibling); }
      cv.getContext("2d").drawImage(v, 0, 0, cv.width, cv.height);
      cv.style.display = "block"; v.style.visibility = "hidden";
    } catch (e) {}
  }
  function unfreeze(v) { if (v._cv) { v._cv.style.display = "none"; } v.style.visibility = ""; }
  var scrolling = false, scrollT = null, activeVids = [];
  window.addEventListener("scroll", function () {
    if (!scrolling) { scrolling = true; activeVids.forEach(function (v) { if (v._s === "play") { freeze(v); v.pause(); } }); }
    clearTimeout(scrollT);
    scrollT = setTimeout(function () { scrolling = false; activeVids.forEach(function (v) { if (v._s === "play") { var p = v.play(); if (p && p.catch) p.catch(function () {}); unfreeze(v); } }); }, 140);
  }, { passive: true });
  function feed(trigger, vids, getF) {
    vids = vids.filter(Boolean);
    if (reduce || !vids.length) return;
    vids.forEach(function (v) { if (activeVids.indexOf(v) < 0) activeVids.push(v); });
    /* cerca de la pantalla el video queda listo, pero solo decodifica cuando de verdad se ve */
    if ("IntersectionObserver" in window) vids.forEach(function (v) {
      if (!v) return;
      new IntersectionObserver(function (es) {
        v._off = !es[es.length - 1].isIntersecting;
        if (v._off) { if (v._s === "play") vwait(v); } else if (v._s === "wait" && st && st.isActive) apply(st);
      }, { rootMargin: "20% 0px 20% 0px" }).observe(v.parentNode);
    });
    var st = ScrollTrigger.create({ trigger: trigger, start: "top bottom+=100%", end: "bottom top-=100%", onUpdate: apply, onToggle: apply });
    function apply(self) {
      var on = self.isActive, f = getF ? getF() : 0;
      vids.forEach(function (v, i) {
        if (!v) return;
        var d = Math.abs(i - f);
        if (!on) vfree(v); else if (d < 1 && !v._off) vplay(v); else if (d < 1.7) vwait(v); else vfree(v);
      });
    }
  }

  /* ---------- texto: palabras con máscara ---------- */
  /* pone cada palabra en su propia caja (sin máscara: nada recorta g, p, q, y, j ni las tildes) y deja el texto completo como etiqueta
     para los lectores de pantalla. Hace lo mismo que la librería SplitText, que se cargaba solo para esto. */
  function words(el) {
    var out = [], nodos = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) nodos.push(w.currentNode);
    var br = el.innerHTML.replace(/<br[^>]*>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    nodos.forEach(function (n) {
      var f = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach(function (t) {
        if (!t) return;
        if (/^\s+$/.test(t)) { f.appendChild(document.createTextNode(" ")); return; }
        var d = document.createElement("div"); d.className = "w"; d.setAttribute("aria-hidden", "true"); d.style.cssText = "position:relative;display:inline-block"; d.textContent = t;
        f.appendChild(d); out.push(d);
      });
      n.parentNode.replaceChild(f, n);
    });
    el.setAttribute("aria-label", br);
    return out;
  }

  /* ---------- cabecera, riel y progreso según la sección ---------- */
  var railEl = $(".rail"), railN = $("#railN"), railT = $("#railT"), navLinks = $$(".nav a, .menu-links a");
  /* se ponen cuando la página ya está acomodada (los llama build) */
  function vigias() {
  $$("[data-name]").forEach(function (s, i) {
    ScrollTrigger.create({
      trigger: s, start: "top 60px", end: "bottom 60px",
      onToggle: function (self) {
        if (!self.isActive) return;
        root.setAttribute("data-hdr", s.getAttribute("data-hdr") || "dark");
        railN.textContent = pad2(i + 1);
        railT.textContent = s.getAttribute("data-name");
        railEl.style.opacity = s.matches(".hero") ? "" : "0";
        navLinks.forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("href") === "#" + s.id); });
        if (s.id !== ampliShown) { ampliShown = s.id; ampliSay(s.id); }
      }
    });
  });
  /* el bloque de la entrevista vive dentro de Programas: Ampli cambia de frase al llegar y vuelve al subir */
  if ($("#entrevista")) ScrollTrigger.create({ trigger: "#entrevista", start: "top 60%", end: "bottom 60px",
    onToggle: function (self) { var id = self.isActive ? "entrevista" : (self.direction < 0 ? "proyectos" : null); if (id && id !== ampliShown) { ampliShown = id; ampliSay(id); } } });
  gsap.to("#prog", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } });
  /* el botón de WhatsApp y las redes aparecen al pasar el inicio y quedan hasta el final (antes se apagaban en el último píxel de la página) */
  ScrollTrigger.create({ trigger: "#hero", start: "bottom 60%",
    onEnter: function () { $("#wa").classList.add("is-on"); $("#social").classList.add("is-on"); },
    onLeaveBack: function () { $("#wa").classList.remove("is-on"); $("#social").classList.remove("is-on"); } });
  }
  /* ---------- Ampli: dice una frase por sección (por ahora fijas; luego será un agente) ---------- */
  var AMPLI_LINES = {
    hero: "",
    manifiesto: "Más herramientas no alcanzan. Las integramos con tus procesos y tu gente para que den <b>resultados</b>.",
    problema: "<b>Hola, soy Ampli.</b> Si te suena alguna de estas señales, un diagnóstico es el primer paso.",
    "que-hacemos": "Procesos, IA y personas en un solo equipo: por eso las mejoras <b>se sostienen</b>.",
    casos: "Trabajos reales: elegí un caso y mirá <b>qué cambió</b> en cada uno.",
    frentes: "Seis capacidades, desde Lean y Kaizen hasta IA y datos para decidir. Elegí por dónde <b>empezar</b>.",
    metodo: "Nuestra <b>metodología 4D</b>: diagnóstico, diseño, despliegue y desempeño.",
    servicios: "Diagnóstico, training o implementación: cada uno con <b>entregables concretos</b>.",
    consultora: "Andriy lidera los procesos y Christian, las personas. Tocá el <b>+</b> para conocer su trayectoria.",
    proyectos: "<b>Líderes Aumentados</b>: lo adaptamos a tu organización y a tus desafíos.",
    entrevista: "Charlamos en la radio sobre <b>liderazgo e IA</b>. Tocá <b>Ver la entrevista</b> y escuchala.",
    clientes: "Tiempo Sur, MS Patagonia, SS Servicios, Farmacia La Franco y Siglo 21 ya confían en nosotros.",
    faq: "¿Dudas sobre alcance, tiempos o costos? Acá respondemos las consultas <b>más frecuentes</b>.",
    contacto: "Contanos tu desafío: conversamos y te proponemos un camino <b>a la medida</b> de tu empresa."
  };


  var BH_TIP = 84, BUB_GAP = 8, LINE_PAD = 26;
  function metodoZone(boxH) {
    var ln = $(".rm-line"); if (!ln) return null;
    var lr = ln.getBoundingClientRect(); if (!lr.width) return null;
    var lineTop = lr.top - LINE_PAD, lineBottom = lr.bottom + LINE_PAD, vh = window.innerHeight;
    var roomAbove = lineTop - 130 - boxH - (BH_TIP + BUB_GAP + 10);      /* franja + hueco para el globo arriba de todo */
    if (roomAbove > 20) return { top0: 130, bot: lineTop - boxH - (BH_TIP + BUB_GAP + 10), tipBelow: false };
    var belowStart = lineBottom + BH_TIP + BUB_GAP + 10, roomBelow = (vh - 24) - boxH - belowStart;
    if (roomBelow > 20) return { top0: belowStart, bot: vh - 24 - boxH, tipBelow: false };
    /* casi sin lugar en ningún lado: se usa el que tenga más espacio, con el globo hacia ese mismo lado */
    if (lineTop - 100 > vh - lineBottom) return { top0: 100, bot: Math.max(100, lineTop - boxH - 6), tipBelow: false };
    return { top0: Math.min(vh - 24 - boxH, lineBottom + 6), bot: vh - 24 - boxH, tipBelow: true };
  }
  var ampli = $("#ampli"), ampliBubble = $("#ampliBubble"), ampliBtn = $("#ampliBtn"), ampliId = null, ampliT = null, ampliShown = null, ampliX = 0, ampliSide = null;
  /* sombra de Ampli: una copia quieta y desenfocada detrás del logo, en lugar de un drop-shadow sobre el botón.
     El filtro sobre el botón se recalculaba en cada cuadro mientras las barras del logo se mueven (al "hablar"),
     justo al entrar en "¿Cuándo necesitas Amplifia?". La copia se dibuja una sola vez: mismo aspecto, sin costo. */
  (function () {
    var sv = ampliBtn && $("svg", ampliBtn); if (!sv) return;
    var sh = sv.cloneNode(true); sh.setAttribute("class", "ampli-shadow"); sh.setAttribute("aria-hidden", "true");
    $$("[id]", sh).forEach(function (e) { e.removeAttribute("id"); });
    $$(".a-pupil", sh).forEach(function (e) { e.classList.remove("a-pupil"); });
    ampliBtn.insertBefore(sh, sv); ampliBtn.classList.add("has-shadow");
    /* cada barra del logo va en su propia lámina: al "hablar" las mueve la placa de video. Antes eran piezas de un mismo dibujo
       y el navegador lo rehacía entero en cada cuadro durante 6,5 segundos, justo al llegar a cada sección. Mismo dibujo, mismo movimiento. */
    var grupo = $(".a-pupil", sv), capas = document.createElement("span");
    capas.className = "ampli-capas a-pupil l-mark"; capas.setAttribute("aria-hidden", "true");
    $$("polygon", grupo).forEach(function (p) {
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("viewBox", sv.getAttribute("viewBox")); s.setAttribute("class", p.getAttribute("class"));
      if (!p.getAttribute("fill")) p.setAttribute("fill", "url(#lB)");
      p.removeAttribute("class"); p.removeAttribute("opacity"); s.appendChild(p); capas.appendChild(s);
    });
    grupo.parentNode.removeChild(grupo); ampliBtn.insertBefore(capas, sv.nextSibling);
  })();
  /* Ampli mide dónde hay texto en pantalla y elige un lugar LIBRE, siempre distinto al anterior: nunca se para encima de una palabra */
  var ampliY = 0, TEXT_SEL = "h1,h2,h3,h4,p,li,label,input,textarea,button:not(.ampli-btn):not(.menu-btn),.tiny,.btn,.nav-cta,.rm-num,.cap-title,.pr-t,.c3d-name,b";
  var LINE_SEL = ".rm-line, .hz-bar, .gx-dial";
  function avoidRects() {
    var out = textRects(), vw = window.innerWidth, vh = window.innerHeight;
    $$(LINE_SEL).forEach(function (el) {
      var cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") return;
      var r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || !r.width) return;
      out.push({ left: r.left, right: r.right, top: r.top - 22, bottom: r.bottom + 22 });
    });
    return out;
  }
  /* Antes esto recorría TODO el texto de la página (150-250 elementos) cada vez que Ampli cambiaba
     de sección: forzaba al navegador a recalcular el diseño entero en plena animación de scroll —
     el "tirón" justo al cruzar de una sección a otra. Ahora solo mira la sección actual y sus vecinas
     (Ampli nunca se para fuera de la sección visible igual), que son apenas un puñado de elementos. */
  function textScope() {
    var el = ampliId && document.getElementById(ampliId);
    if (!el) return null;
    var roots = [el];
    if (el.previousElementSibling) roots.push(el.previousElementSibling);
    if (el.nextElementSibling) roots.push(el.nextElementSibling);
    return roots;
  }
  function textRects() {
    var out = [], vw = window.innerWidth, vh = window.innerHeight;
    var roots = textScope();
    var els = roots ? roots.reduce(function (a, r) { return a.concat($$(TEXT_SEL, r)); }, []) : $$(TEXT_SEL);
    els.forEach(function (el) {
      if (el.closest(".ampli, .hdr, .social, .wa, .rail, .menu, .fq-zoom, .progress, .pre")) return;
      var cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") return;
      var r0 = el.getBoundingClientRect(); if (r0.bottom < 0 || r0.top > vh || r0.right < 0 || r0.left > vw || !r0.width) return;
      var rg = document.createRange(); rg.selectNodeContents(el);
      var rs = rg.getClientRects();
      for (var i = 0; i < rs.length; i++) { var r = rs[i]; if (r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < vh) out.push(r); }
    });
    return out;
  }
  function hit(r, tr, pad) { return !(r.right + pad < tr.left || r.left - pad > tr.right || r.bottom + pad < tr.top || r.top - pad > tr.bottom); }
  function ampliBox() { var r = ampli.getBoundingClientRect(); var b = ampliBtn.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; }
  function ampliPick(avoidNear) {
    var box = ampliBox(), vw = window.innerWidth, vh = window.innerHeight, rects = avoidRects();
    var top0 = 100, bot = vh - 24, rows = 14, cands = [], first = ampliSide === null;
    var mz = ampliId === "metodo" ? metodoZone(box.h) : null;
    if (mz) { top0 = mz.top0; bot = mz.bot; }
    /* siempre en la columna del botón de WhatsApp (mismo eje vertical) y por encima de él */
    var wa = $(".wa").getBoundingClientRect(), alignL = wa.left + wa.width / 2 - box.w / 2;
    bot = Math.min(bot, wa.top - 12);
    var cols = 1;
    for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) {
      var l = alignL, t = top0 + (bot - top0 - box.h) * r / (rows - 1) + (Math.random() - .5) * 20;
      l = clamp(l, 12, vw - box.w - 12); t = clamp(t, top0, bot - box.h);
    var me = { left: l, right: l + box.w, top: t, bottom: t + box.h }, BW = 350, BH = 84;
      var bl = l > vw / 2 ? l + box.w - BW : l, br = bl + BW;
      var up = { left: bl, right: br, top: t - BH - 8, bottom: t - 8 }, dn = { left: bl, right: br, top: t + box.h + 8, bottom: t + box.h + 8 + BH };
      var hitsMe = 0, hu = 0, hd = 0;
      for (var i = 0; i < rects.length; i++) { if (hit(me, rects[i], 4)) hitsMe++; if (up.top > 88 && hit(up, rects[i], 4)) hu++; else if (up.top <= 88) hu += 99; if (dn.bottom < vh - 10 && hit(dn, rects[i], 4)) hd++; else if (dn.bottom >= vh - 10) hd += 99; }
      var hitsBub = Math.min(hu, hd);
      var waHit = 0;
      var d = Math.hypot(l - box.l, t - box.t);
      cands.push({ l: l, t: t, s: waHit + hitsMe * 1000 + hitsBub * 260 + (d < (avoidNear || 220) ? 500 : 0) + Math.random() * 30 - Math.min(d, 900) / 40 });
    }
    cands.sort(function (a, b) { return a.s - b.s; });
    return cands[0];
  }
  function ampliWalkTo(p, done) {
    var box = ampliBox(), x = gsap.getProperty(ampli, "x"), y = gsap.getProperty(ampli, "y");
    var to = p.l - (box.l - x), toY = p.t - (box.t - y);
    var side = p.l > window.innerWidth / 2 ? "R" : "L";
    ampli.classList.remove("is-open");
    ampli.classList.add("is-walking");
    var dist = Math.hypot(to - x, toY - y), dur = Math.min(1.0, 0.4 + dist / 2200);
    ampli._target = { l: p.l, t: p.t, w: box.w, h: box.h };
    gsap.to(ampli, { x: to, duration: dur, ease: "sine.inOut", overwrite: true });
    /* el globo va montado sobre Ampli (es hijo suyo, se mueve solo con él); no hace falta releerlo
       en cada cuadro mientras camina — eso era leer la posición justo después de escribirla, cuadro
       a cuadro, forzando a recalcular el diseño en pleno scroll. Se corrige una vez al llegar. */
    gsap.to(ampli, { y: toY, duration: dur * 1.05, ease: "power2.inOut", onComplete: function () { ampliSide = side; ampli.classList.remove("is-walking"); ampli.classList.toggle("on-right", side === "R"); if (ampliBubble.classList.contains("is-on")) { ampliTips(); ampliFit(ampliBubble); } if (done) done(); } });
  }
  /* Ampli queda fijo justo arriba del botón de WhatsApp, en su mismo eje */
  function ampliDock() {
    var bx = ampliBox(), wa = $(".wa").getBoundingClientRect(), x0 = gsap.getProperty(ampli, "x"), y0 = gsap.getProperty(ampli, "y");
    gsap.set(ampli, { x: wa.left + wa.width / 2 - bx.w / 2 - (bx.l - x0), y: y0 + (wa.top - 12 - (bx.t + bx.h)) });
    ampliSide = "R"; ampli.classList.add("on-right");
  }
  function ampliWalk(id, done) {
    if (ampliSide === null) ampliDock(); if (done) done(); return;

    if (ampliSide === null) {
      var p0 = ampliPick(0), bx = ampliBox(), x0 = gsap.getProperty(ampli, "x"), y0 = gsap.getProperty(ampli, "y");
      gsap.set(ampli, { x: p0.l - (bx.l - x0), y: p0.t - (bx.t - y0) }); ampliSide = p0.l > window.innerWidth / 2 ? "R" : "L"; ampli.classList.toggle("on-right", ampliSide === "R"); if (done) done(); return;
    }
    ampliWalkTo(ampliPick(260), done);
  }
  /* si Ampli está en la parte de arriba, el globo y el panel se abren hacia abajo para no salirse de la pantalla */
  function ampliTips(tb) {
    var b = tb || ampliBox(), rs = avoidRects(), vh = window.innerHeight, BW = 350, BH = ampliBig ? 330 : 84, right = b.l + b.w / 2 > window.innerWidth / 2;
    var bl = right ? b.l + b.w - BW : b.l, br = bl + BW;
    var up = { left: bl, right: br, top: b.t - BH - 8, bottom: b.t - 8 }, dn = { left: bl, right: br, top: b.t + b.h + 8, bottom: b.t + b.h + 8 + BH }, hu = up.top < 90 ? 99 : 0, hd = dn.bottom > vh - 10 ? 99 : 0;
    for (var i = 0; i < rs.length; i++) { if (hit(up, rs[i], 4)) hu++; if (hit(dn, rs[i], 4)) hd++; }
    ampli.classList.toggle("tip-below", phone ? (hd < hu || (hd === hu && b.t < 270)) : false);
    ampli.classList.toggle("on-right", right);
  }
  function ampliFitNow(el) {
    el.style.translate = "0 0";
    var r = el.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, dx = 0, dy = 0, m = 14;
    if (r.right > vw - m) dx = vw - m - r.right;
    if (r.left + dx < m) dx = m - r.left;
    if (r.bottom > vh - m) dy = vh - m - r.bottom;
    if (r.top + dy < 90) dy = 90 - r.top;
    el.style.translate = dx + "px " + dy + "px";
  }
  function ampliFit(el, target) {
    el.style.translate = "0 0";
    requestAnimationFrame(function () {
      var r = el.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, dx = 0, dy = 0, m = 14;
      /* si Ampli todavía está caminando, se mide donde va a estar (destino), no donde está ahora */
      if (target) { var cb = ampliBtn.getBoundingClientRect(); var sx = target.l - cb.left, sy = target.t - cb.top; r = { left: r.left + sx, right: r.right + sx, top: r.top + sy, bottom: r.bottom + sy }; }
      if (r.right > vw - m) dx = vw - m - r.right;
      if (r.left + dx < m) dx = m - r.left;
      if (r.bottom > vh - m) dy = vh - m - r.bottom;
      if (r.top + dy < 90) dy = 90 - r.top;
      el.style.translate = dx + "px " + dy + "px";
    });
  }
  var ampliHintKick = null, ampliPinned = 0, dragging = false, dragMoved = false;
  function ampliSay(id) {
    if (!ampliBubble || AMPLI_LINES[id] === undefined) return;
    ampliId = id; clearTimeout(ampliT);
    if (id === "hero") { ampli.classList.add("is-hidden"); ampli.classList.remove("is-open"); ampliBubble.classList.remove("is-on"); return; }
    ampli.classList.remove("is-hidden");
    if (ampliHintKick) ampliHintKick();
    ampliBubble.classList.remove("is-on");
    ampliWalk(id, null);
    /* en pantallas de celular el globo no se muestra (display:none): no se arma ni se mide. Antes, en cada sección, Ampli leía la posición
       de decenas de textos para acomodarlo: ~40 ms de trabajo perdido justo al cambiar de sección. */
    if (window.matchMedia("(max-width: 860px)").matches) return;
    ampliT = setTimeout(function () {
      if (ampliId !== id) return;
      ampliTips(ampli._target); ampliBubble.innerHTML = AMPLI_LINES[id]; ampliBubble.classList.add("is-on"); ampli.classList.add("speaking"); ampliFitNow(ampliBubble);
      ampliT = setTimeout(function () { ampliBubble.classList.remove("is-on"); ampli.classList.remove("speaking"); }, 6500);
    }, 120);
  }
  /* los ojos siguen al mouse */
  if (!phone) {
    var pupils = $$(".a-pupil", ampli), ptick = false, mx = 0, my = 0;
    window.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; if (!ptick) { ptick = true; requestAnimationFrame(function () { ptick = false;
      var r = ampliBtn.getBoundingClientRect(), dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height * 0.2), d = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, d / 200) * 7 * r.width / 180;   /* 180 = ancho del dibujo */
      pupils.forEach(function (p) { p.style.transform = "translate(" + (dx / d * k).toFixed(2) + "px," + (dy / d * k).toFixed(2) + "px)"; }); }); } }, { passive: true });
  }
  /* panel: se abre con un toque y lleva al diagnóstico */
  var ampliBig = false;
  function ampliOpen(o) { ampliBig = o; if (o) { ampliTips(); ampliFit($("#ampliPanel")); } ampli.classList.toggle("is-open", o); ampliBtn.setAttribute("aria-expanded", o ? "true" : "false"); if (o) { clearTimeout(ampliT); ampliBubble.classList.remove("is-on"); } }
  ampliBtn.addEventListener("click", function () { if (ampli.classList.contains("is-open")) ampliOpen(false); else if (phone) ampliOpen(true); else { ampliOpen(true); } });
    $("#ampliX").addEventListener("click", function () { ampliOpen(false); });
  $(".ampli-cta").addEventListener("click", function () { ampliOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") ampliOpen(false); });
  /* Chat de Ampli: con CHAT_URL usa la IA (Cloudflare Worker); sin URL responde con textos fijos */
  var CHAT_URL = "https://ampli-chat.andriytrofymenko.workers.dev";
  (function () {
    var log = $("#acLog"), form = $("#acForm"), inp = $("#acIn"), sugg = $("#acSugg"), hist = [], busy = false;
    var FB = [
      [/cuest|precio|valor|costo|tarifa|presupuesto|inversi/, "El alcance y la inversión los define el equipo de Grupo Amplifia en una conversación posterior; no puedo adelantarlos. Si quieres, puedes escribirnos por WhatsApp al +54 9 11 3327-8023 o al +54 9 2966 69-2544."],
      [/empie|empez|primer|diagn|dura|plazo|tiempo|trabaj|metod/, "Recomendamos comenzar por un diagnóstico: relevamos datos y conversamos con líderes y equipos para entender cómo funciona hoy tu organización. Los detalles y plazos los define el equipo en una primera conversación."],
      [/contact|whats|mail|agend|reuni|hablar/, "Puedes escribirnos por WhatsApp al +54 9 11 3327-8023 o al +54 9 2966 69-2544, al correo grupoamplifia@gmail.com, o completar el formulario de la sección Contacto."],
      [/ia\b|inteligencia|artificial|automat|dato/, "La inteligencia artificial es una de nuestras seis capacidades: la integramos en decisiones reales, automatizamos tareas y armamos tableros con datos. Primero comprendemos tu organización y luego incorporamos tecnología donde aporta valor."],
      [/qu[eé] hac|servicio|frente|ofrec|hacen/, "Trabajamos tres áreas: procesos (Lean, Kaizen, indicadores), personas (liderazgo, coaching, equipos comerciales) e inteligencia artificial y datos. Son seis capacidades que operan como un solo sistema."]
    ];
    function add(cls, txt) { var d = document.createElement("div"); d.className = "ac-m " + cls; d.textContent = txt; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
    function fallback(q) { q = q.toLowerCase(); for (var i = 0; i < FB.length; i++) if (FB[i][0].test(q)) return FB[i][1]; return "Para responderte con precisión, lo más conveniente es conversarlo con nuestro equipo: puedes escribirnos por WhatsApp al +54 9 11 3327-8023 o al +54 9 2966 69-2544 o solicitar un diagnóstico."; }
    function ask(q) {
      q = (q || "").trim(); if (!q || busy) return;
      busy = true; sugg.classList.add("is-gone"); add("me", q); inp.value = ""; hist.push({ role: "user", content: q });
      var t = add("bot typing", "Escribiendo…");
      function done(txt) { t.classList.remove("typing"); t.textContent = txt; hist.push({ role: "assistant", content: txt }); log.scrollTop = log.scrollHeight; busy = false; }
      if (!CHAT_URL) { setTimeout(function () { done(fallback(q)); }, 600); return; }
      fetch(CHAT_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: hist.slice(-12) }) })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { done(d.reply || fallback(q)); })
        .catch(function () { done(fallback(q)); });
    }
    add("bot", "Hola, soy Ampli, el agente de inteligencia artificial de Grupo Amplifia. Cuéntame qué desafío enfrenta tu organización y te indico cómo podemos acompañarla.");
    form.addEventListener("submit", function (e) { e.preventDefault(); ask(inp.value); });
    sugg.addEventListener("click", function (e) { if (e.target.tagName === "BUTTON") ask(e.target.textContent); });
    ampliBtn.addEventListener("click", function () { if (!phone) setTimeout(function () { if (ampli.classList.contains("is-open")) inp.focus({ preventScroll: true }); }, 350); });
  })();


  /* invitación a conversar: etiqueta y pulso quedan fijos hasta el primer clic */
  (function () {
    var seen = false; try { seen = sessionStorage.getItem("ampliSeen") === "1"; } catch (e) {}
    if (seen) { ampli.classList.add("seen"); return; }
    var kicked = false;
    ampliHintKick = function () { if (kicked) return; kicked = true; setTimeout(function () { ampli.classList.add("hint-on"); if (phone) setTimeout(function () { ampli.classList.remove("hint-on"); }, 7000); }, 5000); };
    ampliBtn.addEventListener("click", function () { ampli.classList.add("seen"); ampli.classList.remove("hint-on"); try { sessionStorage.setItem("ampliSeen", "1"); } catch (e) {} });
  })();
  /* Líderes Aumentados: el título arranca blanco y se tiñe de verde de izquierda a derecha, una sola vez al llegar */
  (function () {
    var ti = $(".pg-title"); if (!ti) return;
    if (reduce) { ti.style.setProperty("--gp", 1); return; }
    ti.style.setProperty("--gp", 0);
    var o = { v: 0 };
    onceIn(ti, function () {
      gsap.to(o, { v: 1, duration: 1.8, delay: 0.25, ease: "power2.inOut", onUpdate: function () { ti.style.setProperty("--gp", o.v.toFixed(3)); } });
    }, "top 80%");
  })();

  /* Plataforma de capacitación: ventana "en construcción" */
  (function () {
    var btn = $("#pgSoonBtn"), modal = $("#pgModal"); if (!btn || !modal) return;
    function open() { modal.hidden = false; if (lenis) lenis.stop(); var ok = $("#pgModalOk"); if (ok) ok.focus({ preventScroll: true }); }
    function close() { modal.hidden = true; if (lenis) lenis.start(); btn.focus({ preventScroll: true }); }
    btn.addEventListener("click", open);
    $("#pgModalX").addEventListener("click", close); $("#pgModalOk").addEventListener("click", close);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
  })();

  var ampliIdle = null;
  window.addEventListener("resize", function () { clearTimeout(ampliIdle); ampliIdle = setTimeout(function () { if (ampliSide !== null) ampliDock(); }, 300); });

  /* "la primera vez que llega a la pantalla": lo avisa el navegador, sin medir posiciones. Antes cada aviso medía la página al armarse
     (decenas de cálculos de diseño seguidos). El margen de arriba es enorme a propósito: si se pasó de largo, también cuenta como llegado. */
  function onceIn(t, fn, start) {
    var el = typeof t === "string" ? $(t) : t; if (!el) return;
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var corte = 100 - parseFloat((/(\d+)%/.exec(start || "top 70%") || [0, 70])[1]);
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect(); fn();
    }, { rootMargin: "100000px 0px -" + corte + "% 0px" });
    io.observe(el);
  }

  /* ---------- ensayo de pintura ----------
     La primera vez que la placa de video dibuja un brillo, una sombra o un degradado, antes tiene que preparar ese efecto: de 10 a 50 ms cada uno.
     En la primera visita son unos cien y caían todos mientras se bajaba: eran los tirones. Ahora, detrás de la pantalla de carga, se dibuja una copia
     de cada pieza ya encendida en una lámina que queda debajo de la pantalla (no se ve, no ocupa lugar y no pide ninguna imagen) y después se quita.
     En un equipo rápido entra todo en la carga, sin alargarla. En uno lento se le da un tope de tiempo y lo que falta se dibuja de a poco,
     con la portada ya quieta y solo mientras no se empiece a bajar. En las visitas siguientes el navegador ya los tiene guardados y no cuesta nada. */
  function sgDeco(p) {
    var ic = $(".sg-ic", p);
    if (ic) { var wm = ic.cloneNode(true); wm.setAttribute("class", "sg-wm"); p.insertBefore(wm, p.firstChild); p.insertAdjacentHTML("afterbegin", '<i class="sg-halo" aria-hidden="true"></i><i class="sg-tick" aria-hidden="true"></i>'); }
    p.insertAdjacentHTML("beforeend", '<i class="sg-prog" aria-hidden="true"></i>');
  }
  function ringDeco(c) { c.insertAdjacentHTML("beforeend", '<i class="ring" aria-hidden="true"><b></b></i>'); }
  function aLaVista(m) { m.className = "ampli tip-below"; }
  /* con sus propios degradados: los del original no sirven mientras está escondido */
  function propios(m) { m.innerHTML = m.innerHTML.replace(/id="|url\((&quot;)?#/g, "$&en-"); }
  function alta(m) { m.style.minHeight = "100vh"; }
  var clase = function (n) { return function (m) { m.classList.add.apply(m.classList, n.split(" ")); }; };
  /* sección: [pieza, cómo se enciende, cómo se enciende lo que la rodea] */
  var MUESTRAS = {
    hero: [[".shade-hero", function (m) { m.style.opacity = 1; m.style.transform = "scale(1.003)"; }]],
    ampli: [[".ampli-btn", propios, aLaVista], [".ampli-bubble", function (m) { m.className += " is-on"; m.innerHTML = "<b>Ampli</b>"; }, aLaVista]],
    casos: [[".blocks"], [".sl-row", null, function (m) { $(".view", m).classList.add("on"); }]],
    manifiesto: [["#manifText", clase("is-linked")], ["#mfNet", function (m) { $$(".mf-n", m).forEach(clase("on")); }]],
    problema: [[".ambient", null, alta], [".sg.is-open", sgDeco], [".sg:not(.is-open)", sgDeco]],
    "que-hacemos": [[".qs-item.is-on"], [".qs-panel.is-on"]],
    "tu-mapa": [["#dxRadar"]],
    frentes: [[".card", function (m) { ringDeco(m); var r = $(".ring", m); r.style.cssText = "display:block;opacity:1"; r.firstChild.style.transform = "rotate(30deg)"; }]],
    metodo: [[".rm-line", function (m) { $("#rmLine", m).style.transform = "scaleX(.8)"; $(".rm-spark", m).style.opacity = 1; }], [".rm-col", function (m) { m.className += " on hit lit"; m.style.opacity = 1; }]],
    servicios: [[".sva.is-feat"], [".sva:not(.is-feat)"]],
    consultora: [[".who-card", function (m) { $(".who-img-color", m).style.clipPath = "inset(0% 40% 0% 0%)"; }], [".wy"]],
    proyectos: [[".pg-glow"], [".pg-title"], [".pg-soon"], [".press-v"]],
    clientes: [[".tr-mq", function (m) { $$(".tr-card", m).forEach(function (t, i) { if (i > 1) t.parentNode.removeChild(t); }); }]],
    faq: [[".fq-card"]],
    contacto: [[".ct-bg", null, alta], [".cf-actions"]]
  };
  var ensayos = [], cola = [], gasto = 0, TOPE = 120, taller = document.implementation.createHTMLDocument("");   /* las copias se arman en un documento aparte: ahí las imágenes no se piden */
  function ensaya(sec) {
    /* "Trabajos" vive en su propio documento interno (soluciones.js): la muestra va ahí adentro, que es donde están sus estilos */
    var casa = sec.id === "casos" ? ($("#saHost") || {}).shadowRoot : body;
    if (casa) (MUESTRAS[sec.id] || []).forEach(function (q) {
      var e = $(q[0], casa === body ? sec : casa); if (!e) return;
      var m = taller.importNode(e, true), p = e.parentNode, caja = document.createElement("div");
      if (q[1]) q[1](m);
      $$("video, script, iframe", m).forEach(function (v) { v.parentNode.removeChild(v); });
      /* con una palabra por texto alcanza para el efecto y es mucho menos trabajo */
      for (var w = taller.createTreeWalker(m, NodeFilter.SHOW_TEXT); w.nextNode();) w.currentNode.nodeValue = w.currentNode.nodeValue.trim().split(/\s+/)[0];
      $$("img", m).forEach(function (im) { im.removeAttribute("srcset"); im.src = foto ? foto.currentSrc || foto.src : ""; im.removeAttribute("loading"); });
      for (; p && p.nodeName !== "MAIN" && p !== casa; p = p.parentNode) { var cas = p.cloneNode(false); cas.appendChild(m); m = cas; }
      if (q[2]) q[2](m);
      caja.className = "ensayo"; caja.setAttribute("aria-hidden", "true"); caja.inert = true;
      caja.style.cssText = "position:fixed;left:0;top:100vh;width:100vw;min-height:240px;max-height:100vh;overflow:hidden;pointer-events:none;will-change:transform";
      caja.appendChild(m); caja._casa = casa; cola.push(caja);
    });
    while (cola.length && gasto < TOPE) { var t = performance.now(); dibuja(); gasto += performance.now() - t; }
  }
  function dibuja() {
    var caja = cola.shift(); caja._casa.appendChild(caja); void caja.offsetHeight; ensayos.push(caja);
    if (!limpiando) limpiaEnsayos();
  }
  /* lo que no entró en la carga: una lámina por vez, con la portada quieta. Si ya se está bajando, lo que falta se descarta: ensayar ahí traba */
  function sigueEnsayo() {
    if (window.pageYOffset > 4) cola = [];
    if (!cola.length) return;
    if (!scrolling && !document.hidden) dibuja();
    setTimeout(sigueEnsayo, 220);
  }
  /* cada lámina se quita a los pocos cuadros de dibujada: no se juntan en la memoria. Si la placa viene atrasada, los cuadros también se atrasan y la espera se acomoda sola */
  var limpiando = false, alVaciar = null;
  function limpiaEnsayos() {
    limpiando = true;
    var luego = document.hidden ? function (f) { setTimeout(f, 30); } : requestAnimationFrame;
    luego(function () {
      ensayos = ensayos.filter(function (c) { c._n = (c._n || 0) + 1; if (c._n < 5) return true; c.parentNode.removeChild(c); return false; });
      if (ensayos.length) return limpiaEnsayos();
      limpiando = false; if (alVaciar) { var f = alVaciar; alVaciar = null; f(); }
    });
  }

  /* ---------- construcción de las escenas ---------- */
  var heroChars = [], heroBuilt = false;
  /* Todo lo del hero se arma apenas la tipografía está lista, en paralelo a la barra de carga —
     así, cuando la cortina se levanta, las letras ya están separadas y ubicadas: nada que calcular
     en el mismo instante en que hay que animar, que es lo que causaba el salto al aparecer. */
  function buildHero(ya) {
    if (heroBuilt) return; heroBuilt = true;
    var hw = $(".hero-word");
    /* AMPLIFIA entra como un solo bloque (no letra por letra): con el brillo de neón, separar en 8
       letras significa 8 capas con desenfoque pesado para componer — de a una sola, es una sola. */
    /* se esconde recién después del primer cuadro (la cortina tapa todo): así el navegador registra el título desde el comienzo,
       que es como Google mide la velocidad de la portada */
    var esconde = function () { if (ya || !finished) gsap.set(hw, { yPercent: 60, opacity: 0 }); };
    if (!ya && body.classList.contains("is-loading") && !document.hidden) requestAnimationFrame(function () { setTimeout(esconde, 0); }); else { ya = true; esconde(); }
    var heroTrack = $("#hero .track");
    if (!lowTier) gsap.to("#heroMedia", { scale: 1.22, ease: "none", scrollTrigger: { trigger: heroTrack, start: "top top", end: "bottom bottom", scrub: true } });
    /* los videos de la portada ya vienen oscurecidos: la capa oscura no se ve al abrir y vuelve de a poco al bajar, para fundirse con "Nuestra mirada" */
    gsap.fromTo(".shade-hero", { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: heroTrack, start: "top top", end: "bottom bottom", scrub: true } });
    gsap.to("#heroCopy", { yPercent: -16, opacity: 0, ease: "none", scrollTrigger: { trigger: heroTrack, start: "top top", end: "62% top", scrub: true } });
    gsap.to(".hero-scroll", { opacity: 0, ease: "none", scrollTrigger: { trigger: heroTrack, start: "top top", end: "10% top", scrub: true } });
    var hv = $("#hero video");
    feed(heroTrack, [hv]);
    /* el video arranca ya (detrás de la cortina, que todavía tapa todo): el primer arranque de un video
       siempre tiene un pequeño bache al crear el decodificador — mejor pagarlo ahora, escondido, que
       exactamente cuando se levanta la cortina y hay que animar */
    if (hv) vplay(hv);
  }
  /* el resto de la página (frentes, roadmap, preguntas, anillo 3D…) se arma después, ya con la
     cortina en movimiento, para que ese trabajo pesado no le robe cuadros justo al efecto de entrada */
  function build() {
    buildHero();
    if (phone) ampliWalk("hero", null);   /* celular: deja a Ampli ubicado y armado desde ahora (invisible), no en pleno scroll */

    var steps = [], destino = null, corrido = 0, cargando = body.classList.contains("is-loading");
    function alDestino() { if (destino && !finished) window.scrollTo(0, destino.getBoundingClientRect().top + window.pageYOffset + corrido); }
    /* mientras carga, lo que está debajo de la portada no ocupa lugar (ver .is-loading en v2.css): así no se rehace el diseño de toda la página
       con cada tipografía que llega. Recién ahora, con las tipografías listas, cada sección se acomoda una sola vez y en su propio paso. */
    if (cargando) steps.push(function () { ensaya($("#hero")); ensaya(ampli); });
    if (body.classList.contains("is-loading")) $$("main > section:not(.hero)").forEach(function (s) { steps.push(function () { s.classList.add("lista"); if (s.id === "casos" && window.__saArma) window.__saArma(); if (cargando) ensaya(s); void s.offsetHeight; }); });
    var conMuestras = steps.length;
    steps.push(function () {
      vigias();
      /* si se entró con un link a una sección (o se recargó estando más abajo), se va ahí ahora, con todo acomodado y todavía detrás de la pantalla de carga */
      if (lugar) { destino = document.getElementById(lugar[1]); corrido = lugar[2] || 0; }
      else if (location.hash.length > 1) destino = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      alDestino();
    });
    steps.push(function () {
    /* 02 · manifiesto: se enciende solo al llegar */
    var mw = words($("#manifText"));
    var mfNet = $("#mfNet"), mfNodes = $$(".mf-n", mfNet), mfText = $("#manifText"), mfLabel = $(".mf-label");
    /* la entrada del manifiesto corre con transiciones CSS (opacity/transform en la GPU, un solo cambio de clase),
       en lugar de decenas de animaciones de JS y variables que se reescriben en cada cuadro: era el mayor tirón al llegar a "Nuestra mirada".
       Mismos tiempos y mismo aspecto en celular y en computadora. */
    if (!reduce) {
      var mfSec = $("#manifiesto"), tot = 0.035 * mw.length + 0.45, t0 = 0.12, tn = t0 + tot * 0.4, tc = tn + 0.55;
      mw.forEach(function (w, i) { w.style.setProperty("--i", i); });
      mfSec.style.setProperty("--t0", t0.toFixed(2) + "s"); mfSec.style.setProperty("--tn", tn.toFixed(2) + "s"); mfSec.style.setProperty("--tc", tc.toFixed(2) + "s");
      mfSec.classList.add("mf-pre");
      onceIn("#manifiesto", function () {
        mfSec.classList.add("mf-go");
        mfNodes.forEach(function (n, i) { setTimeout(function () { n.classList.add("on"); }, (tc + i * 0.45) * 1000); });
        setTimeout(function () { mfText.classList.add("is-linked"); }, (tc + 0.9) * 1000);
      }, "top 55%");
    } else {
    /* estado inicial: el rótulo, los nodos y la línea esperan; aparecen en secuencia al llegar a la pantalla */
    if (!reduce) {
      gsap.set(mfLabel, { opacity: 0, y: 12 }); mfLabel.style.setProperty("--lw", 0);
      gsap.set(mfNodes, { opacity: 0, y: 30, scale: 0.86 }); mfNet.style.setProperty("--bo", 0);
    }
    onceIn("#manifiesto", function () {
      var tot = 0.035 * mw.length + 0.45, t0 = reduce ? 0 : 0.12, tn = t0 + tot * 0.4, tc = tn + 0.55;
      if (!reduce) {
        var lw = { v: 0 };
        gsap.to(mfLabel, { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" });
        gsap.to(lw, { v: 1, duration: 0.7, ease: "power3.inOut", onUpdate: function () { mfLabel.style.setProperty("--lw", lw.v.toFixed(3)); } });
        var bo = { v: 0 };
        gsap.to(mfNodes, { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.1, ease: "power3.out", delay: tn });
        gsap.to(bo, { v: 1, duration: 0.7, ease: "power2.out", delay: tn + 0.1, onUpdate: function () { mfNet.style.setProperty("--bo", bo.v.toFixed(3)); } });
      }
      gsap.to(mw, { opacity: 1, stagger: 0.035, duration: 0.45, ease: "power2.out", delay: t0 });
      var pr = { p: 0 };
      gsap.to(pr, { p: 1, duration: reduce ? 0.01 : 0.9, delay: reduce ? 0 : tc, ease: "power2.inOut",
        onUpdate: function () { mfNet.style.setProperty("--p", pr.p.toFixed(3)); mfNodes.forEach(function (n, i) { n.classList.toggle("on", pr.p >= i * 0.5 - 0.001 && (i === 0 || pr.p > 0.02)); }); },
        onComplete: function () { mfText.classList.add("is-linked"); } });
    }, "top 55%");
    }

    });
    steps.push(function () {
    /* 03 · el problema: cinco paneles verticales; uno se abre solo, en celular se abre con un toque */
    var sgs = $$("#sgRow .sg"), sgCur = 0, sgStarted = false, sgOn = false, sgHeld = false, sgTimer = null;
    var sgStack = window.matchMedia("(max-width: 860px)");
    /* mientras se scrollea, los paneles que pasan debajo del mouse quieto no se abren (evita rehacer el diseño de la fila en pleno desplazamiento) */
    /* …pero apenas el scroll se detiene (el desplazamiento suave sigue un rato después de soltar la rueda), se abre el panel que quedó
       debajo del mouse, aunque el mouse no se haya movido: antes ese panel se "perdía" y había que salir y volver a entrar */
    var sgScrollAt = 0, sgEndT = null;
    function sgHoverCheck() {
      if (sgStack.matches) return;
      for (var k = 0; k < sgs.length; k++) if (sgs[k].matches(":hover")) { if (k !== sgCur || !sgs[k].classList.contains("is-open")) sgPick(k); return; }
    }
    function sgMark() { sgScrollAt = Date.now(); clearTimeout(sgEndT); sgEndT = setTimeout(sgHoverCheck, 180); }
    window.addEventListener("wheel", sgMark, { passive: true }); window.addEventListener("scroll", sgMark, { passive: true });
    function sgShow(i) { if (i === sgCur && sgs[i].classList.contains("is-open")) return; sgCur = i; sgs.forEach(function (p, k) { p.classList.toggle("is-open", k === i); p.setAttribute("aria-expanded", k === i ? "true" : "false"); }); }
    function sgProg(i, on) { sgs.forEach(function (p, k) { var pg = $(".sg-prog", p); if (!pg) return; pg.classList.remove("run"); if (on && k === i) { void pg.offsetWidth; pg.classList.add("run"); } }); }
    function sgSchedule() { clearTimeout(sgTimer); if (true) { sgProg(-1, false); return; } if (sgStarted && sgOn && !sgHeld) { sgTimer = setTimeout(function () { sgShow((sgCur + 1) % sgs.length); sgSchedule(); }, 3600); sgProg(sgCur, true); } else sgProg(-1, false); }
    function sgPick(i) { if (!sgStarted) return; sgHeld = true; clearTimeout(sgTimer); sgShow(i); }
    function sgRelease() { sgHeld = false; clearTimeout(sgTimer); sgTimer = setTimeout(sgSchedule, 2400); }
    sgs.forEach(function (p, i) {
      p.addEventListener("mouseenter", function () { if (!sgStack.matches && Date.now() - sgScrollAt > 160) sgPick(i); });
      /* si entró durante el scroll, el primer movimiento del mouse ya lo abre */
      p.addEventListener("mousemove", function () { if (i !== sgCur && !sgStack.matches && Date.now() - sgScrollAt > 160) sgPick(i); });
      p.addEventListener("focus", function () { sgPick(i); });
      p.addEventListener("click", function () { sgPick(i); });
      p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sgPick(i); } });
    });
    sgs.forEach(function (p) {
      sgDeco(p);
    });
    var sgRow = $("#sgRow");
    sgRow.addEventListener("mouseleave", sgRelease);
    sgRow.addEventListener("focusout", function (e) { if (!sgRow.contains(e.relatedTarget)) sgRelease(); });
    sgStarted = true;
    /* si el mouse ya estaba sobre un panel cuando esta parte terminó de armarse (primera visita, scroll rápido), se abre ese */
    sgHoverCheck();
    ScrollTrigger.create({ trigger: "#problema", start: "top 85%", end: "bottom 15%", onToggle: function (s) { sgOn = s.isActive; sgSchedule(); } });
    /* los cinco títulos verticales comparten el mismo tamaño: el mayor que deja entrar el más largo en una sola línea */
    var sgCv = document.createElement("canvas").getContext("2d");
    function sgFit() {
      var vts = $$(".sg-vt", sgRow);
      if (sgStack.matches) { vts.forEach(function (v) { v.style.fontSize = ""; }); sgRow.style.removeProperty("--rh"); return; }
      sgRow.style.setProperty("--rh", sgRow.clientHeight + "px");   /* el alto real de la fila: de él dependen el símbolo, el título y el texto de cada tarjeta */
      var rowR = sgRow.getBoundingClientRect(), gap = parseFloat(getComputedStyle(sgRow).columnGap) || 10, k = escala();
      var collW = (rowR.width - gap * (sgs.length - 1)) / (sgs.length - 1 + 4.4), cap = collW * 0.5, wm = $(".sg-wm", sgRow), tk = $(".sg-tick", sgRow), wmW = wm ? wm.getBoundingClientRect().width : 76 * k;
      var cs = getComputedStyle(vts[0]);
      sgCv.font = "500 100px " + cs.fontFamily;
      var largo = Math.max.apply(null, vts.map(function (v) { return sgCv.measureText(v.textContent).width; })) || 1;
      var size = Math.min(cap, 100 * (rowR.height - wmW - 128 * k) / largo * 0.97);
      /* pantallas bajas: se usa todo el lugar que queda debajo del símbolo y su filete, así el título nunca los pisa */
      if (size < 17 * k && wm && tk) size = Math.min(17 * k, 100 * (rowR.bottom - parseFloat(cs.bottom) - 14 * k - (tk.offsetHeight ? tk : wm).getBoundingClientRect().bottom) / largo * 0.98);
      size = Math.max(12, size).toFixed(1) + "px";
      vts.forEach(function (v) { v.style.fontSize = size; });
    }
    sgFit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sgFit);
    window.addEventListener("resize", function () { sgFit(); });

    });
    steps.push(function () {
    /* 04 · qué hacemos: un solo bloque que se abre desde el centro; los tres módulos aparecen integrados */
    var capsCols = $("#capsCols"), capsIntro = $("#capsIntro");
    if (!reduce) { gsap.set([capsIntro, capsCols], { opacity: 0, y: 24 }); }
    var qsItems = $$(".qs-item", capsCols), qsPanels = $$(".qs-panel", capsCols);
    function qsSet(i) { qsItems.forEach(function (it, k) { it.classList.toggle("is-on", k === i); it.setAttribute("aria-pressed", k === i ? "true" : "false"); }); qsPanels.forEach(function (p, k) { p.classList.toggle("is-on", k === i); }); }
    qsItems.forEach(function (it, i) {
      it.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") qsSet(i); });
      it.addEventListener("click", function () { qsSet(i); });
      it.addEventListener("focus", function () { qsSet(i); });
      it.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); qsSet(i); } });
    });
    onceIn(capsCols, function () { gsap.to([capsIntro, capsCols], { opacity: 1, y: 0, duration: 0.7, stagger: 0.12, ease: "power3.out" }); }, "top 80%");

    });
    steps.push(function () {
    /* 05 · frentes: recorrido horizontal */
    var hz = $("#frentes"), hzTrack = $("#hzTrack");
    /* en celular: carrusel nativo para deslizar con el dedo (lo mueve el propio teléfono, sin trabajo por cuadro).
       El recorrido horizontal atado al scroll vertical era lo que se trababa en los celulares. */
    if (phone) {
      hz.classList.add("hz-swipe");
      var intro = $(".hz-intro", hzTrack); if (intro) hzTrack.parentNode.insertBefore(intro, hzTrack);
      var bar = $("#hzBar"), bq = false;
      var swCards = $$(".card", hzTrack), dots = document.createElement("div"), nextB = document.createElement("button");
      dots.className = "hz-dots"; dots.setAttribute("aria-hidden", "true");
      dots.innerHTML = swCards.map(function () { return "<i></i>"; }).join("");
      nextB.className = "hz-next"; nextB.type = "button"; nextB.setAttribute("aria-label", "Ver el siguiente frente"); nextB.innerHTML = "<span>&rarr;</span>";
      bar.parentNode.parentNode.insertBefore(dots, bar.parentNode);
      hzTrack.parentNode.insertBefore(nextB, hzTrack.nextSibling);
      var dotEls = $$("i", dots), step = function () { return swCards[1] ? swCards[1].offsetLeft - swCards[0].offsetLeft : hzTrack.clientWidth; };
      function sync() {
        var m = hzTrack.scrollWidth - hzTrack.clientWidth, p = m > 0 ? hzTrack.scrollLeft / m : 0;
        bar.style.transform = "scaleX(" + p.toFixed(3) + ")";
        var k = Math.round(hzTrack.scrollLeft / step()); dotEls.forEach(function (d, i) { d.classList.toggle("on", i === k); });
        nextB.classList.toggle("is-end", p > 0.97);
        if (hzTrack.scrollLeft > 20) hz.classList.add("hz-swiped");
      }
      hzTrack.addEventListener("scroll", function () { if (bq) return; bq = true; requestAnimationFrame(function () { bq = false; sync(); }); }, { passive: true });
      nextB.addEventListener("click", function () { hzTrack.scrollBy({ left: step(), behavior: "smooth" }); });
      sync();
      /* borde con luz (igual que en computadora): cuando un frente queda a la vista, un barrido de luz le da la vuelta al borde.
         Liviano: usa la API de animaciones (transform/opacity en la GPU, sin JS por cuadro) y la capa del barrido
         solo existe mientras dura (display:none el resto del tiempo) */
      if (!reduce && "IntersectionObserver" in window && Element.prototype.animate) {
        var swRatio = new Map(), swLast = new Map(), swVis = false, swTimer = new Map();
        swCards.forEach(ringDeco);
        var swSweep = function (c) {
          if (swLast.has(c) || document.hidden) return; swLast.set(c, 1);   /* una sola vez por tarjeta: no se repite al volver */
          var ring = c.querySelector(".ring"), b = ring && ring.firstElementChild; if (!b) return;
          ring.style.display = "block";
          var a = ring.animate([{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: 1800, easing: "ease-out" });
          b.animate([{ transform: "rotate(-140deg)" }, { transform: "rotate(220deg)" }], { duration: 1600, easing: "cubic-bezier(0.45, 0, 0.25, 1)" });
          a.onfinish = a.oncancel = function () { ring.style.display = ""; };
        };
        var cardIO = new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            var c = e.target; swRatio.set(c, e.intersectionRatio);
            clearTimeout(swTimer.get(c));
            /* espera a que el deslizamiento se asiente (no anima en pleno gesto) y confirma que sigue a la vista */
            if (swVis && e.intersectionRatio >= 0.6 && !swLast.has(c)) swTimer.set(c, setTimeout(function () { if ((swRatio.get(c) || 0) >= 0.6) swSweep(c); }, 320));
          });
        }, { root: hzTrack, threshold: [0, 0.6] });
        swCards.forEach(function (c) { cardIO.observe(c); });
        new IntersectionObserver(function (es) {
          swVis = es[0].isIntersecting;
          if (swVis) swCards.forEach(function (c, i) { if ((swRatio.get(c) || 0) >= 0.6) setTimeout(function () { swSweep(c); }, 250 + i * 220); });
        }, { threshold: 0.5 }).observe(hzTrack);
      }
      /* al llegar, las tarjetas "asoman" un poco hacia la izquierda y vuelven: así se entiende que se puede deslizar */
      if (!reduce && "IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) {
          if (!es[0].isIntersecting) return; io.disconnect();
          setTimeout(function () {
            if (hz.classList.contains("hz-swiped")) return;
            hzTrack.animate([{ transform: "translateX(0)" }, { transform: "translateX(-64px)" }, { transform: "translateX(0)" }], { duration: 1100, easing: "cubic-bezier(0.45, 0, 0.25, 1)", delay: 0, iterations: 2 });
          }, 500);
        }, { threshold: 0.5 });
        io.observe(hzTrack);
      }
      return;
    }
    function hzDist() { return Math.max(0, hzTrack.offsetWidth - window.innerWidth); }
    function hzLen() { return hzDist() * 0.85; }
    function setH() { hz.style.height = (hzLen() + window.innerHeight) + "px"; }
    setH();
    ScrollTrigger.addEventListener("refreshInit", setH);
    var hzTw = gsap.to(hzTrack, { x: function () { return -hzDist(); }, ease: "none",
      scrollTrigger: { trigger: hz, start: "top top", end: function () { return "+=" + hzLen(); }, scrub: 0.8, invalidateOnRefresh: true,
        onUpdate: function (s) { gsap.set("#hzBar", { scaleX: s.progress }); } } });

    /* cada frente: borde verde fino y, al entrar en pantalla, un barrido de luz que le da la vuelta al borde */
    var hzCards = $$("#frentes .card");
    hzCards.forEach(ringDeco);
    function hzSweep(c) {
      var ring = $(".ring", c), b = $(".ring b", c); if (!ring || reduce) return;
      gsap.killTweensOf([ring, b]);
      ring.style.display = "block";   /* el resto del tiempo no existe: eran 12 láminas grandes ocupando memoria sin verse */
      gsap.set(b, { rotation: -140 });
      gsap.timeline({ onComplete: function () { ring.style.display = ""; } }).to(ring, { opacity: 1, duration: 0.25 }, 0).to(b, { rotation: 220, duration: 1.6, ease: "power2.inOut" }, 0).to(ring, { opacity: 0, duration: 0.8, ease: "power1.in" }, 1.0);
    }
    if (!phone) hzCards.forEach(function (c) {
      ScrollTrigger.create({ trigger: c, containerAnimation: hzTw, start: "left 82%", onEnter: function () { hzSweep(c); }, onEnterBack: function () { hzSweep(c); } });
    });
    ScrollTrigger.create({ trigger: hz, start: "top 55%", once: true, onEnter: function () { hzCards.forEach(function (c, i) { if (c.getBoundingClientRect().left < window.innerWidth * 0.86) setTimeout(function () { hzSweep(c); }, 250 + i * 260); }); } });

    });
    steps.push(function () {
    /* 06 · roadmap: la línea se llena y cada etapa aparece cuando la línea la alcanza */
    var cols = $$("#metodo .rm-col");
    var rw = cols.map(function (c) { return words($(".cap-title", c)); });
    gsap.set(cols, { opacity: 0, y: 50 });
    rw.forEach(function (w) { gsap.set(w, { yPercent: 40, opacity: 0 }); });
    /* CELULAR: la sección es más alta que la pantalla, así que la luz no puede recorrerla sola. Va por una línea vertical fina
       y avanza con el dedo: al bajar se enciende el 01, después el 02, 03 y 04; al subir se apagan. Liviano: la posición se calcula
       una sola vez (y al reacomodar), y en cada scroll solo se escriben dos transform y, si cambia la etapa, unas clases. */
    var rmMobile = window.matchMedia("(max-width: 860px)").matches;
    if (rmMobile) {
      var rmSec = $("#metodo"), rmWrap = $("#metodo .rm-wrap"), rmFill = $("#rmLine"), rmSpark = $(".rm-spark");
      rmSec.classList.add("rm-v");
      cols.forEach(function (col, i) {
        onceIn(col, function () {
          col.classList.add("on");
          gsap.to(col, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" });
          gsap.to(rw[i], { yPercent: 0, opacity: 1, duration: 0.7, ease: "power4.out", delay: 0.08 });
        }, "top 90%");
      });
      var rmH = 0, rmY = [], rmN = -1, rmOn = false;
      var rmMeasure = function () {
        rmH = rmWrap.offsetHeight;
        rmY = cols.map(function (c) { return c.offsetTop + (parseFloat(getComputedStyle(c, "::before").top) || 0) + 6; });
      };
      var rmApply = function (p) {
        var y = p * rmH;
        rmSpark.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)";
        rmFill.style.transform = "scaleY(" + p.toFixed(4) + ")";
        var on = p > 0.002 && p < 0.998; if (on !== rmOn) { rmOn = on; rmSpark.classList.toggle("is-on", on); }
        var n = 0; for (var i = 0; i < rmY.length; i++) if (y >= rmY[i]) n++;
        if (n === rmN) return;
        var up = n > rmN; rmN = n;
        cols.forEach(function (c, i) { c.classList.toggle("lit", i < n); });
        if (up && n > 0) { var cc = cols[n - 1]; cc.classList.add("hit"); setTimeout(function () { cc.classList.remove("hit"); }, 520); }
      };
      rmMeasure();
      ScrollTrigger.create({ trigger: rmWrap, start: "top 62%", end: "bottom 62%",
        onUpdate: function (s) { rmApply(s.progress); },
        onRefresh: function (s) { rmMeasure(); rmApply(s.progress); } });
    }
    if (!rmMobile) onceIn("#metodo .rm-wrap", function () {
      var tl = gsap.timeline();
      tl.to("#rmLine", { scaleX: 1, duration: 2.6, ease: "power1.inOut" }, 0);
      tl.from(".rm-band", { opacity: 0, duration: 0.9, stagger: 0.2, ease: "power2.out" }, 0.3);
      cols.forEach(function (col, i) {
        var t = 0.15 + i * 0.6;
        tl.call(function () { col.classList.add("on"); }, null, t)
          .to(col, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, t)
          .to(rw[i], { yPercent: 0, opacity: 1, duration: 0.8, ease: "power4.out" }, t + 0.1);
      });
      tl.from(".rm-foot", { opacity: 0, y: 16, duration: 0.8 }, 2.4);
      /* la luz viaja con la línea, enciende cada nodo al pasar y después va y viene sin parar (energía por un cable) */
      var spark = $(".rm-spark"), active = null, rmOn = true, lineW = 0, colX = [], luz = { p: 0 };
      gsap.set(spark, { opacity: 1 });
      /* posiciones medidas una sola vez (y al cambiar el tamaño): leerlas en cada cuadro obligaba a recalcular toda la página */
      function measure() {
        var line = spark.parentNode.getBoundingClientRect(); lineW = line.width;
        colX = cols.map(function (col) { var cs = getComputedStyle(col, "::before"); return col.getBoundingClientRect().left + (parseFloat(cs.left) || 0) + (parseFloat(cs.marginLeft) || 0) + 7.5 - line.left; });
      }
      measure(); window.addEventListener("resize", function () { measure(); spark.style.transform = "translate3d(" + (luz.p * lineW).toFixed(2) + "px,0,0)"; });
      function hits() {
        var sx = luz.p * lineW + 10;
        spark.style.transform = "translate3d(" + (luz.p * lineW).toFixed(2) + "px,0,0)";
        cols.forEach(function (col, i) {
          if (Math.abs(sx - colX[i]) < 16 && !col._hit) {
            col._hit = true; col.classList.add("hit", "lit");
            setTimeout(function () { col.classList.remove("hit"); col._hit = false; }, 520);
          }
        });
      }
      function sync() { if (active) { if (rmOn) active.resume(); else active.pause(); } }
      active = gsap.to(luz, { p: 1, duration: 2.6, ease: "power1.inOut", onUpdate: hits, onComplete: function () {
        cols.forEach(function (c) { c.classList.remove("lit"); });
        active = gsap.fromTo(luz, { p: 0 }, { p: 1, duration: 3.2, ease: "none", repeat: -1, repeatDelay: 0.5, onUpdate: hits, onRepeat: function () { cols.forEach(function (c) { c.classList.remove("lit"); }); } }); sync();
      } });
      var rmSt = ScrollTrigger.create({ trigger: "#metodo", start: "top bottom", end: "bottom top", onToggle: function (s) { rmOn = s.isActive; sync(); } });
      rmOn = rmSt.isActive; sync();
    }, "top 75%");

    });
    steps.push(function () {
    /* 07 · nosotros: dos contenedores negros con "+" (mismo mecanismo que la página anterior) */
    (function who() {
      var PEOPLE = [
        { tag: "Procesos", name: "Andriy Trofymenko", role: "Ingeniero industrial · Procesos, proyectos e inteligencia artificial",
          intro: "Especialista en optimización de procesos y gestión de proyectos, con formación en Industria 4.0 y más de cuatro años integrando inteligencia artificial en las organizaciones. Ordena operaciones y convierte los datos en decisiones que se sostienen.",
          labelA: "Áreas de especialización", listA: ["Optimización y estandarización de procesos", "Lean, Kaizen y mejora continua", "Gestión de proyectos y control de gestión", "Layout y diseño de plantas", "Inteligencia artificial y automatización aplicadas", "Tableros e indicadores", "Simulación de procesos"],
          labelB: "Formación y credenciales", textB: "Ingeniero industrial · Universidad de Buenos Aires (UBA)\nDiploma universitario en Industria 4.0 y sus tecnologías habilitadoras, con la inteligencia artificial como uno de sus pilares · INCALIN (UNSAM–INTI)\nFormación en Kaizen, gestión por procesos y metodologías ágiles · INTI" },
        { tag: "Personas", name: "Christian Pollavini", role: "Consultor organizacional · Coach ejecutivo de líderes y equipos",
          intro: "Especialista en liderazgo, equipos y performance comercial. Acompaña a organizaciones en el desarrollo de capacidades que fortalecen la toma de decisiones, la comunicación y la ejecución, conectando el desempeño de las personas con los resultados del negocio.",
          labelA: "Áreas de especialización", listA: ["Liderazgo adaptativo y toma de decisiones", "Coaching ejecutivo y de equipos", "PNL, patrones mentales y lingüísticos", "Comunicación, acuerdos y feedback", "Cultura y cohesión organizacional", "Performance comercial, venta consultiva y neuroventas", "Customer centricity y experiencia del cliente"],
          labelB: "Formación y credenciales", textB: "Consultor organizacional certificado\nMaster Coach en Programación Neurolingüística\nCoach ejecutivo y de equipos" }
      ];
      var sec = $("#consultora"), whoCards = $$(".who-card", sec), hots = $$(".who-hot", sec), detail = $("#whoDetail"), xBtn = $("#whoX");
      gsap.set(whoCards, { opacity: 0, y: 50 });
      gsap.set(hots, { opacity: 0, scale: 0.6 });
      onceIn("#whoStage", function () {
        gsap.timeline().to(whoCards, { opacity: 1, y: 0, duration: 1.1, stagger: 0.2, ease: "power3.out" }, 0)
          .to(hots, { opacity: 1, scale: 1, duration: 0.7, stagger: 0.18, ease: "back.out(2.2)" }, 0.9);
      }, "top 75%");

      if (window.matchMedia("(any-hover: hover) and (min-width: 861px)").matches) {
        var CLOSED = { left: "inset(0% 100% 0% 0%)", right: "inset(0% 0% 0% 100%)", top: "inset(0% 0% 100% 0%)", bottom: "inset(100% 0% 0% 0%)" }, OPEN = "inset(0% 0% 0% 0%)";
        var edgeOf = function (e, el) {
          var r = el.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
          return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "top" : "bottom");
        };
        whoCards.forEach(function (card) {
          var color = $(".who-img-color", card);
          card.addEventListener("mouseenter", function (e) { gsap.fromTo(color, { clipPath: CLOSED[edgeOf(e, card)] }, { clipPath: OPEN, duration: 0.8, ease: "power3.out", overwrite: true }); });
          card.addEventListener("mouseleave", function (e) {
            var edge = edgeOf(e, card), toward = { left: CLOSED.right, right: CLOSED.left, top: CLOSED.bottom, bottom: CLOSED.top }[edge];
            gsap.to(color, { clipPath: toward, duration: 0.7, ease: "power3.inOut", overwrite: true });
          });
        });
      }
      function open(i) {
        var d = PEOPLE[i], src = $(".who-img-color", whoCards[i]).getAttribute("src");
        $("#wdImg").src = src; $("#wdImg").alt = d.name;
        $("#wdTag").textContent = d.tag; $("#wdName").textContent = d.name; $("#wdRole").textContent = d.role; $("#wdIntro").textContent = d.intro;
        $("#wdLabelA").textContent = d.labelA;
        var ul = $("#wdListA"); ul.innerHTML = "";
        d.listA.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
        $("#wdBlockB").hidden = !d.textB; $("#wdLabelB").textContent = d.labelB; $("#wdTextB").textContent = d.textB;
        detail.hidden = false; root.classList.add("has-panel");
        var bodyEls = $$(".wd-tag, h3, .wd-role, .wd-intro, .wd-block:not([hidden])", detail);
        gsap.fromTo(detail, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", overwrite: true });
        gsap.fromTo($(".wd-photo img", detail), { scale: 1.12 }, { scale: 1, duration: 1.4, ease: "power2.out", overwrite: true });
        gsap.fromTo(bodyEls, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.07, delay: 0.15, ease: "power3.out", overwrite: true });
        if (lenis && phone) lenis.stop();
        xBtn.focus({ preventScroll: true });
      }
      function shut() {
        root.classList.remove("has-panel");
        if (detail.hidden) return;
        gsap.to(detail, { opacity: 0, y: 16, duration: 0.3, ease: "power2.in", overwrite: true, onComplete: function () { detail.hidden = true; } });
        if (lenis) lenis.start();
      }
      hots.forEach(function (h) { h.addEventListener("click", function () { open(+h.getAttribute("data-who")); }); });
      xBtn.addEventListener("click", shut);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") shut(); });
      ScrollTrigger.create({ trigger: sec, start: "top 85%", end: "bottom 15%", onToggle: function (s) { if (!s.isActive) shut(); } });
    })();
    $$(".split").forEach(function (el) {
      words(el).forEach(function (w, i) { w.style.setProperty("--i", i); });
      el.classList.add("is-split", "por-entrar");
      onceIn(el, function () { el.classList.remove("por-entrar"); el.classList.add("entra"); }, "top 88%");
    });

    });
    steps.push(function () {
    ring3d();
    feed($("#clientes"), [$("#clientes video")]);

    /* 11 · contacto: se destapa con paralaje */
    gsap.fromTo("#ctInner", { yPercent: -14 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: "#contacto", start: "top bottom", end: "top top", scrub: true } });
    gsap.fromTo("#contacto .ct-bg", { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { trigger: "#contacto", start: "top bottom", end: "bottom bottom", scrub: true } });
    /* el título se disuelve recién cuando empieza a meterse debajo de la barra: al llegar al pie no queda cortado detrás del menú */
    var hb = $("#contacto h2");
    if (!phone && hb) gsap.to(hb, { opacity: 0, ease: "none", scrollTrigger: { trigger: "#contacto", scrub: true, invalidateOnRefresh: true,
      start: function () { return "top+=" + Math.round(hb.offsetTop + hb.offsetHeight * 0.15 - 84 * escala()) + " top"; },
      end: function () { return "top+=" + Math.round(hb.offsetTop + hb.offsetHeight * 0.8 - 130 * escala()) + " top"; } } });
    feed($("#contacto"), [$("#contacto video")]);
    });
    /* cada sección se arma en su propio paso, cuando el navegador está libre: antes era un solo bloque de ~60 ms
       (240 ms en equipos lentos) que frenaba el video del inicio */
    /* si la persona ya está scrolleando (en celular es lo primero que hace), el paso espera a que haga una pausa:
       armar una sección en pleno gesto son 50-120 ms de tirón. Espera como mucho ~1,4 s por paso. */
    var scrollingNow = false, scrollEndT = null;
    window.addEventListener("scroll", function () { scrollingNow = true; clearTimeout(scrollEndT); scrollEndT = setTimeout(function () { scrollingNow = false; }, 160); }, { passive: true });
    function whenCalm(fn) {
      if (!finished || !scrollingNow) return fn();
      var tries = 0;
      (function wait() { if (!scrollingNow || ++tries > 12) fn(); else setTimeout(wait, 120); })();
    }
    /* cintas y flechas que se mueven solas: en pausa mientras su sección no está cerca de la pantalla */
    steps.push(function () {
      if (!("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target._cintas.forEach(function (t) { t.style.animationPlayState = e.isIntersecting ? "" : "paused"; }); }); }, { rootMargin: "25% 0px 25% 0px" });
      $$(".tr-track, .fq-track, .hz-next span").forEach(function (t) { var s = t.closest("section"); if (!s) return; if (!s._cintas) { s._cintas = []; io.observe(s); } s._cintas.push(t); });
    });
    (function run(i) {
      /* el armado busca las piezas por su clase: sigue recién cuando ya no quedan copias en la página */
      if (i === conMuestras && ensayos.length) { alVaciar = function () { run(i); }; return; }
      if (i >= steps.length) { whenCalm(function () {
        ScrollTrigger.refresh();
        alDestino();   /* los últimos pasos pudieron mover algo el alto de lo de arriba */
        if (lugar) try { history.scrollRestoration = "auto"; } catch (e) {}
        armada();
      }); return; }
      whenCalm(function () {
        try { steps[i](); } catch (e) { if (window.console) console.error(e); }
        avance = 20 + 80 * (i + 1) / steps.length;
        var next = function () { run(i + 1); };
        /* detrás de la pantalla de carga: paso por paso, para que el logo se siga moviendo entre uno y otro */
        if (!finished) setTimeout(next, 0);
        else if (window.requestIdleCallback) requestIdleCallback(next, { timeout: 400 }); else setTimeout(next, 30);
      });
    })(0);
  }


  /* ---------- empresas: anillo 3D (mismo mecanismo que el original) ---------- */
  function ring3d() {
    var sec = $("#clientes"), stage = $("#c3dStage"), ring = $("#c3dRing"), hint = $("#c3dHint");
    if (!sec || !stage || !ring) return;
    var cards = $$(".c3d-card", ring), N = cards.length;
    if (!N) return;
    var MARK = '<svg viewBox="0 0 140 165" aria-hidden="true"><polygon class="cb-bar" points="15,100 35,100 39,57 19,57"/><polygon class="cb-bar" points="46,116 66,116 70,42 50,42"/><polygon class="cb-bar" points="75,125 95,125 99,35 79,35"/><polygon class="cb-bar" points="108,159 128,159 132,8 112,8"/><polygon class="cb-stripe" points="15,102 15,72 105,48 105,78"/></svg>';
    var backs = cards.map(function (c) {
      var b = document.createElement("div"); b.className = "c3d-back"; b.setAttribute("aria-hidden", "true"); b.innerHTML = MARK; ring.appendChild(b); return b;
    });
    var STEP = 360 / N, R = 400, rot = 0, vel = 0, CRUISE = reduce ? 8 : 14;
    var dragging = false, tweening = false, running = false, moved = 0, lastX = 0, lastT = 0, dragVel = 0;
    function layout() {
      var w = cards[0].offsetWidth || 260;
      R = (w / 2) / Math.tan(Math.PI / N) * 1.16;
      cards.forEach(function (c, i) {
        c.style.transform = "rotateY(" + (i * STEP) + "deg) translateZ(" + R.toFixed(1) + "px)";
        backs[i].style.transform = "rotateY(" + (i * STEP) + "deg) translateZ(" + (R - 1).toFixed(1) + "px) rotateY(180deg)";
      });
      buildAnim();
      apply(true);
    }
    /* El giro de crucero lo hace una animación del navegador (corre en la tarjeta gráfica, sin trabajo por cuadro en el código).
       El código solo toma el control mientras se arrastra, durante la inercia o al centrar una tarjeta. */
    var DUR = 360 / CRUISE * 1000, anim = null, cruising = false;
    function tf(deg) { return "rotateX(-9deg) translateZ(" + (-R).toFixed(1) + "px) rotateY(" + deg + "deg)"; }
    function buildAnim() {
      var ct = anim ? anim.currentTime : 0, wasOn = cruising;
      if (anim) anim.cancel();
      anim = ring.animate([{ transform: tf(0) }, { transform: tf(360) }], { duration: DUR, iterations: Infinity, easing: "linear" });
      anim.pause(); anim.currentTime = ct || 0;
      if (wasOn && running) anim.play();
    }
    function rotNow() { return cruising && anim ? (anim.currentTime / DUR) * 360 : rot; }
    function toCruise() {
      if (!anim) return;
      rot = ((rot % 360) + 360) % 360; anim.currentTime = rot / 360 * DUR; cruising = true; vel = CRUISE;
      if (running) anim.play();
    }
    function toManual() { if (!anim) return; if (cruising) { rot = rotNow(); cruising = false; } anim.pause(); }
    var last = 9999;
    function dim(r) {
      for (var i = 0; i < N; i++) {
        var a = ((i * STEP + r) % 360 + 540) % 360 - 180, c = Math.cos(a * Math.PI / 180);
        var o = (0.36 + 0.64 * Math.pow((c + 1) / 2, 1.15)).toFixed(3);
        cards[i].style.opacity = o; backs[i].style.opacity = o;
        cards[i].classList.toggle("is-front", c > 0.985);
      }
    }
    function apply(force) {
      if (anim && !cruising) anim.currentTime = ((((rot % 360) + 360) % 360) / 360) * DUR;
      if (!force && Math.abs(rot - last) < 1) return;
      last = rot; dim(rot);
    }
    var acc = 0, dimT = 0;
    gsap.ticker.add(function (time, deltaMs) {
      if (!running || tweening) return;
      if (cruising) {
        /* en crucero solo se actualiza el brillo de las tarjetas unas 8 veces por segundo */
        dimT += deltaMs || 16; if (dimT < 120) return; dimT = 0; dim(rotNow()); return;
      }
      if (dragging) { apply(true); return; }
      acc += deltaMs || 16;
      var dt = Math.min(0.1, acc / 1000); acc = 0;
      vel += (CRUISE - vel) * (1 - Math.exp(-dt * 1.7)); rot += vel * dt;
      apply();
      if (Math.abs(vel - CRUISE) < 0.6) toCruise();
    });
    stage.addEventListener("pointerdown", function (e) {
      if (tweening) return;
      toManual();
      dragging = true; moved = 0; lastX = e.clientX; lastT = performance.now(); dragVel = 0;
      stage.classList.add("is-dragging");
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      if (hint) hint.classList.add("is-hidden");
    });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var now = performance.now(), dx = e.clientX - lastX, dtm = Math.max(1, now - lastT);
      moved += Math.abs(dx); rot += dx * 0.28;
      dragVel = dragVel * 0.6 + (dx * 0.28 / dtm * 1000) * 0.4;
      lastX = e.clientX; lastT = now;
    });
    function release() { if (!dragging) return; dragging = false; stage.classList.remove("is-dragging"); vel = clamp(dragVel, -260, 260); }
    stage.addEventListener("pointerup", release); stage.addEventListener("pointercancel", release);
    cards.forEach(function (card, i) {
      card.addEventListener("click", function () {
        if (moved > 6) return;
        toManual();
        var delta = ((-i * STEP - rot) % 360 + 540) % 360 - 180, o = { r: rot };
        tweening = true; vel = 0;
        gsap.to(o, { r: rot + delta, duration: 1.1, ease: "power3.inOut", onUpdate: function () { rot = o.r; apply(true); }, onComplete: function () { tweening = false; } });
      });
    });
    ScrollTrigger.create({ trigger: sec, start: "top 90%", end: "bottom 10%", onToggle: function (s) { running = s.isActive; stage.classList.toggle("is-off", !s.isActive); if (anim) { if (running && cruising) anim.play(); else anim.pause(); } } });
    var rw0 = window.innerWidth;
    window.addEventListener("resize", function () { if (phone && window.innerWidth === rw0) return; rw0 = window.innerWidth; layout(); });
    layout();
  }



  /* ---------- preguntas frecuentes: cada fila se repite 3 veces (bucle sin huecos) y se desplaza en píxeles exactos ---------- */
  var fqTracks = [], fqRowsEl = $("#fqRows"), fqPhone = window.matchMedia("(max-width: 860px)").matches;
  /* celular: sin cinta en movimiento. Las seis preguntas, una sola vez y en orden, en un carrusel que se desliza con el dedo */
  if (false && fqPhone && fqRowsEl) {
    var fqFirst = $(".fq-set", fqRowsEl);
    $$(".fq-row", fqRowsEl).forEach(function (row, i) { if (i) { $$(".fq-card", row).forEach(function (c) { fqFirst.appendChild(c); }); row.remove(); } });
    fqRowsEl.classList.add("fq-swipe");
    var fqRow = $(".fq-row", fqRowsEl), fqCards = $$(".fq-card", fqRowsEl), fqDots = document.createElement("div");
    fqDots.className = "hz-dots fq-dots"; fqDots.setAttribute("aria-hidden", "true");
    fqCards.forEach(function () { fqDots.appendChild(document.createElement("i")); });
    fqRowsEl.appendChild(fqDots);
    var fqSync = function () {
      var step = fqCards.length > 1 ? fqCards[1].offsetLeft - fqCards[0].offsetLeft : 1;
      var idx = Math.max(0, Math.min(fqCards.length - 1, Math.round(fqRow.scrollLeft / step)));
      $$("i", fqDots).forEach(function (d, i) { d.classList.toggle("on", i === idx); });
    };
    fqRow.addEventListener("scroll", fqSync, { passive: true }); fqSync();
  }
  if (false && !fqPhone) $$(".fq-row").forEach(function (row) {
    var set = $(".fq-set", row), track = document.createElement("div");
    track.className = "fq-track"; track.style.setProperty("--dur", row.getAttribute("data-speed") || "60s");
    row.appendChild(track); track.appendChild(set);
    for (var k = 0; k < 2; k++) { var c = set.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); }
    fqTracks.push({ track: track, set: set });
  });
  function fqMeasure() {
    /* cada fila tiene tres preguntas distintas: las tarjetas se ensanchan lo justo para que una misma pregunta
       nunca aparezca dos veces a la vez en pantalla */
    if (false && fqRowsEl && !fqPhone) fqRowsEl.style.setProperty("--fqw", Math.max(240, Math.ceil((fqRowsEl.clientWidth + 40) / 3) - 14) + "px");
    fqTracks.forEach(function (t) { t.track.style.setProperty("--shift", "-" + t.set.offsetWidth + "px"); });
  }
  fqMeasure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fqMeasure);
  window.addEventListener("load", fqMeasure);
  window.addEventListener("resize", fqMeasure);
  var ampliHideZoom = function () {};
  /* lupa: una sola tarjeta ampliada, flotando sobre la original.
     Mouse o lápiz: al pasar. Táctil: con un toque. No depende de media queries de hover (notebooks táctiles, Safari, etc.) */
  (function fqLupa() {
    var zoom = $("#fqZoom"), rows = $("#fqRows"), cur = null, hideT = null, lastType = "mouse";
    if (true || !zoom || !rows || fqPhone) return;
    function place(card) {
      var r = card.getBoundingClientRect();
      zoom.innerHTML = card.innerHTML;
      var w = zoom.offsetWidth, h = zoom.offsetHeight;
      var x = clamp(r.left + r.width / 2 - w / 2, 12, window.innerWidth - w - 12);
      var y = clamp(r.top + r.height / 2 - h / 2, 96, window.innerHeight - h - 12);
      zoom.style.left = x + "px"; zoom.style.top = y + "px";
      zoom.style.transformOrigin = clamp(((r.left + r.width / 2) - x) / w * 100, 0, 100) + "% " + clamp(((r.top + r.height / 2) - y) / h * 100, 0, 100) + "%";
    }
    function anim(props, done) {
      if (window.gsap) { gsap.to(zoom, Object.assign({ overwrite: true, onComplete: done }, props)); }
      else { zoom.style.opacity = props.opacity; if (done) done(); }
    }
    function show(card) {
      clearTimeout(hideT); if (cur === card) return; cur = card;
      zoom.classList.add("is-on"); place(card);
      if (window.gsap) gsap.fromTo(zoom, { opacity: 0, scale: 0.72 }, { opacity: 1, scale: 1, duration: 0.32, ease: "power3.out", overwrite: true });
      else zoom.style.opacity = 1;
    }
    var lastScrollAt = 0, mx = -1, my = -1, scrollEndT = null;
    function hide(instant) {
      clearTimeout(hideT); cur = null;
      if (instant) { if (window.gsap) gsap.killTweensOf(zoom); zoom.style.opacity = 0; zoom.classList.remove("is-on"); return; }
      anim({ opacity: 0, scale: 0.94, duration: 0.1, ease: "power1.in" }, function () { if (!cur) zoom.classList.remove("is-on"); });
    }
    function cardOf(e) { return e.target && e.target.closest ? e.target.closest(".fq-card") : null; }
    document.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    rows.addEventListener("pointerdown", function (e) { lastType = e.pointerType || "mouse"; }, true);
    var over = window.PointerEvent ? "pointerover" : "mouseover", out = window.PointerEvent ? "pointerout" : "mouseout";
    rows.addEventListener(over, function (e) { var c = cardOf(e); if (c && (e.pointerType || "mouse") !== "touch" && Date.now() - lastScrollAt > 120) show(c); });
    rows.addEventListener(out, function (e) { var c = cardOf(e); if (c && (e.pointerType || "mouse") !== "touch" && !(e.relatedTarget && c.contains(e.relatedTarget))) hide(); });
    rows.addEventListener("mouseleave", function () { hide(true); });
    rows.addEventListener("pointerleave", function () { hide(true); });
    rows.addEventListener("click", function (e) { var c = cardOf(e); if (c && lastType === "touch") { if (cur === c) hide(); else show(c); } });
    document.addEventListener("click", function (e) { if (!cardOf(e) && cur) hide(true); });
    /* cualquier scroll, rueda o toque en pantalla la apaga al instante; al asentarse, si el mouse (quieto) quedó
       sobre una tarjeta, la lupa se activa igual — no depende de que el mouse se haya movido después */
    function killNow() {
      lastScrollAt = Date.now();
      if (cur || zoom.classList.contains("is-on")) hide(true);
      clearTimeout(scrollEndT);
      scrollEndT = setTimeout(function () {
        if (mx < 0 || lastType === "touch") return;
        var el = document.elementFromPoint(mx, my), c = el && el.closest ? el.closest(".fq-card") : null;
        if (c) show(c);
      }, 140);
    }
    window.addEventListener("scroll", killNow, { passive: true });
    window.addEventListener("wheel", killNow, { passive: true });
    window.addEventListener("touchmove", killNow, { passive: true });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape" || /Arrow|Page|Home|End| /.test(e.key)) killNow(); });
    window.addEventListener("blur", function () { hide(true); });
    ampliHideZoom = function () { hide(true); };
  })();

  /* fuera de pantalla no se anima nada */
  if ("IntersectionObserver" in window) {
    var faqEl = $("#faq");
    new IntersectionObserver(function (es) { faqEl.classList.toggle("is-off", !es[0].isIntersecting); if (!es[0].isIntersecting) ampliHideZoom(); }, { rootMargin: "80px" }).observe(faqEl);
  }

  /* ---------- pie: el año se actualiza solo ---------- */
  var anio = new Date().getFullYear(); if (anio > 2027 && $("#anio")) $("#anio").textContent = anio;
  /* con el pie a la vista, el globo de Ampli no tapa los enlaces */
  if ("IntersectionObserver" in window && $(".foot")) new IntersectionObserver(function (e) { body.classList.toggle("en-pie", e[0].isIntersecting); }, { rootMargin: "0px 0px -90px 0px" }).observe($(".foot"));

  /* ---------- formulario ---------- */
  var form = $("#cf"), note = $("#cfNote");
  function values() {
    var f = new FormData(form);
    return { name: (f.get("name") || "").trim(), email: (f.get("email") || "").trim(), company: (f.get("company") || "").trim(), challenge: (f.get("challenge") || "").trim() };
  }
  function valid(v) {
    var ok = true;
    $$(".cf-field", form).forEach(function (el) { el.classList.remove("is-error"); });
    function bad(name) { ok = false; $('[name="' + name + '"]', form).closest(".cf-field").classList.add("is-error"); }
    if (!v.name) bad("name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) bad("email");
    if (!v.challenge) bad("challenge");
    note.classList.toggle("is-error", !ok);
    if (!ok) note.textContent = "Completá tu nombre, un email válido y tu desafío.";
    return ok;
  }
  function message(v) { return "Hola, soy " + v.name + (v.company ? " (" + v.company + ")" : "") + ". Quiero consultar por un diagnóstico.\n\nMi desafío: " + v.challenge + "\n\nMi email: " + v.email; }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); var v = values(); if (!valid(v)) return;
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(message(v)), "_blank", "noopener");
    note.classList.remove("is-error"); note.textContent = "Se abrió WhatsApp con tu mensaje listo. ¡Gracias!";
  });
  $("#cfMail").addEventListener("click", function () {
    var v = values(); if (!valid(v)) return;
    window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Diagnóstico Grupo Amplifia") + "&body=" + encodeURIComponent(message(v));
    note.classList.remove("is-error"); note.textContent = "Se abrió tu correo con el mensaje listo.";
  });

  /* ---------- pantalla de carga y entrada ---------- */
  var pre = $("#pre"), preN = $("#preN"), foto = $("#heroMedia img"), finished = false, avance = 20;
  /* mientras carga no hay barra de desplazamiento, y al aparecer angosta la página: su lugar queda reservado desde el comienzo,
     así lo que se arma y se mide detrás de la cortina ya tiene el ancho definitivo y no hay que acomodar todo de nuevo al entrar */
  if (body.classList.contains("is-loading")) {
    var muestra = document.createElement("div"); muestra.style.cssText = "position:absolute;top:0;width:50px;height:50px;overflow:scroll;visibility:hidden"; body.appendChild(muestra);
    var barra = muestra.offsetWidth - muestra.clientWidth; body.removeChild(muestra);
    if (barra > 0) body.style.paddingRight = barra + "px";
  }
  function conBarra() { body.style.paddingRight = ""; }
  /* al recargar o volver atrás se queda en el mismo lugar. El navegador no puede reponerlo solo: mientras carga, las secciones todavía no ocupan lugar */
  var lugar = null;
  try {
    var guardado = JSON.parse(sessionStorage.getItem("ampLugar") || "null");
    var nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
    if (guardado && guardado[0] === location.pathname && (nav.type === "reload" || nav.type === "back_forward")) { lugar = guardado; history.scrollRestoration = "manual"; }
  } catch (e) {}
  window.addEventListener("pagehide", function () {
    try {
      var en = null;
      $$("main > section").forEach(function (s) { if (s.getBoundingClientRect().top <= 1) en = s; });
      sessionStorage.setItem("ampLugar", JSON.stringify([location.pathname, en ? en.id : "", en ? Math.round(-en.getBoundingClientRect().top) : 0]));
    } catch (e) {}
  });
  function finish() {
    if (finished) return; finished = true; avance = 100; preN.textContent = "100";
    body.classList.remove("is-loading"); if (!lenis) conBarra();
    var hv = $("#hero video"); if (hv) { vload(hv); if (reduce) vplay(hv); }
    if (hv) { freeze(hv); unfreeze(hv); }   /* la foto fija del video (la que se usa mientras se baja) queda preparada: armarla recién al primer golpe de rueda trababa */
    if (reduce) { gsap.set(".hero-word", { yPercent: 0, opacity: 1 }); pre.remove(); if (lenis) lenis.start(); conBarra(); ScrollTrigger.refresh(); return; }
    var tl = gsap.timeline({ onComplete: function () {
      /* si la persona ya bajó de la portada durante la entrada, no se enciende: antes quedaba andando toda la visita */
      if (hv && hv._s !== "free" && !hv._off) vplay(hv);   /* el video arranca cuando terminó la entrada: así no compite con la animación */
      $(".hero-word").style.willChange = "auto";   /* ya llegó a su lugar: se suelta la capa de video */
      paginaArmada.then(sigueEnsayo);   /* recién con la página entera armada: el armado busca las piezas por su clase y no debe encontrar copias */
    } });
    tl.to([".pre-mark", ".pre-count"], { opacity: 0, y: -24, duration: 0.5, ease: "power2.in" })
      .to(pre, { yPercent: -100, duration: 1.2, ease: "power4.inOut" }, 0.35)
      .fromTo("#heroMedia img", { scale: 1.35 }, { scale: 1, duration: 2.4, ease: "power3.out" }, 0.35)
      .to(".hero-word", { yPercent: 0, opacity: 1, duration: 1.2, ease: "power3.out" }, 0.85)
      /* se puede bajar apenas la cortina despejó la pantalla: antes había que esperar a que terminara toda la entrada (1,5 s más) */
      .call(function () { if (lenis) lenis.start(); conBarra(); }, null, 1.2)
      .call(function () { pre.remove(); }, null, 1.56);
    tl.from([".hero-tag", ".hero-scroll", ".hdr", ".rail"], { opacity: 0, y: 16, duration: 1, stagger: 0.12, ease: "power3.out" }, 1.4);
    /* la entrada no deja nada escrito en la barra: si no, al cambiar el zoom quedaba corrida y cortada a la izquierda */
    tl.set(".hdr", { clearProps: "transform,opacity" });
  }
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  if (document.fonts && document.fonts.load) fontsReady = Promise.all(['400 20px "Instrument Serif"', 'italic 400 20px "Instrument Serif"', '400 20px "Inter"'].map(function (f) { return document.fonts.load(f).catch(function () {}); })).then(function () { return document.fonts.ready; });
  /* solo hace falta la foto de portada; el video (que es lo más pesado) sigue bajando sin frenar la entrada */
  var fotoLista = foto && foto.decode ? foto.decode().catch(function () {}) : Promise.resolve();
  var armada, paginaArmada = new Promise(function (res) { armada = res; });
  var counter = { v: 0 }, mostrado = 0;
  gsap.timeline()
    .from(".pre-mark .bar", { scaleY: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" }, 0)
    .to(counter, { v: 100, duration: 1.25, ease: "power2.inOut", onUpdate: cuenta, onComplete: function () { gsap.ticker.add(cuenta); } }, 0);
  /* el número sigue el avance real: en un equipo rápido sube como siempre; en uno lento no llega a 100 antes de estar listo */
  function cuenta() { var n = Math.round(Math.min(counter.v, avance)); if (n !== mostrado) { mostrado = n; preN.textContent = n; } if (finished) gsap.ticker.remove(cuenta); }
  /* lo que tarda el logo en dibujarse completo */
  var minTime = new Promise(function (res) { setTimeout(res, 1300); });
  /* el hero se prepara en cuanto la tipografía está lista, mientras la barra de carga todavía sube:
     así llega ya armado (letras separadas, en su lugar) al momento de la cortina, sin nada que calcular */
  var buildStarted = false;
  var runBuild = function () { if (buildStarted) return; buildStarted = true; try { build(); } catch (e) { if (window.console) console.error(e); } };
  fontsReady.then(function () {
    try { buildHero(); } catch (e) { if (window.console) console.error(e); }
    /* el resto de la página se arma ahora, detrás de la pantalla de carga (todavía no se puede bajar ni hay animación de entrada
       que cuidar). Antes se armaba justo después de levantar la cortina, cuando ya se está bajando: eran los tirones del principio. */
    runBuild();
  });
  Promise.race([Promise.all([fontsReady, fotoLista, minTime, paginaArmada]), new Promise(function (res) { setTimeout(res, 5500); })]).then(function () {
    try { buildHero(true); } catch (e) { if (window.console) console.error(e); }
    finish();
    /* el resto de la página (más pesado: frentes, roadmap, preguntas, anillo 3D…) se arma después de que
       el navegador ya pintó el primer cuadro de la cortina, para no competirle cuadros al efecto de entrada */
    if (!buildStarted) setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(runBuild, { timeout: 1500 }); else runBuild(); }, 1900);
  });
  setTimeout(function () { if (!finished) { body.classList.remove("is-loading"); if (pre.parentNode) pre.remove(); if (lenis) lenis.start(); conBarra(); } }, 9000);
  /* al cambiar el zoom o el ancho de la ventana, la página cambia de alto: se queda en la misma parte de la misma sección.
     Antes se conservaban los píxeles y, de golpe, aparecía otra sección */
  (function () {
    var secs = $$("main > section"), tops = [], ancho = window.innerWidth, y0 = window.pageYOffset, ancla = null, t = 0;
    function medir() { var y = window.pageYOffset; tops = secs.map(function (s) { var r = s.getBoundingClientRect(); return [r.top + y, r.height || 1]; }); }
    function volver() {
      var r = secs[ancla[0]].getBoundingClientRect(), y = Math.max(0, Math.round(r.top + window.pageYOffset + r.height * ancla[1]));
      if (Math.abs(y - window.pageYOffset) < 2) return;
      if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } else window.scrollTo(0, y);
      ScrollTrigger.update();
    }
    /* si la persona se mueve en ese momento, manda ella (Ctrl + rueda o Ctrl + y - son el zoom, no cuentan) */
    function suelta(e) { if (!ancla || e.ctrlKey || e.metaKey) return; ancla = null; clearTimeout(t); y0 = window.pageYOffset; medir(); }
    window.addEventListener("scroll", function () { if (!ancla) y0 = window.pageYOffset; }, { passive: true });
    ["wheel", "touchmove", "keydown", "pointerdown"].forEach(function (e) { window.addEventListener(e, suelta, { passive: true }); });
    ScrollTrigger.addEventListener("refresh", function () { if (ancla) volver(); medir(); });
    window.addEventListener("resize", function () {
      if (window.innerWidth === ancho || !finished) return; ancho = window.innerWidth;
      if (!ancla) { for (var i = tops.length - 1; i > 0 && tops[i][0] > y0 + 1; i--); if (!tops[i]) return; ancla = [i, (y0 - tops[i][0]) / tops[i][1]]; }
      volver(); clearTimeout(t); t = setTimeout(function () { ancla = null; y0 = window.pageYOffset; }, 1200);
    });
  })();
  /* al terminar de bajar todo, se vuelve a medir solo si algo cambió de alto */
  var altoMedido = 0;
  ScrollTrigger.addEventListener("refresh", function () { altoMedido = document.documentElement.scrollHeight; });
  window.addEventListener("load", function () { setTimeout(function () { if (altoMedido && document.documentElement.scrollHeight !== altoMedido) ScrollTrigger.refresh(); }, 600); });
})();

/* Trabajos realizados: medidor de vidrio. Cada trabajo mueve la aguja de "antes" a "después" y cuenta el número;
   rota solo mientras la sección está en pantalla (fuera de pantalla no hay ni un cuadro de trabajo).
   Aguja: transform por transición CSS (compositor). Arco: stroke-dashoffset con transición. */
(function () {
  var gx = document.querySelector(".gx");
  if (!gx) return;
  var its = [].slice.call(gx.querySelectorAll(".gx-it"));
  var nd = gx.querySelector(".gx-needle"), arcs = gx.querySelectorAll(".gx-arc, .gx-arcg");
  var v = gx.querySelector(".gx-v"), u = gx.querySelector(".gx-u"), ba = gx.querySelector(".gx-ba");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var C = 348.7, DUR = 1700, STEP = 5600, cur = 0, timer = 0, raf = 0, live = false, hold = false, started = false;
  /* cada trabajo tiene su propio tiempo en pantalla (los de texto más largo, más tiempo); la línea verde lo marca */
  var stepOf = function (i) { return +its[i].dataset.ms || STEP; };
  its.forEach(function (it, i) { it.style.setProperty("--gx-t", stepOf(i) + "ms"); });
  var fmt = function (x) { return Math.round(x).toLocaleString("es-AR"); };
  var pose = function (f) {
    nd.style.transform = "rotate(" + (-135 + f * 270).toFixed(2) + "deg)";
    for (var k = 0; k < arcs.length; k++) arcs[k].style.strokeDashoffset = (C * (1 - f)).toFixed(1);
  };
  var restartBar = function () {
    var bar = its[cur].querySelector(".gx-bar");
    bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = "";
  };
  /* celular: los trabajos se deslizan de costado bajo el medidor fijo; el trabajo activo se centra en la franja */
  var track = gx.querySelector(".gx-list"), mq = window.matchMedia("(max-width: 860px)");
  var scrollTrack = function (i) {
    if (!mq.matches) return;
    var it = its[i], off = it.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
    track.scrollTo({ left: off - (track.clientWidth - it.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
  };
  var show = function (i) {
    cur = i;
    var d = its[i].dataset, txt = d.mode === "txt";
    scrollTrack(i);
    /* trabajos con número: la aguja va de "antes" a "después" y el número se cuenta.
       trabajos de personas y ventas: la aguja hace el mismo recorrido y la lectura muestra el cambio en una palabra */
    var a = txt ? +d.a : +d.from, b = txt ? +d.b : +d.to, m = txt ? 1 : +d.max;
    its.forEach(function (it, j) { it.classList.toggle("is-on", j === i); });
    restartBar();
    u.textContent = d.u; ba.innerHTML = d.ba;
    v.classList.toggle("is-txt", txt);
    cancelAnimationFrame(raf);
    if (txt) {
      v.textContent = d.v;
      if (!reduce) { v.classList.remove("gx-in"); void v.offsetWidth; v.classList.add("gx-in"); }
    }
    if (reduce) { pose(b / m); if (!txt) v.textContent = d.pre + fmt(b) + d.suf; return; }
    gx.classList.add("gx-snap"); pose(a / m); void nd.offsetWidth; gx.classList.remove("gx-snap");
    requestAnimationFrame(function () { pose(b / m); });
    if (txt) return;
    var t0 = performance.now();
    (function tick(t) {
      var p = Math.min(1, Math.max(0, (t - t0) / DUR)); p = 1 - Math.pow(1 - p, 3);
      v.textContent = d.pre + fmt(a + (b - a) * p) + d.suf;
      if (p < 1) raf = requestAnimationFrame(tick);
    })(t0);
  };
  var arm = function () {
    clearTimeout(timer);
    if (live && !hold) timer = setTimeout(function () { show((cur + 1) % its.length); arm(); }, stepOf(cur));
  };
  its.forEach(function (it, j) {
    var btn = it.querySelector(".gx-li");
    btn.addEventListener("click", function () { if (j !== cur) show(j); arm(); });
    /* PC: pasar el mouse por un trabajo lo mide; mientras el mouse está en la lista, la rotación espera */
    btn.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && j !== cur) show(j); });
  });
  /* celular: al deslizar la franja, el trabajo que queda en el centro pasa a ser el activo (y el medidor cambia con él) */
  var sT = 0;
  track.addEventListener("scroll", function () {
    if (!mq.matches) return;
    clearTimeout(sT);
    sT = setTimeout(function () {
      var best = cur, dist = 1e9, c = track.scrollLeft + track.clientWidth / 2;
      its.forEach(function (it, j) {
        var mid = it.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft + it.offsetWidth / 2;
        if (Math.abs(mid - c) < dist) { dist = Math.abs(mid - c); best = j; }
      });
      if (best !== cur) { show(best); arm(); }
    }, 140);
  }, { passive: true });
  var list = gx.querySelector(".gx-list");
  list.addEventListener("pointerenter", function (e) { if (e.pointerType !== "mouse") return; hold = true; gx.classList.add("is-hold"); arm(); });
  list.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse") return; hold = false; gx.classList.remove("is-hold"); restartBar(); arm(); });
  if (!("IntersectionObserver" in window)) { live = true; show(0); arm(); return; }
  new IntersectionObserver(function (es) {
    var on = es[0].isIntersecting;
    if (on === live) return;
    live = on;
    gx.classList.toggle("is-live", on);
    if (on) { if (!started) { started = true; show(0); } else restartBar(); }
    arm();
  }, { threshold: 0.35 }).observe(gx);
})();
