/* Kapitel 3: weitere Beispiele zum Hydraulikschaltplan – Hubtisch mit Lasthaltung, hydrostatischer Fahrantrieb
   Aufbau eines Plans: teil[k] = [Benennung, Funktion, x, y, halbe Breite, halbe Höhe], nr[k] = Ort der Nummer, text, init, step, draw, plots */
(function () {
  'use strict';
  const EA = window.EA, { clamp, n, sgn, RAD } = EA, H = EA.H, P = EA.PLAN;
  const zu = (a, b, r) => a + clamp(b - a, -r, r);
  const werk = (g, s) => { const C = g.c, f = s.farbe; return { R: f ? C.press : C.ink, B: f ? C.tank : C.ink, K: C.ink, L: (p, c, v = 0, o = {}) => { g.poly(p, Object.assign({ c, w: c === C.ink ? 2 : 3 }, o)); if (v) g.flow(v > 0 ? p : p.slice().reverse(), s.ph * Math.abs(v), { c: C.bg, r: 2, gap: 22 }); }, dot: (x, y) => g.circ(x, y, 4.5, { fill: C.ink }), steuer: (p, an) => g.poly(p, { c: f && an ? C.pilot : C.ink, w: 1.8, dash: [8, 5] }) }; };

  /* ---------- Hubtisch: offener Kreis, Last wird durch ein entsperrbares Rückschlagventil gehalten ---------- */
  const XH = 120, PMAX = 160, pL = (s) => (s.FL * 1000) / 31.2 / 10; // Kolben 63 mm: 31,2 cm² → bar
  const hz = (s) => (s.cmdH === 'heb' && s.x < XH ? 'heb' : s.cmdH === 'senk' && s.x > 0 ? 'senk' : 'halt');
  P.hub = {
    teil: [null, ['Tank', 'Versorgung mit Öl', 470, 580, 440, 16], ['Saugfilter', 'Filterung des Öls', 200, 528, 34, 34], ['Konstantpumpe', 'Erzeugung des Volumenstroms', 200, 452, 34, 34], ['Motor', 'Antrieb der Pumpe', 295, 452, 34, 34], ['Druckbegrenzungsventil', 'Begrenzung des Systemdrucks', 90, 440, 44, 34], ['Rückschlagventil', 'schützt die Pumpe vor Rückfluss', 200, 345, 28, 36], ['Manometer', 'Anzeige des Systemdrucks', 320, 205, 28, 30], ['4/3-Wegeventil, elektrisch betätigt', 'steuert Heben, Halten, Senken', 620, 440, 132, 42], ['Entsperrbares Rückschlagventil', 'hält die Last ohne Leckverlust', 610, 325, 34, 34], ['Drosselrückschlagventil', 'begrenzt die Senkgeschwindigkeit', 640, 235, 66, 44], ['Zylinder', 'Hubbewegung', 895, 350, 48, 128], ['Rücklauffilter', 'Filterung des Rücklauföls', 760, 545, 34, 32]],
    nr: [null, [30, 598], [165, 528], [160, 430], [335, 430], [132, 478], [165, 345], [285, 205], [560, 492], [570, 325], [730, 235], [955, 350], [800, 545]],
    text: (s) => ({ heb: ['Heben', '8 verbindet P mit A. Das Öl öffnet 9 und fließt ungedrosselt über das Rückschlagventil in 10 unter den Kolben.'], senk: ['Senken', '8 verbindet P mit B. Der Druck in der Steuerleitung entsperrt 9. Die Drossel in 10 bestimmt, wie schnell die Last sinkt.'], halt: ['Halten', 'A und B sind in 8 zum Tank entlastet, dadurch schließt 9 sicher. Die Last steht. Pumpe 3 fördert über 5 in den Tank.'] })[hz(s)],
    init(s) { s.x = 0; s.v = s.cmdH === 'heb' ? 60 : s.cmdH === 'senk' ? -60 : 0; s.p = 20; s.wt = 0; if (s.cmdH === 'senk') s.x = XH; },
    step(s, dt) {
      const z = hz(s); s.x = clamp(s.x + { heb: 26, senk: -9 * Math.sqrt(1 + pL(s) / 12), halt: 0 }[z] * dt, 0, XH);
      if (s.auto && z === 'halt') { s.wt += dt; if (s.wt > 1.8) { s.wt = 0; s.cmdH = s.cmdH !== 'halt' ? 'halt' : s.x > 1 ? 'senk' : 'heb'; s.touch && s.touch(); } } else s.wt = 0;
      s.v = zu(s.v, { heb: 60, senk: -60, halt: 0 }[s.cmdH], 400 * dt); s.p += ({ heb: pL(s) + 8, senk: 40, halt: PMAX }[z] - s.p) * Math.min(1, dt * 7);
      EA.rec(s, { x: (s.x / XH) * 500, p: s.p, pz: pL(s) }, 14);
    },
    draw(g, s) {
      const C = g.c, z = hz(s), { R, B, K, L, dot, steuer } = werk(g, s), heb = z === 'heb', senk = z === 'senk', halt = z === 'halt', T = 585, v = 1.6;
      g.poly([[40, T - 16], [40, T], [900, T], [900, T - 16]], { w: 3 });
      L([[200, T], [200, 475]], B, v); L([[200, 429], [200, 363]], R, halt ? 0 : v); L([[200, 400], [90, 400], [90, 420]], R, halt ? v : 0); L([[90, 460], [90, T]], halt ? B : K, halt ? v : 0);
      L([[200, 320], [200, 250], [420, 250], [420, 525], [610, 525], [610, 470]], R, halt ? 0 : v); L([[320, 250], [320, 224]], R);
      L([[630, 470], [630, 500], [760, 500], [760, 585]], B, halt ? 0 : v); steuer([[90, 400], [50, 400], [50, 440], [70, 440]], halt);
      L([[610, 410], [610, 340]], heb ? R : B, heb ? v : senk ? -1.1 : 0); L([[610, 305], [610, 272]], heb ? R : senk ? B : R, heb ? v : senk ? -1.1 : 0); L([[610, 272], [610, 198]], senk ? B : R, senk ? -1.1 : 0); L([[610, 272], [670, 272], [670, 198], [610, 198]], heb ? R : K, heb ? v : 0); L([[610, 198], [610, 170], [812, 170], [812, 455], [860, 455]], R, heb ? v : senk ? -1.1 : 0);
      L([[630, 410], [630, 385], [838, 385], [838, 245], [860, 245]], senk ? R : B, heb ? -1.1 : senk ? v * 0.6 : 0); steuer([[700, 385], [700, 325], [628, 325]], senk);
      [[200, 400], [200, T], [90, 400], [90, T], [320, 250], [610, 272], [610, 198], [700, 385], [760, T]].forEach((p) => dot(...p));
      H.filter(g, 200, 528); H.filter(g, 760, 545); H.pumpe(g, 200, 452, 23); g.circ(295, 452, 23, { fill: C.bg, w: 2 }); g.text('M', 295, 452, { al: 'c', size: 18 }); g.line(223, 448, 272, 448); g.line(223, 456, 272, 456); g.rect(243, 441, 8, 22, { fill: C.bg, w: 1.6 });
      g.rect(70, 420, 40, 40, { fill: C.bg, w: 2 }); g.arrow(halt ? 90 : 82, 424, halt ? 90 : 82, 456, { w: 2, s: 11, c: halt ? R : K }); H.federPfeil(g, 110, 440, 134, 440);
      H.rueck(g, 200, 345, 0, !halt); g.circ(320, 205, 19, { fill: C.bg, w: 2 }); g.at(320, 205, -120 + (240 * s.p) / 200, () => g.arrow(0, 9, 0, -15, { w: 2, s: 9, c: C.red }));
      // Wegeventil
      g.at(s.v, 0, 0, () => { g.rect(530, 410, 180, 60, { fill: C.bg, w: 2 }); g.line(590, 410, 590, 470, { w: 2 }); g.line(650, 410, 650, 470, { w: 2 }); g.arrow(550, 468, 550, 412, { w: 2, s: 11 }); g.arrow(570, 412, 570, 468, { w: 2, s: 11 }); H.sperr(g, 610, 470, -1); g.poly([[610, 410], [610, 436], [630, 436]], { w: 2 }); g.line(630, 410, 630, 470, { w: 2 }); g.circ(630, 436, 3.5, { fill: K }); g.arrow(670, 468, 690, 412, { w: 2, s: 11 }); g.arrow(670, 412, 690, 468, { w: 2, s: 11 }); g.spring(506, 424, 530, 424, 4, 7); g.spring(710, 424, 734, 424, 4, 7); H.magnet(g, 500, 448, 30, 18, s.cmdH === 'heb'); H.magnet(g, 710, 448, 30, 18, s.cmdH === 'senk'); });
      [['A', 602, 400, 'r'], ['B', 638, 400], ['P', 602, 484, 'r'], ['T', 638, 484]].forEach(([t, x, y, al]) => g.text(t, x, y, { al, size: 13, c: C.ink2 }));
      // Entsperrbares Rückschlagventil, Drosselrückschlagventil
      g.rect(585, 296, 46, 56, { c: C.muted, w: 1.2, dash: [4, 4] }); H.rueck(g, 610, 325, 0, !halt); H.rueck(g, 670, 238, 0, heb); [[-1, 604], [1, 616]].forEach(([d, x]) => { g.x.beginPath(); g.x.arc(x + d * 11, 235, 14, d < 0 ? -0.95 : Math.PI - 0.95, d < 0 ? 0.95 : Math.PI + 0.95); g.st({ w: 2 }); g.x.stroke(); }); g.arrow(592, 252, 632, 214, { w: 1.7, s: 12 }); g.rect(580, 198, 118, 74, { c: C.muted, w: 1.2, dash: [4, 4] });
      // Zylinder mit Last
      const y = 440 - s.x; g.rect(860, 230, 70, 240, { fill: C.bg }); if (s.farbe) { g.rect(860, y + 22, 70, 470 - y - 22, { fill: '#e8555533' }); g.rect(860, 230, 70, y - 230, { fill: senk ? '#e8555533' : '#2a78d633' }); } g.rect(860, 230, 70, 240, { w: 2.8 }); g.rect(884, y - 235, 22, 235, { fill: C.bg, w: 2 }); g.hatch(860, y, 70, 22, { d: 7, b: K, w: 2, c: K });
      const ly = y - 235; g.rect(825, ly - 12, 140, 12, { fill: C.fill2, w: 2 }); g.rect(850, ly - 52, 90, 40, { fill: C.fill, w: 2, r: 3 }); g.m(`${n(s.FL, 0)} kN`, 895, ly - 32, { al: 'c', size: 17 }); if (!halt) g.arrow(1000, heb ? ly + 14 : ly - 44, 1000, heb ? ly - 44 : ly + 14, { c: C.green, w: 4 });
      if (s.sel !== 11) g.text(`${n(pL(s), 0)} bar`, 940, 455, { size: 15, c: s.farbe ? C.press : K, b: 1 });
    },
    druck: (s) => `Systemdruck ${n(s.p, 0)} bar`,
    plots: [(s, C) => EA.tp(s, 14, [0, 540], [['x', C.green, 'x / mm']]), (s, C) => EA.tp(s, 14, [0, 180], [['p', C.press, 'Pumpe / bar'], ['pz', C.V, 'Zylinder']])],
  };

  /* ---------- Hydrostatischer Fahrantrieb: geschlossener Kreis, Nummern und Benennungen wie in der Vorlesung ---------- */
  const PN = 25, PH = 470;
  const fahr = (s) => {
    const a = s.a / 100, be = s.be / 100, L = s.last / 100, faehrt = Math.abs(a) > 0.02, roh = PN + (300 * Math.abs(L)) / be, hd = faehrt ? Math.min(PH, roh) : PN, stau = faehrt && roh > PH && L > 0, oben = (a > 0) === (L >= 0);
    const Q = 200 * a * 0.95; return { a, L, faehrt, stau, hd, oben: faehrt && hd > PN + 4 ? (oben ? 1 : -1) : 0, Q, nM: stau ? 0 : (Q * 1000 * 0.95) / (100 * be) };
  };
  const fz = (s) => { const f = fahr(s); return !f.faehrt ? 'neutral' : f.stau ? 'stau' : f.L < 0 ? 'schub' : f.a > 0 ? 'vor' : 'rueck'; };
  P.fahr = {
    teil: [null, ['Verstellpumpe', 'fördert in beide Richtungen, bestimmt Fahrtrichtung und Geschwindigkeit', 200, 365, 42, 42], ['Verstellmotor', 'treibt das Rad an', 960, 365, 42, 42], ['Speisepumpe', 'ersetzt Leckage und ausgespültes Öl', 300, 365, 30, 30], ['Druckbegrenzungsventil', 'begrenzt den Speisedruck (25–35 bar)', 300, 250, 48, 32], ['DBV Spülkreis', 'hält den Druck im Spülkreis (18–25 bar)', 835, 365, 34, 44], ['DBVs für beide Seiten', 'schützen vor Überdruck (470 bar)', 555, 365, 76, 44], ['Spülventil', 'führt warmes Öl aus der Niederdruckseite ab', 720, 365, 40, 104], ['Einspeiseventile', 'lassen Speiseöl in die Niederdruckseite', 400, 338, 30, 122]],
    nr: [null, [152, 325], [918, 330], [336, 392], [250, 222], [835, 322], [548, 318], [765, 300], [432, 338]],
    text: (s) => ({ neutral: ['Neutralstellung', 'Pumpe 1 ist auf null geschwenkt, das Rad steht. 3 hält über 8 beide Seiten auf Speisedruck, das übrige Öl fließt über 4 ab.'], vor: ['Vorwärtsfahrt', 'Pumpe 1 fördert in die obere Leitung und treibt Motor 2 an. 3 speist über 8 unten nach, 7 spült einen Teil über 5 aus.'], rueck: ['Rückwärtsfahrt', 'Pumpe 1 ist über null geschwenkt und fördert in die untere Leitung. Motor 2 dreht andersherum, Hoch- und Niederdruckseite sind vertauscht.'], schub: ['Schubbetrieb (Bremsen)', 'Das Fahrzeug treibt Motor 2 an, er arbeitet als Pumpe. Die Hochdruckseite wechselt, das Fahrzeug bremst über 1 gegen den Dieselmotor.'], stau: ['Überlast', 'Der Druck erreicht 470 bar: 6 öffnet und leitet das Öl zur Niederdruckseite. Das Rad bleibt stehen.'] })[fz(s)],
    init(s) { s.a = s.cmdF * s.al; s.vs = 0; s.rad = 0; s.hd = PN; s.wt = 0; s.fo = 0; },
    step(s, dt) {
      if (s.auto) { s.wt += dt; if (s.wt > (s.cmdF ? 5 : 1.8)) { s.wt = 0; s.fo++; s.cmdF = [1, 0, -1, 0][s.fo % 4]; s.touch && s.touch(); } }
      s.a = zu(s.a, s.cmdF * s.al, 110 * dt); const f = fahr(s); s.vs = zu(s.vs, f.oben * 50, 260 * dt); s.hd += (f.hd - s.hd) * Math.min(1, dt * 8); s.rad += f.nM * dt * 0.05; s.fq = (s.fq || 0) + f.Q * dt * 0.9;
      const o = f.oben || 1; EA.rec(s, { n: f.nM, po: o > 0 ? s.hd : PN, pu: o < 0 ? s.hd : PN }, 14);
    },
    draw(g, s) {
      const C = g.c, f = fahr(s), { R, B, K, L, dot, steuer } = werk(g, s), yo = 185, yu = 545, cO = f.oben > 0 ? R : B, cU = f.oben < 0 ? R : B, hub = (p, c) => { g.poly(p, { c, w: c === K ? 2 : 3.4 }); if (f.faehrt) g.flow(p, s.fq, { c: C.bg, r: 2.2, gap: 26 }); };
      const xE = f.stau ? (f.a > 0 ? 510 : 600) : 960;
      hub([[200, 335], [200, yo], [xE, yo]], cO); hub([[xE, yu], [200, yu], [200, 395]], cU); if (f.stau) { g.poly([[xE, yo], [960, yo], [960, 335]], { c: cO, w: 3.4 }); g.poly([[960, 395], [960, yu], [xE, yu]], { c: cU, w: 3.4 }); } else hub([[960, yo], [960, 335]], cO), hub([[960, 395], [960, yu]], cU);
      // Speisekreis
      const sO = f.oben <= 0, sU = f.oben >= 0; L([[300, 432], [300, 385]], B, 0.9); H.tank(g, 300, 440); L([[300, 345], [300, 270]], B, 0.6); L([[300, 300], [400, 300]], B, f.faehrt ? 0.8 : 0.2); L([[400, 300], [400, yo]], sO ? B : K, sO && f.faehrt ? 0.8 : 0); L([[400, 300], [400, yu]], sU ? B : K, sU && f.faehrt ? 0.8 : 0); L([[300, 230], [300, 212], [372, 212], [372, 226]], B, 0.4); H.tank(g, 372, 234); steuer([[300, 288], [262, 288], [262, 250], [280, 250]], false);
      // Hochdruckabsicherung
      const o1 = f.stau && f.oben > 0, o2 = f.stau && f.oben < 0; L([[510, yo], [510, 345]], cO, o1 ? 2 : 0); L([[510, 385], [510, yu]], cU, o1 ? 2 : 0); L([[600, yu], [600, 385]], cU, o2 ? 2 : 0); L([[600, 345], [600, yo]], cO, o2 ? 2 : 0); steuer([[510, 320], [474, 320], [474, 365], [490, 365]], o1); steuer([[600, 410], [564, 410], [564, 365], [580, 365]], o2);
      [[510, 1, o1], [600, -1, o2]].forEach(([x, d, an]) => { g.rect(x - 20, 345, 40, 40, { fill: C.bg, w: 2 }); const q = an ? x : x + 8; g.arrow(q, 365 - d * 16, q, 365 + d * 16, { w: 2, s: 11, c: an ? R : K }); H.federPfeil(g, x + 20, 365, x + 42, 365); });
      // Spülkreis
      const sp = f.oben !== 0; L([[665, yo], [665, 350], [695, 350]], cO, f.oben < 0 ? 0.5 : 0); L([[665, yu], [665, 380], [695, 380]], cU, f.oben > 0 ? 0.5 : 0); steuer([[720, yo], [720, 226]], f.oben > 0); steuer([[720, yu], [720, 504]], f.oben < 0); L([[745, 365], [815, 365]], sp ? B : K, sp ? 0.5 : 0); L([[855, 365], [890, 365], [890, 392]], sp ? B : K, sp ? 0.5 : 0); H.tank(g, 890, 400);
      g.at(0, s.vs, 0, () => { g.rect(695, 290, 50, 150, { fill: C.bg, w: 2 }); g.line(695, 340, 745, 340, { w: 2 }); g.line(695, 390, 745, 390, { w: 2 }); const st = (x, y, d) => { g.line(x, y, x + d * 11, y, { w: 1.8 }); g.line(x + d * 11, y - 6, x + d * 11, y + 6, { w: 1.8 }); }; st(695, 350, 1); st(695, 380, 1); st(745, 365, -1); g.arrow(697, 330, 743, 315, { w: 2, s: 11 }); st(695, 300, 1); g.arrow(697, 400, 743, 415, { w: 2, s: 11 }); st(695, 430, 1); });
      g.spring(720, 226, 720, 290 + s.vs, 4, 8); g.spring(720, 504, 720, 440 + s.vs, 4, 8);
      g.rect(815, 345, 40, 40, { fill: C.bg, w: 2 }); g.arrow(819, sp ? 365 : 373, 851, sp ? 365 : 373, { w: 2, s: 11, c: sp ? B : K }); H.federPfeil(g, 835, 385, 835, 408); steuer([[790, 365], [790, 334], [835, 334], [835, 345]], false);
      g.rect(280, 230, 40, 40, { fill: C.bg, w: 2 }); g.arrow(300, 266, 300, 234, { w: 2, s: 11, c: B }); H.federPfeil(g, 320, 250, 343, 250);
      H.rueck(g, 400, 245, 0, sO && f.faehrt); H.rueck(g, 400, 430, 180, sU && f.faehrt);
      [[400, yo], [400, yu], [400, 300], [300, 300], [510, yo], [510, yu], [600, yo], [600, yu], [665, yo], [665, yu], [720, yo], [720, yu], [510, 320], [600, 410], [300, 288], [790, 365]].forEach((p) => dot(...p));
      // Antrieb, Pumpen, Motor, Rad
      [[122, 170], [230, 280], [990, 1012]].forEach(([a, b]) => { g.line(a, 361, b, 361, { w: 1.6 }); g.line(a, 369, b, 369, { w: 1.6 }); }); g.rect(48, 335, 74, 60, { fill: C.fill, w: 2, r: 4 }); g.lines(['Diesel-', 'motor'], 85, 356, { al: 'c', size: 15 });
      const dop = (x, r, innen, w) => { g.circ(x, 365, r, { fill: C.bg, w: 2 }); [-1, 1].forEach((d) => { const y1 = 365 + d * r, y2 = 365 + d * r * 0.52; g.poly(innen ? [[x - 9, y1 - d * 2], [x + 9, y1 - d * 2], [x, y2]] : [[x - 9, y2], [x + 9, y2], [x, y1]], { fill: K }); }); g.at(x, 365, w, () => g.arrow(0, r * 1.5, 0, -r * 1.5, { w: 1.8, s: 12 })); };
      dop(200, 30, false, 45); dop(960, 30, true, 45); H.pumpe(g, 300, 365, 20);
      g.circ(1050, 365, 40, { fill: C.fill2, w: 2 }); g.circ(1050, 365, 24, { fill: C.bg, w: 1.6 }); for (let k = 0; k < 5; k++) g.line(1050, 365, ...g.pol(1050, 365, 24, s.rad + k * 72), { w: 2.4 }); g.circ(1050, 365, 5, { fill: K }); if (Math.abs(f.nM) > 5) g.carr(1050, 365, 50, -40 * sgn(f.nM), 40 * sgn(f.nM), { c: C.green, w: 3.4, s: 13 });
      const tx = (t, x, y, c = C.ink2) => g.text(t, x, y, { size: 13, c, al: 'c', frei: true }); tx('25–35 bar', 231, 268); tx('470 bar', 512, 430); tx('470 bar', 634, 430); tx('18–25 bar', 835, 422); const db = (p, y, c) => g.text(`${n(p, 0)} bar`, 880, y, { al: 'c', size: 17, b: 1, c, frei: true }); db(f.oben > 0 ? s.hd : PN, yo - 16, s.farbe ? cO : K); db(f.oben < 0 ? s.hd : PN, yu + 18, s.farbe ? cU : K);
    },
    druck: (s) => `Motordrehzahl ${n(fahr(s).nM, 0)} min⁻¹`, druckF: 'green',
    plots: [(s, C) => { const m = Math.max(2500, ...(s._h || []).map((e) => Math.abs(e.n || 0) * 1.1)); return EA.tp(s, 14, [-m, m], [['n', C.green, 'n / min^{−1}']], { lm: 54 }); }, (s, C) => EA.tp(s, 14, [0, 500], [['po', C.press, 'oben / bar'], ['pu', C.V, 'unten']])],
  };
})();
