(function () {
  "use strict";
  /* mapa de ejemplo: mismas 12 áreas del diagnóstico real */
  var svg = document.getElementById("dxRadar"), N = 12, R = 190, quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var areas = ["Estrategia", "Procesos", "Calidad", "Comercial", "Compras|y stock", "Finanzas", "Seguridad|e higiene", "Datos e|indicadores", "Sistemas|e IA", "Liderazgo", "Equipos|y clima", "Talento"];
  var perfiles = [[62, 44, 58, 82, 38, 66, 55, 26, 32, 74, 80, 60], [80, 72, 64, 40, 70, 84, 76, 58, 46, 38, 44, 34], [46, 34, 50, 74, 62, 40, 60, 48, 78, 68, 56, 72]];
  var pt = function (i, r) { var a = i / N * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
  /* el centro queda libre para el contador: el dibujo arranca en H y termina en R */
  var H = 68, lugar = function (v) { return H + v / 100 * (R - H); };
  /* igual que en el reel: el haz da una vuelta, enciende cada área, llena la figura y el contador sube hasta 12 */
  var G = 360 / N, VUELTA = 4.6, QUIETO = 4.2, SALE = .5;
  var s = '<defs><radialGradient id="dxG" gradientUnits="userSpaceOnUse" r="' + R + '"><stop offset="0" stop-color="#d7f24a" stop-opacity=".78"/><stop offset="1" stop-color="#d7f24a" stop-opacity=".46"/></radialGradient></defs>';
  s += [0, 33.3, 66.6].map(function (k) { return '<circle class="g" r="' + lugar(k).toFixed(1) + '"/>'; }).join("");
  areas.forEach(function (n, i) {
    var o = pt(i, H), p = pt(i, R), q = pt(i, R + 22), c = Math.cos(i / N * Math.PI * 2 - Math.PI / 2), l = n.split("|"), an = c > .2 ? "start" : c < -.2 ? "end" : "middle";
    s += '<line class="e" x1="' + o[0] + '" y1="' + o[1] + '" x2="' + p[0] + '" y2="' + p[1] + '"/><text text-anchor="' + an + '" x="' + q[0] + '" y="' + (q[1] + 5 - (l.length - 1) * 9) + '">' + l.map(function (t, k) { return '<tspan x="' + q[0] + '"' + (k ? ' dy="1.15em"' : "") + ">" + t + "</tspan>"; }).join("") + "</text>";
  });
  var cuna = ""; for (var w = 0; w < 18; w++) { var a0 = (-90 - w * 1.8) * Math.PI / 180, a1 = (-90 - (w + 1) * 1.8 - .1) * Math.PI / 180; cuna += '<path d="M' + Math.cos(a0) * H + " " + Math.sin(a0) * H + "L" + Math.cos(a0) * R + " " + Math.sin(a0) * R + "A" + R + " " + R + " 0 0 0 " + Math.cos(a1) * R + " " + Math.sin(a1) * R + "L" + Math.cos(a1) * H + " " + Math.sin(a1) * H + "A" + H + " " + H + " 0 0 1 " + Math.cos(a0) * H + " " + Math.sin(a0) * H + 'Z" fill-opacity="' + (.52 * Math.pow(1 - w / 18, 1.6)).toFixed(3) + '"/>'; }
  svg.innerHTML = s + '<g class="fig"><path class="f"/></g><g class="haz">' + cuna + '<line y1="-' + H + '" y2="-' + R + '"/></g><circle class="aro" r="' + R + '"/>' + areas.map(function () { return '<circle class="onda" r="0"/><circle class="pto" r="0"/>'; }).join("") + '<text class="num" text-anchor="middle" y="16"></text><text class="uni" text-anchor="middle" y="42"></text>';
  var fig = svg.querySelector(".f"), haz = svg.querySelector(".haz"), pts = svg.querySelectorAll(".pto"), ondas = svg.querySelectorAll(".onda"), txt = svg.querySelectorAll("text:not([class])"), cuenta = svg.querySelector(".num"), uni = svg.querySelector(".uni"), num = -1;
  var hueco = "M0-" + H + "A" + H + " " + H + " 0 1 0 0 " + H + "A" + H + " " + H + " 0 1 0 0-" + H + "Z";
  /* solo se escribe lo que cambió: antes se reescribían las 36 piezas en cada cuadro, aunque el dibujo estuviera quieto */
  function pon(el, k, v) { v = String(v); if (el["_" + k] !== v) { el["_" + k] = v; el.setAttribute(k, v); } }
  function est(el, k, v) { v = String(v); if (el["_" + k] !== v) { el["_" + k] = v; el.style.setProperty(k, v); } }
  /* g = grados que ya recorrió el haz */
  function pinta(v, g, gir) {
    var d = "", k = Math.min(N, Math.floor(g / G) + 1), lleno = g >= 360, i, p, q, f;
    for (i = 0; i < k; i++) { p = pt(i, lugar(v[i])); d += (i ? "L" : lleno ? "M" : "M0-" + H + "L") + p[0].toFixed(1) + " " + p[1].toFixed(1); }
    if (lleno) d += "Z" + hueco;
    else {
      f = g / G - (k - 1); p = pt(k - 1, lugar(v[k - 1])); q = pt(k % N, lugar(v[k % N]));
      d += "L" + (p[0] + (q[0] - p[0]) * f).toFixed(1) + " " + (p[1] + (q[1] - p[1]) * f).toFixed(1);
      p = pt(g / G, H); d += "L" + p[0].toFixed(1) + " " + p[1].toFixed(1) + "A" + H + " " + H + " 0 " + (g > 180 ? 1 : 0) + " 0 0-" + H + "Z";
    }
    pon(fig, "d", d);
    for (i = 0; i < N; i++) {
      var e = Math.max(0, Math.min(1, (g - i * G) / 26)), on = g >= i * G, cerca = on && gir && g - i * G < 48; p = pt(i, lugar(v[i]));
      pon(pts[i], "cx", p[0]); pon(pts[i], "cy", p[1]); pon(pts[i], "r", on ? 4.5 + 4.5 * Math.sin(Math.min(1, e) * Math.PI) : 0);
      pon(ondas[i], "cx", p[0]); pon(ondas[i], "cy", p[1]); pon(ondas[i], "r", on ? 5 + e * 20 : 0); est(ondas[i], "opacity", on ? 1 - e : 0);
      pon(txt[i], "class", cerca ? "ya" : on ? "vio" : "");
    }
    if (k !== num) { num = k; cuenta.textContent = k; uni.textContent = k === 1 ? "área" : "áreas"; }
  }
  var n = 0, t0 = 0, vis = false, raf = 0, espera = 0, par = false;
  function cuadro(t) {
    raf = 0; if (!vis) return; if (!t0) t0 = t;
    /* en un equipo lento (ver v2.js) se dibuja un cuadro de cada dos: el giro se ve igual y cuesta la mitad */
    if ((par = !par) && document.documentElement.classList.contains("lento")) { raf = requestAnimationFrame(cuadro); return; }
    var u = (t - t0) / 1000, g = Math.min(360, u / VUELTA * 360), fin = u - VUELTA - QUIETO;
    pinta(perfiles[n], g, u < VUELTA + .3);
    pon(haz, "transform", "rotate(" + g + ")"); est(haz, "opacity", u < VUELTA ? Math.min(1, u * 4) : Math.max(0, 1 - (u - VUELTA) * 2.5));
    est(svg, "--fig", fin > 0 ? Math.max(0, 1 - fin / SALE) : 1);
    if (fin > SALE) { n = (n + 1) % perfiles.length; t0 = 0; }
    /* con el mapa completo y quieto no hay nada que dibujar: descansa hasta que toque cambiar de ejemplo */
    if (fin < -.05 && u > VUELTA + .5) espera = setTimeout(function () { if (vis && !raf) raf = requestAnimationFrame(cuadro); }, -fin * 1000);
    else raf = requestAnimationFrame(cuadro);
  }
  if (quieto) { pinta(perfiles[0], 360); haz.style.opacity = 0; }
  else { pinta(perfiles[0], 0, true); new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis && !raf) { clearTimeout(espera); t0 = 0; raf = requestAnimationFrame(cuadro); } }, { threshold: .35 }).observe(svg); }

  new IntersectionObserver(function (e) { document.body.classList.toggle("en-mapa", e[0].isIntersecting); }, { rootMargin: "-20% 0px -20% 0px" }).observe(document.getElementById("tu-mapa"));
})();
