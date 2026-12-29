/* Räumliche Axialkolbeneinheit (WebGL ohne Bibliothek). Gezeichnet wird in eine eigene Fläche, die in die Zeichenfläche kopiert wird,
   daher funktioniert das Modell auch in Vorschaubildern. Achsen: x = Triebwelle (Schrägscheibe links), y = oben, z = zum Betrachter.
   Winkel eines Kolbens: 0° = oben, y = R·cos, z = −R·sin (gleiche Zählung wie in Schnittbild und Steuerscheibe). */
(function () {
  'use strict';
  const EA = window.EA, RAD = EA.RAD, D = 1500, M = [250, 0, 0];
  const VS = `attribute vec3 p; attribute vec3 n; uniform mat3 uM; uniform vec3 uT; uniform mat3 uV; uniform vec3 uS; varying vec3 vN; varying vec3 vW;
    void main() { vec3 w = uM * p + uT; vW = w; vN = uV * (uM * n); vec3 q = uV * (w - vec3(${M[0]}., 0., 0.)); float c = ${D}. - q.z; gl_Position = vec4(q.xy * uS.xy * ${D}., (c * 3000. - 2500000.) / 2000., c); }`;
  const FS = `precision mediump float; uniform vec4 uC; uniform vec3 uK; uniform vec3 uCut; uniform float uH; uniform float uId; varying vec3 vN; varying vec3 vW;
    void main() {
      if (uCut.z > 0.) { float a = abs(mod(atan(vW.z, vW.y) - uCut.x + 9.42478, 6.28319) - 3.14159); if (a < uCut.y) discard; }
      if (uId > 0.) { gl_FragColor = vec4(uId / 16., 0., 0., 1.); return; }
      if (uCut.z > 0. && !gl_FrontFacing) { float h = fract((gl_FragCoord.x + gl_FragCoord.y) / (uH * 9.)); gl_FragColor = vec4(uK * (h < 0.16 ? 0.62 : 1.), 1.); return; }
      vec3 n = normalize(vN); if (n.z < 0.) n = -n; float l = max(0., dot(n, normalize(vec3(-0.45, 0.7, 0.62)))), g = pow(max(0., dot(n, normalize(vec3(-0.25, 0.4, 0.9)))), 40.);
      vec3 c = uC.rgb * (0.42 + 0.66 * l) * (0.72 + 0.28 * smoothstep(0., 0.45, n.z)) + 0.2 * g; gl_FragColor = vec4(c * uC.a, uC.a); }`;

  /* ---------- Netze: [x, y, z, nx, ny, nz] je Ecke; Umlaufsinn wird aus der Normalen bestimmt ---------- */
  const tri = (o, a, b, c, na, nb, nc) => { const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]), k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = [0, 1, 2].reduce((q, i) => q + k[i] * (na[i] + nb[i] + nc[i]), 0); if (Math.hypot(...k) < 1e-7) return; if (s < 0) o.push(...a, ...na, ...c, ...nc, ...b, ...nb); else o.push(...a, ...na, ...b, ...nb, ...c, ...nc); };
  const quad = (o, a, b, c, d, na, nb, nc, nd) => { tri(o, a, b, c, na, nb || na, nc || na); tri(o, a, c, d, na, nc || na, nd || na); };
  const pol = (x, r, w) => [x, r * Math.cos(w), -r * Math.sin(w)];
  // Drehkörper um x; profil = Punkte [x, r], jede Strecke mit eigener Normale (links der Laufrichtung = außen), weich = [i…]: gemittelte Normalen
  const dreh = (profil, m = 48, weich) => { const o = [], N = profil.slice(1).map((q, i) => { const dx = q[0] - profil[i][0], dr = q[1] - profil[i][1], l = Math.hypot(dx, dr) || 1; return [-dr / l, dx / l]; }), mid = (a, b) => (b ? [a[0] + b[0], a[1] + b[1]] : a);
    N.forEach((q, i) => { const n0 = weich ? mid(q, N[i - 1]) : q, n1 = weich ? mid(q, N[i + 1]) : q, [x0, r0] = profil[i], [x1, r1] = profil[i + 1]; for (let j = 0; j < m; j++) { const a = (2 * Math.PI * j) / m, b = (2 * Math.PI * (j + 1)) / m, nn = (e, w) => pol(e[0], e[1], w); quad(o, pol(x0, r0, a), pol(x1, r1, a), pol(x1, r1, b), pol(x0, r0, b), nn(n0, a), nn(n1, a), nn(n1, b), nn(n0, b)); } }); return o; };
  const zyl = (x0, x1, r, m, f = 0) => dreh([[x0, 0], [x0, r - f], [x0 + f, r], [x1 - f, r], [x1, r - f], [x1, 0]], m);
  const bogen = (x0, x1, r0, r1, a0, a1, m = 40) => { const o = []; for (let j = 0; j < m; j++) { const a = (a0 + ((a1 - a0) * j) / m) * RAD, b = (a0 + ((a1 - a0) * (j + 1)) / m) * RAD, P = pol; [[x0, -1], [x1, 1]].forEach(([x, s]) => quad(o, P(x, r0, a), P(x, r1, a), P(x, r1, b), P(x, r0, b), [s, 0, 0])); [[r0, -1], [r1, 1]].forEach(([r, s]) => quad(o, P(x0, r, a), P(x1, r, a), P(x1, r, b), P(x0, r, b), P(0, s, a), P(0, s, a), P(0, s, b), P(0, s, b))); }
    [[a0, 1], [a1, -1]].forEach(([w, s]) => { const a = w * RAD; quad(o, pol(x0, r0, a), pol(x0, r1, a), pol(x1, r1, a), pol(x1, r0, a), [0, s * Math.sin(a), s * Math.cos(a)]); }); return o; };
  const kasten = (x0, x1, y0, y1, z0, z1) => { const o = [], P = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; [0, 1].forEach((s) => { const v = s ? 1 : -1; quad(o, P(s, 0, 0), P(s, 1, 0), P(s, 1, 1), P(s, 0, 1), [v, 0, 0]); quad(o, P(0, s, 0), P(1, s, 0), P(1, s, 1), P(0, s, 1), [0, v, 0]); quad(o, P(0, 0, s), P(1, 0, s), P(1, 1, s), P(0, 1, s), [0, 0, v]); }); return o; };
  // Zylinderblock: Mantel, Wellenbohrung und z Zylinderbohrungen; Stirnflächen je Sektor zwischen Bohrung und Sektorrand vernetzt
  const block = (x0, x1, ri, ra, R, rk, z) => {
    const o = dreh([[x0, ra], [x1, ra]], 96); o.push(...dreh([[x1, ri], [x0, ri]], 48)); const h = Math.PI / z, m = 14;
    for (let k = 0; k < z; k++) { const w = 2 * h * k, cx = R * Math.cos(w), cy = R * Math.sin(w), rand = [], L = (t) => [t[0], t[1]];
      for (let i = 0; i < m; i++) rand.push(L([ra * Math.cos(w - h + (2 * h * i) / m), ra * Math.sin(w - h + (2 * h * i) / m)])); for (let i = 0; i < m; i++) { const r = ra + ((ri - ra) * i) / m; rand.push([r * Math.cos(w + h), r * Math.sin(w + h)]); }
      for (let i = 0; i < m; i++) rand.push([ri * Math.cos(w + h - (2 * h * i) / m), ri * Math.sin(w + h - (2 * h * i) / m)]); for (let i = 0; i < m; i++) { const r = ri + ((ra - ri) * i) / m; rand.push([r * Math.cos(w - h), r * Math.sin(w - h)]); }
      const loch = rand.map(([a, b]) => { const l = Math.hypot(a - cx, b - cy); return [cx + ((a - cx) / l) * rk, cy + ((b - cy) / l) * rk, (cx - a) / l, (cy - b) / l]; }), V = (x, q) => [x, q[0], -q[1]];
      rand.forEach((q, i) => { const j = (i + 1) % rand.length, a = loch[i], b = loch[j]; [[x0, -1], [x1, 1]].forEach(([x, s]) => quad(o, V(x, q), V(x, rand[j]), V(x, b), V(x, a), [s, 0, 0])); const na = [0, a[2], -a[3]], nb = [0, b[2], -b[3]]; quad(o, V(x0, a), V(x1, a), V(x1, b), V(x0, b), na, na, nb, nb); }); }
    return o;
  };

  let gl = null, cv = null, U, netze = {}, aus = false;
  const start = () => {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); netze = {}; if (!gl) { aus = true; return false; }
    const sh = (t, q) => { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); return s; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, 'p'); gl.bindAttribLocation(P, 1, 'n'); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn('3D-Ansicht: ' + gl.getProgramInfoLog(P)); aus = true; return false; }
    gl.useProgram(P); U = {}; ['uM', 'uT', 'uV', 'uS', 'uC', 'uK', 'uCut', 'uH', 'uId'].forEach((k) => (U[k] = gl.getUniformLocation(P, k))); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); return true;
  };
  const netz = (k, fn) => { if (!netze[k]) { const d = new Float32Array(fn()), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); netze[k] = { b, n: d.length / 6 }; } return netze[k]; };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), EIN = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const umX = (w) => { const c = Math.cos(w), s = Math.sin(w); return [1, 0, 0, 0, c, -s, 0, s, c]; }, umZ = (w) => { const c = Math.cos(w), s = Math.sin(w); return [c, s, 0, -s, c, 0, 0, 0, 1]; }; // spaltenweise

  /* o: { x, y, w, h } Bereich in Zeicheneinheiten, gier, neig in Grad, zoom, s = Zustand (a, th, z, rk), R, xw, art = schnitt | klar | voll.
     Rückgabe: { auf: Raumpunkt → [x, y, Tiefe], teil: Raumpunkt → Nummer des dort sichtbaren Bauteils (ID) }, oder null ohne WebGL.
     teil ist nur in Bildern mit frischen Bauteilnummern vorhanden: nach jeder Änderung der Ansicht, sonst alle 150 ms (Auslesen kostet Zeit) */
  const ID = (EA.PUMPE_ID = { welle: 1, scheibe: 2, steuer: 3, kolben: 4, schuh: 5, block: 6, rest: 7 }); let idPx = null;
  EA.pumpe3d = (g, o) => {
    if (aus) return null; if (gl && gl.isContextLost()) gl = null; if (!gl && !start()) return null;
    const { s, R, xw, rk } = o, C = g.c, dk = g.dunkel, k = Math.min(3, Math.abs(g.x.getTransform().a) || 1), W = Math.max(2, Math.round(o.w * k)), H = Math.max(2, Math.round(o.h * k)), ma = o.zoom * 1.0;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const cg = Math.cos(o.gier * RAD), sg = Math.sin(o.gier * RAD), cn = Math.cos(o.neig * RAD), sn = Math.sin(o.neig * RAD), V = [cg, sn * sg, -cn * sg, 0, cn, sn, sg, -sn * cg, cn * cg]; // Drehen um y, dann Neigen um x
    let nur = false; const loeschen = (w, h) => { gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); };
    gl.uniformMatrix3fv(U.uV, false, V); gl.uniform3f(U.uS, (2 * ma) / o.w, (2 * ma) / o.h, 0); gl.uniform1f(U.uH, k);
    const teil = (n, farbe, m = EIN, t = [0, 0, 0], cut, al = 1, id = 7) => { const c = rgb(farbe); gl.uniform1f(U.uId, nur ? id : 0); gl.bindBuffer(gl.ARRAY_BUFFER, n.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.uniformMatrix3fv(U.uM, false, m); gl.uniform3f(U.uT, ...t); gl.uniform4f(U.uC, ...c, al); gl.uniform3f(U.uCut, 62 * RAD, 88 * RAD, cut ? 1 : 0); gl.uniform3f(U.uK, ...rgb(cut || '#ffffff')); gl.drawArrays(gl.TRIANGLES, 0, n.n); };
    const F = dk ? { st: '#aeb8c6', bl: '#8894a6', sb: '#98a3b3', sf: '#5f6b7c', k: '#c3ccd8', ks: '#c9d1dc' } : { st: '#c4c8cc', bl: '#d3d6d6', sb: '#b9bdc0', sf: '#6f757b', k: '#d0d4d7', ks: '#ecebe4' };
    const ta = Math.tan(s.a * RAD), th = s.th * RAD, rx = umX(th), sz = umZ(-s.a * RAD), null_ = Math.abs(ta) < 0.01, fluid = (t) => (null_ || Math.abs(t) < 0.05 ? C.muted : t * Math.sign(ta) > 0 ? C.tank : C.press);
    const zeichne = () => {
    teil(netz('welle', () => zyl(5, 500, 13, 40, 2)), F.st, rx, [0, 0, 0], null, 1, ID.welle); teil(netz('feder', () => kasten(462, 494, 9, 17.5, -4, 4)), C.V, rx);
    teil(netz('scheibe', () => dreh([[-12, 30], [-12, 134], [-8, 138], [10, 138], [14, 134], [14, 30], [-12, 30]], 72)), C.V, sz, [xw - 22, 0, 0], null, 1, ID.scheibe); [-1, 1].forEach((q) => teil(netz('zapfen', () => zyl(136, 160, 11, 32, 2)), F.st, [0, 0, q, 0, 1, 0, -q, 0, 0], [xw - 22, 0, 0]));
    teil(netz('steuer', () => dreh([[422, 13.5], [422, 126], [436, 126], [436, 13.5], [422, 13.5]], 96)), F.sb, EIN, [0, 0, 0], null, 1, ID.steuer);
    [[12, 168, 1], [192, 348, -1]].forEach(([a, b, q]) => { const c = null_ ? C.muted : fluid(q); teil(netz('niere' + q, () => bogen(421, 437, R - 11, R + 11, a, b)), c); if (!null_) { const zu = c === C.tank; teil(netz('pfeil', () => dreh([[0, 0], [0, 6.5], [30, 6.5], [30, 14], [56, 0]], 28)), c, zu ? [-1, 0, 0, 0, 1, 0, 0, 0, -1] : EIN, [zu ? 500 : 444, 0, -q * R]); } });
    for (let i = 0; i < s.z; i++) { const a = th + (i * 2 * Math.PI) / s.z, y = R * Math.cos(a), z = -R * Math.sin(a), xs = xw + y * ta, xk = xs + 148, t = [xs, y, z], id = rk.toFixed(2);
      teil(netz('kolben' + id, () => dreh([[14, 0], [14, 7], [20, rk - 1.4], [146, rk - 1.4], [148, rk - 3], [148, 0]], 36)), i ? F.k : C.yel, EIN, t, null, 1, ID.kolben); teil(netz('kugel', () => dreh(Array.from({ length: 13 }, (_, q) => [9 - 9 * Math.cos((Math.PI * q) / 12), 9 * Math.sin((Math.PI * q) / 12)]), 28, true)), F.st, EIN, t); teil(netz('schuh', () => zyl(-7, 3, 15, 32, 1.5)), F.sf, sz, t, null, 1, ID.schuh);
      if (422 - xk > 0.5) teil(netz('fluid' + id, () => zyl(0, 1, rk - 0.7, 36)), fluid(Math.sin(a)), [421.5 - xk, 0, 0, 0, 1, 0, 0, 0, 1], [xk, y, z]); }
    const bl = netz('block' + s.z, () => block(232, 421, 13.3, 126, R, rk, s.z));
    if (o.art === 'klar') { if (nur) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); teil(bl, F.bl, rx, [0, 0, 0], null, 0.12); gl.cullFace(gl.BACK); teil(bl, F.bl, rx, [0, 0, 0], null, 0.3); gl.depthMask(true); } else teil(bl, F.bl, rx, [0, 0, 0], o.art === 'schnitt' ? F.ks : null, 1, ID.block);
    };
    // Erst klein mit Bauteilnummern (welches Teil ist wo sichtbar?), dann das Bild
    const wi = Math.min(W, 345), hi = Math.round((wi * o.h) / o.w); const sicht = [o.gier, o.neig, o.zoom, o.art, s.z, s.a, rk, R, W].join(), jetzt = performance.now(), frisch = o.teile && (s._sicht !== sicht || jetzt - s._sichtT > 150);
    if (frisch) { s._sicht = sicht; s._sichtT = jetzt; nur = true; loeschen(wi, hi); zeichne(); if (!idPx || idPx.length !== wi * hi * 4) idPx = new Uint8Array(wi * hi * 4); gl.readPixels(0, 0, wi, hi, gl.RGBA, gl.UNSIGNED_BYTE, idPx); nur = false; }
    loeschen(W, H); zeichne();
    g.x.imageSmoothingQuality = 'high'; g.x.drawImage(cv, o.x, o.y, o.w, o.h);
    const auf = (p) => { const q = p.map((v, i) => v - M[i]), v = [0, 1, 2].map((i) => V[i] * q[0] + V[3 + i] * q[1] + V[6 + i] * q[2]), f = (D / (D - v[2])) * ma; return [o.x + o.w / 2 + v[0] * f, o.y + o.h / 2 - v[1] * f, v[2]]; };
    // Kanten sind geglättet und mischen Nummern: nur gültig, wenn alle Nachbarn gleich sind
    const nr = (x, y) => idPx[(y * wi + x) * 4];
    return { auf, teil: frisch && ((p) => { const q = auf(p), x = Math.floor(((q[0] - o.x) / o.w) * wi), y = Math.floor((1 - (q[1] - o.y) / o.h) * hi); if (x < 1 || y < 1 || x >= wi - 1 || y >= hi - 1) return 0; const v = nr(x, y); return [nr(x - 1, y), nr(x + 1, y), nr(x, y - 1), nr(x, y + 1)].some((q) => q !== v) ? 0 : Math.round((v * 16) / 255); }) };
  };
})();
