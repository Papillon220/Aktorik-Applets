/* Kapitel 2: Schrittmotor – Voll-, Halb- und Mikroschritt, Phasenschema, Drehmoment, Schrittverlust */
(function () {
  'use strict';
  const EA = window.EA, { clamp, n, mod, RAD } = EA;
  const q2 = Math.SQRT1_2;
  // Phasenschema wie in der Vorlesung: Schritt 0 bei φ_el = 45° (I_A = I_B = I_0)
  const N = (s) => ({ v1: 1, v2: 1, halb: 2, halbr: 2, mikro: s.mu }[s.mode]); // Unterteilung je Vollschritt
  const wSoll = (s, k) => (s.mode === 'v1' ? 90 * k : s.mode === 'mikro' ? (90 * k) / s.mu : 45 + (90 * k) / N(s)); // Feldwinkel (elektrisch)
  const str = (s, k) => { const w = wSoll(s, k), a = Math.cos(w * RAD), b = Math.sin(w * RAD), r = (x) => (Math.abs(x) < 1e-6 ? 0 : x); if (s.mode === 'mikro') return [r(a), r(b)]; const A = Math.sign(Math.round(a * 10)), B = Math.sign(Math.round(b * 10)); return s.mode === 'halbr' && A && B ? [A * q2, B * q2] : [A, B]; };
  const K = 250, D = 5.5, RM = 0.09; // Steifigkeit, Dämpfung, Rastmoment (normiert)
  const Mel = (i, w) => -i[0] * Math.sin(w * RAD) + i[1] * Math.cos(w * RAD);
  const NAME = { v1: 'Vollschritt, eine Phase bestromt', v2: 'Vollschritt, beide Phasen bestromt', halb: 'Halbschritt', halbr: 'Halbschritt mit Stromreduktion', mikro: 'Mikroschritt' };
  EA.add({
    id: 'schrittmotor', kap: 2, kurz: 'Schrittmotor', titel: 'Schrittmotor: Voll-, Halb- und Mikroschrittbetrieb', uebung: '2.1, 3.3 und 3.4', thumb: { werte: { mode: 'halb' }, t: 3 },
    ctl: [
      { h: 'Betriebsart', it: [{ ty: 'sel', k: 'mode', v: 'v2', o: [['v2', 'Vollschritt (beide Phasen)'], ['v1', 'Vollschritt (eine Phase)'], ['halb', 'Halbschritt'], ['halbr', 'Halbschritt mit Stromreduktion'], ['mikro', 'Mikroschritt']], on: (s) => { s.k = 0; s.w = wSoll(s, 0); s.om = 0; s.ver = 0; s.off = 0; s._h = []; } }, { ty: 'seg', k: 'mu', v: 8, l: 'Mikroschritte je Vollschritt', o: [[4, '4'], [8, '8'], [16, '16'], [32, '32']], vis: (s) => s.mode === 'mikro' }, { ty: 'seg', k: 'dir', v: 1, l: 'Drehrichtung', o: [[1, '↻ rechts'], [-1, '↺ links']] }, { ty: 'range', k: 'f', v: 1, l: 'Vollschritte pro Sekunde', min: 0, max: 20, st: 0.5, d: 1, u: '1/s' }, { ty: 'btns', o: [['◂ Schritt', (s) => { s.f = 0; schritt(s, -1); s.play = true; }], ['Schritt ▸', (s) => { s.f = 0; schritt(s, 1); s.play = true; }]] }] },
      { h: 'Last', it: [{ ty: 'range', k: 'ML', v: 0, l: 'Lastmoment $M_L/M_H$', min: 0, max: 150, st: 5, u: '%' }, { ty: 'hint', t: 'Bezogen auf das Haltemoment einer Phase. Hohe Schrittfrequenz oder zu hohe Last führen zu Schrittverlust.' }] },
      { h: 'Anzeige', it: [{ ty: 'chk', k: 'feld', v: true, l: 'Statorfeld als Zeiger' }] },
    ],
    init(s) { s.k = 0; s.w = wSoll(s, 0); s.om = 0; s.acc = 0; s.ver = 0; s.off = 0; },
    step(s, dt) {
      s.acc += dt * s.f * N(s); while (s.acc >= 1) { s.acc -= 1; schritt(s, s.dir); }
      const i = str(s, s.k), h = dt / 20;
      for (let j = 0; j < 20; j++) { // φ_el in Grad, z_P = 1
        const Mm = Mel(i, s.w) - RM * Math.sin(4 * s.w * RAD), L = s.ML / 100, v0 = Math.abs(s.om) < 2; let a; if (v0 && Math.abs(Mm) <= L) { s.om = 0; a = 0; } else a = (K * (Mm - L * (v0 ? Math.sign(Mm) : Math.sign(s.om)))) / RAD - D * s.om; s.om += a * h; s.w += s.om * h;
      }
      const e = wSoll(s, s.k) - s.w - s.off, u = Math.abs(e) > 181 ? Math.round(e / 360) : 0; s.off += u * 360; s.ver += 4 * Math.abs(u); // Rotor springt um eine elektrische Periode zurück
      EA.rec(s, { a: i[0], b: i[1], w: s.w, soll: wSoll(s, s.k), M: Mel(i, s.w) }, 8);
    },
    draw(g, s) {
      const C = g.c, cx = 265, cy = 285, R = 205, i = str(s, s.k), cA = C.V, cB = C.W;
      g.circ(cx, cy, R, { fill: C.fill, w: 2 }); g.circ(cx, cy, R - 26, { fill: C.bg, w: 2 });
      const pol = (w, cur, col, name, kopf) => { // cur > 0: Nordpol zum Rotor
        g.at(cx, cy, w, () => { g.rect(-24, -R + 14, 48, 62, { fill: C.fill, w: 2 }); g.rect(-23, -R + 6, 46, 22, { fill: C.fill }); g.cond(-42, -R + 46, 14, cur, { c: col }); g.cond(42, -R + 46, 14, -cur, { c: col }); });
        const p = g.pol(cx, cy, R - 47, w), q = g.pol(cx, cy, R + 24, w); if (cur) { g.circ(p[0], p[1], 15, { fill: cur > 0 ? C.N : C.S }); g.text(cur > 0 ? 'N' : 'S', p[0], p[1], { al: 'c', size: 19, b: 1, c: '#fff' }); } g.text(name, q[0], q[1], { al: 'c', size: 18, b: 1, c: col });
      };
      pol(0, i[0], cA, 'A1'); pol(180, -i[0], cA, 'A2'); pol(90, i[1], cB, 'B1'); pol(270, -i[1], cB, 'B2');
      g.rotor(cx, cy, 112, s.w + 180, { size: 24 }); g.shaft(cx, cy, 13);
      if (s.feld) { const L = Math.hypot(...i), w = Math.atan2(i[1], i[0]) / RAD; if (L > 0.05) { const p = g.pol(cx, cy, 70 * L, w); g.arrow(cx, cy, p[0], p[1], { c: C.yel, w: 6, s: 22 }); } }
      const W = mod(s.w, 360); g.line(...g.pol(cx, cy, 112, W), ...g.pol(cx, cy, 128, W), { w: 4, c: C.S });
      const x = 560, st = Math.round(360 / 90 * N(s)), kk = mod(s.k, st); g.text(NAME[s.mode], x, 34, { size: 19, b: 1 });
      g.text(`Schritt ${kk}`, x, 68, { size: 17 }); g.m(`φ_{el} = ${n(W, 0)}°`, x + 110, 68, { size: 20 }); g.m(`I_{A} = ${n(i[0], 2)} I_{0}`, x, 100, { size: 20, c: cA }); g.m(`I_{B} = ${n(i[1], 2)} I_{0}`, x + 170, 100, { size: 20, c: cB });
      // Phasenschema über eine elektrische Periode
      const pts = (q) => { const p = []; for (let k = 0; k <= st; k++) p.push([k, str(s, Math.min(k, st - 1))[q]]); return p; }, xt = st <= 8 ? Array.from({ length: st }, (_, k) => [k + 0.5, String(k)]) : [0, st / 4, st / 2, (3 * st) / 4, st];
      [['I_{A} / I_{0}', cA, 0, 142], ['I_{B} / I_{0}', cB, 1, 250]].forEach(([l, c, q, y]) => { g.plot({ x: x + 30, y, w: 340, h: 74, fs: 13, xr: [0, st], yr: [-1.15, 1.15], yt: [-1, 0, 1], xt: q ? xt : [], bands: [[kk, kk + 1, C.wash]], series: [{ pts: pts(q), step: true, c, w: 2.6, fill: C.fill }], xl: q ? 'Schritt' : '' }); g.m(l, x + 34, y - 12, { size: 16, c }); });
      const f = (v) => Mel(i, v); g.plot({ x: x + 30, y: 390, w: 340, h: 100, fs: 13, xr: [0, 360], yr: [-1.6, 1.6], yt: [-1, 0, 1], xt: [0, 90, 180, 270, 360], xl: 'φ_{el} / °', series: [{ f, c: C.red, w: 2.6 }], hl: s.ML ? [[s.ML / 100, C.green], [-s.ML / 100, C.green]] : [], pts: [[W, f(W), C.ink, 6]] }); g.m('M / M_{H}', x + 34, 377, { size: 16, c: C.red }); g.text('Drehmoment über dem Rotorwinkel', x + 370, 377, { al: 'r', size: 13, c: C.ink2 });
      if (s.ver) g.text(`Schrittverlust: ${s.ver} Vollschritte`, 20, 24, { size: 17, b: 1, c: C.red });
    },
    info(s) { const i = str(s, s.k), z = 4 * N(s); return [['Schrittwinkel (Modell, $z_P$ = 1)', n(90 / N(s), N(s) > 2 ? 2 : 0), '°'], ['Schritte pro Umdrehung', n(z, 0)], ['Schrittwinkel bei $z_P$ = 50', n(1.8 / N(s), 3), '°'], ['Schrittfrequenz $f_S$', n(s.f * N(s), 1), 'Hz'], ['Haltemoment $M/M_H$', n(Math.hypot(...i), 2)], ['Lastwinkel (Soll − Ist)', n(wSoll(s, s.k) - s.w - s.off, 1), '°'], ['Verlorene Vollschritte', s.ver ? `<span class="fail">${s.ver}</span>` : '0']]; },
    plots: [
      { h: 'Rotorwinkel $φ_{el}$', cfg: (s, C) => { const h = s._h || [], v = h.flatMap((e) => [e.w, e.soll]), a = Math.min(...v, 0), b = Math.max(...v, a + 180); return EA.tp(s, 8, [a - 20, b + 20], [['soll', C.muted, 'Soll', 1], ['w', C.N, 'Ist / °']], { lm: 52 }); } },
      { h: 'Motordrehmoment', cfg: (s, C) => EA.tp(s, 8, [-1.5, 1.5], [['M', C.red, 'M / M_{H}']], { yt: [-1, 0, 1] }) },
      { h: 'Phasenströme', cfg: (s, C) => EA.tp(s, 8, [-1.2, 1.2], [['a', C.V, 'I_{A}'], ['b', C.W, 'I_{B}']], { yt: [-1, 0, 1] }) },
    ],
    formeln: ['α_S = \\frac{2π}{2 z_P z_{Ph}},   z_S = 2 z_P z_{Ph}', 'M = M_H (−\\frac{I_A}{I_0} sin(φ_{el}) + \\frac{I_B}{I_0} cos(φ_{el}))', 'φ_{el} = z_P · φ', ['Mikroschritt: $I_A = I_0$ cos, $I_B = I_0$ sin des Sollwinkels, in Stufen. Das Rastmoment ist in der Bewegung berücksichtigt, in der Kennlinie nicht. Die Dynamik ist normiert.']],
    merke: ['Der Rotor richtet sich nach dem Statorfeld aus (gelber Zeiger = Richtung, in die der Südpol des Rotors zeigt).', 'Zwei bestromte Phasen: Haltemoment √2-mal so groß wie bei einer Phase.', 'Halbschritt: doppelte Auflösung, aber wechselndes Drehmoment. Reduzierter Strom vermeidet die Momentenwelligkeit.', 'Mikroschritt: nahezu sinusförmige Ströme, ruhiger Lauf.'],
  });
  function schritt(s, d) { s.k += d; }
})();
