/* Kapitel 1: Kraftwirkungen im Magnetfeld, Zahnradgetriebe & Gewindeantrieb */
(function () {
  'use strict';
  const EA = window.EA, { clamp, n, mod, RAD } = EA;
  const is = (...v) => (s) => v.includes(s.view);

  /* ---------------- Lorentzkraft, Rechte-Hand-Regel, Induktion, Reluktanz ---------------- */
  const FLo = (s) => s.I * (s.l / 1000) * s.B; // N
  const vInd = (s) => s.vmax * Math.cos(s.ph || 0), Ui = (s) => -s.Bi * s.li * vInd(s) * 1000; // mV
  const NR = 500, ZR = 0.02, B2 = 0.02; // Windungen, Tiefe, halbe Segmentbreite b/2
  const kRe = (s) => (0.5 * NR * NR * 4e-7 * Math.PI * ZR) / (s.spalt / 1000) * s.IR * s.IR; // N (Betrag)
  const LRe = (x, s) => ((NR * NR * 4e-7 * Math.PI * ZR) / (s.spalt / 1000)) * (2 * B2 - Math.abs(x)) * 1000; // mH

  function lorentz(g, s) {
    const C = g.c, xL = 70, xR = 570, yN = 40, yS = 460;
    g.rect(xL, yN, xR - xL, 36, { fill: C.N }); g.text('N', (xL + xR) / 2, yN + 18, { al: 'c', c: '#fff', size: 20, b: 1 });
    g.rect(xL, yS, xR - xL, 36, { fill: C.S }); g.text('S', (xL + xR) / 2, yS + 18, { al: 'c', c: '#fff', size: 20, b: 1 });
    const wx = 320 + s.dx, wy = 268, r0 = 17, kB = s.B, kI = s.I * 1.9; // Feld des Leiters ~ I/r
    g.clip(xL, yN + 36, xR - xL, yS - yN - 36, () => {
      if (s.feld === 'einzeln') {
        for (let x = xL + 25; x < xR; x += 41) if (s.B > 0) g.arrow(x, yN + 38, x, yS - 3, { c: C.N, w: 0.8 + 2 * s.B, s: 11 });
        if (Math.abs(s.I) > 0.2) [40, 62, 84, 106].forEach((r) => { g.circ(wx, wy, r, { c: C.V, w: 0.8 + Math.abs(s.I) * 0.16 }); [90, 270].forEach((a) => { const p = g.pol(wx, wy, r, a), up = (a === 90) === (s.I > 0); g.head(p[0], p[1] + (up ? -5 : 5), up ? -Math.PI / 2 : Math.PI / 2, 11, C.V); }); });
      } else if (s.B > 0.02) {
        for (let k = 0; k < 13; k++) {
          let x = xL + 20 + k * 38.4, y = yN + 37; const p = [[x, y]];
          for (let i = 0; i < 260; i++) { const dx = x - wx, dy = y - wy, r2 = dx * dx + dy * dy; if (r2 < r0 * r0) break; let bx = (kI * dy * 4) / r2, by = kB - (kI * dx * 4) / r2; const b = Math.hypot(bx, by) || 1; x += (bx / b) * 3; y += (by / b) * 3; p.push([x, y]); if (y > yS || y < yN + 30 || x < 0 || x > 640) break; }
          g.poly(p, { c: C.N, w: 0.9 + 1.4 * s.B }); const q = p[p.length - 1], v = p[p.length - 3]; if (v && q[1] > yS - 8) g.head(q[0], yS - 2, Math.atan2(q[1] - v[1], q[0] - v[0]), 11, C.N);
        }
      }
    });
    const F = FLo(s), L = clamp(F * 62, -200, 200);
    g.arrow(wx, wy, wx + L, wy, { c: C.red, w: 4 }); if (Math.abs(L) > 14) g.m('F_{Lo}', wx + L + EA.sgn(L) * 26, wy - 18, { c: C.red, al: 'c', size: 22, bg: true });
    g.cond(wx, wy, r0, s.I ? -Math.sign(s.I) : 0);
    g.m('B', xL + 12, 100, { c: C.N, size: 22, bg: true }); if (s.feld === 'einzeln' && Math.abs(s.I) > 0.2) g.m('B_{W}', wx + 78, wy - 92, { c: C.V, size: 20, bg: true });
    g.cond(640, 90, 15, -1); g.text('Strom fließt aus der', 668, 81, { size: 16 }); g.text('Zeichenebene heraus', 668, 101, { size: 16 });
    g.cond(640, 145, 15, 1); g.text('Strom fließt in die', 668, 136, { size: 16 }); g.text('Zeichenebene hinein', 668, 156, { size: 16 });
    const t = Math.abs(F) < 0.005 ? 'Ohne Strom oder ohne Feld wirkt keine Kraft.' : s.feld === 'einzeln' ? 'Die beiden Felder überlagern sich.' : 'Der Leiter wird zur Seite des';
    g.text(t, 625, 220, { size: 16, c: C.ink2 }); if (Math.abs(F) >= 0.005 && s.feld !== 'einzeln') g.text('geschwächten Feldes gedrängt.', 625, 242, { size: 16, c: C.ink2 });
    g.m('F_{Lo} = I · l · B', 625, 300, { size: 26 }); g.m(`= ${n(s.I, 1)} A · ${n(s.l / 1000, 2)} m · ${n(s.B, 2)} T`, 625, 340, { size: 20, c: C.ink2 }); g.m(`= ${n(F, 2)} N`, 625, 374, { size: 24, c: C.red });
  }

  function hand(g, s) { // räumliche Darstellung, F = I × B; Haltung wie in der Vorlesungsfolie
    const C = g.c, sa = Math.sin(s.yaw), ca = Math.cos(s.yaw), sp = Math.sin(s.pit), cp = Math.cos(s.pit);
    const proj = (v) => { const x = v[0] * ca - v[1] * sa, y = v[0] * sa + v[1] * ca, z = v[2]; return [x, z * cp + y * sp, y * cp - z * sp]; }; // rechts, oben, Tiefe
    const i = [0, 0, s.hI === '-' ? -1 : 1], b = [s.hB === '-' ? 1 : -1, 0, 0], f = [i[1] * b[2] - i[2] * b[1], i[2] * b[0] - i[0] * b[2], i[0] * b[1] - i[1] * b[0]];
    const arr = [[C.ink, 'I', 'Daumen: Strom I (Ursache)'], [C.N, 'B', 'Zeigefinger: Magnetfeld B (Vermittlung)'], [C.red, 'F', 'Mittelfinger: Kraft F (Wirkung)']];
    EA.hand3d(g, { achsen: [i, b, f], proj, cx: 305, cy: 262, k: 16.5, mitHand: s.hand, farben: arr.map((a) => a[0]) }).forEach((p, q) => g.m(arr[q][1], ...p, { al: 'c', size: 30, c: arr[q][0], b: 1 }));
    arr.forEach((a, q) => { g.rect(620, 150 + q * 46, 18, 18, { fill: a[0] }); g.text(a[2], 648, 159 + q * 46, { size: 16 }); });
    g.m('\\u{F} = l · (\\u{I} × \\u{B})', 620, 320, { size: 24 }); g.text('Mit der Maus drehen', 305, 522, { al: 'c', size: 14, c: C.muted });
  }

  function induktion(g, s) {
    const C = g.c, x0 = 150, x1 = 600, y0 = 90, y1 = 430, l = 60 + s.li * 480, ya = 260 - l / 2, yb = 260 + l / 2, x = 375 + s.xi, v = vInd(s), U = Ui(s);
    g.rect(x0, y0, x1 - x0, y1 - y0, { fill: C.wash, c: C.N, w: 1 }); for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) g.cond(x0 + 28 + i * 44, y0 + 30 + j * 47, 7, 1, { c: C.N, w: 1, fill: C.wash });
    g.m('B', x1 - 24, y0 - 16, { c: C.N, size: 22 });
    g.line(90, ya, 650, ya, { w: 4 }); g.line(90, yb, 650, yb, { w: 4 }); g.line(90, ya, 90, yb, { w: 2 }); g.rect(78, 260 - 26, 24, 52, { fill: C.bg, w: 2 }); g.m('R', 58, 260, { al: 'c' });
    g.line(x, ya, x, yb, { c: C.V, w: 10 });
    const Lv = v * 60; g.arrow(x + 8, 260, x + 8 + Lv, 260, { c: C.green, w: 4 }); if (Math.abs(Lv) > 12) g.m('v', x + 8 + Lv + EA.sgn(Lv) * 16, 246, { al: 'c', c: C.green, size: 22, bg: C.wash });
    if (Math.abs(U) > 4) { // v nach rechts, B hinein: Strom im Leiter nach oben (v × B)
      const up = v > 0, q = Math.min(1, Math.abs(U) / 200); g.alpha(0.35 + 0.65 * q, () => { g.arrow(x - 20, up ? yb - 20 : ya + 20, x - 20, up ? ya + 20 : yb - 20, { c: C.red, w: 3 }); g.m('i', x - 36, 260 + (up ? -30 : 30), { c: C.red, size: 22, bg: C.wash }); g.arrow(up ? 330 : 200, ya - 12, up ? 200 : 330, ya - 12, { c: C.red, w: 2.4 }); g.arrow(up ? 200 : 330, yb + 12, up ? 330 : 200, yb + 12, { c: C.red, w: 2.4 }); });
      const Lf = -EA.sgn(v) * 70 * q; g.arrow(x, yb - 26, x + Lf, yb - 26, { c: C.mag, w: 3 }); if (q > 0.25) g.m('F_{Lo}', x + Lf - EA.sgn(v) * 24, yb - 40, { c: C.mag, al: 'c', bg: C.wash });
    }
    g.m('u_{i} = −B · l · v', 690, 130, { size: 25 }); g.m(`= ${n(U, 0)} mV`, 690, 166, { size: 22, c: C.red });
    g.lines(['Lenz’sche Regel: Der induzierte', 'Strom ist so gerichtet, dass er', 'der Ursache entgegenwirkt. Die', 'Lorentzkraft bremst den Leiter.'], 690, 220, { size: 16, c: C.ink2 });
  }

  function reluktanz(g, s) {
    const C = g.c, X = 190, Y = 90, W = 300, H = 340, d = 62, gap = 110, sy = Y + H / 2 - gap / 2, px = s.xs * 2600, sc = Math.abs(s.IR) / 3;
    const iron = { fill: C.fill2, c: null };
    g.rect(X, Y, W, d, iron); g.rect(X, Y + H - d, W, d, iron); g.rect(X + W - d, Y, d, H, iron); g.rect(X, Y, d, sy - Y, iron); g.rect(X, sy + gap, d, Y + H - sy - gap, iron);
    const sl = 5 + s.spalt * 6; g.rect(X + px, sy + sl, d, gap - 2 * sl, { fill: C.V, c: C.ink, w: 1.6, r: 3 }); g.text('Segment', X + px + d / 2, sy + gap / 2, { al: 'c', size: 13, b: 1, c: '#1a1a1a' });
    if (s.IR > 0.05) for (const q of [-0.22, 0, 0.22]) { // Feldlinien durch die Überlappung
      const ov = clamp(1 - Math.abs(px) / d, 0, 1), xm = X + d / 2 + px / 2 + q * d * ov, xo = X + d / 2 + q * d, e = q * d;
      g.poly([[xo, sy - 24], [xo, Y + d / 2 + e], [X + W - d / 2 - e, Y + d / 2 + e], [X + W - d / 2 - e, Y + H - d / 2 - e], [xo, Y + H - d / 2 - e], [xo, sy + gap + 24], [xm, sy + gap - sl], [xm, sy + sl], [xo, sy - 24]], { c: C.N, w: 1 + 2.2 * sc });
    }
    if (s.IR > 0.05) g.head(X + W / 2 + 10, Y + d / 2, 0, 14, C.N); g.m('Φ', X + W / 2, Y + d + 16, { al: 'c', c: C.N, size: 22 });
    for (let i = 0; i < 9; i++) g.line(X + W - d - 10, Y + 92 + i * 18, X + W + 10, Y + 82 + i * 18, { c: C.ink, w: 3, cap: 'round' });
    g.line(X + W + 10, Y + 82, X + W + 90, Y + 82, { w: 2 }); g.line(X + W + 10, Y + 236, X + W + 90, Y + 236, { w: 2 }); g.line(X + W - d - 10, Y + 246, X + W + 10, Y + 236, { w: 3 }); g.circ(X + W + 95, Y + 82, 5, { fill: C.bg, w: 2 }); g.circ(X + W + 95, Y + 236, 5, { fill: C.bg, w: 2 }); g.arrow(X + W + 80, Y + 82, X + W + 45, Y + 82, { w: 2.4 }); g.m('I', X + W + 60, Y + 62, { al: 'c' });
    g.text('Joch', X + W / 2, Y - 14, { al: 'c', size: 15, c: C.ink2 });
    const cx = X + d / 2; g.line(cx, sy - 50, cx, sy + gap + 50, { c: C.muted, w: 1.2, dash: [7, 4, 2, 4] }); g.arrow(cx - 130, sy + gap + 70, cx + 100, sy + gap + 70, { w: 1.4, c: C.ink2 }); g.m('x', cx + 112, sy + gap + 70, { c: C.ink2 }); g.line(cx, sy + gap + 64, cx, sy + gap + 76, { c: C.ink2 });
    const F = -EA.sgn(Math.round(s.xs * 1e4)) * kRe(s), Lf = clamp(F * 9, -120, 120); if (Math.abs(Lf) > 4) { const a = X + px + (F > 0 ? d : 0); g.arrow(a, sy + gap / 2, a + Lf, sy + gap / 2, { c: C.red, w: 4 }); g.m('F_{Re}', a + Lf + EA.sgn(F) * 26, sy + gap / 2 - 16, { al: 'c', c: C.red, size: 22, bg: true }); }
    g.lines(['Das Segment strebt in die Mitte.', 'Dort ist der magnetische Widerstand', 'am kleinsten und die Induktivität', 'am größten (x = 0).'], 660, 120, { size: 16, c: C.ink2 });
    g.m('F_{Re} = −½ · dL/dx · I^{2}', 660, 250, { size: 24 }); g.m(`|F_{Re}| = ${n(kRe(s), 2)} N`, 660, 290, { size: 22, c: C.red }); g.text('Segment mit der Maus verschieben', 660, 420, { size: 14, c: C.muted });
  }

  EA.add({
    id: 'kraftwirkungen', kap: 1, kurz: 'Lorentzkraft & Reluktanz', titel: 'Grundlagen: Lorentzkraft, Rechte-Hand-Regel, Induktion, Reluktanz',
    thumb: { werte: { view: 'lorentz', I: 6 }, t: 0.6 },
    ctl: [
      { h: 'Thema', it: [{ ty: 'seg', k: 'view', v: 'lorentz', o: [['lorentz', 'Lorentzkraft'], ['hand', 'Rechte-Hand-Regel'], ['ind', 'Induktion'], ['rel', 'Reluktanz']] }] },
      { h: 'Leiter im Magnetfeld', vis: is('lorentz'), it: [
        { ty: 'range', k: 'I', v: 5, l: 'Strom $I$', min: -10, max: 10, st: 0.5, d: 1, u: 'A' }, { ty: 'range', k: 'B', v: 0.8, l: 'Flussdichte $B$', min: 0, max: 1.2, st: 0.05, d: 2, u: 'T' }, { ty: 'range', k: 'l', v: 500, l: 'Leiterlänge $l$', min: 100, max: 1000, st: 50, u: 'mm' },
        { ty: 'seg', k: 'feld', v: 'summe', l: 'Magnetfelder', o: [['einzeln', 'Einzelne'], ['summe', 'Überlagerte']] }, { ty: 'hint', t: 'Positiver Strom fließt aus der Zeichenebene heraus.' }] },
      { h: 'Rechte Hand (UVW)', vis: is('hand'), it: [
        { ty: 'seg', k: 'hI', v: '+', l: 'Strom $I$ (Ursache)', o: [['+', 'nach oben'], ['-', 'nach unten']] }, { ty: 'seg', k: 'hB', v: '+', l: 'Magnetfeld $B$ (Vermittlung)', o: [['+', 'nach links'], ['-', 'nach rechts']] },
        { ty: 'chk', k: 'hand', v: true, l: 'Hand anzeigen' }, { ty: 'chk', k: 'dreh', v: true, l: 'Ansicht langsam schwenken' }, { ty: 'hint', t: 'Kehrt sich Strom oder Feld um, kehrt sich die Kraft um. Kehren sich beide um, bleibt sie gleich.' }] },
      { h: 'Bewegter Leiter', vis: is('ind'), it: [{ ty: 'range', k: 'vmax', v: 1, l: 'Geschwindigkeit $v_{max}$', min: 0, max: 2, st: 0.1, d: 1, u: 'm/s' }, { ty: 'range', k: 'Bi', v: 0.5, l: 'Flussdichte $B$', min: 0, max: 1.2, st: 0.05, d: 2, u: 'T' }, { ty: 'range', k: 'li', v: 0.4, l: 'Leiterlänge $l$', min: 0.1, max: 0.6, st: 0.05, d: 2, u: 'm' }] },
      { h: 'Reluktanz', vis: is('rel'), it: [{ ty: 'range', k: 'IR', v: 1.5, l: 'Strom $I$', min: 0, max: 3, st: 0.1, d: 1, u: 'A' }, { ty: 'range', k: 'spalt', v: 2, l: 'Luftspalt $l$', min: 1, max: 4, st: 0.5, d: 1, u: 'mm' }, { ty: 'btns', o: [['Auslenken', (s) => { s.xs = 0.016; s.vs = 0; s.frei = false; s.play = true; }], ['Loslassen', (s) => { s.frei = true; s.play = true; }]] }, { ty: 'hint', t: 'Annahmen: $N$ = 500 Windungen, Tiefe $z$ = 20 mm, Segmentbreite $b$ = 40 mm.' }] },
    ],
    init(s) { s.dx = 0; s.vx = 0; s.yaw = -0.7; s.pit = 0.3; s.xi = 0; s.ph = -Math.PI / 2; s.xs = 0.016; s.vs = 0; s.frei = true; s.warte = 0; },
    step(s, dt) {
      if (s.view === 'lorentz') { const z = clamp(FLo(s) * 9, -70, 70); s.vx += ((z - s.dx) * 60 - s.vx * 9) * dt; s.dx += s.vx * dt; }
      if (s.view === 'hand' && s.dreh && !s.zieh) s.yaw = -0.7 + 0.32 * Math.sin(s.t * 0.5);
      if (s.view === 'ind') { s.ph += dt * 1.6; s.xi = 150 * Math.sin(s.ph); EA.rec(s, { u: Ui(s), v: vInd(s) }, 8); }
      if (s.view === 'rel' && s.frei) for (let i = 0; i < 4; i++) { const h = dt / 4; s.vs += (-Math.tanh(s.xs / 0.0006) * kRe(s) * 0.045 - s.vs * 1.3) * h; s.xs = clamp(s.xs + s.vs * h, -0.02, 0.02); }
    },
    draw(g, s) { ({ lorentz, hand, ind: induktion, rel: reluktanz })[s.view](g, s); },
    hit(s, x, y, t) {
      if (s.view === 'hand') { if (t === 'down') s.zieh = [x, y]; else if (t === 'move' && s.zieh) { s.yaw += (x - s.zieh[0]) * 0.008; s.pit = clamp(s.pit + (y - s.zieh[1]) * 0.008, -0.3, 1.3); s.zieh = [x, y]; s.dreh = false; } else s.zieh = null; }
      if (s.view === 'rel' && x < 420) { s.frei = t === 'up'; s.vs = 0; if (t !== 'up') s.xs = clamp((x - 221) / 2600, -0.02, 0.02); }
    },
    info(s) {
      if (s.view === 'lorentz') return [['Lorentzkraft $F_{Lo}$', n(FLo(s), 2), 'N'], ['Strom $I$', n(s.I, 1), 'A'], ['Flussdichte $B$', n(s.B, 2), 'T'], ['Leiterlänge $l$', n(s.l, 0), 'mm']];
      if (s.view === 'hand') return [['Daumen', 'I', 'Ursache'], ['Zeigefinger', 'B', 'Vermittlung'], ['Mittelfinger', 'F', 'Wirkung']];
      if (s.view === 'ind') return [['Geschwindigkeit $v$', n(vInd(s), 2), 'm/s'], ['Induzierte Spannung $u_i$', n(Ui(s), 0), 'mV'], ['Scheitelwert', n(s.Bi * s.li * s.vmax * 1000, 0), 'mV']];
      return [['Verschiebung $x$', n(s.xs * 1000, 1), 'mm'], ['Reluktanzkraft $|F_{Re}|$', n(Math.abs(s.xs) < 1e-4 ? 0 : kRe(s), 2), 'N'], ['Induktivität $L$', n(LRe(s.xs, s), 0), 'mH'], ['Energie $E_{El}$', n(0.5 * LRe(s.xs, s) * s.IR ** 2, 0), 'mJ']];
    },
    plots: [
      { h: 'Lorentzkraft über dem Strom', cfg: (s, C) => s.view === 'lorentz' && { xr: [-10, 10], yr: [-12, 12], xl: 'I / A', yl: 'F_{Lo} / N', series: [{ f: (i) => i * (s.l / 1000) * s.B, c: C.red }], pts: [[s.I, FLo(s)]] } },
      { h: 'Induzierte Spannung', cfg: (s, C) => s.view === 'ind' && EA.tp(s, 8, [-800, 800], [['u', C.red, 'u_{i} / mV']]) },
      { h: 'Induktivität $L(x)$', cfg: (s, C) => s.view === 'rel' && { xr: [-20, 20], yr: [0, 270], xl: 'x / mm', yl: 'L / mH', series: [{ f: (x) => LRe(x / 1000, s), c: C.N }], pts: [[s.xs * 1000, LRe(s.xs, s)]] } },
      { h: 'Reluktanzkraft $F_{Re}(x)$', cfg: (s, C) => { const m = Math.max(1, kRe(s) * 1.3); return s.view === 'rel' && { xr: [-20, 20], yr: [-m, m], xl: 'x / mm', yl: 'F_{Re} / N', series: [{ f: (x) => -Math.tanh(x / 0.25) * kRe(s), c: C.red }], pts: [[s.xs * 1000, -Math.tanh(s.xs / 0.00025) * kRe(s)]] }; } },
    ],
    formeln: ['F_{Lo} = I · l · B,   \\u{l} ⊥ \\u{B}', 'u_i = −N \\frac{\\t{d}Φ}{\\t{d}t},   U_i = −B · l · v', 'F_{Re}(x) = −\\frac{1}{2} \\frac{\\t{d}L}{\\t{d}x} I^2 = −\\frac{1}{2} \\frac{N^2 μ_0 z}{l} I^2', ['Reluktanzkraft für $0 ≤ x ≤ b/2$; für negative $x$ kehrt sich die Richtung um.']],
    merke: ['Lorentzkraft: maximal, wenn Leiter und Magnetfeld senkrecht zueinander stehen.', 'Reluktanzkraft: hängt von $I^2$ ab, die Stromrichtung spielt keine Rolle.', 'Rechte-Hand-Regel: Ursache – Vermittlung – Wirkung (UVW).'],
  });

  /* ---------------- Zahnradgetriebe & Gewindeantrieb ---------------- */
  const iG = (s) => s.z2 / s.z1;
  const JSp = 0.0204e-3, JMo = 4.51e-3; // kg m² (Übung 1.2)
  const vSoll = (s) => (s.vorg === 'n' ? (s.h * s.nM) / 1000 / s.iS : s.v); // Tischgeschwindigkeit in m/min
  const HUB = 0.42; // Verfahrweg in m
  const lin = (s) => {
    const h = s.h / 1000, eta = s.etaS / 100, i = s.iS, k = h / (2 * Math.PI) / i; // Weg je rad Motorwinkel
    const JM = (k * k * s.m) / eta, ML = (k * s.FL) / eta, al = s.a / k;
    const v = vSoll(s); return { k, JM, ML, al, v, nMo: s.vorg === 'n' ? s.nM : (v / h) * i, MMo: (JMo + JSp / i / i + JM) * al + ML, vm: v / 60, kurz: (v / 60) ** 2 / Math.max(s.a, 0.5) > HUB };
  };
  function zahnrad(g, x, y, z, m, a0, col) { // a0: Drehwinkel (rad), Zahn zeigt bei 0 nach rechts
    const r = (m * z) / 2, ra = r + m, rf = r - 1.2 * m, p = (2 * Math.PI) / z, pts = [];
    for (let i = 0; i < z; i++) for (const [q, R] of [[-0.36, rf], [-0.25, r], [-0.13, ra], [0.13, ra], [0.25, r], [0.36, rf]]) { const a = a0 + (i + q) * p; pts.push([x + R * Math.cos(a), y + R * Math.sin(a)]); }
    g.poly(pts, { fill: col, c: g.c.ink, w: 1.4 }); g.circ(x, y, r, { c: g.c.ink, w: 1, dash: [7, 4, 2, 4] }); g.circ(x, y, r * 0.18 + 6, { fill: g.c.bg, w: 1.6 }); g.line(x, y, x + rf * 0.8 * Math.cos(a0), y + rf * 0.8 * Math.sin(a0), { w: 4, c: g.c.bg, cap: 'round' }); g.circ(x, y, 4, { fill: g.c.ink });
  }
  /* Drehende Welle von der Seite (Achse waagerecht). th: Drehwinkel, 0 = oben, wachsend zum Betrachter hin und nach unten.
     Die gelbe Längsmarkierung bleibt an ihrer Stelle und läuft nur um: So ist die Drehung vom Verschieben zu unterscheiden. */
  function welle(g, x0, x1, y, r, th, o = {}) {
    const C = g.c, w = x1 - x0, hr = g.x.createLinearGradient(0, y - r, 0, y + r); g.rect(x0, y - r, w, 2 * r, { fill: o.fill || C.fill2 });
    if (o.gang) g.clip(x0, y - r, w, 2 * r, () => { // Rechtsgewinde: sichtbare Gänge laufen von links oben nach rechts unten
      g.x.globalAlpha *= o.stark; for (let q = x0 - 2 * o.gang - mod(x0 + (th / 2 / Math.PI) * o.gang, o.gang); q < x1 + o.gang; q += o.gang) g.poly([0, 1, 2, 3, 4, 5, 6].map((i) => [q + (o.gang * i) / 12, y - r * Math.cos((Math.PI * i) / 6)]), { w: Math.min(2, o.gang * 0.28), c: C.ink2 }); });
    [[0, 0.3, C.yel, 1], [Math.PI, 0.13, C.ink, 0.6]].forEach(([dreh, b, farbe, al]) => { // gegenüber eine dunkle Linie, damit immer eine Markierung vorn ist
      const a = mod(th + dreh + b, 2 * Math.PI), u = Math.max(0, a - 2 * b), v = Math.min(Math.PI, a); if (v <= u) return;
      g.clip(x0, y - r, w, 2 * r, () => { g.x.globalAlpha *= al * (o.mark ?? 1); const ya = y - r * Math.cos(u), yb = y - r * Math.cos(v); g.rect(x0, ya, w, yb - ya, { fill: farbe }); if (!dreh) [ya, yb].forEach((q) => g.line(x0, q, x1, q, { w: 0.8, c: C.ink })); }); });
    [[0, 'rgba(0,0,0,.22)'], [0.28, 'rgba(255,255,255,.28)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.38)']].forEach((q) => hr.addColorStop(...q)); g.rect(x0, y - r, w, 2 * r, { fill: hr }); g.rect(x0, y - r, w, 2 * r, { w: o.w || 1.4 });
  }
  EA.add({
    id: 'getriebe', kap: 1, kurz: 'Zahnradgetriebe & Gewindeantrieb', titel: 'Umformer: Zahnradgetriebe & Gewindeantrieb', uebung: '1.2', thumb: { werte: {}, t: 0.4 },
    ctl: [
      { h: 'Umformer', it: [{ ty: 'seg', k: 'view', v: 'zahn', o: [['zahn', 'Zahnradgetriebe'], ['gew', 'Gewindeantrieb']] }] },
      { h: 'Getriebe', vis: is('zahn'), it: [{ ty: 'range', k: 'z1', v: 16, l: 'Zähnezahl Antrieb $z_1$', min: 10, max: 40, st: 1 }, { ty: 'range', k: 'z2', v: 40, l: 'Zähnezahl Abtrieb $z_2$', min: 10, max: 60, st: 1 }, { ty: 'range', k: 'n1', v: 3000, l: 'Motordrehzahl $n_1$', min: 0, max: 3000, st: 50, u: 'min⁻¹' }, { ty: 'range', k: 'M1', v: 20, l: 'Motordrehmoment $M_1$', min: 0, max: 100, st: 1, u: 'Nm' }, { ty: 'range', k: 'eta', v: 100, l: 'Wirkungsgrad $η_G$', min: 80, max: 100, st: 1, u: '%' }, { ty: 'btns', o: [['Beispiel $i_G$ = 5', (s) => Object.assign(s, { z1: 12, z2: 60, n1: 3000, M1: 20, eta: 100 })]] }, { ty: 'hint', t: 'Die Drehung ist stark verlangsamt dargestellt.' }] },
      { h: 'Gewindeantrieb', vis: is('gew'), it: [{ ty: 'range', k: 'h', v: 10, l: 'Spindelsteigung $h_{Sp}$', min: 5, max: 40, st: 1, u: 'mm' }, { ty: 'seg', k: 'vorg', v: 'v', l: 'Vorgabe', o: [['v', 'Geschwindigkeit $v_M$'], ['n', 'Motordrehzahl $n_{Mo}$']], on: (s, w) => { if (w === 'n') s.nM = clamp(Math.round((s.v * 1000 * s.iS) / s.h / 50) * 50, 0, 6000); else s.v = clamp(Math.round((s.h * s.nM) / 1000 / s.iS), 1, 100); } }, { ty: 'range', k: 'v', v: 50, l: 'Geschwindigkeit $v_M$', min: 1, max: 100, st: 1, u: 'm/min', vis: (s) => s.vorg === 'v' }, { ty: 'range', k: 'nM', v: 5000, l: 'Motordrehzahl $n_{Mo}$', min: 0, max: 6000, st: 50, u: 'min⁻¹', vis: (s) => s.vorg === 'n' }, { ty: 'hint', t: (s) => { const p = lin(s); return (s.vorg === 'n' ? `Es stellt sich $v_M$ = ${n(p.v, 1)} m/min ein.` : `Nötige Motordrehzahl: $n_{Mo}$ = ${n(p.nMo, 0)} min⁻¹.`) + (p.kurz ? ' Bei dieser Beschleunigung reicht der Verfahrweg im Bild nicht, um die Geschwindigkeit zu erreichen.' : ''); } }, { ty: 'range', k: 'a', v: 8, l: 'Beschleunigung $a_M$', min: 0, max: 15, st: 0.5, d: 1, u: 'm/s²' }, { ty: 'range', k: 'm', v: 800, l: 'Masse $m_M$', min: 50, max: 1000, st: 50, u: 'kg' }, { ty: 'range', k: 'FL', v: 300, l: 'Lastkraft $F_L$', min: 0, max: 5000, st: 100, u: 'N' }, { ty: 'range', k: 'iS', v: 1, l: 'Getriebeübersetzung $i_G$', min: 1, max: 5, st: 0.5, d: 1 }, { ty: 'range', k: 'etaS', v: 87, l: 'Wirkungsgrad $η_{Sp}$', min: 30, max: 98, st: 1, u: '%' }, { ty: 'hint', t: 'Startwerte aus Übung 1.2 (Werkzeugmaschine, 800 kg).' }] },
    ],
    init(s) { s.w1 = 0; s.x = 0; s.vx = 0; s.dir = 1; s.psi = 0; },
    step(s, dt) {
      if (s.view === 'zahn') s.w1 += (s.n1 / 3000) * 1.8 * dt;
      else { // Trapezprofil, stark verlangsamt: Zeitlupe 1:10
        const p = lin(s), T = dt / 10, L = HUB, br = (s.vx * s.vx) / (2 * Math.max(s.a, 0.5)); if (s.dir * s.vx >= 0 && s.dir * (s.dir * L / 2 - s.x) <= br) s.dir *= -1;
        s.vx = clamp(s.vx + s.dir * Math.max(s.a, 0.5) * T, -p.vm, p.vm); s.x = clamp(s.x + s.vx * T, -0.25, 0.25); EA.rec(s, { v: s.vx * 60, x: s.x * 1000 }, 16);
      }
    },
    draw(g, s) {
      const C = g.c;
      if (s.view === 'zahn') {
        const m = Math.min(600 / (s.z1 + s.z2 + 2), 400 / (Math.max(s.z1, s.z2) + 2)), r1 = (m * s.z1) / 2, r2 = (m * s.z2) / 2, x1 = 480 - r2, x2 = 480 + r1, y = 262, w2 = Math.PI - Math.PI / s.z2 - (s.w1 * s.z1) / s.z2;
        zahnrad(g, x2, y, s.z2, m, w2, C.N); zahnrad(g, x1, y, s.z1, m, s.w1, C.V);
        g.text('Antrieb (Motor)', x1, y + r1 + m + 24, { al: 'c', size: 16, b: 1, c: C.V }); g.text('Abtrieb', x2, y + r2 + m + 20, { al: 'c', size: 16, b: 1, c: C.N });
        const k1 = r1 + m + 12, k2 = r2 + m + 12; if (s.n1 > 0) { g.carr(x1, y, k1, 220, 325, { w: 3, c: C.V, s: 15 }); g.carr(x2, y, k2, 140, 35, { w: 3, c: C.N, s: 15 }); }
        g.m('n_{1}, M_{1}', ...g.pol(x1, y, k1 + 38, 270), { al: 'c', size: 19, c: C.V }); g.m('n_{2}, M_{2}', ...g.pol(x2, y, k2 + 38, 90), { al: 'c', size: 19, c: C.N });
        g.m(`i_{G} = n_{1} / n_{2} = z_{2} / z_{1} = ${n(iG(s), 2)}`, 480, 24, { al: 'c', size: 24 }); return;
      }
      const p = lin(s), y = 250, X = 575 + s.x * 820, ph = (s.x / (s.h / 1000)) * 2 * Math.PI, pit = s.h * 0.82, r = 17;
      // Rechtsgewinde: Mutter nach rechts = Vorderseite der Spindel läuft nach oben. Schnelle Drehung verwischt wie beim Zuschauen.
      const thS = 1.1 - ph, thM = s.iS > 1 ? 1.1 + ph * s.iS : thS, U = Math.abs(s.vx) / (s.h / 1000) / 20, stark = 0.6 - 0.35 * clamp(U / 3, 0, 1), blass = (q) => 1 - 0.65 * clamp((q - 7) / 8, 0, 1), mS = blass(U), mM = blass(U * s.iS);
      g.rect(250, 380, 650, 70, { fill: C.fill2, w: 1.6 }); g.text('Maschinenbett', 575, 416, { al: 'c', size: 16 });
      welle(g, 304, 846, y, r, thS, { fill: C.fill, gang: pit, stark, mark: mS }); 
      // Freies Wellenende, leicht von rechts gesehen: Der Drehpfeil läuft rechts hinter der Welle vorbei und links davor
      const ring = (a0, a1) => Array.from({ length: 31 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / 30) * RAD; return [898 - 14 * Math.cos(a), y - (s.vx > 0 ? 1 : -1) * 31 * Math.sin(a)]; }), dreht = Math.abs(s.vx) > 0.01;
      if (dreht) g.poly(ring(-200, -90), { c: C.ink, w: 2.2 }); welle(g, 874, 922, y, 11, thS, { mark: mS });
      g.poly(Array.from({ length: 32 }, (_, i) => [922 + 4 * Math.cos((i * Math.PI) / 16), y + 11 * Math.sin((i * Math.PI) / 16)]), { fill: C.fill2, c: C.ink, w: 1.4 });
      if (dreht) { const b = ring(-90, 148), e = b[30], q = b[27]; g.poly(b.slice(0, 28), { c: C.ink, w: 2.2 }); g.head(e[0], e[1], Math.atan2(e[1] - q[1], e[0] - q[0]), 12); }
      [[304, 311], [839, 846]].forEach(([a, b]) => welle(g, a, b, y, 24, thS, { mark: mS })); [290, 860].forEach((q) => g.hatch(q - 14, 220, 28, 160, { d: 7 }));
      g.m('h_{Sp}', 330 + pit / 2, y + 42, { al: 'c', size: 17 }); [330, 330 + pit].forEach((q) => g.line(q, y + r + 1, q, y + 30, { w: 1 })); if (pit > 16) g.arrow(330, y + 25, 330 + pit, y + 25, { w: 1.3, both: true, s: 5 }); else { g.arrow(318, y + 25, 330, y + 25, { w: 1.3, s: 5 }); g.arrow(342 + pit, y + 25, 330 + pit, y + 25, { w: 1.3, s: 5 }); }
      g.text('Gewinde-', 916, y + 48, { al: 'c', size: 14, c: C.ink2 }); g.text('spindel', 916, y + 64, { al: 'c', size: 14, c: C.ink2 });
      g.m('n_{Sp}', 936, y - 27, { al: 'c', size: 18 });
      g.rect(X - 95, 330, 190, 50, { fill: C.fill, w: 1.4 }); g.rect(X - 115, 150, 230, 66, { fill: C.N, w: 1.6, r: 4 }); g.text('Maschinentisch', X, 172, { al: 'c', c: '#fff', size: 16, b: 1 }); g.m('m_{M}', X, 197, { al: 'c', c: '#fff' });
      g.rect(X - 95, 216, 20, 114, { fill: C.N, w: 1.4 }); g.rect(X + 75, 216, 20, 114, { fill: C.N, w: 1.4 }); [[216, y - r - 216], [y + r, 25]].forEach(([a, b]) => g.rect(X - 42, a, 84, b, { fill: C.V, w: 1.6 })); g.text('Mutter', X, y + r + 13, { al: 'c', size: 14, b: 1, c: '#1a1a1a' });
      const gy = s.iS > 1 ? 74 : 0; g.rect(40, y - 45 + gy, 120, 90, { fill: C.V, w: 1.8, r: 4 }); g.text('Motor', 100, y + gy - 8, { al: 'c', b: 1, c: '#1a1a1a' }); g.m('J_{Mo}', 100, y + gy + 16, { al: 'c', c: '#1a1a1a' });
      if (gy) { welle(g, 160, 196, y + gy, 8, thM, { mark: mM, w: 1.2 }); const r2 = (gy * s.iS) / (1 + s.iS), r1 = gy - r2; welle(g, 196, 222, y + gy, r1, thM, { fill: C.fill, mark: mM, w: 1.6 }); welle(g, 196, 222, y, r2, thS, { fill: C.fill, mark: mS, w: 1.6 }); welle(g, 222, 276, y, 9, thS, { mark: mS, w: 1.2 }); g.text('Getriebe', 209, y - r2 - 16, { al: 'c', size: 14 }); g.m('i_{G}', 240, y - 24, { al: 'c', size: 16 }); } else { welle(g, 160, 276, y, 9, thS, { mark: mS, w: 1.2 }); [200, 220].forEach((q) => welle(g, q, q + 16, y, 22, thS, { mark: mS, w: 1.6 })); g.text('Kupplung', 218, y - 36, { al: 'c', size: 14 }); }
      g.circ(100, y + gy + 82, 24, { fill: C.bg, w: 1.6 }); g.line(100, y + gy + 82, 100 - 22 * Math.sin(thM), y + gy + 82 - 22 * Math.cos(thM), { w: 3, c: C.V }); // Blick von rechts auf die Motorwelle
      g.m('φ_{Mo}', 140, y + gy + 84);
      if (Math.abs(s.vx) > 0.01) { const L = (s.vx / Math.max(p.vm, 0.01)) * 95; g.arrow(X, 118, X + L, 118, { c: C.green, w: 4 }); g.m('v_{M}', X - EA.sgn(L) * 24, 118, { c: C.green, al: 'c', size: 20 }); }
      if (s.FL > 0) { const L = 30 + s.FL / 80, d = s.vx < 0 ? -1 : 1; g.arrow(X + d * (118 + L), 184, X + d * 118, 184, { c: C.red, w: 4 }); g.m('F_{L}', X + d * (118 + L / 2), 162, { al: 'c', c: C.red, size: 20 }); }
      g.m(s.vorg === 'n' ? `v_{M} = h_{Sp} · n_{Mo} / i_{G} = ${n(p.v, 1)} m/min` : `n_{Mo} = i_{G} · v_{M} / h_{Sp} = ${n(p.nMo, 0)} min^{−1}`, 575, 42, { al: 'c', size: 24 }); g.text('Zeitlupe 1 : 10', 900, 500, { al: 'r', size: 14, c: C.muted });
    },
    info(s) {
      if (s.view === 'zahn') { const i = iG(s); return [['Übersetzung $i_G$', n(i, 2)], ['Abtriebsdrehzahl $n_2$', n(s.n1 / i, 0), 'min⁻¹'], ['Abtriebsdrehmoment $M_2$', n((s.M1 * i * s.eta) / 100, 1), 'Nm'], ['Leistung Antrieb $P_1$', n((s.M1 * s.n1 * 2 * Math.PI) / 60000, 2), 'kW'], ['Leistung Abtrieb $P_2$', n((s.M1 * s.n1 * 2 * Math.PI * s.eta) / 6e6, 2), 'kW']]; }
      const p = lin(s); return [['Motordrehzahl $n_{Mo}$', n(p.nMo, 0), 'min⁻¹'], ['Geschwindigkeit $v_M$', n(p.v, 1), 'm/min'], ['Lastdrehmoment $M_L$', n(p.ML, 2), 'Nm'], ['Äquiv. Trägheitsmoment $J_M$', n(p.JM * 1e3, 3), '10⁻³ kg m²'], ['Winkelbeschl. $\\t{d}ω/\\t{d}t$', n(p.al, 0), 'rad/s²'], ['Motordrehmoment (Beschleunigen)', n(p.MMo, 2), 'Nm'], ['Motordrehmoment ($v$ = konst.)', n(p.ML, 2), 'Nm']];
    },
    plots: [{ h: 'Geschwindigkeit $v_M$', cfg: (s, C) => { if (s.view !== 'gew') return false; const v = vSoll(s), m = Math.max(110, v * 1.1); return EA.tp(s, 16, [-m, m], [['v', C.green, 'v_{M} / (m/min)']], { xl: 't / s (Zeitlupe)', hl: v ? [[v, C.muted], [-v, C.muted]] : [] }); } }, { h: 'Äquivalentes Trägheitsmoment über $h_{Sp}$', cfg: (s, C) => { const f = (h) => lin(Object.assign({}, s, { h })).JM * 1e3; return s.view === 'gew' && { xr: [0, 40], yr: [0, f(40) * 1.05], xl: 'h_{Sp} / mm', yl: 'J_{M} / 10^{−3} kg m^{2}', yo: 10, series: [{ f: (h) => f(Math.max(h, 0.01)), c: C.N }], pts: [[s.h, f(s.h)]] }; } }],
    formeln: ['i_G = \\frac{n_1}{n_2} = \\frac{z_2}{z_1},   M_2 = η_G i_G M_1', 'v_M = h_{Sp} · n_{Sp} = h_{Sp} · \\frac{n_{Mo}}{i_G}', 'M_L = \\frac{1}{η_G} \\frac{1}{i_G} \\frac{1}{η_{Sp}} \\frac{h_{Sp}}{2π} F_L', 'J_M = \\frac{1}{η_G η_{Sp}} \\frac{1}{(2π)^2} (\\frac{h_{Sp}}{i_G})^2 m_M', ['Hier: $η_G$ = 1, $J_{Mo}$ = 4,51 · 10⁻³ kg m², $J_{Sp}$ = 0,0204 · 10⁻³ kg m²']],
    merke: ['Ein Getriebe setzt Drehzahl in Drehmoment um. Die Leistung bleibt bis auf Verluste gleich.', 'Das auf den Motor bezogene Trägheitsmoment sinkt mit $i_G^2$ und mit kleinerer Steigung $h_{Sp}$.', 'Miteinander kämmende Räder drehen gegenläufig.', 'Gewindeantrieb: Die Spindel ist axial gelagert und dreht sich nur (gelbe Markierung). Die Mutter ist am Tisch gegen Verdrehen gesichert und wandert je Spindelumdrehung um $h_{Sp}$.'],
  });
})();
