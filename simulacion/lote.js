/* Dibuja de una sola vez todas las piezas opacas de color liso, con luz propia o sin ella. Cada una se sigue moviendo por su cuenta: su lugar, su color, su luz y su acabado viajan en una textura, como los huesos de un personaje. El procesador le hace a la placa un pedido en lugar de cientos, que es lo que más frena a un celular. */
import * as T from 'three';

/* un solo hueso por vértice; el cuarto renglón de cada matriz, que no se usa, lleva el color, la luz propia, su fuerza y el acabado (-1: sin luces ni sombras; -2: además va apenas por delante del piso) */
Object.assign(T.ShaderChunk, {
  skinbase_vertex: '#ifdef USE_SKINNING\n\tmat4 boneMatX = getBoneMatrix( skinIndex.x );\n#endif',
  skinning_vertex: '#ifdef USE_SKINNING\n\ttransformed = ( boneMatX * vec4( transformed, 1.0 ) ).xyz;\n#endif',
  skinnormal_vertex: '#ifdef USE_SKINNING\n\tobjectNormal = mat3( boneMatX ) * objectNormal;\n#endif'
});

export function crearLote(S) {
  const ANCHO = 64, tandas = new Map(), nuevas = [], hueso = { boneTexture: null, update() { }, computeBoneTexture() { } };
  let gen = 0, cuadro = 0, sello = 1, n = 0, cupo = 0, D = null, visto = null, vivo = null; S.__ver = 1;
  const liso = new T.MeshStandardMaterial(), hondo = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), hondoR = hondo.clone(), VAR = '#include <common>\nvarying vec3 vTono, vLuz; varying vec2 vAcab;',
    ABRE = '\nvec3 abre( float h ) { vec3 c = vec3( floor( h / 65536.0 ), floor( mod( h, 65536.0 ) / 256.0 ), mod( h, 256.0 ) ) / 255.0; return mix( pow( c * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), c * 0.0773993808, vec3( lessThanEqual( c, vec3( 0.04045 ) ) ) ); }';
  liso.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', VAR + ABRE).replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n\tfloat acab = boneMatX[3].w; vTono = abre( boneMatX[0].w ); vLuz = abre( boneMatX[1].w ) * boneMatX[2].w; vAcab = acab < 0.0 ? vec2( acab, 0.0 ) : vec2( floor( acab ) * .001, fract( acab ) / .99 );').replace('#include <project_vertex>', '#include <project_vertex>\n\tif ( acab < -1.5 ) gl_Position.z -= .00001 * gl_Position.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', VAR).replace('#include <color_fragment>', 'diffuseColor.rgb *= vTono;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max( vAcab.x, 0.0 );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAcab.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vLuz;').replace('#include <opaque_fragment>', 'if ( vAcab.x < 0.0 ) outgoingLight = vLuz;\n\t#include <opaque_fragment>');
  };
  const lisa = m => (m.isMeshBasicMaterial || m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.polygonOffset) && m.side === T.FrontSide && m.visible && m.fog && m.opacity === 1 && m.depthWrite && m.depthTest && !(m.transparent || m.map || m.roughnessMap || m.metalnessMap || m.normalMap || m.bumpMap || m.alphaMap || m.aoMap || m.lightMap || m.emissiveMap || m.displacementMap || m.vertexColors || m.flatShading || m.wireframe || m.alphaTest);
  const apta = o => !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.renderOrder && !o.customDepthMaterial && lisa(o.material) && !!o.geometry.attributes.normal;
  const clave = o => (o.castShadow ? 1 : 0) + (o.receiveShadow ? 2 : 0);

  /* el color como un solo número; se vuelve a sacar solo si cambió */
  const num = c => { if (c.__a !== c.r || c.__b !== c.g || c.__c !== c.b) { c.__a = c.r; c.__b = c.g; c.__c = c.b; c.__n = c.getHex(); } return c.__n; };
  function escribe(o) {
    const e = o.matrixWorld.elements, m = o.material, L = m.emissive, h = o.__h, k = h * 16; D[k] = e[0]; D[k + 1] = e[1]; D[k + 2] = e[2]; D[k + 4] = e[4]; D[k + 5] = e[5]; D[k + 6] = e[6]; D[k + 8] = e[8]; D[k + 9] = e[9]; D[k + 10] = e[10]; D[k + 12] = e[12]; D[k + 13] = e[13]; D[k + 14] = e[14];
    if (L) { D[k + 3] = num(m.color); D[k + 7] = num(L); D[k + 11] = m.emissiveIntensity; D[k + 15] = Math.round(m.roughness * 1000) + m.metalness * .99; } else { D[k + 3] = 0; D[k + 7] = num(m.color); D[k + 11] = 1; D[k + 15] = m.polygonOffset ? -2 : -1; }
    visto[h] = cuadro; vivo[h] = 1;
  }

  /* pone al día la posición de todo lo que se movió (solo de eso) y anota qué piezas están a la vista */
  function recorre(o, p, v) {
    if (o.matrixAutoUpdate) {
      const a = o.position, q = o.quaternion, s = o.scale; let u = o.__u; if (!u) u = o.__u = [NaN, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      if (u[0] !== a.x || u[1] !== a.y || u[2] !== a.z || u[3] !== q.x || u[4] !== q.y || u[5] !== q.z || u[6] !== q.w || u[7] !== s.x || u[8] !== s.y || u[9] !== s.z) { u[0] = a.x; u[1] = a.y; u[2] = a.z; u[3] = q.x; u[4] = q.y; u[5] = q.z; u[6] = q.w; u[7] = s.x; u[8] = s.y; u[9] = s.z; o.matrix.compose(a, q, s); o.__ver = 0; }
    } else if (o.matrixWorldNeedsUpdate) o.__ver = 0;
    if (!o.__ver || o.__pv !== p.__ver) { o.matrixWorld.multiplyMatrices(p.matrixWorld, o.matrix); o.matrixWorldNeedsUpdate = false; o.__pv = p.__ver; o.__ver = ++sello; }
    v = v && o.visible;
    if (v && o.isMesh) { let l = o.__l; if (l === undefined) { l = o.__l = apta(o); if (!l && o.layers.mask === 2) o.layers.set(0); if (o.isInstancedMesh && !o.customDepthMaterial) o.customDepthMaterial = hondoR; } if (l) { if (o.__g === gen) escribe(o); else nuevas.push(o); } }
    const H = o.children; for (let i = 0; i < H.length; i++) recorre(H[i], o, v);
  }

  function cabe() { if (n + nuevas.length > cupo) return false; const K = suma(nuevas); for (const [c, [v, i]] of K) { const t = tandas.get(c); if (!t || t.v + v > t.V || t.i + i > t.I) return false; } return true; }
  function suma(L) { const K = new Map(); for (const o of L) { const g = o.geometry, c = clave(o), q = K.get(c) || [0, 0], v = g.attributes.position.count; q[0] += v; q[1] += g.index ? g.index.count : v; K.set(c, q); } return K; }
  const lista = o => { if (!o.visible) return; if (o.isMesh && o.__l) nuevas.push(o); for (const h of o.children) lista(h); };
  /* arma todo de nuevo, con lugar de sobra para lo que aparezca después */
  function rehace() {
    gen++; n = 0; nuevas.length = 0; lista(S); cupo = Math.ceil((nuevas.length * 1.4 + 100) / 256) * 256; D = new Float32Array(cupo * 16); visto = new Uint32Array(cupo); vivo = new Uint8Array(cupo); if (hueso.boneTexture) hueso.boneTexture.dispose(); hueso.boneTexture = new T.DataTexture(D, ANCHO, cupo * 4 / ANCHO, T.RGBAFormat, T.FloatType);
    const K = suma(nuevas); for (const [c, t] of tandas) if (!K.has(c)) { S.remove(t.e); t.e.geometry.dispose(); tandas.delete(c); }
    for (const [c, [v, i]] of K) { let t = tandas.get(c); if (t) t.e.geometry.dispose(); else { const e = new T.SkinnedMesh(new T.BufferGeometry(), liso); e.skeleton = hueso; e.boundingSphere = new T.Sphere(); e.frustumCulled = false; e.matrixAutoUpdate = false; e.castShadow = !!(c & 1); e.receiveShadow = !!(c & 2); e.customDepthMaterial = hondo; e.__l = false; S.add(e); tandas.set(c, t = { e }); }
      t.V = Math.ceil(v * 1.25) + 9000; t.I = Math.ceil(i * 1.25) + 40000; t.v = t.i = 0; t.nueva = true; const g = t.e.geometry = new T.BufferGeometry(); g.setAttribute('position', t.P = new T.BufferAttribute(new Float32Array(t.V * 3), 3)); g.setAttribute('normal', t.N = new T.BufferAttribute(new Float32Array(t.V * 3), 3)); g.setAttribute('skinIndex', t.H = new T.BufferAttribute(new Uint16Array(t.V), 1)); g.setIndex(t.X = new T.BufferAttribute(new Uint32Array(t.I), 1)); }
  }
  function mete(o) {
    const g = o.geometry, t = tandas.get(clave(o)), p = g.attributes.position, nv = p.count, X = g.index, ni = X ? X.count : nv, v = t.v, i = t.i, I = t.X.array; t.P.array.set(p.array, v * 3); t.N.array.set(g.attributes.normal.array, v * 3); t.H.array.fill(n, v, v + nv); if (X) { const x = X.array; for (let j = 0; j < ni; j++) I[i + j] = x[j] + v; } else for (let j = 0; j < ni; j++) I[i + j] = v + j;
    t.v += nv; t.i += ni; t.e.geometry.setDrawRange(0, t.i); if (!t.nueva) for (const [a, d, k] of [[t.P, v * 3, nv * 3], [t.N, v * 3, nv * 3], [t.H, v, nv], [t.X, i, ni]]) { a.addUpdateRange(d, k); a.needsUpdate = true; }
    o.layers.set(1); o.__g = gen; o.__h = n++; escribe(o);
  }
  return {
    /* reemplaza a la puesta al día de posiciones de la biblioteca: se llama una vez por cuadro, antes de dibujar */
    junta() { cuadro++; for (const h of S.children) recorre(h, S, true); if (nuevas.length) { if (!cabe()) rehace(); for (const o of nuevas) mete(o); nuevas.length = 0; } for (const t of tandas.values()) t.nueva = false; for (let h = 0; h < n; h++) if (vivo[h] && visto[h] !== cuadro) { D.fill(0, h * 16, h * 16 + 16); vivo[h] = 0; } if (hueso.boneTexture) hueso.boneTexture.needsUpdate = true; },
    renueva() { gen++; cupo = 0; }
  };
}
