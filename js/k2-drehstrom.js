/* Kapitel 2: Synchronmotor (Stellungen, Zeigerdarstellung), BLDC/EC-Motor, Asynchronmotor (Typenschild)
   Lage der Wicklungen wie in den Folien: U1 oben, im Uhrzeigersinn W2, V1, U2, W1, V2. Positiver Strom: ⊗ in X1. */
(function () {
  'use strict';
  const EA = window.EA, { clamp, n, mod, sgn, RAD } = EA;
  const NAMEN = ['U', 'V', 'W'], sinD = (x) => Math.sin(x * RAD), cosD = (x) => Math.cos(x * RAD);
  function stator(g, cx, cy, R, ri, rc, i, r = 15) {
    const C = g.c, col = [C.U, C.V, C.W]; g.circ(cx, cy, R, { fill: C.fill, w: 2 }); g.circ(cx, cy, ri, { fill: C.bg, w: 2 });
    NAMEN.forEach((N, k) => [1, 2].forEach((e) => { const w = k * 120 + (e === 2 ? 180 : 0), p = g.pol(cx, cy, rc, w), t = g.pol(cx, cy, rc + r + 15, w + (w % 180 === 0 ? 9 : 0)); g.cond(p[0], p[1], r, e === 1 ? i[k] : -i[k], { c: col[k] }); g.text(N + e, t[0], t[1], { al: 'c', size: 16, b: 1, c: col[k] }); }));
  }

  /* ---------------- Synchronmotor: Stellungen, Ruhelagen, Drehmoment ---------------- */
  const KS = 60, i3 = (p) => [0, 120, 240].map((d) => sinD(p - d)); // i_U = î sin(φ_el) …
  const beta = (s) => mod(180 + s.phi - s.rho, 360); // Winkel Φ_R → Φ_S im Uhrzeigersinn
  const lage = (b) => { const d = Math.min(b, 360 - b); return d < 4 ? ['Stabile Ruhelage', 'green'] : Math.abs(b - 180) < 4 ? ['Grenzstabile Ruhelage', 'V'] : Math.abs(Math.sin(b * RAD)) > 0.985 ? ['Maximales Drehmoment', 'red'] : ['Drehmoment wirkt', 'ink2']; };
  EA.add({
    id: 'synchronmotor', kap: 2, kurz: 'Synchronmotor: Stellungen', titel: 'Synchronmotor: Stellungen, Ruhelagen und Drehmoment', uebung: '2.2', thumb: { werte: { modus: 'halt', phiv: 0 }, t: 0.1 },
    ctl: [
      { h: 'Betrieb', it: [{ ty: 'seg', k: 'modus', v: 'halt', o: [['halt', 'Rotor festgehalten'], ['frei', 'Rotor frei'], ['lauf', 'Drehfeld']], on: (s) => { s.om = 0; s.wf = 0; s._h = []; s.kipp = 0; if (s.modus === 'halt') s.rho = 90; if (s.modus === 'lauf') { s.rho = mod(180 + s.phi, 360); } } },
        { ty: 'range', k: 'phiv', v: 0, l: 'Elektrischer Winkel $φ_{El}$', min: 0, max: 360, st: 5, u: '°', vis: (s) => s.modus !== 'lauf' },
        { ty: 'btns', vis: (s) => s.modus !== 'lauf', o: [['0', (s) => (s.phiv = 0)], ['π/2', (s) => (s.phiv = 90)], ['π', (s) => (s.phiv = 180)], ['3π/2', (s) => (s.phiv = 270)]] },
        { ty: 'range', k: 'f', v: 0.5, l: 'Drehfeldfrequenz (Zeitlupe)', min: 0.1, max: 4, st: 0.1, d: 1, u: 'Hz', vis: (s) => s.modus === 'lauf' },
        { ty: 'seg', k: 'anl', v: 'direkt', l: 'Anlauf', o: [['direkt', 'Direkt'], ['rampe', 'Frequenzrampe']], vis: (s) => s.modus === 'lauf' },
        { ty: 'btns', vis: (s) => s.modus === 'lauf', o: [['Neu anlaufen', (s) => { s.om = 0; s.wf = 0; s.kipp = 0; s.play = true; }]] }] },
      { h: 'Last', vis: (s) => s.modus === 'lauf', it: [{ ty: 'range', k: 'ML', v: 20, l: 'Lastmoment $M_L/M_{max}$', min: 0, max: 120, st: 5, u: '%' }, { ty: 'hint', t: 'Ab etwa 2,5 Hz kann der Rotor dem Feld beim direkten Anlauf nicht mehr folgen.' }] },
      { h: 'Anzeige', it: [{ ty: 'chk', k: 'linien', v: true, l: 'Feldlinien des Stators' }] },
    ],
    init(s) { s.phi = s.phiv; s.rho = 90; s.om = 0; s.wf = 0; s.kipp = 0; },
    step(s, dt) {
      if (s.modus !== 'lauf') { const d = mod(s.phiv - s.phi + 180, 360) - 180; s.phi += clamp(d, -260 * dt, 260 * dt); if (Math.abs(s.phiv - mod(s.phi, 360)) < 0.01) s.phi = s.phiv; }
      if (s.modus === 'frei') for (let k = 0; k < 10; k++) { const h = dt / 10; s.om += ((KS * sinD(beta(s))) - 2.2 * s.om) * h; s.rho += (s.om / RAD) * h; }
      if (s.modus === 'lauf') for (let k = 0; k < 10; k++) {
        const h = dt / 10, ws = 2 * Math.PI * s.f; s.wf = s.anl === 'rampe' ? s.wf + clamp(ws - s.wf, -4 * h, 4 * h) : ws; const b0 = beta(s); s.phi += (s.wf / RAD) * h;
        const nah = Math.abs(s.om - s.wf) < 4 ? 2.5 * (s.wf - s.om) : 0, M = KS * sinD(beta(s)) + nah, L = (KS * s.ML) / 100; if (Math.abs(s.om) < 0.05 && Math.abs(M) < L) s.om = 0; else s.om += (M - L * (sgn(s.om) || sgn(M)) - 0.15 * s.om) * h; s.rho += (s.om / RAD) * h;
        const b1 = beta(s); if ((b0 < 180) !== (b1 < 180) && Math.abs(b1 - 180) < 60) s.kipp = s.t;
      }
      if (s.modus !== 'lauf' || s.t) EA.rec(s, { r: s.om / 2 / Math.PI, f: s.wf / 2 / Math.PI, M: sinD(beta(s)) }, 8);
    },
    draw(g, s) {
      const C = g.c, cx = 255, cy = 285, i = i3(s.phi), dS = 180 + s.phi, b = beta(s), [txt, tc] = lage(b);
      stator(g, cx, cy, 215, 132, 165, i);
      if (s.linien) g.at(cx, cy, dS, () => { [-1, 1].forEach((q) => { [[84, 178, 86], [70, 140, 56]].forEach(([o, a, w]) => g.ell(q * o, 0, w, a, 0, { c: C.muted, w: 2.2, dash: [9, 6] })); g.head(q * 168, 8, Math.PI / 2, 15, C.muted); }); });
      g.rotor(cx, cy, 112, s.rho, { size: 26 }); g.shaft(cx, cy, 14); const M = sinD(b); if (Math.abs(M) > 0.05) g.carr(cx, cy, 88, s.rho - 30 * sgn(M), s.rho - 30 * sgn(M) + 62 * M, { c: '#fff', w: 4, s: 16 });
      const a = g.pol(cx, cy, 128, s.rho), q = g.pol(cx, cy, 128, dS); g.arrow(cx, cy, q[0], q[1], { c: C.yel, w: 6, s: 22 }); g.arrow(cx, cy, a[0], a[1], { c: C.green, w: 5, s: 20 });
      const lx = 545; g.text(txt, lx, 36, { size: 21, b: 1, c: C[tc] }); g.m(`φ_{El} = ${n(mod(s.phi, 360), 0)}°`, lx, 70, { size: 21 }); g.m(`β = ${n(b, 0)}°`, lx + 150, 70, { size: 21 });
      // kleine Zeigerskizze wie in der Folie
      g.arrow(lx + 262, 60, ...g.pol(lx + 262, 60, 34, s.rho), { c: C.green, w: 3.4 }); g.arrow(lx + 262, 60, ...g.pol(lx + 262, 60, 34, dS), { c: C.yel, w: 3.4 }); g.m('Φ_{R}', lx + 312, 46, { c: C.green }); g.m('Φ_{S}', lx + 312, 74, { c: C.V });
      const col = [C.U, C.V, C.W], p = mod(s.phi, 360); g.plot({ x: lx + 30, y: 130, w: 350, h: 120, fs: 13, xr: [0, 360], yr: [-1.1, 1.1], yt: [-1, 0, 1], xt: [0, 90, 180, 270, 360], xl: 'φ_{El} / °', yl: 'i / î', yo: 20, series: NAMEN.map((N, k) => ({ f: (x) => sinD(x - 120 * k), c: col[k], l: 'i_{' + N + '}' })), v: [[p, C.red, 2]] });
      g.plot({ x: lx + 30, y: 340, w: 350, h: 140, fs: 13, xr: [0, 360], yr: [-1.2, 1.2], yt: [-1, 0, 1], xt: [0, 90, 180, 270, 360], xl: 'β / °', yl: 'M / M_{max}', yo: 20, series: [{ f: sinD, c: C.red, w: 2.6 }], hl: s.modus === 'lauf' && s.ML ? [[s.ML / 100, C.green]] : [], pts: [[0, 0, C.green, 6], [360, 0, C.green, 6], [180, 0, C.V, 6], [b, M, C.ink, 7]] });
      g.text('stabil', lx + 40, 398, { size: 13, c: C.green }); g.text('grenzstabil', lx + 210, 398, { size: 13, c: C.V });
      if (s.modus === 'lauf' && s.kipp && s.t - s.kipp < 1.5) g.text('Rotor fällt außer Tritt', 20, 24, { size: 18, b: 1, c: C.red });
    },
    info(s) { const b = beta(s); return [['Magnetwinkel $β$', n(b, 0), '°'], ['Drehmoment $M/M_{max}$', n(sinD(b), 2)], ['Zustand', lage(b)[0]], ...(s.modus === 'lauf' ? [['Drehfeldfrequenz', n(s.wf / 2 / Math.PI, 2), 'Hz'], ['Rotordrehzahl', n(s.om / 2 / Math.PI, 2), '1/s']] : [['Strangströme $i_U, i_V, i_W$', i3(s.phi).map((x) => n(x, 2)).join(' / '), 'î']])]; },
    plots: [{ h: 'Drehzahl von Feld und Rotor', cfg: (s, C) => s.modus === 'lauf' && EA.tp(s, 8, [-1.5, 4.5], [['f', C.V, 'Drehfeld / Hz', 1], ['r', C.N, 'Rotor / s^{−1}']]) }, { h: 'Drehmoment', cfg: (s, C) => s.modus !== 'halt' && EA.tp(s, 8, [-1.2, 1.2], [['M', C.red, 'M / M_{max}']], { yt: [-1, 0, 1] }) }],
    formeln: ['i_U = î sin(φ_{El})', 'i_V = î sin(φ_{El} − \\frac{2π}{3}),   i_W = î sin(φ_{El} − \\frac{4π}{3})', 'M_{Mo} = \\frac{3}{√2} N z_P Φ_R I_{St} sin(β)', 'M_{Mo} = c_T I_{St}   \\t{für} β = 90°'],
    merke: ['Magnetwinkel $β$: Winkel zwischen Erregerfeld $Φ_R$ und Statorfeld $Φ_S$.', '$β$ = 0: kein Drehmoment, stabile Ruhelage. $β$ = π: kein Drehmoment, aber eine kleine Auslenkung führt zur Drehung.', 'Maximales Drehmoment bei $β$ = π/2 bzw. 3π/2.', 'Wegen seiner Trägheit kann der Rotor einem schnellen Drehfeld nicht sofort folgen: Anlaufverfahren nötig.'],
  });

  /* ---------------- Synchronmotor: Zeigerdarstellung ---------------- */
  const zg = (s) => { const f = -s.phi * RAD, I = [s.I * Math.cos(f), s.I * Math.sin(f)], RI = [s.R * I[0], s.R * I[1]], X = [-s.X * I[1], s.X * I[0]], P = [s.U - RI[0] - X[0], -RI[1] - X[1]]; return { I, RI, X, P, UP: Math.hypot(...P), th: Math.atan2(P[1], P[0]) / RAD }; };
  const art = (s) => { const z = zg(s), leer = s.I < 0.05; return { mot: z.th < 0, ueber: s.phi < 0, leer, z }; };
  const vor = (U, I, phi, X, R) => (s) => Object.assign(s, { U, I, phi, X, R });
  EA.add({
    id: 'synchronmotor-zeiger', kap: 2, kurz: 'Synchronmotor: Zeigerdarstellung', titel: 'Synchronmotor: Zeigerdarstellung und Betriebsarten', uebung: '2.3', H: 560, thumb: { werte: { phi: -30, I: 22 }, t: 0 },
    ctl: [
      { h: 'Betriebsgrößen (je Strang)', it: [{ ty: 'range', k: 'U', v: 230, l: 'Statorspannung $U_S$', min: 100, max: 400, st: 10, u: 'V' }, { ty: 'range', k: 'I', v: 10, l: 'Statorstrom $I_S$', min: 0, max: 40, st: 0.5, d: 1, u: 'A' }, { ty: 'range', k: 'phi', v: -30, l: 'Phasenwinkel $φ$', min: -180, max: 180, st: 1, u: '°' }, { ty: 'range', k: 'X', v: 4.71, l: 'Statorreaktanz $X_S$', min: 0, max: 8, st: 0.01, d: 2, u: 'Ω' }, { ty: 'range', k: 'R', v: 0, l: 'Statorwiderstand $R_S$', min: 0, max: 2, st: 0.1, d: 1, u: 'Ω' }] },
      { h: 'Beispiele', it: [{ ty: 'btns', o: [['Übung 2.3', vor(230, 10, -30, 4.71, 0)], ['Vorlesung, Beispiel 1', vor(400, 20, 20, 3, 0.5)]] }, { ty: 'btns', o: [['Motor untererregt', vor(230, 22, 35, 5, 1)], ['Motor übererregt', vor(230, 22, -35, 5, 1)], ['Generator untererregt', vor(230, 22, 150, 5, 1)], ['Generator übererregt', vor(230, 22, -150, 5, 1)]] }, { ty: 'chk', k: 'rot', v: false, l: 'Zeiger rotieren lassen' }] },
    ],
    init(s) { s.w = 0; },
    step(s, dt) { if (s.rot) s.w += dt * 60; else s.w = 0; },
    draw(g, s) {
      const C = g.c, { z, mot, ueber, leer } = art(s), ox = 290, oy = 320, mU = Math.max(s.U, z.UP, 1), k = 225 / mU, kI = s.I ? Math.min(150 / s.I, 7) : 0, w = s.w * RAD;
      const P = (v, q = k) => { const c = Math.cos(w), d = Math.sin(w), a = v[0] * c - v[1] * d, b = v[0] * d + v[1] * c; return [ox - b * q, oy - a * q]; }; // Re nach oben, Im nach links
      g.arrow(ox, 545, ox, 40, { c: C.muted, w: 1.6 }); g.arrow(530, oy, 30, oy, { c: C.muted, w: 1.6 }); g.text('Re', ox - 26, 50, { c: C.muted, size: 16 }); g.text('Im', 38, oy + 20, { c: C.muted, size: 16 });
      const O = [ox, oy], US = P([s.U, 0]), UP = P(z.P), X = P([z.P[0] + z.X[0], z.P[1] + z.X[1]]), I = P(z.I, kI);
      const mid = (a, b, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] + b[0]) / 2 + (d * (b[1] - a[1])) / L, (a[1] + b[1]) / 2 - (d * (b[0] - a[0])) / L]; };
      const ang = (r, a0, a1, l, c) => { if (Math.abs(a1 - a0) < 3) return; g.carr(ox, oy, r, a0 - s.w, a1 - s.w, { c, w: 1.7, s: 10 }); const p = g.pol(ox, oy, r + 15, (a0 + a1) / 2 - s.w); g.m(l, p[0], p[1], { al: 'c', c, size: 19, bg: true }); };
      if (!leer) ang(78, s.phi, 0, 'φ', C.ink); ang(118, 0, -z.th, 'ϑ_{L}', C.blue); if (!leer && Math.abs(s.phi + z.th) > 8) ang(46, s.phi, -z.th, 'ψ', C.ink2);
      g.arrow(...O, ...US, { c: C.red, w: 4.5, s: 18 }); g.arrow(...O, ...UP, { c: C.blue, w: 3.6, s: 17 }); if (!leer) { g.arrow(...UP, ...X, { c: C.green, w: 3.6, s: 16 }); if (s.R > 0) g.arrow(...X, ...US, { c: C.mag, w: 3.6, s: 14 }); g.arrow(...O, ...I, { c: C.ink, w: 3.6, s: 16 }); }
      const off = z.th < 0 ? 1 : -1, tP = mid(O, UP, -30 * off), tX = mid(UP, X, 36 * off), tR = mid(X, US, 32), tS = mid(O, US, 28 * off); g.m('\\u{U}_{S}', tS[0], tS[1] - 40, { al: 'c', c: C.red, size: 22, bg: true }); g.m('\\u{U}_{P}', ...tP, { al: 'c', c: C.blue, size: 22, bg: true });
      if (!leer) { if (z.UP && s.X * s.I * k > 18) g.m('jX_{S} \\u{I}_{S}', ...tX, { al: 'c', c: C.green, size: 21, bg: true }); if (s.R * s.I * k > 14) g.m('R_{S} \\u{I}_{S}', tR[0], tR[1] - 12, { al: 'c', c: C.mag, size: 20, bg: true }); const L = Math.hypot(I[0] - ox, I[1] - oy) || 1; g.m('\\u{I}_{S}', I[0] + ((I[0] - ox) / L) * 22, I[1] + ((I[1] - oy) / L) * 22, { al: 'c', size: 22, bg: true }); }
      // Ersatzschaltbild
      const x = 600; g.line(x, 60, 910, 60); g.line(x, 185, 910, 185); g.line(910, 60, 910, 185); [60, 185].forEach((y) => g.circ(x, y, 5, { fill: C.bg, w: 2 })); g.rect(x + 78, 49, 58, 22, { fill: C.bg, w: 2 }); g.rect(x + 176, 49, 58, 22, { fill: C.ink }); g.m('R_{S}', x + 107, 34, { al: 'c' }); g.m('jX_{S}', x + 205, 34, { al: 'c' }); g.arrow(x + 20, 60, x + 58, 60, { w: 2, s: 14 }); g.m('\\u{I}_{S}', x + 38, 38, { al: 'c' });
      g.circ(910, 122, 24, { fill: C.bg, w: 2 }); g.line(910, 98, 910, 146); g.arrow(x, 82, x, 164, { c: C.red, w: 2.6 }); g.m('\\u{U}_{S}', x + 14, 122, { c: C.red, size: 20 }); g.arrow(872, 98, 872, 148, { c: C.blue, w: 2.6 }); g.m('\\u{U}_{P}', 860, 122, { al: 'r', c: C.blue, size: 20 });
      g.m('\\u{U}_{S}', x - 6, 222, { c: C.red, size: 22 }); g.m('=', x + 24, 222, { size: 22 }); g.m('R_{S} \\u{I}_{S}', x + 46, 222, { c: C.mag, size: 22 }); g.m('+', x + 100, 222, { size: 22 }); g.m('jX_{S} \\u{I}_{S}', x + 122, 222, { c: C.green, size: 22 }); g.m('+', x + 186, 222, { size: 22 }); g.m('\\u{U}_{P}', x + 208, 222, { c: C.blue, size: 22 }); g.text('Verbraucherzählpfeilsystem', x - 6, 252, { size: 13, c: C.muted });
      // Betriebsarten
      const X0 = 660, Y0 = 310, bw = 135, bh = 100; g.text('untererregt', X0 + bw / 2, Y0 - 30, { al: 'c', size: 15, b: 1 }); g.m('φ > 0', X0 + bw / 2, Y0 - 11, { al: 'c', size: 16 }); g.text('übererregt', X0 + 1.5 * bw, Y0 - 30, { al: 'c', size: 15, b: 1 }); g.m('φ < 0', X0 + 1.5 * bw, Y0 - 11, { al: 'c', size: 16 });
      [['Motor', 'ϑ_{L} < 0'], ['Generator', 'ϑ_{L} > 0']].forEach(([t, u], r) => { g.text(t, X0 - 10, Y0 + r * bh + 40, { al: 'r', size: 15, b: 1 }); g.m(u, X0 - 10, Y0 + r * bh + 62, { al: 'r', size: 16 }); [0, 1].forEach((c) => { const on = !leer && s.phi !== 0 && Math.abs(z.th) > 0.05 && (r === 0) === mot && (c === 1) === ueber; g.rect(X0 + c * bw, Y0 + r * bh, bw, bh, { fill: on ? C.wash : C.bg, c: on ? C.red : C.line2, w: on ? 3 : 1.2 }); g.lines([r ? 'gibt Wirkleistung' : 'nimmt Wirkleistung', r ? 'ab, ' + (c ? 'gibt induktive' : 'nimmt induktive') : 'auf, ' + (c ? 'gibt induktive' : 'nimmt induktive'), 'Blindleistung', c ? 'ab' : 'auf'], X0 + c * bw + bw / 2, Y0 + r * bh + 22, { al: 'c', size: 13, lh: 19, c: on ? C.ink : C.muted }); }); });
    },
    info(s) { const { z, mot, ueber, leer } = art(s), P = (3 * s.U * s.I * cosD(s.phi)) / 1000, Q = (3 * s.U * s.I * sinD(s.phi)) / 1000; return [['Polradspannung $U_P$', n(z.UP, 1), 'V'], ['Polradwinkel $ϑ_L$', n(z.th, 2), '°'], ['$ψ = φ + ϑ_L$', n(s.phi + z.th, 1), '°'], ['$X_S · I_S$', n(s.X * s.I, 1), 'V'], ['$R_S · I_S$', n(s.R * s.I, 1), 'V'], ['Wirkleistung $P$', n(P, 2), 'kW'], ['Blindleistung $Q$', n(Q, 2), 'kvar'], ['Betriebsart', leer || Math.abs(z.th) < 0.05 ? '–' : (mot ? 'Motor' : 'Generator') + ', ' + (ueber ? 'übererregt' : 'untererregt')]]; },
    plots: [{ h: 'Zeitverlauf der Stranggrößen', cfg: (s, C) => { const z = zg(s), m = Math.max(s.U, z.UP) * 1.55, q = s.I ? (0.6 * m) / (s.I * 1.5) : 0; return { xr: [0, 20], yr: [-m, m], xl: 't / ms (50 Hz)', lm: 50, series: [{ f: (t) => Math.SQRT2 * s.U * sinD(t * 18), c: C.red, l: 'u_{S} / V' }, { f: (t) => Math.SQRT2 * z.UP * sinD(t * 18 + z.th), c: C.blue, l: 'u_{P} / V' }, { f: (t) => Math.SQRT2 * s.I * q * sinD(t * 18 - s.phi), c: C.ink, dash: [6, 4], l: 'i_{S} (skaliert)' }], v: s.rot ? [[mod(s.w, 360) / 18, C.muted]] : [] }; } }],
    formeln: ['\\u{U}_S = R_S \\u{I}_S + \\t{j}X_S \\u{I}_S + \\u{U}_P', 'X_S = 2π f_S L_S', 'ψ = φ + ϑ_L', 'P = 3 U_S I_S cos(φ),   Q = 3 U_S I_S sin(φ)'],
    merke: ['Darstellung: reelle Achse nach oben, imaginäre Achse nach links.', 'Das Vorzeichen des Polradwinkels $ϑ_L$ gibt die Richtung des Wirkleistungsflusses vor, das Vorzeichen von $φ$ die des Blindleistungsflusses.', 'Der Blindleistungsfluss wird über den Erregerstrom gesteuert, der Wirkleistungsfluss über die mechanische Leistung.'],
  });

  /* ---------------- BLDC / EC-Motor ---------------- */
  const blk = (x) => { const q = mod(x, 360); return q >= 30 && q < 150 ? 1 : q >= 210 && q < 330 ? -1 : 0; };
  const dreieck = (s) => s.art === 'block' && s.schalt === 'D';
  const kl = (s, p, k) => (s.art === 'sinus' ? sinD(p - s.err - 120 * k) : blk(p - s.err - 120 * k - (dreieck(s) ? 30 : 0))); // Klemmenströme
  const strang = (s, p, k) => (dreieck(s) ? (kl(s, p, k) - kl(s, p, (k + 1) % 3)) / 3 : kl(s, p, k));
  const fluss = (s, p, k) => (s.art === 'sinus' ? sinD(p - 120 * k) : (mod(p - 120 * k, 360) < 180 ? 1 : -1)); // auf den Strang wirkende Flussdichte
  const Mk = (s, p, k) => (strang(s, p, k) * fluss(s, p, k)) / 2, Mg = (s, p) => Mk(s, p, 0) + Mk(s, p, 1) + Mk(s, p, 2);
  const hall = (s, p, k) => (mod(p - s.err - 120 * k - (dreieck(s) ? 30 : 0) - 30, 360) < 180 ? 1 : 0);
  EA.add({
    id: 'bldc', kap: 2, kurz: 'BLDC / EC-Motor', titel: 'Bürstenloser Gleichstrommotor (BLDC) und EC-Motor', H: 620, thumb: { werte: { om: 60 }, t: 1 },
    ctl: [
      { h: 'Ansteuerung', it: [{ ty: 'seg', k: 'art', v: 'block', l: 'Kommutierung', o: [['block', 'Blockförmig'], ['sinus', 'Sinusförmig']] }, { ty: 'seg', k: 'schalt', v: 'Y', l: 'Schaltung der Stränge', o: [['Y', 'Stern'], ['D', 'Dreieck']], vis: (s) => s.art === 'block' }, { ty: 'range', k: 'om', v: 45, l: 'Drehgeschwindigkeit (Zeitlupe)', min: -180, max: 180, st: 5, u: '°/s' }, { ty: 'btns', o: [['◂ 60°', (s) => { s.phi -= 60; s.play = false; }], ['60° ▸', (s) => { s.phi += 60; s.play = false; }]] }, { ty: 'hint', t: 'Negative Drehgeschwindigkeit bei gleichem Stromschema: Das Drehmoment wirkt bremsend.' }] },
      { h: 'Kommutierungsfehler', it: [{ ty: 'range', k: 'err', v: 0, l: 'Winkelfehler der Positionserfassung', min: -60, max: 60, st: 5, u: '°' }, { ty: 'hint', t: 'Falsch justierte Hall-Sensoren: Das Drehmoment sinkt und schwankt.' }] },
    ],
    init(s) { s.phi = 0; s.fl = 0; },
    step(s, dt) { s.phi += s.om * dt; s.fl += dt * 60; },
    draw(g, s) {
      const C = g.c, cx = 235, cy = 218, p = mod(s.phi, 360), rho = p + 90, col = [C.U, C.V, C.W], iS = [0, 1, 2].map((k) => strang(s, p, k)), iK = [0, 1, 2].map((k) => kl(s, p, k)), M = Mg(s, p);
      stator(g, cx, cy, 208, 134, 163, iS, 14);
      for (const w of [-60, -30, 0, 30, 60]) { const L = s.art === 'sinus' ? cosD(w) : 1; [0, 180].forEach((o) => { const a = g.pol(cx, cy, o ? 134 : 116, rho + o + w), b = g.pol(cx, cy, o ? 116 : 134, rho + o + w); g.arrow(...a, ...b, { c: C.green, w: 0.8 + 1.6 * L, s: 9 }); }); }
      g.circ(cx, cy, 115, { fill: C.bg }); g.rotor(cx, cy, 114, rho, { r0: 70, size: 22 }); g.circ(cx, cy, 70, { fill: C.fill, w: 1.6 }); g.circ(cx, cy, 11, { fill: C.ink }); if (Math.abs(M) > 0.05) { g.carr(cx, cy, 44, -60 * sgn(M), -60 * sgn(M) + 130 * clamp(M, -1, 1), { w: 3.4, s: 15, c: C.red }); g.m('M', cx, cy + 28, { al: 'c', c: C.red, size: 20 }); }
      // Verläufe
      const spalte = (x, w, titel, f, rows) => { g.text(titel, x, 20, { size: 16, b: 1, c: C.accent }); rows.forEach(([l, k, c, h, y]) => { g.plot({ x, y, w, h, fs: 12, xr: [0, 360], yr: titel[0] === 'S' ? [-1.2, 1.2] : [-0.7, 0.7], yt: [0], xt: y > 230 && y < 300 ? [0, 120, 240, 360] : [], series: [{ f: (v) => f(v, k), n: 360, c, w: 2.4, fill: C.fill }], v: [[p, C.red, 2]] }); g.m(l, x - 12, y + h / 2 - 20, { al: 'r', size: 17, c }); }); };
      const R3 = (l) => NAMEN.map((N, k) => [l + '_{' + N + '}', k, col[k], 66, 40 + k * 82]);
      spalte(530, 185, 'Ströme' + (dreieck(s) ? ' (Stränge)' : ''), (v, k) => strang(s, v, k), R3('i')); spalte(772, 175, 'Drehmomente', (v, k) => Mk(s, v, k), R3('M'));
      g.text('φ_{El} / °', 715, 300, { al: 'r', size: 12, c: C.ink2 }); g.text('φ_{El} / °', 947, 300, { al: 'r', size: 12, c: C.ink2 });
      g.plot({ x: 772, y: 340, w: 175, h: 90, fs: 12, xr: [0, 360], yr: [-0.2, 1.2], yt: [0, 0.5, 1], xt: [0, 120, 240, 360], xl: 'φ_{El} / °', series: [{ f: (v) => Mg(s, v), n: 360, c: C.red, w: 2.6, fill: C.fill }], v: [[p, C.red, 2]] }); g.m('M_{Mo}', 772, 325, { size: 17, c: C.red });
      g.text('Hall-Signale', 530, 326, { size: 14, b: 1 }); [0, 1, 2].forEach((k) => { const y = 344 + k * 32; g.plot({ x: 530, y, w: 185, h: 22, fs: 12, xr: [0, 360], yr: [-0.1, 1.15], yt: [], xt: k === 2 ? [0, 120, 240, 360] : [], series: [{ f: (v) => hall(s, v, k), n: 360, c: C.ink2, w: 2 }], v: [[p, C.red, 2]] }); g.text('H' + (k + 1), 520, y + 11, { al: 'r', size: 13 }); });
      // Umrichter: drei Halbbrücken und Stränge
      const y0 = 462, y1 = 600, yM = 531, bx = [105, 175, 245], w = { w: 1.8 }; g.line(40, y0, 245, y0, w); g.line(40, y1, 245, y1, w); g.line(40, y0, 40, y1, w); g.circ(40, yM, 17, { fill: C.bg, w: 2 }); g.text('=', 40, yM, { al: 'c', size: 18 }); g.m('U_{DC}', 14, 446, { size: 16 });
      const sin = s.art === 'sinus', on = (k, o) => (sin ? 0.5 + (o ? 0.5 : -0.5) * iK[k] : (o ? iK[k] > 0 : iK[k] < 0) ? 1 : 0), N = [395, yM];
      const T = bx.map((x, k) => [[x, 508 + k * 23], [330, 508 + k * 23]]);
      bx.forEach((x, k) => { const a = iK[k], c = Math.abs(a) > 0.03; g.line(x, y0, x, y1, w); if (!sin && c) g.line(x, a > 0 ? y0 : y1, x, T[k][0][1], { c: C.red, w: 4 }); [[485, 1, '+'], [582, 0, '−']].forEach(([y, o, z]) => { const v = on(k, o); g.rect(x - 11, y - 12, 22, 24, { fill: C.bg, c: v > 0.5 ? C.red : C.ink, w: 1.8 }); if (v > 0.02) g.alpha(v, () => g.rect(x - 8, y - 9, 16, 18, { fill: C.red })); g.m('S_{' + NAMEN[k] + '}^{' + z + '}', x + 15, y + (o ? -8 : 10), { size: 14 }); }); g.line(...T[k][0], ...T[k][1], { c: !sin && c ? C.red : C.ink, w: !sin && c ? 4 : 1.8 }); g.circ(...T[k][0], 4, { fill: C.ink }); });
      const wick = (a, b, k) => { const v = iS[k], c = Math.abs(v) > 0.03; g.line(...a, ...b, { c: c ? C.red : C.ink, w: c ? 1.5 + 3 * Math.abs(v) : 1.6 }); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.at(mx, my, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, () => g.rect(-18, -7, 36, 14, { fill: col[k], c: C.bg, w: 1 })); if (c) g.flow(v > 0 ? [a, b] : [b, a], s.fl * Math.abs(v) * 1.5, { gap: 24, r: 3, c: C.yel }); };
      if (dreieck(s)) { const e = [[400, 474], [452, 565], [348, 565]]; g.line(...T[0][1], ...e[0]); g.poly([T[1][1], [340, 531], [340, 608], [452, 608], e[1]], { w: 1.6 }); g.line(...T[2][1], ...e[2]); wick(e[0], e[1], 0); wick(e[1], e[2], 1); wick(e[2], e[0], 2); ['U', 'V', 'W'].forEach((t, k) => g.text(t, e[k][0] + [12, 14, -14][k], e[k][1] + [-6, -4, 14][k], { al: 'c', size: 14, b: 1 })); }
      else { const e = [[395, 468], [456, 588], [336, 588]]; g.poly([T[0][1], [340, 508], [340, 468], e[0]], { w: 1.6 }); g.poly([T[1][1], [352, 531], [352, 606], [456, 606], e[1]], { w: 1.6 }); g.line(...T[2][1], ...e[2]); e.forEach((q, k) => wick(q, N, k)); g.circ(...N, 4.5, { fill: C.ink }); }
      const ak = NAMEN.filter((_, k) => iK[k] > 0.02), ab = NAMEN.filter((_, k) => iK[k] < -0.02); g.text(sin ? 'Alle drei Halbbrücken takten (PWM)' : `Aktiv: ${ak.map((t) => 'S_{' + t + '}^{+}').join(', ')} und ${ab.map((t) => 'S_{' + t + '}^{−}').join(', ')}`, 530, 500, { size: 17, b: 1 });
      g.lines(sin ? ['Sinusförmige Ströme und sinusförmige Flussdichte', 'ergeben ein konstantes Drehmoment.'] : dreieck(s) ? ['Der Klemmenstrom teilt sich im Verhältnis 2 : 1', 'auf, alle drei Stränge führen Strom.'] : ['Zwei der drei Stränge führen denselben Strom,', 'die Umschaltung erfolgt alle 60° elektrisch.'], 530, 532, { size: 15, c: C.ink2 });
      g.text('Hall-Muster  ' + [0, 1, 2].map((k) => hall(s, p, k)).join(' '), 530, 586, { size: 15, c: C.ink2 });
    },
    info(s) { const p = mod(s.phi, 360); let a = 9, b = -9, m = 0; for (let x = 0; x < 360; x += 3) { const v = Mg(s, x + 0.5); a = Math.min(a, v); b = Math.max(b, v); m += v / 120; } return [['Elektrischer Winkel $φ_{El}$', n(p, 0), '°'], ['Klemmenströme U / V / W', [0, 1, 2].map((k) => n(kl(s, p, k), s.art === 'sinus' ? 2 : 0)).join(' / '), 'Î'], ['Drehmoment $M_{Mo}/M_0$', n(Mg(s, p), 2)], ['Mittelwert', n(m, 2)], ['Welligkeit (Spitze–Spitze)', n(b - a, 2)]]; },
    formeln: ['\\t{BLDC-Motor = EC-Motor}', '\\t{= PMSM mit elektronischer Kommutierung}', 'M_{Mo} = M_U + M_V + M_W ~ I_A', ['$M_0$: Drehmoment bei Blockkommutierung in Sternschaltung. Verglichen wird bei gleichem Klemmenstrom.']],
    merke: ['Solange ein Leiter unter demselben Pol bleibt, erzeugt ein konstanter Strom ein konstantes Drehmoment.', 'Pro Strang entstehen Lücken von 60°, die Summe der drei Stränge ist konstant.', 'Drei Hall-Signale genügen, um die sechs Schaltzustände zu unterscheiden.', 'Dreieck: weniger Drehmoment pro Ampere Klemmenstrom, dafür höhere Drehzahl bei gleicher Spannung.'],
  });

  /* ---------------- Asynchronmotor: Typenschild ---------------- */
  const MOT = {
    a: { her: 'Motorwerk 1A', typ: 'ASM-100B4', sn: '2345107', P: 3, I: [11.13, 6.4], cos: 0.83, nn: 1430, zP: 2, IE: 'IE1', iso: 'Isol. Kl. F', IP: 'IP 54', Mk: 2.6 },
    b: { her: 'Brand XY', typ: 'ASM 160-L2', sn: '25989073', P: 15, I: [48.17, 27.7], cos: 0.87, nn: 2970, zP: 1, IE: 'IE2', iso: 'Isol. Kl. F', IP: 'IP 44', Mk: 2.6 },
  };
  const as = (s) => { const m = MOT[s.mot], nS = (60 * 50) / m.zP, sn = (nS - m.nn) / nS, Mn = (m.P * 1000) / ((2 * Math.PI * m.nn) / 60), Pel = Math.sqrt(3) * 400 * m.I[1] * m.cos, sk = sn * (m.Mk + Math.sqrt(m.Mk ** 2 - 1)); const nf = (60 * s.f) / m.zP, dk = sk * nS, kf = s.f > 50 ? (50 / s.f) ** 2 : 1, K = m.Mk * kf; const Mc = (x) => { const d = nf - x; return Math.abs(d) < 1e-6 ? 0 : (2 * K) / (d / dk + dk / d); }; const L = s.ML / 100, kipp = L > K, d = kipp ? nf : L ? dk * (K / L - Math.sqrt((K / L) ** 2 - 1)) : 0; return { m, nS, sn, Mn, Pel, sk, nf, Mc, kipp, nb: nf - d, K }; };
  const FELD = [ // Schlüssel, x, y, w, Text, Überschrift, Erläuterung
    ['her', 26, 74, 186, (m) => m.her, 'Hersteller', ['Name des Motorherstellers.']], ['typ', 226, 74, 186, (m) => m.typ, 'Typ-Bezeichnung', ['Enthält oft Baugröße (Achshöhe in mm)', 'und Polzahl.']],
    ['U', 26, 116, 186, () => '230 / 400 V', 'Bemessungsspannung', ['Verkettete Spannung bei Dreieck- / Stern-', 'schaltung. Am 400-V-Netz: Sternschaltung.']], ['sn', 226, 116, 186, (m) => m.sn, 'Seriennummer', ['Dient der eindeutigen Zuordnung.']],
    ['P', 26, 154, 186, (m) => m.P + ' kW', 'Bemessungsleistung', ['Dauerhaft zulässige mechanische Leistung', 'an der Welle, nicht die elektrische Leistung!']], ['I', 226, 154, 186, (m) => m.I.map((x) => String(x).replace('.', ',')).join(' / ') + ' A', 'Nennstrom', ['Außenleiterstrom bei Dreieck- / Stern-', 'schaltung (Faktor √3).']],
    ['f', 26, 192, 186, () => '50 Hz', 'Nennfrequenz', ['Legt mit der Polpaarzahl die Synchron-', 'drehzahl fest: n_S = f / z_P.']], ['cos', 226, 192, 186, (m) => 'cos φ ' + n(m.cos, 2), 'Leistungsfaktor', ['Verhältnis von Wirk- zu Scheinleistung', 'im Bemessungspunkt.']],
    ['nn', 26, 230, 186, (m) => m.nn + ' min⁻¹', 'Bemessungsdrehzahl', ['Drehzahl beim Bemessungsdrehmoment, liegt', 'knapp unter der Synchrondrehzahl.']], ['bau', 226, 230, 88, () => 'B3', 'Bauart', ['B3: Fußmotor mit waagrechter Welle.']], ['S', 324, 230, 88, () => 'S1', 'Betriebsmodus', ['S1: Dauerbetrieb mit konstanter Belastung.']],
    ['IE', 40, 272, 80, (m) => m.IE, 'Energie-Effizienzklasse', ['IE1 Standard, IE2 Hoch, IE3 Premium,', 'IE4 Super Premium.']], ['iso', 146, 272, 130, (m) => m.iso, 'Isolationsklasse', ['Temperaturfestigkeit der Wicklung,', 'Klasse F: bis 155 °C.']], ['IP', 302, 272, 90, (m) => m.IP, 'Schutzklasse (Dichtheit)', ['Erste Ziffer: Schutz gegen Fremdkörper,', 'zweite Ziffer: Schutz gegen Wasser.']],
    ['norm', 200, 28, 130, () => 'EN 60034-1', 'Berücksichtigte Norm', ['Normenreihe für drehende', 'elektrische Maschinen.']],
  ];
  const PX = 24, PY = 24;
  const feldBei = (x, y) => FELD.find((f) => x >= PX + f[1] && x <= PX + f[1] + f[3] && y >= PY + f[2] && y <= PY + f[2] + 32);
  EA.add({
    id: 'asynchronmotor', kap: 2, kurz: 'Asynchronmotor: Typenschild', titel: 'Asynchronmotor: Typenschild lesen und auswerten', uebung: '2.4', H: 560, thumb: { werte: {}, t: 0.5 },
    ctl: [
      { h: 'Motor', it: [{ ty: 'seg', k: 'mot', v: 'a', o: [['a', '3 kW (Übung)'], ['b', '15 kW (Vorlesung)']] }, { ty: 'chk', k: 'loes', v: true, l: 'Berechnete Werte anzeigen' }, { ty: 'hint', t: 'Felder des Typenschilds anklicken, um die Bedeutung zu sehen.' }] },
      { h: 'Betrieb', it: [{ ty: 'range', k: 'ML', v: 100, l: 'Lastmoment $M_L/M_n$', min: 0, max: 300, st: 5, u: '%' }, { ty: 'range', k: 'f', v: 50, l: 'Frequenz am Umrichter $f$', min: 10, max: 87, st: 1, u: 'Hz' }, { ty: 'hint', t: 'Bis 50 Hz mit konstantem Verhältnis $U/f$, darüber mit konstanter Spannung (Feldschwächung).' }] },
    ],
    init(s) { s.sel = 'nn'; s.ns = as(s).kipp ? 0 : as(s).nb; s.wf = 0; s.wr = 0; },
    step(s, dt) { const a = as(s), z = a.kipp ? 0 : a.nb; s.ns += (z - s.ns) * Math.min(1, dt * 3); const k = 360 * 0.4 / 1500; s.wf += a.nf * k * dt; s.wr += s.ns * k * dt; },
    draw(g, s) {
      const C = g.c, a = as(s), m = a.m; g.rect(PX, PY, 438, 322, { fill: C.fill, w: 2.4, r: 20 }); [[16, 16], [422, 16], [16, 306], [422, 306]].forEach(([x, y]) => g.circ(PX + x, PY + y, 8, { fill: C.bg, w: 1.8 }));
      g.text('CE', PX + 130, PY + 44, { size: 30, b: 1 }); FELD.forEach((f) => { const on = s.sel === f[0]; g.rect(PX + f[1], PY + f[2], f[3], 32, { fill: on ? C.wash : f[0] === 'norm' ? C.fill : C.bg, c: on ? C.red : f[0] === 'norm' ? null : C.ink, w: on ? 3 : 1.5 }); g.text(f[4](m), PX + f[1] + f[3] / 2, PY + f[2] + 16, { al: 'c', size: 18 }); });
      const F = FELD.find((f) => f[0] === s.sel); g.text(F[5], 500, 48, { size: 21, b: 1, c: C.red }); g.lines(F[6], 500, 84, { size: 17, lh: 25 }); const e = { nn: `s = (${n(a.nS, 0)} − ${m.nn}) / ${n(a.nS, 0)} = ${n(a.sn * 100, 1)} %`, f: `n_{S} = 50 Hz / ${m.zP} = ${n(a.nS, 0)} min^{−1}`, P: `M = P / (2π n) = ${n(a.Mn, 1)} Nm`, I: `P_{el} = √3 · 400 V · ${String(m.I[1]).replace('.', ',')} A · ${n(m.cos, 2)} = ${n(a.Pel / 1000, 2)} kW`, cos: `η = ${m.P} kW / ${n(a.Pel / 1000, 2)} kW = ${n((m.P * 1e5) / a.Pel, 1)} %` }[s.sel]; if (e && s.loes) g.m(e, 500, 150, { size: 20, c: C.ink2 });
      const xm = (3000 / m.zP) * 1.75; g.plot({ x: 540, y: 225, w: 390, h: 260, fs: 14, xr: [0, xm], yr: [0, 3], xl: 'n_{Mo} / min^{−1}', yl: 'M / M_{n}', yo: 30, series: [...(s.f !== 50 ? [{ f: (x) => (x <= a.nS ? as(Object.assign({}, s, { f: 50 })).Mc(x) : NaN), c: C.muted, dash: [6, 5], w: 1.8, l: '50 Hz' }] : []), { f: (x) => (x <= a.nf ? a.Mc(x) : NaN), n: 400, c: C.N, w: 3, l: s.f + ' Hz' }], hl: [[s.ML / 100, C.green]], v: [[a.nf, C.muted, 1.4, [4, 4]]], pts: [[m.nn, 1, C.ink, 6], [s.ns, a.kipp ? a.Mc(Math.max(0, s.ns)) : s.ML / 100, C.red, 8]] }); g.m('n_{S}', 540 + (a.nf / xm) * 390, 212, { al: 'c', size: 17, c: C.ink2 }); g.m('M_{L}', 545, 485 - (s.ML / 300) * 260 - 12, { c: C.green, size: 17 }); if (a.kipp) g.text('Motor kippt: M_{L} > M_{K}', 640, 250, { size: 17, b: 1, c: C.red });
      // Drehfeld und Käfigläufer
      const cx = 130, cy = 455; g.circ(cx, cy, 92, { fill: C.fill, w: 1.8 }); g.circ(cx, cy, 68, { fill: C.bg, w: 1.4 }); g.circ(cx, cy, 60, { fill: C.fill2, w: 1.4 }); for (let k = 0; k < 10; k++) { const p = g.pol(cx, cy, 49, s.wr + k * 36); g.circ(p[0], p[1], 6.5, { fill: k ? C.V : C.red, c: C.ink, w: 1 }); } for (let k = 0; k < m.zP; k++) { const o = (k * 360) / m.zP + s.wf, p = g.pol(cx, cy, 64, o), q = g.pol(cx, cy, 90, o); g.arrow(...p, ...q, { c: C.N, w: 5, s: 15 }); if (m.zP > 1) { const u = g.pol(cx, cy, 90, o + 90), v = g.pol(cx, cy, 64, o + 90); g.arrow(...u, ...v, { c: C.S, w: 5, s: 15 }); } } if (m.zP === 1) g.arrow(...g.pol(cx, cy, 90, s.wf + 180), ...g.pol(cx, cy, 64, s.wf + 180), { c: C.S, w: 5, s: 15 });
      g.text(`Drehfeld ${n(a.nf, 0)} min^{−1}`, 245, 408, { size: 17, c: C.N, b: 1 }); g.text(`Läufer ${n(s.ns, 0)} min^{−1}`, 245, 440, { size: 17, c: C.V, b: 1 }); g.text(`Schlupf ${n(((a.nf - s.ns) / a.nf) * 100, 1)} %`, 245, 472, { size: 17, b: 1 }); g.text(`${2 * m.zP}-polige Maschine, Zeitlupe`, 245, 506, { size: 14, c: C.muted });
    },
    over: (s, x, y) => !!feldBei(x, y), hit(s, x, y, t) { const f = t === 'down' && feldBei(x, y); if (f) s.sel = f[0]; },
    info(s) { const a = as(s), q = (v) => (s.loes ? v : '?'); return [['Polpaarzahl $z_P$', q(a.m.zP)], ['Synchrondrehzahl $n_S$', q(n(a.nS, 0)), 'min⁻¹'], ['Bemessungsschlupf $s_n$', q(n(a.sn * 100, 1)), '%'], ['Bemessungsdrehmoment $M_n$', q(n(a.Mn, 2)), 'Nm'], ['Elektrische Leistung $P_{el}$', q(n(a.Pel / 1000, 2)), 'kW'], ['Wirkungsgrad $η$', q(n((a.m.P * 1e5) / a.Pel, 1)), '%'], ['Kippschlupf $s_K$ (Näherung)', q(n(a.sk * 100, 1)), '%']]; },
    formeln: ['n_S = \\frac{f}{z_P},   s = \\frac{n_S − n_{Mo}}{n_S}', 'P_{el} = √3 · U · I · cos(φ)', 'M = \\frac{P_{mech}}{2π n_{Mo}},   η = \\frac{P_{mech}}{P_{el}}', '\\frac{M}{M_K} ≈ \\frac{2}{s/s_K + s_K/s}', ['Kennlinie nach Kloss mit angenommenem $M_K/M_n$ = 2,6. Das reale Anzugsmoment ist höher (Stromverdrängung).']],
    merke: ['Ohne Drehzahldifferenz wird im Läufer keine Spannung induziert und kein Drehmoment erzeugt.', 'Die Leistungsangabe ist die mechanische Leistung an der Welle.', 'Übersteigt das Lastmoment das Kippmoment $M_K$, bleibt der Motor stehen.'],
  });
})();
