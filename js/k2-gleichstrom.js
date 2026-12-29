/* Kapitel 2: Gleichstrommotor – Kommutierung, Simulationsmodell und Arbeitsbereiche, Vier-Quadranten-Steller */
(function () {
  'use strict';
  const EA = window.EA, { clamp, n, mod, sgn, RAD } = EA;

  /* ---------------- Kommutierung und Drehmomentverlauf ---------------- */
  const schleifen = (s) => (s.komm ? s.m : 1);
  const strom = (s, w) => (s.komm ? (Math.cos(w * RAD) >= 0 ? 1 : -1) : 1); // Leiter ①: +1 = ⊙
  const Mdc = (s, phi) => { const m = schleifen(s); let M = 0; for (let k = 0; k < m; k++) { const w = phi + (k * 180) / m; M += strom(s, w) * Math.cos(w * RAD); } return M; }; // bezogen auf 2·I·l·B·r
  EA.add({
    id: 'gleichstrommotor', kap: 2, kurz: 'Gleichstrommotor', titel: 'Gleichstrommotor: Kommutierung und Drehmomentverlauf', thumb: { werte: { m: 1 }, t: 0.75 },
    ctl: [
      { h: 'Aufbau', it: [
        { ty: 'seg', k: 'komm', v: true, l: 'Stromwendung', o: [[false, 'Ohne Kommutator'], [true, 'Mit Kommutator']] },
        { ty: 'seg', k: 'm', v: 1, l: 'Leiterschleifen über den Umfang', o: [[1, '1'], [2, '2'], [3, '3'], [6, '6'], [12, '12']], vis: (s) => s.komm },
        { ty: 'chk', k: 'kraft', v: true, l: 'Kräfte anzeigen' }, { ty: 'chk', k: 'zerl', v: false, l: 'Zerlegung in $F_t$ und $F_r$' }] },
      { h: 'Bewegung', it: [
        { ty: 'seg', k: 'frei', v: false, o: [[false, 'Konstante Drehzahl'], [true, 'Freie Bewegung']], on: (s) => { s.w = 0; } },
        { ty: 'range', k: 'om', v: 60, l: 'Drehgeschwindigkeit', min: 10, max: 240, st: 10, u: '°/s', vis: (s) => !s.frei },
        { ty: 'btns', o: [['Aus φ = 20° loslassen', (s) => { s.phi = 20; s.w = 0; s.frei = true; s.play = true; }], ['φ = 90°', (s) => { s.phi = 90; s.w = 0; s.play = false; }]] },
        { ty: 'hint', t: 'Freie Bewegung: Ohne Kommutator pendelt sich die Schleife bei $φ$ = 90° ein. Mit einer Schleife und Kommutator läuft der Motor aus dieser Stellung nicht an.' }] },
    ],
    init(s) { s.phi = 0; s.w = 0; },
    step(s, dt) { if (s.frei) { s.w += ((260 * Mdc(s, s.phi)) / schleifen(s) - s.w * 0.9) * dt; s.phi += s.w * dt; } else s.phi += s.om * dt; },
    draw(g, s) {
      const C = g.c, cx = 270, cy = 270, R = 138, m = schleifen(s), phi = s.phi;
      g.rect(100, 22, 340, 38, { fill: C.N }); g.text('N', cx, 41, { al: 'c', c: '#fff', size: 21, b: 1 }); g.rect(100, 480, 340, 38, { fill: C.S }); g.text('S', cx, 499, { al: 'c', c: '#fff', size: 21, b: 1 });
      for (let i = 0; i < 6; i++) g.arrow(120 + i * 60, 62, 120 + i * 60, 477, { c: C.N, w: 2 }); g.m('\\u{B}', 136, 96, { c: C.N, size: 22, bg: true });
      g.circ(cx, cy, R, { c: C.ink2, w: 1.4, dash: [6, 5] });
      if (m > 3) g.circ(cx, cy, R - 20, { fill: C.fill, c: C.ink2, w: 1 });
      const P = []; for (let k = 0; k < m; k++) { const w = phi + (k * 180) / m, i = strom(s, w); P.push([w, i], [w + 180, -i]); }
      if (m <= 3) P.forEach(([w]) => { const a = g.pol(cx, cy, R, w); g.line(cx, cy, a[0], a[1], { c: C.muted, w: m === 1 ? 8 : 5 }); });
      const r = m > 3 ? 12 : 17;
      P.forEach(([w, i], q) => { const a = g.pol(cx, cy, R, w); // Kraft: ⊙ nach rechts, ⊗ nach links
        if (s.kraft) { const L = 88 * i, one = m === 1; g.arrow(a[0], a[1], a[0] + L, a[1], { c: C.red, w: m > 3 ? 2 : 3.4 }); const u = (Math.cos(w * RAD) > 0 ? 1 : -1) * (i * Math.sin(w * RAD) >= 0 ? 1 : -1); if (one) g.m(q ? 'F_{2}' : 'F_{1}', ...(s.zerl ? [a[0] + L + 20 * i, a[1] - 14] : [a[0] + L * 0.62, a[1] + 19 * u]), { al: 'c', c: C.red, size: 21, frei: true });
          if (s.zerl && one) { const c = Math.cos(w * RAD), sn = Math.sin(w * RAD), T = [a[0] + L * c * c, a[1] + L * c * sn], Q = [a[0] + L * sn * sn, a[1] - L * sn * c]; g.arrow(a[0], a[1], ...T, { c: C.green, w: 3 }); g.arrow(a[0], a[1], ...Q, { c: C.muted, w: 3 }); g.line(...T, a[0] + L, a[1], { c: C.muted, w: 1, dash: [4, 4] }); g.line(...Q, a[0] + L, a[1], { c: C.muted, w: 1, dash: [4, 4] }); if (Math.abs(c) > 0.35) g.m(q ? 'F_{t,2}' : 'F_{t,1}', T[0] + (q ? -20 : 20), T[1] + (q ? -8 : 16), { al: 'c', c: C.green, size: 19, bg: true }); } }
        g.cond(a[0], a[1], r, -i, { w: m > 3 ? 1.8 : 2.6 }); });
      if (m === 1) { [1, 2].forEach((z, q) => { // Ziffer neben dem Leiter, nie auf dem waagrechten Kraftpfeil
          const w = mod(phi + q * 180 + 90, 360) - 90, o = w < 90 ? clamp(w, -48, 48) : 180 + clamp(w - 180, -48, 48), a = g.pol(cx, cy, R, w), b = g.pol(0, 0, 35, o); g.text(z, a[0] + b[0], a[1] + b[1], { al: 'c', size: 22, b: 1, frei: true }); });
        g.line(cx, cy, cx, cy - 92, { c: C.muted, w: 1.3 }); const d = mod(phi, 360); g.carr(cx, cy, 80, 0, d, { c: C.muted, w: 1.6 }); if (d > 12) g.m('φ', ...g.pol(cx, cy, 98, d / 2), { al: 'c', c: C.ink2, size: 21, bg: true }); }
      if (s.komm) { // Bürsten fest, Kommutator dreht mit
        const rk = 46, sg = 180 / m; for (let k = 0; k < 2 * m; k++) { const a = phi - sg / 2 + k * sg, on = [0, 180].some((b) => Math.abs(mod(b - a - sg / 2 + 180, 360) - 180) < sg / 2); g.sector(cx, cy, 20, rk, a + 3, a + sg - 3, { fill: on ? C.V : C.fill2, c: C.ink, w: 1.2 }); }
        g.rect(cx - 9, cy - rk - 26, 18, 25, { fill: C.ink }); g.rect(cx - 9, cy + rk + 1, 18, 25, { fill: C.ink });
      }
      g.circ(cx, cy, 13, { fill: C.ink }); const M = Mdc(s, phi) / m; if (Math.abs(M) > 0.03) { g.carr(cx, cy, R + 62, M > 0 ? 24 : -24, M > 0 ? 24 + 46 * M : -24 + 46 * M, { c: C.green, w: 4, s: 16 }); g.m('M', ...g.pol(cx, cy, R + 62, M > 0 ? 16 : -16), { al: 'c', c: C.green, size: 23, frei: true }); }
      const f = (x) => Mdc(s, x) / m, ph = mod(phi, 360), top = 1.25;
      g.text(' über dem Drehwinkel', 575 + g.text('Drehmoment M', 575, 36, { size: 17, b: 1, c: C.green }), 36, { size: 17, b: 1 });
      g.plot({ x: 575, y: 84, w: 350, h: 240, fs: 14, xr: [0, 360], yr: [-top, top], xt: [0, 90, 180, 270, 360], yt: [-1, 0, 1], xl: 'φ / °', yl: 'M / M_{max}', series: [...(s.komm ? [{ f: (x) => Math.cos(x * RAD), c: C.muted, w: 1.8, dash: [6, 5], l: 'ohne Komm.' }] : []), { f, n: 720, c: C.green, w: 3, l: s.komm ? 'mit Komm.' : 'ohne Komm.' }], v: [[ph, C.muted, 1.2, [4, 4]]], pts: [[ph, f(ph), C.green, 8]] });
      let mn = 9, mx = -9; for (let x = 0; x < 360; x += 0.5) { const v = f(x); mn = Math.min(mn, v); mx = Math.max(mx, v); } s.well = s.komm ? (mx - mn) / mx : NaN;
      if (m === 1) { g.m(s.komm ? ' = 2 · I · l · B · |cos(φ)| · r' : ' = 2 · I · l · B · cos(φ) · r', 575 + g.m('M', 575, 405, { size: 23, c: C.green }), 405, { size: 23 }); g.text(s.komm ? 'Stromrichtung wechselt bei φ = 90° und 270°' : 'Vorzeichenwechsel bei φ = 90° und 270°', 575, 440, { size: 16, c: C.ink2 }); }
      else { g.text(`${m} Schleifen, ${2 * m} Kommutatorsegmente`, 575, 400, { size: 17 }); g.lines([`Schwankung ${n(s.well * 100, 1)} % des Maximums`, 'Motor läuft in jeder Stellung an'], 575, 430, { size: 15, c: C.ink2 }); }
    },
    info(s) { const p = mod(s.phi, 360); return [['Drehwinkel $φ$', n(p, 0), '°'], ['Strom in Leiter 1', strom(s, p) > 0 ? '⊙' : '⊗', strom(s, p) > 0 ? 'heraus' : 'hinein'], ['Drehmoment $M/M_{max}$', `<span style="color:${EA.PAL[EA.dark() ? 'dark' : 'light'].green}">${n(Mdc(s, p) / schleifen(s), 2)}</span>`], ['Schwankung', s.komm ? n(s.well * 100, 1) : '–', s.komm ? '%' : '']]; },
    formeln: ['M_1 = F_1 cos(φ) r = I l B cos(φ) r', 'M = 2 · M_1 = 2 · I l B cos(φ) r', 'z_P = \\frac{p}{2}'],
    merke: ['Für eine kontinuierliche Drehung muss die Stromrichtung bei $φ$ = π/2 und $φ$ = 3π/2 umgekehrt werden.', 'Diese Aufgabe übernimmt der Kommutator (Pol- oder Stromwender).', 'Mehr Schleifen: höheres Drehmoment, geringere Schwankung, sicherer Anlauf.'],
  });

  /* ---------------- Simulationsmodell, Arbeitsbereiche, Feldschwächung (Motor aus Übung 1.3) ---------------- */
  const M = { R: 27.5, L: 0.1, J: 0.002, c: 0.5, Umax: 180, Imax: 2.5, Mn: 0.55 };
  const U2n = 60 / (2 * Math.PI);
  const nU = (Mo, U, c) => (U / c - (M.R / c / c) * Mo) * U2n; // Drehzahl für Moment, Spannung, Konstante
  const Mmax = M.c * M.Imax, nOF = nU(Mmax, M.Umax, M.c), n0 = nU(0, M.Umax, M.c), nn = nU(M.Mn, M.Umax, M.c);
  /* Stationaritätsbedingungen: geprüft wird die rechte Seite der jeweiligen DGL mit den angezeigten Größen.
     Schwellen 2 mV und 2 mNm: Die Drehzahl liegt dann höchstens rund 0,2 % neben dem Endwert. */
  const NULL = ['= 0 \\t{(stationär)}', true];
  const statEl = (s) => { const e = s.U - (M.c * s.phi / 100) * s.w - M.R * s.i; return Math.abs(e) < 0.002 ? NULL : s.lim && Math.abs(s.i) > M.Imax - 1e-6 && e * s.i > 0 ? ['\\t{(}i_A \\t{begrenzt)}', false] : null; };
  const statMe = (s) => { const Mo = (M.c * s.phi / 100) * s.i; return Math.abs(Mo - s.ML * (sgn(s.w) || sgn(Mo) || 1)) < 0.002 ? NULL : s.w === 0 && Math.abs(Mo) < s.ML ? ['\\t{(Stillstand)}', false] : null; };
  EA.add({
    id: 'gleichstrommotor-simulation', kap: 2, kurz: 'DC-Motor: Simulation & Arbeitsbereiche', titel: 'Fremderregter Gleichstrommotor: Simulation, Arbeitsbereiche, Feldschwächung', uebung: '1.3 und 3.1', thumb: { werte: { ML: 0.5 }, t: 2 },
    ctl: [
      { h: 'Eingangsgrößen', it: [{ ty: 'range', k: 'U', v: 140, l: 'Ankerspannung $u_A$', min: 0, max: 180, st: 5, u: 'V' }, { ty: 'range', k: 'ML', v: 0.4, l: 'Lastmoment $M_L$', min: 0, max: 3, st: 0.05, d: 2, u: 'Nm' }, { ty: 'range', k: 'phi', v: 100, l: 'Erregerfluss $Φ_E/Φ_{E,n}$', min: 35, max: 100, st: 1, u: '%' }, { ty: 'chk', k: 'lim', v: true, l: 'Strombegrenzung $I_{max}$ = 2,5 A' }] },
      { h: 'Betriebspunkte', it: [{ ty: 'btns', o: [['Anlauf', (s) => { Object.assign(s, { U: 180, ML: 0.3, phi: 100, w: 0, i: 0, h: [], play: true }); }], ['Leerlauf', (s) => Object.assign(s, { U: 180, ML: 0, phi: 100 })], ['Bemessungspunkt', (s) => Object.assign(s, { U: 180, ML: M.Mn, phi: 100 })], ['Volles Moment', (s) => Object.assign(s, { U: 180, ML: 1.25, phi: 100, lim: true })], ['Feldschwächung', (s) => Object.assign(s, { U: 180, ML: 0.4, phi: 45 })], ['Überlast', (s) => Object.assign(s, { U: 180, ML: 1.6, phi: 100, lim: true })]] }, { ty: 'hint', t: 'Das Lastmoment wirkt wie Reibung stets gegen die Bewegung.' }] },
      { h: 'Diagramm', it: [{ ty: 'chk', k: 'nat', v: true, l: 'Kennlinie ohne Strombegrenzung' }, { ty: 'chk', k: 'dauer', v: true, l: 'Dauerbetriebsbereich' }] },
    ],
    init(s) { s.w = 0; s.i = 0; s.ph = 0; s.sp1 = []; },
    step(s, dt) {
      const N = Math.ceil(dt / 0.0005), h = dt / N, c = (M.c * s.phi) / 100;
      for (let k = 0; k < N; k++) {
        s.i += ((s.U - c * s.w - M.R * s.i) / M.L) * h; if (s.lim) s.i = clamp(s.i, -M.Imax, M.Imax);
        const Mo = c * s.i; if (Math.abs(s.w) < 0.5 && Math.abs(Mo) <= s.ML) s.w = 0; else { const w = s.w + ((Mo - s.ML * (sgn(s.w) || sgn(Mo))) / M.J) * h; s.w = s.w && sgn(w) !== sgn(s.w) ? 0 : w; }
        s.ph += (s.w / RAD) * h * 0.02;
      }
      EA.rec(s, { n: s.w * U2n, i: s.i, M: c * s.i, ui: c * s.w }, 6);
    },
    draw(g, s) {
      const C = g.c, c = (M.c * s.phi) / 100, Mo = c * s.i, no = s.w * U2n, nmax = 6000, dmax = 3.4;
      const p = [[0, Mmax], [nOF, Mmax]], fw = [[nOF, Mmax]]; for (let x = nOF; x <= nmax; x += 60) fw.push([x, (Mmax * nOF) / x]);
      const D = (x) => 0.72 - 0.17 * (x / nn) ** 2, d = [[0, 0]]; for (let x = 0; x <= nn; x += 40) d.push([x, D(x)]); d.push([nn, M.Mn], [n0, 0]);
      const A = [[0, 0], ...p, [n0, 0]], px = 62, py = 40, pw = 470, ph = 420;
      const q = g.plot({ x: px, y: py, w: pw, h: ph, fs: 14, xr: [0, nmax], yr: [0, dmax], yt: [0, 0.5, 1, 1.5, 2, 2.5, 3], xl: 'Drehzahl n_{Mo} / min^{−1}', yl: 'Drehmoment M_{Mo} / Nm', yo: 44, series: [{ pts: [...fw, [nmax, 0]], fill: C.wash }, { pts: A, fill: C.fill }, ...(s.dauer ? [{ pts: d.slice(1), fill: C.fill2 }] : []),
        ...(s.nat ? [{ f: (x) => (M.Umax - (M.c * x) / U2n) * M.c / M.R, c: C.N, dash: [7, 5], w: 2 }] : []), { pts: p, c: C.ink, w: 2.6 }, { pts: [[nOF, Mmax], [n0, 0]], c: C.ink, w: 2.6 }, { pts: fw, c: C.V, w: 2.6, dash: [8, 5] },
        { f: (x) => Math.min(s.lim ? c * M.Imax : 99, ((s.U - (c * x) / U2n) * c) / M.R), n: 400, c: C.red, w: 2.2 }], hl: s.ML ? [[s.ML, C.green, [5, 4]]] : [], pts: [...(s.dauer ? [[nn, M.Mn, C.ink, 6]] : []), [no, Mo, C.red, 8]] });
      g.text('①', q.X(900), q.Y(Mmax), { al: 'c', size: 18, bg: C.fill }); g.text('②', q.X((nOF + n0) / 2 + 60), q.Y(Mmax / 2) - 6, { al: 'c', size: 18, bg: true }); if (s.dauer) { g.text('③', q.X(500), q.Y(D(500)), { al: 'c', size: 18, bg: C.fill2 }); g.text('Dauerbetriebsbereich', q.X(1150), q.Y(0.28), { al: 'c', size: 14 }); }
      g.text('Arbeitsbereich', q.X(950), q.Y(1.0), { al: 'c', size: 15 }); g.text('Feldschwächbereich', q.X(4650), q.Y(0.26), { al: 'c', size: 14 }); if (s.ML) g.m('M_{L}', px + pw - 6, q.Y(s.ML) + 14, { al: 'r', c: C.green, size: 18 }); if (s.nat) g.text('M_{St} = 3,27 Nm', q.X(110) + 8, q.Y(3.27) - 4, { size: 14, c: C.N });
      g.text('n_{0} = 3438 min^{−1}', q.X(n0) + 8, q.Y(0) - 11, { size: 13, c: C.ink2 });
      g.lines(['① Stromgrenze', '② Spannungsgrenze', '③ Dauerbetrieb (qualitativ)'], 330, 92, { size: 14, c: C.ink2 }); g.line(331, 163, 356, 163, { c: C.red, w: 2.4 }); g.text('Aktuelle Kennlinie (u_{A}, Φ_{E})', 362, 163, { size: 13, c: C.ink2 });
      // Ersatzschaltbild mit Mechanik wie in der Vorlesung: Ankerkreis, Motor, Welle, Trägheit
      const xk = 594, xn = 708, y0 = 84, yo = 226, yu = 298, ya = 262, w2 = { w: 2 }, kl = (x, y) => g.circ(x, y, 4.5, { fill: C.bg, w: 1.8 });
      const bogen = (x, a, b, rad, von, bis, o) => { const P = (q) => [x + a * Math.cos(q * RAD), ya + b * Math.sin(q * RAD)], N = 24, d = bis - von; if (Math.abs(d) < 14) return; const p = []; for (let k = 0; k <= N; k++) p.push(P(von + (d * k) / N)); const z = p[N], v = P(bis - Math.sign(d) * 13); g.poly(p.slice(0, N - 1), o); g.head(...z, Math.atan2(z[1] - v[1], z[0] - v[0]), rad, o.c); };
      const zyl = (x, L, a, b, o, vorn) => { const X = g.x; X.beginPath(); X.moveTo(x, ya - b); X.lineTo(x + L, ya - b); X.ellipse(x + L, ya, a, b, 0, -Math.PI / 2, Math.PI / 2); X.lineTo(x, ya + b); X.ellipse(x, ya, a, b, 0, Math.PI / 2, 1.5 * Math.PI); g.end({ fill: o, w: 1.6 }); if (vorn) g.ell(x, ya, a, b, 0, { fill: vorn, w: 1.6 }); };
      g.line(xk, y0, xn, y0, w2); g.line(xn, y0, xn, yo, w2); g.line(xn, yo, 752, yo, w2); g.line(xk, yu, 752, yu, w2); [[xk, y0], [xk, yu], [xn, yo], [xn, yu]].forEach((p) => kl(...p));
      g.rect(646, y0 - 9, 44, 18, { fill: C.bg, w: 2 }); g.m('R_{A}', 668, y0 - 26, { al: 'c' }); g.rect(xn - 9, 118, 18, 48, { fill: C.ink }); g.m('L_{A}', xn + 18, 142); g.arrow(604, y0 - 14, 636, y0 - 14, { w: 2, s: 12 }); g.m('i_{A}', 620, y0 - 34, { al: 'c' });
      g.arrow(xk, y0 + 14, xk, yu - 14, { w: 2 }); g.m('u_{A}', xk + 10, 186); g.arrow(xn, yo + 10, xn, yu - 9, { w: 2, s: 12 }); g.m('u_{i}', xn - 11, ya, { al: 'r' });
      // Mechanik: Marken auf Welle und Trägheit zeigen die Drehung, die Bögen wachsen mit M und ω
      const mk = (x, L, a, b, o) => { for (let k = 0; k < 2; k++) { const q = (s.ph + k * 180) * RAD; if (Math.cos(q) > 0.05) { const x1 = x + a * Math.cos(q), y1 = ya + b * Math.sin(q); g.line(x1, y1, x1 + L, y1, o); } } };
      zyl(882, 32, 11, 50, C.fill, C.fill); { const q = s.ph * RAD, d = [10 * Math.cos(q), 47 * Math.sin(q)]; g.line(882 - d[0], ya - d[1], 882 + d[0], ya + d[1], { c: C.V, w: 4 }); } mk(882, 32, 11, 50, { c: C.V, w: 4 }); zyl(815, 67, 3.5, 13, C.line2); mk(815, 67, 3.5, 13, { c: C.V, w: 2.5 }); zyl(752, 70, 13, 54, C.fill2, C.fill); g.m('J_{T}', 911, ya, { al: 'c', frei: true });
      const Mw = s.w ? s.ML : Math.min(s.ML, Math.abs(Mo)), sp = (x, m) => (x ? 26 + 44 * clamp(Math.abs(x) / m, 0, 1) : 0), sm = sp(Math.abs(Mo) > 0.004 ? Mo : 0, Mmax) * (sgn(Mo) || 1), so = sp(s.w, nOF / U2n), sl = sp(Mw, Mmax);
      bogen(845, 14, 44, 13, -sm, sm, { c: C.red, w: 2.6 }); g.m('M_{Mo}', 853, 196, { al: 'c', c: C.red });
      bogen(921, 14, 62, 13, -so, so, { c: C.N, w: 2.6 }); g.m('ω_{Mo}', 926, 342, { al: 'c', c: C.N });
      bogen(938, 14, 50, 13, sl, -sl, { c: C.green, w: 2.6 }); if (s.ML) g.m('M_{L}', 940, 190, { al: 'c', c: C.green });
      // Fremderregung
      const f = s.phi / 100; g.rect(760, 146, 56, 24, { fill: C.N, w: 1 }); g.text('N', 788, 158, { al: 'c', c: '#fff', b: 1 }); for (let k = -1; k < 2; k++) g.arrow(788 + k * 19, 172, 788 + k * 19, 200, { c: C.N, w: 0.8 + 2.2 * f, s: 9 }); g.m('Φ_{E}', 788, 128, { al: 'c', c: C.N });
      g.m(`u_{i} = ${n(c * s.w, 0)} V     i_{A} = ${n(s.i, 2)} A`, 765, 410, { al: 'c', size: 19 }); const grenz = s.lim && s.i >= M.Imax - 0.01; g.text(grenz ? 'Strombegrenzung aktiv' : s.phi < 99 ? 'Betrieb mit Feldschwächung' : Math.abs(s.w) < 0.1 ? 'Stillstand' : 'Betrieb ohne Feldschwächung', 765, 446, { al: 'c', size: 16, b: 1, c: grenz ? C.red : C.ink2 });
    },
    info(s) { const c = (M.c * s.phi) / 100, Mo = c * s.i; return [['Drehzahl $n_{Mo}$', n(s.w * U2n, 0), 'min⁻¹'], ['Motordrehmoment $M_{Mo}$', n(Mo, 2), 'Nm'], ['Ankerstrom $i_A$', n(s.i, 2), 'A'], ['Induzierte Spannung $u_i$', n(c * s.w, 1), 'V'], ['Mech. Leistung', n(Mo * s.w, 0), 'W'], ['Verlustleistung $R_A i_A^2$', n(M.R * s.i ** 2, 0), 'W'], ['Leerlaufdrehzahl bei $u_A$', n(nU(0, s.U, c), 0), 'min⁻¹']]; },
    plots: [
      { h: 'Drehzahl', cfg: (s, C) => EA.tp(s, 6, [0, Math.max(4000, ...(s._h || []).map((e) => e.n * 1.05))], [['n', C.N, 'n_{Mo} / min^{−1}']], { lm: 54 }) },
      { h: 'Strom und Drehmoment', cfg: (s, C) => EA.tp(s, 6, [0, s.lim ? 3 : 7], [['i', C.V, 'i_{A} / A'], ['M', C.red, 'M_{Mo} / Nm']]) },
      { h: 'Grenzkennlinien', cfg: (s, C) => { const u = (x) => (x < nOF ? (M.R * M.Imax + (M.c * x) / U2n) / M.Umax : 1), m = (x) => (x < nOF ? 1 : nOF / x); return { xr: [0, 5000], yr: [0, 1.15], xl: 'n_{Mo} / min^{−1}', yl: 'normiert', bands: [[nOF, 5000]], series: [{ f: u, c: C.ink, l: 'U_{A}' }, { f: m, c: C.N, l: 'M_{max}', dash: [6, 4] }, { f: (x) => (x * m(x)) / nOF, c: C.V, l: 'P_{Mo}', dash: [6, 4] }], v: [[clamp(s.w * U2n, 0, 5000), C.red]] }; } },
    ],
    formeln: [{ f: 'L_A \\frac{\\t{d}i_A}{\\t{d}t} = u_A − u_i − i_A R_A', zu: statEl }, 'u_i = c_{Mo} · ω_{Mo},   M_{Mo} = c_{Mo} · i_A', { f: 'J_T \\frac{\\t{d}ω_{Mo}}{\\t{d}t} = M_{Mo} − M_L', zu: statMe }, 'n_{Mo} = \\frac{U_A}{2π c_{Mo}} − \\frac{R_A}{2π c_{Mo}^2} M_{Mo}', 'M_{Mo,max} = \\frac{n_n}{n_{Mo}} M_n   \\t{(Feldschwächung)}', ['Motor aus Übung 1.3: $c_T$ = 0,5 Nm/A, $R_A$ = 27,5 Ω, $U_{A,max}$ = 180 V. Angenommen: $L_A$ = 0,1 H, $J$ = 0,002 kg m².'], ['Bei begrenztem Strom senkt der Stromregler die Ankerspannung unter den eingestellten Wert $u_A$. Im Stillstand hält die Last nur mit $M_{Mo}$ dagegen, auch wenn $M_L$ größer eingestellt ist.']],
    merke: ['Stationär sind beide Ableitungen null: $u_A = u_i + i_A R_A$ und $M_{Mo} = M_L$.', 'Die Drehzahl wird über die Ankerspannung gesteuert, das Lastmoment bestimmt den Strom.', 'Weniger Erregerfluss: höhere Leerlaufdrehzahl, aber weniger Drehmoment pro Ampere.', 'Im Feldschwächbereich sinkt das maximale Drehmoment umgekehrt proportional zur Drehzahl.'],
  });

  /* ---------------- Vier-Quadranten-Steller ---------------- */
  const Z = [null, [1, 0, 1, 0], [1, 0, 0, 1], [0, 1, 1, 0], [0, 1, 0, 1]], UDC = 12, RA = 2, LA = 4; // Ohm, mH; Zeit in ms, T_PWM = 2 ms
  const TP = 2, uZ = (z) => (Z[z][0] - Z[z][2]) * UDC;
  EA.add({
    id: 'vollbruecke', kap: 2, kurz: 'Vier-Quadranten-Steller', titel: 'Vier-Quadranten-Steller / Vollbrücke', uebung: '3.2', H: 560, thumb: { werte: {}, t: 6.4 },
    ctl: [
      { h: 'Ansteuerung', it: [{ ty: 'seg', k: 'modus', v: 'pwm', o: [['pwm', 'PWM'], ['hand', 'Schaltzustand wählen']] },
        { ty: 'seg', k: 'z', v: 2, l: 'Schaltzustand', o: [[1, '❶'], [2, '❷'], [3, '❸'], [4, '❹']], vis: (s) => s.modus === 'hand' },
        { ty: 'range', k: 'chi', v: 60, l: 'Aussteuerung $\\overline{u}_A/U_{DC}$'.replace('\\overline{u}', 'ū'), min: -100, max: 100, st: 5, u: '%', vis: (s) => s.modus === 'pwm' },
        { ty: 'seg', k: 'uni', v: true, l: 'Taktverfahren', o: [[true, 'Freilauf (❶/❹)'], [false, 'Umpolen (❷/❸)']], vis: (s) => s.modus === 'pwm' }] },
      { h: 'Gleichstrommaschine', it: [{ ty: 'range', k: 'ui', v: 4, l: 'Induzierte Spannung $u_i$ (Drehzahl)', min: -10, max: 10, st: 0.5, d: 1, u: 'V' }, { ty: 'btns', o: [['I Motor rechts', (s) => Object.assign(s, { modus: 'pwm', chi: 60, ui: 4 })], ['II Bremsen links', (s) => Object.assign(s, { modus: 'pwm', chi: -30, ui: -7 })], ['III Motor links', (s) => Object.assign(s, { modus: 'pwm', chi: -60, ui: -4 })], ['IV Bremsen rechts', (s) => Object.assign(s, { modus: 'pwm', chi: 30, ui: 7 })]] }, { ty: 'hint', t: 'Die Drehzahl ist hier vorgegeben, damit alle vier Quadranten einstellbar sind. 1 s Animation entspricht 1 ms.' }] },
    ],
    init(s) { s.i = 1.6; s.zz = 2; s.fl = 0; s.um = 0; s.im = 1.6; },
    step(s, dt) {
      const N = Math.ceil(dt / 0.002), h = dt / N;
      for (let k = 0; k < N; k++) {
        const t = s.t - dt + k * h, a = mod(t, TP) / TP, per = Math.floor(t / TP) % 2, x = s.chi / 100;
        if (s.modus === 'hand') s.zz = s.z; else if (s.uni) s.zz = a < Math.abs(x) ? (x > 0 ? 2 : 3) : per ? 1 : 4; else s.zz = a < (1 + x) / 2 ? 2 : 3;
        s.i += ((uZ(s.zz) - RA * s.i - s.ui) / LA) * h; s.im += ((s.i - s.im) / 3) * h;
      }
      s.fl += s.i * dt * 22; EA.rec(s, { u: uZ(s.zz), i: s.i, um: s.modus === 'pwm' ? (s.chi / 100) * UDC : uZ(s.zz) }, 10);
    },
    draw(g, s) {
      const C = g.c, z = Z[s.zz], xs = 52, xa = 165, xb = 545, ym = 260, y0 = 70, y1 = 450, box = { c: C.accent, w: 1.4, dash: [6, 4] };
      g.rect(118, 100, 106, 320, box); g.text('Halbbrücke A', 171, 432, { al: 'c', size: 14, c: C.accent, bg: true }); g.rect(492, 100, 106, 320, box); g.text('Halbbrücke B', 545, 432, { al: 'c', size: 14, c: C.accent, bg: true }); g.rect(240, 176, 236, 158, box); g.text('Gleichstrommaschine', 358, 350, { al: 'c', size: 14, c: C.accent });
      const w = { w: 2 }; g.poly([[xs, ym - 26], [xs, y0], [xb, y0], [xb, 126]], w); g.poly([[xs, ym + 26], [xs, y1], [xb, y1], [xb, 394]], w); g.line(xa, y0, xa, 126, w); g.line(xa, y1, xa, 394, w); g.line(xa, 190, xa, 330, w); g.line(xb, 190, xb, 330, w); g.line(xa, ym, xb, ym, w);
      const pts = { 1: [[xa, ym], [xb, ym], [xb, y0], [xa, y0], [xa, ym]], 2: [[xs, ym - 26], [xs, y0], [xa, y0], [xa, ym], [xb, ym], [xb, y1], [xs, y1], [xs, ym + 26]], 3: [[xs, ym + 26], [xs, y1], [xa, y1], [xa, ym], [xb, ym], [xb, y0], [xs, y0], [xs, ym - 26]], 4: [[xa, ym], [xb, ym], [xb, y1], [xa, y1], [xa, ym]] }[s.zz];
      if (Math.abs(s.i) > 0.05) g.poly(pts, { c: C.red, w: 4.5 });
      const sw = (x, y, on, l, side) => { g.rect(x - 14, y - 34, 28, 68, { fill: C.bg }); const c = on ? C.red : C.ink; g.line(x, y - 34, x, y - 20, { c, w: on ? 4 : 2 }); g.line(x, y + 34, x, y + 20, { c, w: on ? 4 : 2 }); g.line(x, y + 20, on ? x : x - 17, y - 18, { c, w: 4 }); g.circ(x, y - 20, 4, { fill: C.bg, c, w: 2 }); g.circ(x, y + 20, 4, { fill: C.bg, c, w: 2 }); g.m(l, x + side * 22, y, { al: side < 0 ? 'r' : undefined, size: 19 }); };
      sw(xa, 158, z[0], 'S_{A}^{+}', 1); sw(xa, 362, z[1], 'S_{A}^{−}', 1); sw(xb, 158, z[2], 'S_{B}^{+}', 1); sw(xb, 362, z[3], 'S_{B}^{−}', 1);
      g.circ(xs, ym, 26, { fill: C.bg, w: 2 }); g.text('=', xs, ym, { al: 'c', size: 24 }); g.arrow(xs + 36, ym - 26, xs + 36, ym + 30, { w: 1.8 }); g.m('U_{DC}', xs - 40, ym + 46, { size: 18 });
      g.rect(262, ym - 13, 52, 26, { fill: C.ink }); g.rect(336, ym - 13, 52, 26, { fill: C.bg, w: 2 }); g.circ(436, ym, 24, { fill: C.bg, w: 2 }); g.line(412, ym, 460, ym, { w: 2 }); g.m('L_{A}', 288, ym - 28, { al: 'c' }); g.m('R_{A}', 362, ym - 28, { al: 'c' }); g.arrow(415, ym + 38, 457, ym + 38, { w: 1.6 }); g.m('u_{i}', 436, ym + 56, { al: 'c' });
      g.arrow(255, 196, 462, 196, { w: 1.8 }); g.m('u_{A}', 358, 184, { al: 'c', bg: true }); [[xa, 'A'], [xb, 'B']].forEach(([x, t], q) => { g.circ(x, ym, 6, { fill: q ? C.V : C.green }); g.text(t, x - 18, ym - 14, { al: 'c', b: 1 }); });
      if (Math.abs(s.i) > 0.05) { g.flow(pts, s.fl, { c: C.white, r: 2.6 }); g.arrow(...(s.i > 0 ? [206, ym, 240, ym] : [240, ym, 206, ym]), { c: C.red, w: 4.5, s: 17 }); } g.m('i_{A}', 226, ym - 20, { al: 'c', c: C.red });
      // Schaltzustände
      const X = 628, W = 318, cx = [X + 18, X + 52, X + 86, X + 120, X + 154, X + 204, X + 250, X + 297]; g.rect(X, 28, W, 34, { fill: C.fill2 }); ['', 'S_{A}^{+}', 'S_{A}^{−}', 'S_{B}^{+}', 'S_{B}^{−}', 'u_{A0}', 'u_{B0}', 'u_{A}'].forEach((t, k) => t && g.m(t, cx[k], 45, { al: 'c', size: 16 }));
      for (let k = 1; k < 5; k++) { const y = 62 + (k - 1) * 30, q = Z[k], a = q[0] ? 'U_{DC}' : '0', b = q[2] ? 'U_{DC}' : '0', u = uZ(k); g.rect(X, y, W, 30, { fill: k === s.zz ? C.wash : C.bg, c: k === s.zz ? C.red : C.line, w: k === s.zz ? 2.4 : 1 }); ['❶❷❸❹'[k - 1], ...q, a, b, u ? (u > 0 ? 'U_{DC}' : '−U_{DC}') : '0'].forEach((t, j) => g.text(t, cx[j], y + 15, { al: 'c', size: j ? 14 : 17 })); }
      // Quadranten
      const qx = 790, qy = 366, a = 124, I = clamp(s.im, -5, 5) / 5; g.rect(qx - a, qy - a, 2 * a, 2 * a, { c: C.line2, w: 1 }); const M_ = s.im, no = s.ui, qd = Math.abs(M_) < 0.1 || no === 0 ? 0 : no > 0 ? (M_ > 0 ? 1 : 4) : M_ < 0 ? 3 : 2; const o = { 1: [0, -a], 2: [-a, -a], 3: [-a, 0], 4: [0, 0] }[qd]; if (o) g.rect(qx + o[0], qy + o[1], a, a, { fill: C.wash });
      g.arrow(qx - a, qy, qx + a + 14, qy, { w: 1.6 }); g.arrow(qx, qy + a, qx, qy - a - 14, { w: 1.6 }); g.m('n', qx + a + 20, qy + 16); g.m('M ~ i_{A}', qx + 10, qy - a - 14); [['I', 'Motor', 1, -1], ['II', 'Generator', -1, -1], ['III', 'Motor', -1, 1], ['IV', 'Generator', 1, 1]].forEach(([q, t, u, v]) => { g.text(q, qx + u * 62, qy + v * 82, { al: 'c', size: 17, b: 1 }); g.text(t, qx + u * 62, qy + v * 60, { al: 'c', size: 14, c: C.ink2 }); });
      g.circ(qx + (no / 10) * 112, qy - I * 112, 8, { fill: C.red, c: C.bg }); s.qd = qd;
      g.text('Nie beide Schalter einer Halbbrücke schließen (Kurzschluss von U_{DC})!', 30, 520, { size: 16, c: C.red });
    },
    info(s) { const um = s.modus === 'pwm' ? (s.chi / 100) * UDC : uZ(s.zz); return [['Schaltzustand', '❶❷❸❹'[s.zz - 1]], ['Ankerspannung $u_A$', n(uZ(s.zz), 0), 'V'], ['Mittelwert $ū_A$', n(um, 1), 'V'], ['Ankerstrom $i_A$', n(s.i, 2), 'A'], ['Quadrant', ['–', 'I', 'II', 'III', 'IV'][s.qd || 0], s.qd ? (s.qd % 2 ? 'motorisch' : 'generatorisch') : '']]; },
    plots: [{ h: 'Ankerspannung $u_A$', cfg: (s, C) => EA.tp(s, 10, [-14, 14], [['u', C.N, 'u_{A} / V'], ['um', C.red, 'Mittelwert', 1]], { xl: 't / ms', yt: [-12, 0, 12] }) }, { h: 'Ankerstrom $i_A$', cfg: (s, C) => { const m = Math.max(3, ...(s._h || []).map((e) => Math.abs(e.i) * 1.15)); return EA.tp(s, 10, [-m, m], [['i', C.V, 'i_{A} / A']], { xl: 't / ms' }); } }],
    formeln: ['χ_D = \\frac{t_{on}}{T},   T = t_{on} + t_{off}', 'Ū = \\frac{t_{on}}{T} U_{DC} = χ_D U_{DC}', 'u_A = u_{A0} − u_{B0}', ['Annahmen: $U_{DC}$ = 12 V, $R_A$ = 2 Ω, $L_A$ = 4 mH, $f_{PWM}$ = 500 Hz (für die Darstellung bewusst niedrig).']],
    merke: ['Quadrant I und III: Motorbetrieb, $n$ und $M$ haben gleiches Vorzeichen.', 'Quadrant II und IV: Generatorbetrieb, die Maschine bremst.', 'In den Zuständen ❶ und ❹ fließt der Strom im Freilauf weiter, die Spannungsquelle ist nicht beteiligt.', 'Taktverfahren mit Freilauf: kleinere Stromwelligkeit als beim Umpolen.'],
  });
})();
