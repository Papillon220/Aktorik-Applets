/* Kapitel 3: Hydraulikschaltplan, Axialkolbeneinheit, lastabhängige und lastkompensierte Schaltung */
(function () {
  'use strict';
  const EA = window.EA, { clamp, n, mod, sgn, RAD } = EA;

  /* ---------- Schaltzeichen nach DIN ISO 1219 (auch für k3-ventile.js) ---------- */
  const H = (EA.H = {
    tank(g, x, y, w = 24) { g.poly([[x - w / 2, y - 9], [x - w / 2, y], [x + w / 2, y], [x + w / 2, y - 9]], { w: 2 }); },
    pumpe(g, x, y, r, verst) { g.circ(x, y, r, { fill: g.c.bg, w: 2 }); g.poly([[x - r * 0.38, y - r * 0.42], [x + r * 0.38, y - r * 0.42], [x, y - r]], { fill: g.c.ink }); if (verst) g.arrow(x - r * 1.25, y + r * 1.15, x + r * 1.25, y - r * 1.15, { w: 1.8, s: 12 }); },
    filter(g, x, y, r = 19) { g.poly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], { fill: g.c.bg, close: true, c: g.c.ink, w: 2 }); g.line(x - r, y, x + r, y, { w: 1.6, dash: [5, 4] }); },
    /* Rückschlagventil: Durchfluss in Richtung deg (Kompass); auf: Kugel vom Sitz abgehoben */
    rueck(g, x, y, deg, auf, feder = true) { g.at(x, y, deg, () => { const d = auf ? -8 : 0; g.rect(-13, -26, 26, 44, { fill: g.c.bg }); g.line(0, 18, 0, 8, { w: 2 }); g.poly([[-13, -4], [0, 12], [13, -4]], { w: 2 }); g.circ(0, -2 + d, 9, { fill: g.c.bg, w: 2 }); if (feder) g.spring(0, -11 + d, 0, -28, 3, 6, { w: 1.6 }); }); },
    federPfeil(g, x1, y1, x2, y2) { g.spring(x1, y1, x2, y2, 4, 8); const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; g.arrow(mx - 15, my + 17, mx + 16, my - 19, { w: 1.6, s: 11 }); },
    magnet(g, x, y, w, h, an) { g.rect(x, y, w, h, { fill: an ? g.c.yel : g.c.bg, w: 1.8 }); g.line(x + w * 0.3, y + h, x + w * 0.7, y, { w: 1.6, c: an ? '#1a1a1a' : g.c.ink }); },
    sperr(g, x, y, d, l = 11) { g.line(x, y, x, y + d * l, { w: 1.8 }); g.line(x - 6, y + d * l, x + 6, y + d * l, { w: 1.8 }); },
  });

  /* ---------------- Hydraulikschaltplan: Vorschubachse ---------------- */
  const P = (EA.PLAN = {}); // weitere Pläne in k3-schaltplaene.js
  const plan = (s) => P[s.plan], teile = (s) => (plan(s) ? plan(s).teil : TEIL), orte = (s) => (plan(s) ? plan(s).nr : NR), vsa = (s) => s.plan === 'vor';
  const neu = (s) => { s._h = []; s.sel = 0; s.t = 0; s.auto = true; start(s); };
  const start = (s) => { s.sel = s.sel || 0; s.ph = 0; if (plan(s)) return plan(s).init(s); s.x = 0; s.wt = 0; s.v10 = s.cmd === 'aus' ? 60 : 0; s.v13 = 0; s.v7 = 0; s.st = zust(s); s.p = 30; };
  const satz = (g, t, max) => { let l = '', y = 66; for (const x of t.split(' ')) { if ((l + x).length > max) { g.text(l, 40, y, { size: 17, c: g.c.ink2 }); y += 24; l = ''; } l += x + ' '; } g.text(l, 40, y, { size: 17, c: g.c.ink2 }); };
  const XS = 80, XE = 130; // Umschaltpunkt Eilgang/Vorschub, Hubende
  const TEIL = [null, ['Tank', 'Versorgung mit Öl', 300, 600], ['Saugfilter', 'Filterung des Öls', 190, 528], ['Pumpe', 'Arbeitsvorschub', 190, 452], ['Pumpe', 'Eilgang', 330, 452], ['Motor', 'Antrieb', 425, 452], ['Druckbegrenzungsventil', 'Begrenzung Druck', 80, 440], ['2/2-Wegeschaltventil, hydraulisch betätigt', 'schaltet Eilgangpumpe drucklos', 490, 350], ['Rückschlagventil', 'verhindert Rückfluss', 260, 290], ['Druckbegrenzungsventil', 'begrenzt den Lastdruck beim Ausfahren', 985, 500], ['5/3-Wegeventil, elektrisch betätigt', 'steuert den Zylinder', 760, 440], ['2-Wege-Stromregelventil', 'reguliert die Zylinder-Ausfahr-Geschwindigkeit', 665, 345], ['Rückschlagventil', 'Umgehung von 11 beim Einfahren', 745, 300], ['2/2-Wegeventil, über Hebel betätigt', 'Umschaltung auf Arbeitsvorschub', 840, 235], ['Zylinder', 'Arbeitsbewegung', 770, 75]];
  const NR = [null, [38, 598], [160, 528], [158, 430], [300, 430], [425, 420], [122, 478], [525, 320], [260, 256], [948, 532], [652, 484], [620, 316], [716, 300], [800, 214], [640, 75]];
  const zust = (s) => { const x = s.x; if (s.cmd === 'aus' && x < XE) return x < XS ? 'eil' : 'vor'; if (s.cmd === 'ein' && x > 0) return 'ein'; return 'halt'; };
  const TXT = { eil: ['Eilgang ausfahren', 'Beide Pumpen 3 und 4 fördern über 10 und 13 in den Zylinder.'], vor: ['Arbeitsvorschub', 'Die Kurvenscheibe schließt 13: Das Öl fließt nur noch über 11. Der Druck steigt, 7 schaltet Pumpe 4 drucklos.'], ein: ['Einfahren', '10 schaltet um. Das Öl aus dem Kolbenraum umgeht 11 über das Rückschlagventil 12.'], halt: ['Halt', 'P ist in 10 gesperrt: Pumpe 3 fördert über 6, Pumpe 4 über 7 in den Tank.'] };
  EA.add({
    id: 'hydraulikschaltplan', kap: 3, kurz: 'Hydraulikschaltplan', titel: 'Hydraulikschaltplan lesen', W: 1100, H: 620, thumb: { werte: { cmd: 'aus' }, t: 1.2 },
    ctl: [
      { h: 'Beispiel', it: [{ ty: 'seg', k: 'plan', v: 'vor', o: [['vor', 'Vorschubachse'], ['hub', 'Hubtisch'], ['fahr', 'Fahrantrieb']], on: neu }] },
      { h: 'Bedienung', it: [{ ty: 'seg', k: 'cmdH', v: 'heb', l: 'Wegeventil 8', o: [['heb', '▴ Heben'], ['halt', 'Halten'], ['senk', '▾ Senken']], on: (s) => { s.auto = false; }, vis: (s) => s.plan === 'hub' }, { ty: 'range', k: 'FL', v: 25, l: 'Last', min: 5, max: 45, st: 5, u: 'kN', vis: (s) => s.plan === 'hub' },
        { ty: 'seg', k: 'cmdF', v: 1, l: 'Fahrtrichtung', o: [[-1, '◂ Rückwärts'], [0, 'Neutral'], [1, 'Vorwärts ▸']], on: (s) => { s.auto = false; }, vis: (s) => s.plan === 'fahr' }, { ty: 'range', k: 'al', v: 70, l: 'Schwenkwinkel Pumpe 1', min: 10, max: 100, st: 5, u: '%', vis: (s) => s.plan === 'fahr' }, { ty: 'range', k: 'be', v: 100, l: 'Schwenkwinkel Motor 2', min: 40, max: 100, st: 5, u: '%', vis: (s) => s.plan === 'fahr' }, { ty: 'range', k: 'last', v: 60, l: 'Last (negativ: Bergabfahrt)', min: -60, max: 100, st: 10, u: '%', vis: (s) => s.plan === 'fahr' },
        { ty: 'seg', k: 'cmd', v: 'aus', l: 'Wegeventil 10', o: [['ein', '◂ Einfahren'], ['halt', 'Halt'], ['aus', 'Ausfahren ▸']], on: (s) => { s.auto = false; }, vis: vsa }, { ty: 'chk', k: 'auto', v: true, l: 'Automatischer Zyklus' }, { ty: 'hint', t: (s) => { const t = plan(s) ? plan(s).text(s) : TXT[zust(s)]; return t[0] + ': ' + t[1]; } }] },
      { h: 'Darstellung', it: [{ ty: 'chk', k: 'farbe', v: true, l: 'Drücke farbig' }, { ty: 'chk', k: 'num', v: true, l: 'Positionsnummern' }, { ty: 'hint', t: 'Rot: Druckleitung, blau: Rücklauf und Saugleitung, orange gestrichelt: Steuerleitung unter Druck. Bauteil anklicken, um es zu markieren.' }] },
      { h: 'Selbsttest', it: [{ ty: 'chk', k: 'quiz', v: false, l: 'Benennung und Funktion verdecken' }, { ty: 'hint', t: 'Zeile in der Tabelle oder Bauteil im Plan anklicken, um die Lösung zu sehen.' }] },
    ],
    init(s) { start(s); },
    step(s, dt) {
      if (plan(s)) { const a = plan(s).text(s)[0]; s.ph += dt * 60; plan(s).step(s, dt); if (plan(s).text(s)[0] !== a && s.touch) s.touch(); return; }
      const z = zust(s); if (z !== s.st) { s.st = z; s.touch && s.touch(); }
      s.x = clamp(s.x + { eil: 42, vor: 9, ein: -52, halt: 0 }[z] * dt, 0, XE);
      if (s.auto && z === 'halt') { s.wt += dt; if (s.wt > 1.6) { s.wt = 0; s.cmd = s.x > 1 ? 'ein' : 'aus'; s.touch && s.touch(); } } else s.wt = 0;
      const to = (a, b, r) => a + clamp(b - a, -r * dt, r * dt); s.v10 = to(s.v10, { aus: 60, ein: -60, halt: 0 }[s.cmd], 400); s.v7 = to(s.v7, z === 'vor' || z === 'halt' ? 40 : 0, 220); s.v13 = clamp((s.x - (XS - 18)) / 18, 0, 1) * 36; s.p += ({ eil: 30, vor: 120, ein: 25, halt: 120 }[z] - s.p) * Math.min(1, dt * 6); s.ph += dt * 60;
      EA.rec(s, { x: (s.x / XE) * 200, p: s.p, p4: z === 'vor' || z === 'halt' ? 2 : s.p }, 14);
    },
    draw(g, s) {
      if (plan(s)) { const p = plan(s), t = p.text(s), C = g.c; p.draw(g, s); if (s.num) p.nr.forEach((q, k) => k && g.text(k, q[0], q[1], { al: 'c', size: 19, b: 1, c: s.sel === k ? C.red : C.ink, frei: true })); if (s.sel) { const q = p.teil[s.sel]; g.rect(q[2] - q[4], q[3] - q[5], 2 * q[4], 2 * q[5], { c: C.red, w: 3, r: 8, dash: [8, 5] }); }
        g.text(t[0], 40, 34, { size: 24, b: 1 }); g.text(p.druck(s), 40 + 300, 34, { size: 17, b: 1, c: p.druckF ? C[p.druckF] : s.farbe ? C.press : C.ink }); satz(g, t[1], s.plan === 'fahr' ? 118 : 66); return; }
      const C = g.c, z = zust(s), hd = z === 'vor' || z === 'halt', f = s.farbe, R = f ? C.press : C.ink, B = f ? C.tank : C.ink, K = C.ink, aus = z === 'eil' || z === 'vor';
      const L = (p, c, v = 0, o = {}) => { g.poly(p, Object.assign({ c, w: c === K ? 2 : 3 }, o)); if (v) g.flow(v > 0 ? p : p.slice().reverse(), s.ph * Math.abs(v), { c: C.bg, r: 2, gap: 22 }); }, dot = (x, y, c = K) => g.circ(x, y, 4.5, { fill: c });
      const T = 585; g.poly([[40, T - 16], [40, T], [560, T], [560, T - 16]], { w: 3 });
      // Versorgung
      L([[190, T], [190, 474]], B, 0.8); L([[330, T], [330, 474]], B, 1.6); L([[190, 430], [190, 350]], R, 0.8); L([[190, 350], [190, 290]], R, z === 'halt' ? 0 : 0.8); L([[330, 430], [330, 290]], hd ? B : R, 1.6); L([[330, 290], [260, 290], [190, 290]], z === 'eil' || z === 'ein' ? R : K, z === 'eil' || z === 'ein' ? 1.6 : 0); L([[330, 290], [490, 290], [490, 330]], hd ? B : R, hd ? 1.6 : 0); L([[490, 370], [490, T]], B, hd ? 1.6 : 0);
      L([[190, 350], [80, 350], [80, 420]], R, hd ? 0.6 : 0); L([[80, 460], [80, T]], B, hd ? 0.6 : 0); const st = f && hd ? C.pilot : K; g.poly([[80, 350], [40, 350], [40, 440], [60, 440]], { c: st, w: 1.8, dash: [8, 5] }); g.poly([[190, 350], [412 + s.v7, 350]], { c: st, w: 1.8, dash: [8, 5] });
      const vP = z === 'halt' ? 0 : z === 'vor' ? 0.5 : 2.2; L([[190, 290], [190, 235], [570, 235], [570, 525], [760, 525], [760, 470]], R, vP);
      // Verbraucherseite
      const cA = aus ? R : z === 'ein' ? B : K, cB = aus ? B : z === 'ein' ? R : K, v13 = s.v13 < 18, q = z === 'vor' ? 0.5 : 2.2;
      L([[745, 410], [745, 345]], cA, aus ? q : z === 'ein' ? -2.4 : 0); L([[745, 345], [690, 345]], cA, z === 'vor' ? 0.5 : 0); L([[640, 345], [600, 345], [600, 249]], cA, z === 'vor' ? 0.5 : 0); L([[745, 345], [900, 345], [900, 249], [860, 249]], cA, z === 'eil' ? 2.2 : 0); L([[820, 249], [745, 249]], cA, z === 'eil' ? 2.2 : 0); L([[745, 249], [600, 249]], cA, z === 'eil' ? 2.2 : z === 'ein' ? -2.4 : 0); L([[745, 249], [745, 345]], z === 'ein' ? B : cA, z === 'ein' ? 2.4 : 0); L([[600, 249], [600, 135], [690, 135], [690, 110]], cA, aus ? q : z === 'ein' ? -2.4 : 0);
      L([[885, 110], [885, 135], [985, 135], [985, 385], [775, 385], [775, 410]], cB, aus ? q : z === 'ein' ? -2.2 : 0); L([[785, 470], [785, 500], [965, 500]], aus ? B : K, aus ? q : 0); L([[1005, 500], [1050, 500], [1050, 535]], aus ? B : K, aus ? q : 0); H.tank(g, 1050, 541); L([[735, 470], [735, 494]], z === 'ein' ? B : K, 0); H.tank(g, 735, 500);
      [[190, 350], [190, 290], [330, 290], [745, 345], [745, 249], [600, 249], [80, 350], [190, T], [330, T], [80, T], [490, T]].forEach((p) => dot(...p));
      // 2, 3, 4, 5
      H.filter(g, 190, 528); H.filter(g, 330, 528); H.pumpe(g, 190, 452, 23); H.pumpe(g, 330, 452, 23); g.circ(425, 452, 23, { fill: C.bg, w: 2 }); g.text('M', 425, 452, { al: 'c', size: 18 }); [[213, 307], [353, 402]].forEach(([a, b]) => { g.line(a, 448, b, 448, { w: 1.6 }); g.line(a, 456, b, 456, { w: 1.6 }); const m = (a + b) / 2; g.rect(m - 4, 441, 8, 22, { fill: C.bg, w: 1.6 }); });
      // 6, 7, 8, 9
      g.rect(60, 420, 40, 40, { fill: C.bg, w: 2 }); g.arrow(hd ? 80 : 72, 424, hd ? 80 : 72, 456, { w: 2, s: 11, c: hd && f ? R : K }); H.federPfeil(g, 100, 440, 124, 440);
      g.at(s.v7, 0, 0, () => { g.rect(430, 330, 80, 40, { fill: C.bg, w: 2 }); g.line(470, 330, 470, 370, { w: 2 }); g.arrow(450, 332, 450, 368, { w: 2, s: 11 }); H.sperr(g, 490, 330, 1); H.sperr(g, 490, 370, -1); g.spring(510, 350, 530 - s.v7 * 0.2, 350, 4, 8); g.poly([[430, 341], [412, 341], [412, 359], [430, 359]], { w: 1.6 }); g.poly([[414, 343], [414, 357], [426, 350]], { fill: C.ink }); });
      H.rueck(g, 260, 290, 270, z === 'eil' || z === 'ein');
      g.rect(965, 480, 40, 40, { fill: C.bg, w: 2 }); g.arrow(969, aus ? 500 : 508, 1001, aus ? 500 : 508, { w: 2, s: 11, c: aus && f ? B : K }); g.poly([[950, 500], [950, 464], [985, 464], [985, 480]], { c: K, w: 1.6, dash: [7, 5] }); dot(950, 500); g.spring(985, 520, 985, 546, 4, 8); g.arrow(969, 548, 1003, 522, { w: 1.6, s: 11 });
      // 10
      g.at(s.v10, 0, 0, () => { g.rect(670, 410, 180, 60, { fill: C.bg, w: 2 }); g.line(730, 410, 730, 470, { w: 2 }); g.line(790, 410, 790, 470, { w: 2 }); g.arrow(700, 468, 685, 412, { w: 2, s: 11 }); g.arrow(715, 412, 725, 468, { w: 2, s: 11 }); H.sperr(g, 675, 470, -1); [745, 775].forEach((x) => H.sperr(g, x, 410, 1)); [735, 760, 785].forEach((x) => H.sperr(g, x, 470, -1)); g.arrow(805, 412, 795, 468, { w: 2, s: 11 }); g.arrow(820, 468, 835, 412, { w: 2, s: 11 }); H.sperr(g, 845, 470, -1); g.spring(646, 424, 670, 424, 4, 7); g.spring(850, 424, 874, 424, 4, 7); H.magnet(g, 640, 448, 30, 18, s.cmd === 'aus'); H.magnet(g, 850, 448, 30, 18, s.cmd === 'ein'); });
      g.text('A', 733, 400, { al: 'r', size: 13, c: C.ink2 }); g.text('B', 790, 400, { size: 13, c: C.ink2 }); g.text('P', 768, 484, { size: 13, c: C.ink2 }); g.text('T', 794, 484, { size: 13, c: C.ink2 });
      // 11, 12, 13, 14
      g.rect(640, 325, 50, 40, { fill: C.bg, w: 2 }); g.arrow(688, 345, 643, 345, { w: 1.8, s: 10 }); [[-1, 330], [1, 360]].forEach(([d, y]) => { g.x.beginPath(); g.x.arc(665, y + d * 8, 14, d < 0 ? 0.35 : Math.PI + 0.35, d < 0 ? Math.PI - 0.35 : -0.35); g.st({ w: 1.8 }); g.x.stroke(); }); g.arrow(650, 372, 683, 314, { w: 1.7, s: 12 });
      H.rueck(g, 745, 300, 180, z === 'ein');
      const xr = 930 + s.x, xc = 760 + s.x; g.poly([[xr, 75], [xr, 165], [xc - 70, 165]], { w: 2.4 }); g.poly([[xc - 70, 165], [xc, 165], [xc - 18, 201], [xc - 70, 201]], { fill: C.fill2, close: true, c: K, w: 1.8 });
      g.at(0, s.v13, 0, () => { g.circ(840, 174, 8, { fill: C.bg, w: 2 }); g.circ(840, 174, 2, { fill: K }); g.line(837, 182, 837, 195, { w: 1.6 }); g.line(843, 182, 843, 195, { w: 1.6 }); g.rect(820, 195, 40, 72, { fill: C.bg, w: 2 }); g.line(820, 231, 860, 231, { w: 2 }); g.arrow(859, 249, 821, 249, { w: 2, s: 11 }); [[820, 1], [860, -1]].forEach(([x, d]) => { g.line(x, 213, x + d * 11, 213, { w: 1.8 }); g.line(x + d * 11, 207, x + d * 11, 219, { w: 1.8 }); }); }); g.spring(840, 267 + s.v13, 840, 322, 4, 8);
      const xk = 678 + s.x; g.rect(660, 40, 240, 70, { fill: C.bg }); if (f) { g.rect(660, 40, xk - 660, 70, { fill: aus ? '#e8555533' : z === 'ein' ? '#2a78d633' : C.fill }); g.rect(xk + 24, 40, 876 - s.x, 70, { fill: C.bg }); g.rect(xk + 24, 40, 900 - xk - 24, 70, { fill: aus ? '#2a78d633' : z === 'ein' ? '#e8555533' : C.fill }); } g.rect(660, 40, 240, 70, { c: K, w: 2.8 }); g.rect(xk + 24, 63, xr - xk - 24, 24, { fill: C.bg, w: 2 }); g.hatch(xk, 40, 24, 70, { d: 7, b: K, w: 2, c: K });
      if (z !== 'halt') { g.arrow(z === 'ein' ? xr + 5 : xr - 55, 26, z === 'ein' ? xr - 55 : xr + (z === 'eil' ? 5 : -25), 26, { c: C.green, w: 4 }); }
      if (s.num) NR.forEach((p, k) => k && g.text(k, p[0], p[1], { al: 'c', size: 19, b: 1, c: s.sel === k ? C.red : C.ink, bg: true })); if (s.sel) { const t = TEIL[s.sel], sz = { 1: [265, 26], 5: [30, 30], 7: [66, 34], 10: [130, 42], 13: [34, 62], 14: [136, 48] }[s.sel] || [36, 36]; g.rect(t[2] - sz[0], (s.sel === 1 ? 577 : t[3]) - sz[1] / (s.sel === 1 ? 1.6 : 1), 2 * sz[0], (s.sel === 1 ? 1.25 : 2) * sz[1], { c: C.red, w: 3, r: 8, dash: [8, 5] }); if (s.sel === 2) g.rect(294, 492, 72, 72, { c: C.red, w: 3, r: 8, dash: [8, 5] }); }
      const t = TXT[z]; g.text(t[0], 40, 34, { size: 24, b: 1 }); satz(g, t[1], 58); g.text(`Systemdruck ${n(s.p, 0)} bar`, 40, 160, { size: 17, c: f ? C.press : C.ink, b: 1 });
    },
    over(s, x, y) { return teile(s).some((t, k) => k && (Math.hypot(x - t[2], y - t[3]) < 34 || Math.hypot(x - orte(s)[k][0], y - orte(s)[k][1]) < 18)); },
    hit(s, x, y, t) { if (t !== 'down') return; let b = 0, d = 60; teile(s).forEach((q, k) => { if (!k) return; const N = orte(s)[k], e = Math.min(Math.hypot(x - q[2], y - q[3]), Math.hypot(x - N[0], y - N[1])); if (e < d) { d = e; b = k; } }); s.sel = b === s.sel ? 0 : b; },
    tabelle: (s) => `<h3>Bauteile</h3><table class="tbl"><tr><th>Nr.</th><th>Benennung</th><th>Funktion</th></tr>${teile(s).map((t, k) => (k ? `<tr data-pick="${k}" class="${s.sel === k ? 'on' : ''}"><td>${k}</td><td>${s.quiz && s.sel !== k ? '…' : t[0]}</td><td>${s.quiz && s.sel !== k ? '…' : t[1]}</td></tr>` : '')).join('')}</table>`,
    pick(s, k) { s.sel = s.sel === +k ? 0 : +k; },
    plots: [{ h: 'Kolbenweg', cfg: (s, C) => s.plan !== 'fahr' && (plan(s) ? plan(s).plots[0](s, C) : EA.tp(s, 14, [0, 210], [['x', C.green, 'x / mm']])) }, { h: 'Drehzahl Motor 2', cfg: (s, C) => s.plan === 'fahr' && plan(s).plots[0](s, C) }, { h: 'Drücke', cfg: (s, C) => plan(s) ? plan(s).plots[1](s, C) : EA.tp(s, 14, [0, 140], [['p', C.press, 'Pumpe 3 / bar'], ['p4', C.V, 'Pumpe 4']]) }],
    merke: ['Schaltpläne zeigen die Ruhestellung. Hier werden die Ventilkästchen zusätzlich in die aktive Stellung verschoben.', 'Leseweg: Tank → Filter → Pumpe → Druckabsicherung → Wegeventil → Verbraucher → Tank.', 'Offener Kreis (Vorschubachse, Hubtisch): Das Öl fließt zurück in den Tank. Geschlossener Kreis (Fahrantrieb): Es fließt vom Motor direkt zurück zur Pumpe.', 'Druckwerte und Geschwindigkeiten sind Beispielwerte. Vorschubachse nach H. Bernstein, Elektropneumatische und elektrohydraulische Bauelemente in der Mechatronik.'],
  });

  /* ---------------- Axialkolbeneinheit in Schrägscheibenbauart ---------------- */
  const ax = (s) => { const d = s.d / 10, D = s.D / 10, Vg = (s.z * Math.PI) / 4 * d * d * D * Math.tan(s.al * RAD), Q = (Vg * s.n * 0.95) / 1000, M = (Math.abs(Vg) * 1e-6 * s.p * 1e5) / (2 * Math.PI * 0.9), P = (Math.abs(Q) / 60000) * s.p * 1e5 / 1000; return { Vg, Q, M, P, Pan: P / 0.95 / 0.9, h: D * 10 * Math.tan(s.al * RAD) }; };
  const summe = (z, a) => { let q = 0; for (let k = 0; k < z; k++) q += Math.max(0, Math.sin((a + (k * 360) / z) * RAD)); return q; };
  const delta = (z) => (z % 2 ? (Math.PI / 2 / z) * Math.tan(Math.PI / 4 / z) : (Math.PI / z) * Math.tan(Math.PI / 2 / z)) * 100;
  const d3 = (s) => s.ans === '3d';
  /* Beschriftung des 3D-Modells: Namen in fester Zeile oben und unten, Linie zu einer sichtbaren Stelle des Bauteils.
     Die gewählte Stelle bleibt, solange sie sichtbar ist; ganz verdeckte Bauteile werden nicht beschriftet. */
  const raumText = (g, s, { auf, teil }, R, xw, rk) => {
    const C = g.c, w0 = s.th * RAD, ta = Math.tan(s.a * RAD), al = s.a * RAD, sa = Math.sin(al), ca = Math.cos(al), xp = xw - 22, linie = (p, o) => g.poly(p.map((q) => auf(q)), o), kreis = (m, fn) => Array.from({ length: m }, (_, k) => fn((2 * Math.PI * k) / m));
    const ab = (r, w) => auf([xp + r * Math.sin(w), r * Math.cos(w), 0]);
    // Winkel nur zeigen, wenn man nicht auf die Kante seiner Ebene schaut
    if (Math.abs(s.a) > 2 && Math.abs(Math.cos(s.gier * RAD) * Math.cos(s.neig * RAD)) > 0.3) { linie([[xp, 0, 0], [xp, 158, 0]], { c: C.muted, w: 1.2, dash: [6, 4] }); linie([[xp, 0, 0], [xp + 158 * sa, 158 * ca, 0]], { c: C.muted, w: 1.2, dash: [6, 4] }); const b = []; for (let k = 0; k <= 12; k++) b.push([xp + 150 * Math.sin((al * k) / 12), 150 * Math.cos((al * k) / 12), 0]); linie(b, { c: C.ink, w: 1.8 }); const am = [167, 128, 105, 85].map((r) => ab(r, al / 2)); g.m('α', ...(am.find((q) => q[1] > (s.namen ? 36 : 14)) || am[3]).slice(0, 2), { al: 'c', size: 20, frei: true }); }
    if (s.n) { const b = kreis(40, (w) => auf([508, 32 * Math.cos(w - 0.7), -32 * Math.sin(w - 0.7)])).slice(0, 31), e = b[30], v = b[28]; g.poly(b.slice(0, -1), { c: C.ink, w: 2.4 }); if (Math.hypot(e[0] - v[0], e[1] - v[1]) > 1) g.head(e[0], e[1], Math.atan2(e[1] - v[1], e[0] - v[0]), 11); }
    if (!s.namen) return;
    const I = EA.PUMPE_ID, ks = Array.from({ length: s.z }, (_, k) => { const a = w0 + (2 * Math.PI * k) / s.z, y = R * Math.cos(a), z = -R * Math.sin(a); return [xw + y * ta, y, z]; }), kipp = (x, y, z) => [xp + x * ca + y * sa, y * ca - x * sa, z], um = (x, r, m) => kreis(m, (w) => [x, r * Math.cos(w), -r * Math.sin(w)]);
    const ORTE = {
      Schrägscheibe: [I.scheibe, [...kreis(12, (w) => kipp(1, 138 * Math.cos(w), 138 * Math.sin(w))), ...[-12, 14].flatMap((x) => kreis(12, (w) => kipp(x, 122 * Math.cos(w), 122 * Math.sin(w))))]],
      'Zylinderblock (rotiert)': [s.art === 'klar' ? 0 : I.block, [...um(330, 126, 16), ...um(270, 126, 16)]], Steuerscheibe: [I.steuer, [...um(429, 126, 16), ...um(436, 118, 16), ...um(422, 118, 16)]],
      Gleitschuh: [I.schuh, ks.flatMap(([x, y, z]) => kreis(8, (w) => [x - 2, y + 14 * Math.cos(w), z + 14 * Math.sin(w)]))], Kolben: [I.kolben, ks.flatMap(([x, y, z]) => [55, 85].flatMap((d) => kreis(6, (w) => [x + d, y + 0.8 * rk * Math.cos(w), z + 0.8 * rk * Math.sin(w)])))],
      Triebwelle: [I.welle, [...um(452, 11, 8), ...um(485, 11, 8), ...um(40, 11, 8), ...um(500, 6, 4), ...um(5, 6, 4)]],
    };
    s.anker = s.anker || {};
    const reihe = (y, oben, namen) => {
      const p = []; namen.forEach((t) => { const [id, q] = ORTE[t], ok = (o) => o && (id ? teil(o) === id : auf(o)[2] > 0); let i = s.anker[t]; if (teil && !ok(q[i])) { i = -1; let b = 1e9; q.forEach((o, k) => { if (!ok(o)) return; const a = auf(o), e = oben ? a[1] : -a[1]; if (e < b) { b = e; i = k; } }); s.anker[t] = i; } if (i >= 0) p.push({ t, p: auf(q[i]), b: t.length * 3.9 + 8 }); });
      p.sort((u, v) => u.p[0] - v.p[0]); p.forEach((u, i) => { u.x = clamp(u.p[0], u.b + 4, 690 - u.b); if (i) u.x = Math.max(u.x, p[i - 1].x + p[i - 1].b + u.b); }); for (let i = p.length - 1, r = 690; i >= 0; i--) { p[i].x = Math.min(p[i].x, r - p[i].b); r = p[i].x - p[i].b; }
      p.forEach((u) => { g.line(u.x, y + (oben ? 10 : -10), u.p[0], u.p[1], { c: C.ink2, w: 1.1 }); g.circ(u.p[0], u.p[1], 2.8, { fill: C.ink, c: C.bg, w: 1 }); g.text(u.t, u.x, y, { al: 'c', size: 14, frei: true }); });
    };
    reihe(14, true, ['Schrägscheibe', 'Zylinderblock (rotiert)', 'Steuerscheibe']); reihe(402, false, ['Gleitschuh', 'Kolben', 'Triebwelle']);
  };
  EA.add({
    id: 'axialkolbeneinheit', kap: 3, kurz: 'Axialkolbeneinheit', titel: 'Axialkolbeneinheit in Schrägscheibenbauart', uebung: '4.1', thumb: { werte: { al: 22 }, t: 0.6 },
    ctl: [
      { h: 'Ansicht', it: [{ ty: 'seg', k: 'ans', v: '3d', o: [['3d', '3D-Modell'], ['schnitt', 'Schnittbild']] }, { ty: 'hint', t: 'Mit gedrückter Maustaste oder dem Finger im Bild drehen.', vis: d3 },
        { ty: 'btns', vis: d3, o: [['Schräg', -32, 20], ['Seite', 0, 0], ['Schrägscheibe', 90, 0], ['Steuerscheibe', -90, 0], ['Oben', 0, 90], ['Rückseite', 150, 20]].map(([l, a, b]) => [l, (s) => { s.gier = a; s.neig = b; }]) },
        { ty: 'seg', k: 'art', v: 'schnitt', l: 'Zylinderblock', vis: d3, o: [['schnitt', 'aufgeschnitten'], ['klar', 'durchsichtig'], ['voll', 'geschlossen']] },
        { ty: 'range', k: 'gier', v: -32, l: 'Drehen', min: -180, max: 180, st: 1, u: '°', vis: d3 }, { ty: 'range', k: 'neig', v: 20, l: 'Neigen', min: -90, max: 90, st: 1, u: '°', vis: d3 }, { ty: 'range', k: 'zoom', v: 100, l: 'Größe', min: 60, max: 250, st: 5, u: '%', vis: d3 }, { ty: 'chk', k: 'namen', v: true, l: 'Beschriftung', vis: d3 }] },
      { h: 'Verstellung', it: [{ ty: 'range', k: 'al', v: 25, l: 'Schwenkwinkel $α$', min: -25, max: 25, st: 1, u: '°' }, { ty: 'btns', o: [['Maximum 25°', (s) => (s.al = 25)], ['Nullförderung', (s) => (s.al = 0)], ['Durchschwenken', (s) => (s.al = -s.al || -25)]] }, { ty: 'range', k: 'n', v: 1800, l: 'Antriebsdrehzahl $n$', min: 0, max: 3000, st: 100, u: 'min⁻¹' }, { ty: 'range', k: 'p', v: 300, l: 'Druckdifferenz $Δp$', min: 0, max: 350, st: 10, u: 'bar' }] },
      { h: 'Geometrie', it: [{ ty: 'range', k: 'z', v: 7, l: 'Kolbenzahl $z$', min: 3, max: 11, st: 1 }, { ty: 'range', k: 'd', v: 12.2, l: 'Kolbendurchmesser $d$', min: 8, max: 20, st: 0.1, d: 1, u: 'mm' }, { ty: 'range', k: 'D', v: 36.6, l: 'Teilkreisdurchmesser $D_Z$', min: 30, max: 60, st: 0.2, d: 1, u: 'mm' }, { ty: 'hint', t: 'Startwerte aus Übung 4.1. Die Abmessungen gehen in die Kennwerte ein, die Zeichnung ist schematisch. Drehung in Zeitlupe.' }] },
    ],
    init(s) { s.th = 10; s.a = s.al; },
    over: (s, x, y) => d3(s) && x < 690 && y < 415,
    hit(s, x, y, t) { if (t === 'down') s.zug = d3(s) && x < 690 && y < 415 ? [x, y, s.gier, s.neig] : null; else if (t === 'up') s.zug = null; else if (s.zug) { const [a, b, c, d] = s.zug; s.gier = mod(Math.round(c + (x - a) * 0.5) + 180, 360) - 180; s.neig = clamp(Math.round(d + (y - b) * 0.5), -90, 90); } },
    step(s, dt) { s.a += clamp(s.al - s.a, -40 * dt, 40 * dt); s.th += (s.n / 1800) * 70 * dt; },
    draw(g, s) {
      const C = g.c, cy = 215, xw = 130, R = 92, ta = Math.tan(s.a * RAD), z = s.z, rk = Math.min(17, (R * Math.PI) / z * 0.62), hell = (c, a) => c + a;
      const ks = []; for (let k = 0; k < z; k++) { const a = s.th + (k * 360) / z, y = R * Math.cos(a * RAD), t = Math.sin(a * RAD), saug = t * sgn(ta) > 0; ks.push({ a, y, t, f: Math.abs(ta) < 0.01 || Math.abs(t) < 0.05 ? null : saug }); }
      const raum = s.ans === '3d' && EA.pumpe3d(g, { x: 0, y: 8, w: 690, h: 400, teile: s.namen, gier: s.gier, neig: s.neig, zoom: s.zoom / 100, s, R, xw, rk, art: s.art });
      if (raum) raumText(g, s, raum, R, xw, rk); else {
        if (s.ans === '3d') g.text('Dieser Browser kann die 3D-Ansicht nicht anzeigen (WebGL fehlt).', 20, 14, { size: 13, c: C.red });
      g.rect(20, cy - 13, 470, 26, { fill: C.fill2, w: 1.6 }); g.line(5, cy, 510, cy, { c: C.muted, w: 1, dash: [10, 4, 2, 4] });
      // Schrägscheibe
      g.at(xw - 22, cy, s.a, () => { g.rect(-12, -138, 26, 276, { fill: C.V, w: 1.8, r: 4 }); }); g.line(xw - 22, cy - 150, xw - 22, cy + 150, { c: C.muted, w: 1, dash: [6, 4] }); if (Math.abs(s.a) > 2) { g.carr(xw - 22, cy, 150, 0, s.a, { w: 1.6, s: 10 }); g.m('α', ...g.pol(xw - 22, cy, 166, s.a / 2), { al: 'c', size: 21 }); }
      // Zylinderblock
      g.rect(232, cy - 126, 190, 252, { fill: C.fill, w: 1.8, r: 4 }); g.rect(422, cy - 126, 14, 252, { fill: C.fill2, w: 1.8 });
      ks.slice().sort((a, b) => b.t - a.t).forEach((k) => { const y = cy - k.y, xs = xw + k.y * ta, fr = k.t < 0; g.alpha(fr ? 1 : 0.4, () => { const xk = xs + 148; g.rect(236, y - rk, 186, 2 * rk, { fill: C.bg, w: 1.4 }); g.rect(xk, y - rk, 422 - xk, 2 * rk, { fill: k.f === null ? C.fill2 : k.f ? C.tank : C.press, c: C.ink, w: 1 }); g.rect(xs + 12, y - rk + 1, xk - xs - 12, 2 * rk - 2, { fill: C.fill2, w: 1.4, r: 2 }); g.at(xs, y, s.a, () => g.rect(-7, -15, 9, 30, { fill: C.ink2, w: 1, r: 2 })); g.circ(xs + 9, y, 9, { fill: C.fill2, w: 1.4 }); }); });
      g.rect(20, cy - 13, xw - 45, 26, { fill: C.fill2, w: 1.6 }); g.text('Schrägscheibe', xw - 15, cy + 172, { al: 'c', size: 14 }); g.text('Zylinderblock (rotiert)', 325, cy - 143, { al: 'c', size: 14 }); g.text('Steuerscheibe', 429, cy + 143, { al: 'c', size: 14 }); g.text('Gleitschuh', 190, cy + 143, { al: 'c', size: 14 });
      if (s.n) g.carr(490, cy, 24, -140, 140, { w: 2.4, s: 11 });
      }
      // Steuerscheibe in Achsrichtung
      const cx = 745; g.x.save(); if (raum) { g.x.translate(822 - 0.8 * cx, 190 - 0.8 * cy); g.x.scale(0.8, 0.8); } g.circ(cx, cy, 128, { fill: C.fill, w: 1.8 }); [[12, 168, 1], [192, 348, -1]].forEach(([a, b, q]) => { const f = Math.abs(ta) < 0.01 ? C.fill2 : q * sgn(ta) > 0 ? C.tank : C.press; g.sector(cx, cy, R - 11, R + 11, a, b, { fill: f, c: C.ink, w: 1.2 }); }); g.circ(cx, cy, R, { c: C.muted, w: 1, dash: [7, 4, 2, 4] });
      ks.forEach((k, i) => { const p = g.pol(cx, cy, R, k.a); g.circ(...p, rk, { fill: C.bg, c: C.ink, w: 2.4 }); g.circ(...p, rk - 5, { fill: k.f === null ? C.fill2 : k.f ? C.tank : C.press }); if (!i) g.circ(...p, 3.5, { fill: '#fff' }); }); g.circ(cx, cy, 20, { fill: C.fill2, w: 1.6 }); if (s.n) g.carr(cx, cy, 44, -40, 60, { w: 2.6, s: 13 });
      g.text('Steuerscheibe mit Nieren', cx, cy - 143, { al: 'c', size: 14 }); const lr = Math.abs(ta) < 0.01 ? ['', ''] : ta > 0 ? ['Druckseite', 'Saugseite'] : ['Saugseite', 'Druckseite']; const co = (t) => (t[0] === 'D' ? C.press : C.tank); if (raum) [-1, 1].forEach((q, i) => g.text(lr[i], cx + q * 68, cy + 150, { al: 'c', size: 18, b: 1, c: co(lr[i]) })); else { g.text(lr[0], cx - 138, cy, { al: 'r', size: 15, b: 1, c: co(lr[0]) }); g.text(lr[1], cx + 138, cy, { size: 15, b: 1, c: co(lr[1]) }); } if (!lr[0]) g.text('Nullförderung: kein Hub', cx, cy + 148, { al: 'c', size: 15, b: 1, c: C.red }); g.x.restore();
      const a = mod(s.th, 360), mean = z / Math.PI; g.plot({ x: 70, y: 432, w: 860, h: 66, fs: 13, xr: [0, 360], yr: [0, 1.2], yt: [0, 1], xt: [0, 60, 120, 180, 240, 300, 360], xl: 'Drehwinkel / °', yl: 'Förderstrom Q / Q_{th}', yo: 10, series: [...Array.from({ length: z }, (_, k) => ({ f: (x) => (Math.max(0, Math.sin((x + (k * 360) / z) * RAD)) * Math.abs(s.a) / 25) / mean, c: C.muted, w: 1 })), { f: (x) => ((summe(z, x) / mean) * Math.abs(s.a)) / 25, n: 500, c: C.press, w: 2.6, l: 'Summe' }], v: [[a, C.ink, 1.4]] });
    },
    info(s) { const a = ax(s); return [['Verdrängungsvolumen $V_g$', n(a.Vg, 2), 'cm³'], ['Kolbenhub $h$', n(Math.abs(a.h), 1), 'mm'], ['Förderstrom $Q$', n(a.Q, 1), 'l/min'], ['Antriebsmoment $M$', n(a.M, 1), 'Nm'], ['Hydraulische Leistung', n(a.P, 1), 'kW'], ['Antriebsleistung', n(a.Pan, 1), 'kW'], ['Ungleichförmigkeitsgrad $δ$', n(delta(s.z), 1), '%']]; },
    plots: [{ h: 'Förderstrom', cfg: (s, C) => { const f = (al) => ax(Object.assign({}, s, { al })).Q, m = Math.max(5, Math.abs(f(25)) * 1.1); return { xr: [-25, 25], yr: [-m, m], xl: 'α / °', yl: 'Q / (l/min)', yo: 20, series: [{ f, c: C.press }], pts: [[s.al, f(s.al), C.ink]] }; } }, { h: 'Ungleichförmigkeit', cfg: (s, C) => ({ xr: [2.5, 11.5], yr: [0, 35], xt: [3, 4, 5, 6, 7, 8, 9, 10, 11], xl: 'Kolbenzahl z', yl: 'δ / %', series: [{ pts: [3, 4, 5, 6, 7, 8, 9, 10, 11].map((z) => [z, delta(z)]), c: C.line2, w: 1.5, dash: [4, 4] }], pts: [3, 4, 5, 6, 7, 8, 9, 10, 11].map((z) => [z, delta(z), z === s.z ? C.red : z % 2 ? C.green : C.V, z === s.z ? 7 : 5]) }) }],
    formeln: ['V_g = z \\frac{π}{4} d^2 · D_Z · tan(α)', 'Q = V_g · n · η_V', 'M = \\frac{V_g · Δp}{2π · η_{hm}}', 'P = \\frac{Q · Δp}{η_V · η_{hm}}', ['Mit $V_g$ als Volumen pro Umdrehung; $η_V$ = 0,95, $η_{hm}$ = 0,9.']],
    merke: ['Der Zylinderblock rotiert, die Schrägscheibe steht fest. Die Kolben stützen sich über Gleitschuhe ab.', 'Bei $α$ = 0° wird kein Fluid gefördert, beim Durchschwenken kehrt sich die Förderrichtung um.', 'Eine ungerade Kolbenzahl ergibt einen deutlich gleichmäßigeren Förderstrom.'],
  });

  /* ---------------- Load-Sensing: lastabhängig und lastkompensiert ---------------- */
  const DLS = 20, DID = 15, VDB = 250;
  const sys = (s, komp) => { // Druck in bar, Strom in l/min; Ventil: 40 l/min bei 15 bar und voller Öffnung
    const pL = [s.p1, s.p2], a = [s.s1 / 100, s.s2 / 100], akt = pL.filter((_, i) => a[i] > 0), pm = akt.length ? Math.max(...akt) : 0, q = (p0, i) => { const d = p0 - pL[i]; return a[i] > 0 && d > 0 ? 40 * a[i] * Math.sqrt((komp ? Math.min(DID, d) : d) / DID) : 0; };
    let p0 = Math.min(pm + DLS, VDB), soll = q(p0, 0) + q(p0, 1), unter = false; if (soll > s.Qm) { unter = true; let lo = 0, hi = p0; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (q(m, 0) + q(m, 1) > s.Qm) hi = m; else lo = m; } p0 = lo; }
    const Q = [q(p0, 0), q(p0, 1)]; return { p0, pm, Q, S: Q[0] + Q[1], dp: [0, 1].map((i) => (a[i] ? Math.max(0, komp ? Math.min(DID, p0 - pL[i]) : p0 - pL[i]) : 0)), unter, Pz: (p0 * (Q[0] + Q[1])) / 600, Pn: (pL[0] * Q[0] + pL[1] * Q[1]) / 600 };
  };
  EA.add({
    id: 'load-sensing', kap: 3, kurz: 'Lastabhängig vs. lastkompensiert', titel: 'Load-Sensing: lastabhängige und lastkompensierte Schaltung mit zwei Verbrauchern', W: 1080, H: 610, thumb: { werte: {}, t: 1.6 },
    ctl: [
      { h: 'Verbraucher 1', it: [{ ty: 'range', k: 's1', v: 60, l: 'Ventilöffnung VWP 1', min: 0, max: 100, st: 5, u: '%' }, { ty: 'range', k: 'p1', v: 150, l: 'Lastdruck $p_{A1}$', min: 20, max: 200, st: 5, u: 'bar' }] },
      { h: 'Verbraucher 2', it: [{ ty: 'range', k: 's2', v: 60, l: 'Ventilöffnung VWP 2', min: 0, max: 100, st: 5, u: '%' }, { ty: 'range', k: 'p2', v: 60, l: 'Lastdruck $p_{A2}$', min: 20, max: 200, st: 5, u: 'bar' }] },
      { h: 'Pumpe', it: [{ ty: 'range', k: 'Qm', v: 120, l: 'Maximaler Förderstrom', min: 20, max: 160, st: 5, u: 'l/min' }, { ty: 'btns', o: [['Gleiche Lasten', (s) => Object.assign(s, { p1: 100, p2: 100, s1: 60, s2: 60, Qm: 120 })], ['Ungleiche Lasten', (s) => Object.assign(s, { p1: 150, p2: 60, s1: 60, s2: 60, Qm: 120 })], ['Nur Verbraucher 1', (s) => (s.s2 = 0)], ['Unterversorgung', (s) => Object.assign(s, { p1: 150, p2: 60, s1: 90, s2: 90, Qm: 45 })]] }, { ty: 'hint', t: 'Beide Schaltungen erhalten dieselben Eingaben. Nach Erreichen der Endlage beginnt der Hub von vorn.' }] },
    ],
    init(s) { s.x = [[0.1, 0.1], [0.1, 0.1]]; s.ph = [0, 0, 0, 0]; },
    step(s, dt) { [0, 1].forEach((k) => { const a = sys(s, k === 1); [0, 1].forEach((i) => { s.x[k][i] += a.Q[i] * dt * 0.006; if (s.x[k][i] > 1) s.x[k][i] = 0; s.ph[2 * k + i] += a.Q[i] * dt * 1.4; }); }); },
    draw(g, s) {
      const C = g.c;
      [0, 1].forEach((k) => {
        const a = sys(s, k === 1), X = k * 540, pL = [s.p1, s.p2]; if (k) g.line(540, 15, 540, 595, { c: C.line2, w: 1.4, dash: [8, 6] });
        g.text(k ? 'Lastkompensiert (LS + Individualdruckwaagen)' : 'Lastabhängig (LS ohne Druckwaagen)', X + 270, 24, { al: 'c', size: 18, b: 1, c: k ? C.green : C.V });
        const xs = [X + 185, X + 385], yB = 452, yV = 262;
        // Sammelleitung und Pumpe
        g.poly([[X + 250, 520], [X + 250, yB]], { c: C.press, w: 3 }); g.line(xs[0], yB, xs[1], yB, { c: C.press, w: 3 }); g.circ(X + 250, yB, 4.5, { fill: C.press });
        // LS-Leitung
        const yL = 408, pil = { c: C.pilot, w: 2, dash: [7, 5] };
        xs.forEach((x, i) => {
          const auf = [s.s1, s.s2][i] / 100, hub = s.x[k][i], q = a.Q[i];
          // Zylinder mit Last
          const yk = 180 - hub * 50; g.rect(x - 30, 96, 60, 100, { fill: C.bg }); g.rect(x - 30, yk + 10, 60, 186 - yk, { fill: C.press }); g.alpha(0.55, () => g.rect(x - 30, yk + 10, 60, 186 - yk, { fill: C.bg })); g.poly([[x - 30, 96], [x - 30, 196], [x + 30, 196], [x + 30, 96]], { w: 2.4 }); g.rect(x - 30, yk, 60, 10, { fill: C.ink }); g.rect(x - 5, yk - 44, 10, 44, { fill: C.fill2, w: 1.4 }); const hL = 14 + pL[i] * 0.09, wL = 40 + pL[i] * 0.25; g.rect(x - wL / 2, yk - 44 - hL, wL, hL, { fill: C.N, w: 1.4, r: 2 });
          g.line(x, 196, x, yV - 34, { c: C.press, w: 3 }); g.line(x, yV + 34, x, k ? 340 : yB, { c: C.press, w: 3 }); if (k) g.line(x, 388, x, yB, { c: C.press, w: 3 }); if (q > 0.1) g.flow([[x, yB], [x, 196]], s.ph[2 * k + i], { c: C.bg, r: 2.2, gap: 20 });
          // Proportionalventil als verstellbare Drossel
          g.rect(x - 34, yV - 34, 68, 68, { fill: C.bg, w: 2 }); g.line(x - 34, yV - 39, x + 34, yV - 39, { w: 1.6 }); g.line(x - 34, yV + 39, x + 34, yV + 39, { w: 1.6 }); const w = 13 * auf; if (auf > 0) g.rect(x - w, yV - 34, 2 * w, 68, { fill: C.press }); [-1, 1].forEach((d) => g.poly([[x + d * 34, yV - 20], [x + d * (w + 1), yV], [x + d * 34, yV + 20]], { fill: C.ink2 })); if (q > 0.1) g.flow([[x, yV + 34], [x, yV - 34]], s.ph[2 * k + i], { c: C.bg, r: 2.2, gap: 20 }); g.text('VWP ' + (i + 1), x + (i ? 44 : -44), yV - 20, { al: i ? undefined : 'r', size: 14 }); g.m(`Δp = ${n(a.dp[i], 0)} bar`, x + (i ? 44 : -44), yV + 6, { al: i ? undefined : 'r', size: 17, c: k ? C.green : a.dp[i] > DLS + 0.5 ? C.red : C.ink });
          g.m(`p_{A${i + 1}} = ${pL[i]} bar`, x + (i ? 38 : -38), 206, { al: i ? undefined : 'r', size: 16 });
          if (k) { // Individualdruckwaage
            const zu = clamp((a.p0 - pL[i] - DID) / 120, 0, 0.8), w2 = 13 * (1 - zu); g.rect(x - 30, 340, 60, 48, { fill: C.bg, w: 2 }); g.rect(x - w2, 340, 2 * w2, 48, { fill: a.Q[i] > 0.1 ? C.press : C.fill2 }); [-1, 1].forEach((d) => g.rect(d < 0 ? x - 30 : x + w2, 354, 30 - w2, 20, { fill: C.ink2 })); if (q > 0.1) g.flow([[x, 388], [x, 340]], s.ph[2 * k + i], { c: C.bg, r: 2.2, gap: 20 }); g.text('IDW ' + (i + 1), x + (i ? 66 : -66), 352, { al: i ? undefined : 'r', size: 14 }); g.m(`${n(Math.max(0, [s.s1, s.s2][i] ? a.p0 - pL[i] - DID : 0), 0)} bar`, x + (i ? 66 : -66), 374, { al: i ? undefined : 'r', size: 16, c: C.ink2 }); const sx = i ? 30 : -30; g.spring(x + sx, 364, x + sx * 1.9, 364, 3, 6, { w: 1.6 }); }
          const vq = clamp(q * 1.0, 0, 62); if (vq > 2) g.arrow(x + (i ? 48 : -48), 176, x + (i ? 48 : -48), 176 - vq, { c: C.green, w: 5 }); g.m(`Q_{${i + 1}} = ${n(q, 1)} l/min`, x, 50, { al: 'c', size: 18, c: C.green, bg: true });
          g.poly([[x, 226], [x + (i ? -52 : 52), 226], [x + (i ? -52 : 52), yL], [X + (i ? 316 : 274), yL]], pil); g.circ(x, 226, 3.5, { fill: C.pilot });
        });
        // Wechselventil
        const hi = (s.s1 ? s.p1 : -1) >= (s.s2 ? s.p2 : -1) ? 0 : 1; g.rect(X + 274, yL - 13, 42, 26, { fill: C.bg, w: 1.8 }); g.circ(X + (hi ? 284 : 306), yL, 7, { fill: C.pilot, w: 1.2 }); g.text('VWe', X + 295, yL - 24, { al: 'c', size: 13 }); g.poly([[X + 295, yL + 13], [X + 295, 482], [X + 130, 482], [X + 130, 506]], pil); g.m(`p_{LS} = ${n(a.pm, 0)} bar`, X + 306, 482, { size: 16, c: C.pilot });
        g.rect(X + 78, 506, 104, 52, { fill: C.fill, w: 1.6 }); g.text('Druck-Förder-', X + 130, 522, { al: 'c', size: 13 }); g.text('stromregler', X + 130, 541, { al: 'c', size: 13 }); g.line(X + 182, 541, X + 222, 541, { w: 1.8 }); H.pumpe(g, X + 250, 546, 27, true); g.line(X + 250, 573, X + 250, 588, { c: C.tank, w: 3 }); H.tank(g, X + 250, 592, 40);
        g.m(`p_{0} = ${n(a.p0, 0)} bar`, X + 306, 520, { size: 20, c: C.press }); g.m(`Q = ${n(a.S, 1)} l/min`, X + 306, 548, { size: 18 }); g.m(`P_{V} = ${n(a.Pz - a.Pn, 1)} kW`, X + 306, 576, { size: 18, c: C.ink2 }); if (a.unter) g.text('Pumpe am Maximum', X + 130, 576, { al: 'c', size: 13, b: 1, c: C.red });
      });
    },
    info(s) { const a = sys(s, false), b = sys(s, true), z = (x, d) => n(x, d); return [['$Q_1$ (LS / LS + IDW)', `${z(a.Q[0], 1)} / ${z(b.Q[0], 1)}`, 'l/min'], ['$Q_2$ (LS / LS + IDW)', `${z(a.Q[1], 1)} / ${z(b.Q[1], 1)}`, 'l/min'], ['Systemdruck $p_0$', `${z(a.p0, 0)} / ${z(b.p0, 0)}`, 'bar'], ['Zugeführte Leistung', `${z(a.Pz, 1)} / ${z(b.Pz, 1)}`, 'kW'], ['Nutzleistung', `${z(a.Pn, 1)} / ${z(b.Pn, 1)}`, 'kW']]; },
    plots: (() => {
      const kl = (komp) => (s, C) => { const f = (i) => (p2) => sys(Object.assign({}, s, { p2 }), komp).Q[i]; return { xr: [20, 200], yr: [0, 130], xl: 'Lastdruck p_{A2} / bar', series: [{ f: f(0), c: C.N, l: 'Q_{1}' }, { f: f(1), c: C.V, l: 'Q_{2} / (l/min)' }], pts: [[s.p2, f(0)(s.p2), C.N], [s.p2, f(1)(s.p2), C.V]] }; };
      const lei = (komp) => (s, C) => { const a = sys(s, komp), q = a.Q[0], S = a.S, m = Math.max(60, S * 1.1); return { xr: [0, m], yr: [0, 230], xl: 'Q / (l/min)', yl: 'p / bar', series: [{ pts: [[0, a.p0], [S, a.p0]], fill: C.fill2, c: C.press, lc: C.fill2, l: 'P_{V}' }, { pts: [[0, s.p1], [q, s.p1]], fill: C.N, c: C.N, l: 'P_{1}' }, { pts: [[q, s.p2], [S, s.p2]], fill: C.V, c: C.V, l: 'P_{2}' }] }; };
      return [{ h: 'LS: Volumenströme', cfg: kl(false) }, { h: 'LS + IDW: Volumenströme', cfg: kl(true) }, { h: 'LS: Leistung', cfg: lei(false) }, { h: 'LS + IDW: Leistung', cfg: lei(true) }];
    })(),
    formeln: ['Q = α_D · A · \\sqrt{\\frac{2 Δp}{ρ}}', 'p_0 = max(p_{A1}, p_{A2}) + Δp_{LS}', '\\t{LS:}  Δp_i = p_0 − p_{Ai}', '\\t{LS + IDW:}  Δp_i = Δp_{IDW} = konst.', ['Beispielwerte: $Δp_{LS}$ = 20 bar, $Δp_{IDW}$ = 15 bar, 40 l/min bei 15 bar und voller Öffnung, Rückschlagventile gegen Absinken der Last.']],
    merke: ['LS ohne Druckwaagen: Der lastniedrigere Verbraucher bekommt mehr Öl als gewünscht, weil an seinem Ventil mehr Druck abfällt.', 'Mit Individualdruckwaagen hängt der Volumenstrom nur noch von der Ventilstellung ab: $Q = f(A)$.', 'Die Druckwaage drosselt die überschüssige Druckdifferenz an. Diese Verluste bleiben bestehen.', 'Bei Unterversorgung wird zuerst der lasthöchste Verbraucher langsamer, auch mit vorgeschalteten Druckwaagen.'],
  });
})();
