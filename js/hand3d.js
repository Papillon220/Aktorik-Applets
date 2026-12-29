/* Räumliche rechte Hand für die Rechte-Hand-Regel (ohne WebGL, läuft auch in Vorschaubildern).
   Handkoordinaten in cm: d = Richtung des Zeigefingers, r = Richtung des Daumens, p = Richtung des Mittelfingers (Handfläche).
   Die Form entsteht als weiche Vereinigung von Gliedern (Abstandsfunktion), daraus wird einmalig ein Dreiecksnetz berechnet. */
(function () {
  'use strict';
  const EA = window.EA;
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  // Glied: Kapsel mit veränderlichem Radius
  const glied = (a, b, ra, rb) => { const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2], q = 1 / (u * u + v * v + w * w); return (x, y, z) => { const X = x - a[0], Y = y - a[1], Z = z - a[2], h = Math.min(1, Math.max(0, (X * u + Y * v + Z * w) * q)), i = X - h * u, j = Y - h * v, k = Z - h * w; return Math.sqrt(i * i + j * j + k * k) - ra - (rb - ra) * h; }; };
  const kette = (p, r) => p.slice(1).map((q, i) => glied(p[i], q, r[i], r[i + 1]));

  const F = {
    daumen: [[2.3, 2.3, 1.0], [4.9, 5.3, 1.1], [5.7, 8.3, 0.8], [5.75, 10.6, 0.55]],
    zeige: [[9.4, 2.9, 0], [13.9, 3.05, -0.12], [16.4, 3.05, 0], [18.3, 3.0, 0.15]],
    mittel: [[9.7, 0.85, 0.05], [10.55, 0.95, 4.7], [10.5, 0.95, 7.5], [10.2, 0.95, 9.7]],
    ring: [[9.2, -1.15, 0.1], [10.5, -1.15, 4.1], [8.0, -1.05, 5.3], [6.1, -0.95, 4.0]],
    klein: [[8.3, -2.95, 0.2], [9.3, -3.0, 3.4], [7.2, -2.85, 4.4], [5.7, -2.7, 3.2]],
  };
  const HAND = [glied([1.0, 1.35, -0.1], [9.0, 2.75, -0.05], 1.35, 1.12), glied([0.9, 0.5, -0.2], [9.2, 0.85, -0.05], 1.4, 1.15), glied([0.9, -0.5, -0.15], [8.8, -1.1, 0], 1.4, 1.1), glied([1.0, -1.2, 0], [7.9, -2.8, 0.15], 1.3, 1.0),
    glied([-6, 0.95, 0], [1.2, 1.0, 0], 1.75, 1.6), glied([-6, -0.95, 0], [1.2, -0.75, 0], 1.7, 1.55), glied([1.8, 1.7, 0.9], [4.7, 4.5, 1.15], 1.55, 1.15), glied([2.0, -1.7, 0.75], [5.6, -2.3, 0.75], 1.25, 0.95), glied([4.9, 3.6, 0.5], [7.6, 3.1, 0.3], 0.75, 0.75)];
  const FING = [[kette(F.daumen, [1.3, 1.08, 0.98, 0.72]), 0.9], [kette(F.zeige, [1.08, 0.92, 0.82, 0.66]), 0.7], [kette(F.mittel, [1.12, 0.97, 0.86, 0.69]), 0.7], [kette(F.ring, [1.08, 0.94, 0.84, 0.68]), 0.6], [kette(F.klein, [0.95, 0.8, 0.72, 0.6]), 0.6]];
  const sdf = (x, y, z) => {
    let a = HAND[0](x, y, z); for (let i = 1; i < HAND.length; i++) a = smin(a, HAND[i](x, y, z), 1.1);
    let rest = 99; for (const [k, w] of FING) { const g0 = k[0](x, y, z), g1 = k[1](x, y, z), g2 = k[2](x, y, z), vorn = smin(g1, g2, 0.22); a = smin(a, g0, w); rest = smin(rest, smin(g0 + 0.02, vorn, 0.3), 0.14); }
    return smin(a, rest, 0.16);
  };

  /* Netz: v = Orte, n = Normalen, f = Farbe (Index) und Verdeckung je Ecke, t = Dreiecke */
  const netz = () => ({ v: [], n: [], o: [], t: [], c: [] });
  function haut(N) { // „surface nets“: je Randzelle ein Punkt
    const h = 0.29, lo = [-4.6, -4.8, -2.4], G = [84, 58, 47], id = (i, j, k) => i + G[0] * (j + G[1] * k), D = new Float32Array(G[0] * G[1] * G[2]), ix = new Int32Array(D.length).fill(-1);
    for (let k = 0; k < G[2]; k++) for (let j = 0; j < G[1]; j++) for (let i = 0; i < G[0]; i++) D[id(i, j, k)] = sdf(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = 0.03;
    for (let k = 0; k < G[2] - 1; k++) for (let j = 0; j < G[1] - 1; j++) for (let i = 0; i < G[0] - 1; i++) {
      const q = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => D[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]); let m = 0, x = 0, y = 0, z = 0;
      for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]), L = (s) => ((a >> s) & 1) + t * (((b >> s) & 1) - ((a >> s) & 1)); x += L(0); y += L(1); z += L(2); m++; }
      if (!m) continue; ix[id(i, j, k)] = N.v.length; let p = [lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h], g;
      for (let r = 0; r < 2; r++) { const s = sdf(...p); g = [sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]), sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]), sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e)]; const l = Math.hypot(...g) || 1; g = g.map((w) => w / l); if (!r) p = p.map((w, a) => w - g[a] * s); }
      const ao = (w) => Math.min(1, Math.max(0, sdf(p[0] + g[0] * w, p[1] + g[1] * w, p[2] + g[2] * w) / w)); N.v.push(p); N.n.push(g); N.o.push(0.5 * ao(0.5) + 0.5 * ao(1.3)); N.c.push(0);
    }
    const quad = (a, b, c, d) => { if (a >= 0 && b >= 0 && c >= 0 && d >= 0) N.t.push([a, b, c], [a, c, d]); };
    for (let k = 1; k < G[2] - 1; k++) for (let j = 1; j < G[1] - 1; j++) for (let i = 1; i < G[0] - 1; i++) { const s = D[id(i, j, k)] < 0, I = (a, b, c) => ix[id(i - a, j - b, k - c)]; if (s !== D[id(i + 1, j, k)] < 0) quad(I(0, 0, 0), I(0, 1, 0), I(0, 1, 1), I(0, 0, 1)); if (s !== D[id(i, j + 1, k)] < 0) quad(I(0, 0, 0), I(1, 0, 0), I(1, 0, 1), I(0, 0, 1)); if (s !== D[id(i, j, k + 1)] < 0) quad(I(0, 0, 0), I(1, 0, 0), I(1, 1, 0), I(0, 1, 0)); }
  }
  // Drehkörper entlang einer Achse: profil = [[Weg, Radius], …]; u, w spannen den Querschnitt auf (Länge = Streckung)
  function dreh(N, o, ax, u, w, profil, c, m = 26) {
    const add = (s, r, nr, na) => { const b = N.v.length; for (let i = 0; i < m; i++) { const f = (2 * Math.PI * i) / m, cu = Math.cos(f), sw = Math.sin(f); N.v.push([0, 1, 2].map((q) => o[q] + ax[q] * s + (u[q] * cu + w[q] * sw) * r)); const nn = [0, 1, 2].map((q) => (u[q] * cu + w[q] * sw) * nr + ax[q] * na), l = Math.hypot(...nn) || 1; N.n.push(nn.map((x) => x / l)); N.o.push(1); N.c.push(c); } return b; };
    for (let k = 1; k < profil.length; k++) { const [s0, r0] = profil[k - 1], [s1, r1] = profil[k], a = add(s0, r0, s1 - s0, r0 - r1), b = add(s1, r1, s1 - s0, r0 - r1); for (let i = 0; i < m; i++) { const j = (i + 1) % m; N.t.push([a + i, a + j, b + j], [a + i, b + j, b + i]); } }
  }
  const nagel = (N, o, ax, u, w, a, b, c) => dreh(N, o, ax, u.map((x) => x * b), w.map((x) => x * c), Array.from({ length: 11 }, (_, i) => { const f = Math.PI * (i / 10); return [-a * Math.cos(f), Math.sin(f) ** 0.75]; }), 1);
  const pfeil = (N, o, ax, L, c) => { const u = ax[0] ? [0, 1, 0] : [1, 0, 0], w = ax[2] ? [0, 1, 0] : [0, 0, 1]; dreh(N, o, ax, u, w, [[0, 0], [0, 0.24], [L - 2, 0.24], [L - 2, 0.72], [L, 0]], c); };
  const ACH = [[0, 1, 0], [1, 0, 0], [0, 0, 1]]; // Daumen (I), Zeigefinger (B), Mittelfinger (F)
  const START = [[5.75, 11.7, 0.5], [19.3, 3.0, 0.2], [10.1, 0.95, 10.7]], LP = 5.6, O0 = [9.5, 3, 0.5], LO = 11;
  let H = null, A = null;
  function bauen() {
    const N = netz(); haut(N);
    dreh(N, [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1].map((x) => x * 0.76), [[-7, 0], [-7, 3.2], [-3.6, 3.1], [-3.4, 3.35], [-2.1, 3.35], [-1.9, 3.1], [-1.9, 0]], 2, 40);
    nagel(N, [17.75, 3.02, -0.5], [0.99, -0.02, 0.12], [0, 1, 0], [-0.12, 0, 0.99], 0.68, 0.46, 0.24); nagel(N, [10.98, 0.95, 9.05], [-0.13, 0, 0.99], [0, 1, 0], [0.99, 0, 0.13], 0.68, 0.49, 0.24); nagel(N, [5.45, 10.1, -0.1], [0.02, 0.99, -0.12], [0.93, 0, -0.36], [0.36, 0.1, 0.93], 0.78, 0.56, 0.26);
    ACH.forEach((a, i) => pfeil(N, START[i], a, LP, 3 + i)); H = N;
    A = netz(); ACH.forEach((a, i) => pfeil(A, O0, a, LO, 3 + i));
  }

  /* Zeichnen mit Tiefenpuffer. achsen = [i, b, f] als Einheitsvektoren im Raum, proj(v) → [rechts, oben, Tiefe] */
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const Q = 1.6; let cv = null, ctx, img, px, zb;
  EA.hand3d = (g, { achsen: [i, b, f], proj, cx, cy, k, mitHand, farben, B = 600, T = 540 }) => {
    if (!H) bauen();
    const W = Math.round(B * Q), Hh = Math.round(T * Q);
    if (!cv) { cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; ctx = cv.getContext('2d'); img = ctx.createImageData(W, Hh); px = new Uint32Array(img.data.buffer); zb = new Float32Array(W * Hh); }
    px.fill(0); zb.fill(1e9);
    const N = mitHand ? H : A, M = mitHand ? [8.6, 4.2, 3.2] : [13, 6.5, 4], raum = (v) => proj([0, 1, 2].map((q) => v[0] * b[q] + v[1] * i[q] + v[2] * f[q]));
    const eD = raum([1, 0, 0]), eR = raum([0, 1, 0]), eP = raum([0, 0, 1]), tr = (v, q) => v[0] * eD[q] + v[1] * eR[q] + v[2] * eP[q];
    const m = N.v.length, X = new Float32Array(m), Y = new Float32Array(m), Z = new Float32Array(m), n0 = new Float32Array(m), n1 = new Float32Array(m), n2 = new Float32Array(m), kq = k * Q, x0 = cx * Q, y0 = cy * Q;
    for (let q = 0; q < m; q++) { const v = N.v[q], w = [v[0] - M[0], v[1] - M[1], v[2] - M[2]]; X[q] = x0 + tr(w, 0) * kq; Y[q] = y0 - tr(w, 1) * kq; Z[q] = tr(w, 2); n0[q] = tr(N.n[q], 0); n1[q] = tr(N.n[q], 1); n2[q] = tr(N.n[q], 2); }
    const FA = [['#f3c7a3', '#a8603f'], ['#fbe3d6', '#cf9a85'], ['#4f6d92', '#22344b'], ...farben.map((c) => [c, null])].map(([a, d]) => { const p = rgb(a); return [p, d ? rgb(d) : p.map((x) => x * 0.45)]; });
    const L = [-0.42, 0.62, -0.66];
    for (const [a, c, d] of N.t) {
      const ax = X[a], ay = Y[a], bx = X[c], by = Y[c], dx = X[d], dy = Y[d], ar = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); if (Math.abs(ar) < 1e-6) continue;
      const u0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))), u1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, dx))), v0 = Math.max(0, Math.ceil(Math.min(ay, by, dy))), v1 = Math.min(Hh - 1, Math.floor(Math.max(ay, by, dy))), co = N.c[a], [hell, dun] = FA[co], ia = 1 / ar;
      for (let y = v0; y <= v1; y++) for (let x = u0; x <= u1; x++) {
        const w1 = ((x - ax) * (dy - ay) - (y - ay) * (dx - ax)) * ia, w2 = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * ia, w0 = 1 - w1 - w2; if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const z = w0 * Z[a] + w1 * Z[c] + w2 * Z[d], p = y * W + x; if (z >= zb[p]) continue; zb[p] = z;
        let r = w0 * n0[a] + w1 * n0[c] + w2 * n0[d], s = w0 * n1[a] + w1 * n1[c] + w2 * n1[d], t = w0 * n2[a] + w1 * n2[c] + w2 * n2[d]; const l = 1 / (Math.sqrt(r * r + s * s + t * t) || 1); r *= l; s *= l; t *= l; if (t > 0) { r = -r; s = -s; t = -t; }
        const o = w0 * N.o[a] + w1 * N.o[c] + w2 * N.o[d], li = r * L[0] + s * L[1] + t * L[2]; let e = Math.max(0, 0.42 + 0.62 * li) * (0.45 + 0.55 * o); e = Math.min(1, e * 1.05); if (co < 3 && t > -0.32) e *= 0.45 + (0.55 * -t) / 0.32; const gl = co < 2 ? 22 * Math.max(0, li) ** 14 : co === 2 ? 0 : 40 * Math.max(0, li) ** 10;
        px[p] = 0xff000000 | (Math.min(255, dun[2] + (hell[2] - dun[2]) * e + gl) << 16) | (Math.min(255, dun[1] + (hell[1] - dun[1]) * e + gl) << 8) | Math.min(255, dun[0] + (hell[0] - dun[0]) * e + gl);
      }
    }
    // Konturen an Tiefensprüngen
    const kon = EA.dark() ? 0xff1a2a44 : 0xff24385c; for (let y = 1; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x, z = zb[p]; if (z > 1e8) continue; const q = Math.max(zb[p - 1], zb[p + 1], zb[p - W], zb[p + W]); if (q - z > 0.7) px[p] = kon; }
    ctx.putImageData(img, 0, 0); g.x.imageSmoothingQuality = 'high'; g.x.drawImage(cv, 0, 0, B, T);
    // Pfeilspitzen für die Beschriftung
    return ACH.map((a, q) => { const s = mitHand ? START[q] : O0, l = (mitHand ? LP : LO) + 1.5, w = [0, 1, 2].map((e) => s[e] + a[e] * l - M[e]); return [cx + tr(w, 0) * k, cy - tr(w, 1) * k]; });
  };
})();
