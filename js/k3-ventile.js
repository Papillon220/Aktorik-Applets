/* Kapitel 3: Benennung und Funktion der Ventile */
(function () {
  'use strict';
  const EA = window.EA, H = EA.H, { clamp, n, sgn } = EA;

  /* ---------- Einteilung ---------- */
  const VT = {
    rueck: ['Rückschlagventil', 'Sperrventile', 'Sperrt eine Durchflussrichtung, gibt die andere frei.'],
    wechsel: ['Wechselventil', 'Sperrventile', 'Gibt den höheren der beiden Eingangsdrücke an den Ausgang weiter.'],
    dbv: ['Druckbegrenzungsventil', 'Druckventile', 'In Ruhe geschlossen. Öffnet zum Tank, wenn der Zulaufdruck den Einstelldruck erreicht.'],
    drv: ['Druckreduzierventil', 'Druckventile', 'In Ruhe offen. Hält den Ausgangsdruck auf dem Einstelldruck.'],
    folge: ['Folgeventil', 'Druckventile', 'In Ruhe geschlossen. Schaltet beim Einstelldruck einen weiteren Verbraucher zu.'],
    drossel: ['Drosselventil', 'Stromventile', 'Verengt den Querschnitt. Der Volumenstrom hängt von der Druckdifferenz ab.'],
    srv: ['2-Wege-Stromregelventil', 'Stromventile', 'Druckwaage und Drossel in Reihe: Der Volumenstrom bleibt lastunabhängig konstant.'],
    teiler: ['Stromteiler', 'Stromventile', 'Teilt den Volumenstrom unabhängig von den Lastdrücken in gleiche Teile.'],
    wege: ['Wegeventil', 'Wegeventile', 'Verbindet und sperrt Anschlüsse: Start, Stopp und Richtung des Volumenstroms.'],
    sitz: ['Sitzventil', 'Wegeventile', 'Kegel oder Kugel wird auf den Sitz gepresst: im geschlossenen Zustand dicht.'],
    schieber: ['Schieberventil', 'Wegeventile', 'Kolben gleitet mit Spiel in der Bohrung: geringe Stellkräfte, aber Leckage.'],
    ueber: ['Schaltüberdeckung', 'Wegeventile', 'Verhältnis von Stegbreite zu Kanalbreite am Schieberkolben.'],
  };
  const GR = ['Sperrventile', 'Druckventile', 'Stromventile', 'Wegeventile'], ist = (...a) => (s) => a.includes(s.v);
  /* Wegeventile: Anschlüsse [x, oben −1 / unten +1], Stellungen mit Verbindungen und Sperrungen */
  const WV = {
    '2/2': { p: { A: [0, -1], P: [0, 1] }, b: { a: [['P', 'A']], 0: [] } },
    '3/2': { p: { A: [-16, -1], P: [-16, 1], T: [16, 1] }, b: { a: [['P', 'A']], 0: [['A', 'T']] } },
    '4/2': { p: { A: [-16, -1], B: [16, -1], P: [-16, 1], T: [16, 1] }, b: { a: [['P', 'A'], ['B', 'T']], 0: [['P', 'B'], ['A', 'T']] } },
    '4/3': { p: { A: [-16, -1], B: [16, -1], P: [-16, 1], T: [16, 1] }, b: { a: [['P', 'A'], ['B', 'T']], 0: [], b: [['P', 'B'], ['A', 'T']] } },
    '5/3': { p: { A: [-14, -1], B: [14, -1], R: [-24, 1], P: [0, 1], S: [24, 1] }, b: { a: [['P', 'A'], ['B', 'S']], 0: [], b: [['P', 'B'], ['A', 'R']] } },
  };
  const verb = (s, st) => (st === '0' && s.typ[2] === '3' && s.mitte === 'schwimm' ? (s.typ === '5/3' ? [['A', 'R'], ['B', 'S']] : [['A', 'T'], ['B', 'T']]) : WV[s.typ].b[st]);
  const zwei = (s) => s.v === 'wege' && (s.typ === '3/2' || s.typ === '4/2'); // Ruhestellung ist hier eine Endlage
  const lage = (s) => (s.v === 'schieber' ? (s.auf ? 1 : 0) : s.v !== 'wege' ? 0 : s.st === 'a' ? 1 : s.st === 'b' || zwei(s) ? -1 : 0); // Kolbenlage im Schnitt, rechts positiv wie das Schaltzeichen

  /* ---------- Kennwerte: z = Öffnung 0…1 ---------- */
  const calc = (s) => {
    const d = s.p1 - s.p2, A = s.A / 100;
    switch (s.v) {
      case 'rueck': return { z: d > 1 ? 1 : 0, Q: d > 1 ? 6 * Math.sqrt(d) : 0 };
      case 'wechsel': return { z: d >= 0 ? 1 : 0, pA: Math.max(s.p1, s.p2), Q: 25 };
      case 'dbv': { const p = s.p1 <= s.pe ? s.p1 : s.pe + (s.p1 - s.pe) * 0.08, Q = Math.max(0, p - s.pe) * 5; return { z: clamp(Q / 40, 0, 1) ** 0.5, p, Q }; }
      case 'drv': return { z: s.p1 <= s.pe ? 1 : clamp(1 / Math.sqrt(1 + (s.p1 - s.pe) / 8), 0.12, 1), p: Math.min(s.p1, s.pe), Q: s.p1 > 0 ? 25 : 0 };
      case 'folge': return { z: s.p1 >= s.pe ? 1 : 0, p: s.p1 >= s.pe ? s.p1 : 0, Q: s.p1 >= s.pe ? 30 : 0 };
      case 'drossel': return { z: A, Q: d > 0 ? 40 * A * Math.sqrt(d / 100) : 0 };
      case 'srv': return { z: d <= 10 ? 1 : clamp(1 / Math.sqrt(1 + (d - 10) / 8), 0.12, 1), Q: d > 0 ? 40 * A * Math.min(1, Math.sqrt(d / 10)) : 0 };
      case 'teiler': return { z: 1, Q: s.Q };
      case 'sitz': case 'schieber': return { z: s.auf ? 1 : 0, Q: s.auf ? 30 : 0 };
      default: return { z: 1, Q: 25 };
    }
  };

  /* ---------- Schnittdarstellung ---------- */
  const CX = 770, BY = 270;
  // Gehäuse mit Kanälen: erst Umrisse, dann Füllungen (Kanäle gehen ineinander über)
  const haus = (g, x, y, w, h, kan) => { g.hatch(x, y, w, h, { d: 10, w: 2 }); kan.forEach((k) => g.rect(k[0], k[1], k[2], k[3], { c: g.c.ink, w: 3.4 })); kan.forEach((k) => g.rect(k[0], k[1], k[2], k[3], { fill: k[4] || g.c.bg, c: null })); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), misch = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t))})`; },
    ein = (g, p) => (p > 3 ? misch(g.c.bg, g.c.press, 0.3 + 0.7 * clamp(p / 160, 0, 1)) : g.c.tank), fl = (g, s, p, q = s.k.Q) => q > 0.2 && g.flow(p, s.ph, { c: '#fff', r: 3.4, gap: 30 });
  const teil = (g, x, y, w, h) => g.rect(x, y, w, h, { fill: g.c.fill2, w: 1.8 });
  const kegel = (g, x) => { g.poly([[x - 21, BY], [x + 15, BY - 34], [x + 15, BY + 34]], { fill: g.c.fill2, c: g.c.ink, w: 1.8 }); };
  const S = {
    rueck(g, s) { const C = g.c, c1 = ein(g, s.p1), c2 = ein(g, s.p2), dx = s.z * 22; haus(g, 550, 180, 440, 180, [[530, 248, 122, 44, c1], [650, 212, 160, 116, s.z > 0.5 ? c1 : c2], [808, 248, 202, 44, s.z > 0.5 ? c1 : c2]]); fl(g, s, [[530, BY], [646, BY], [672, 226], [735, 224], [800, BY], [1010, BY]]); g.circ(676 + dx, BY, 34, { fill: C.fill2, w: 2 }); g.spring(710 + dx, BY, 808, BY, 5, 28, { w: 2.4 }); g.m(`p_{1} = ${n(s.p1, 0)} bar`, 535, 160, { size: 18 }); g.m(`p_{2} = ${n(s.p2, 0)} bar`, 1008, 160, { al: 'r', size: 18 }); g.text(s.z > 0.5 ? 'Durchfluss frei' : 'gesperrt', CX, 392, { al: 'c', size: 18, b: 1, c: s.z > 0.5 ? C.green : C.red }); },
    wechsel(g, s) { const C = g.c, x = 742 + s.z * 56; haus(g, 550, 190, 440, 160, [[530, 250, 182, 40, ein(g, s.p1)], [828, 250, 182, 40, ein(g, s.p2)], [710, 232, 120, 76, ein(g, s.k.pA)], [752, 120, 36, 114, ein(g, s.k.pA)]]); fl(g, s, s.p1 >= s.p2 ? [[530, BY], [740, BY], [770, 236], [770, 120]] : [[1010, BY], [800, BY], [770, 236], [770, 120]]); g.circ(x, BY, 32, { fill: C.fill2, w: 2 }); g.m(`p_{1} = ${n(s.p1, 0)} bar`, 535, 170, { size: 18 }); g.m(`p_{2} = ${n(s.p2, 0)} bar`, 1008, 170, { al: 'r', size: 18 }); g.m(`p_{A} = ${n(s.k.pA, 0)} bar`, 798, 130, { size: 20, c: C.press }); },
    dbv(g, s) { const C = g.c, f = s.v === 'folge', dx = s.z * 26, c1 = ein(g, s.p1), c2 = f && s.z > 0.5 ? c1 : C.tank; haus(g, 550, 170, 420, 210, [[530, 250, 172, 40, c1], [700, 212, 200, 116, C.tank], ...(f ? [[700, 212, 62, 116, c2]] : []), [718, 326, 36, 90, c2], ...(f ? [[858, 326, 10, 74, C.tank]] : [])]); fl(g, s, [[530, BY], [692, BY], [712, 316], [736, 330], [736, 416]]); kegel(g, 700 + dx); teil(g, 715 + dx, BY - 8, 50, 16); teil(g, 755 + dx, f ? 212 : 238, 12, f ? 116 : 64); g.spring(767 + dx, BY, 884, BY, 6, 24, { w: 2.4 }); teil(g, 884, 238, 10, 64); teil(g, 894, 260, 100, 20); g.line(1000, 246, 1000, 294, { w: 5 }); g.m(`p_{1} = ${n(s.v === 'dbv' ? s.k.p : s.p1, 0)} bar`, 535, 150, { size: 18, c: C.press }); g.m(`p_{e} = ${n(s.pe, 0)} bar`, 940, 150, { al: 'c', size: 18 }); if (f) { g.text('Verbraucher 2', 728, 432, { al: 'c', size: 15 }); H.tank(g, 863, 412); g.text('Lecköl', 884, 404, { size: 14, c: C.ink2 }); } else H.tank(g, 736, 428, 40); },
    drv(g, s) {
      const C = g.c, r = s.v === 'srv', dx = (1 - s.z) * 41, p2 = ein(g, r ? Math.min(s.p1, s.p2 + 10) : s.k.p), cr = r ? ein(g, s.p2) : C.tank, Hb = r ? 270 : 200;
      haus(g, 545, 170, 440, Hb, [[664, 110, 32, 132, ein(g, s.p1)], [734, 298, 32, r ? 116 : 104, p2], [562, 334, 174, 10, p2], [562, 298, 10, 46, p2], ...(r ? [[734, 382, 150, 32, p2], [882, 382, 130, 32, cr], [912, 298, 10, 86, cr]] : [[912, 150, 10, 92, C.tank]]), [560, 240, 390, 60, p2]]);
      const a = 596 + dx, b = 785 + dx; g.rect(b + 40, 240, 950 - b - 40, 60, { fill: cr, c: null }); if (s.k.Q > 0.2) fl(g, s, r ? [[680, 110], [680, 262], [750, 278], [750, 398], [1012, 398]] : [[680, 110], [680, 262], [750, 278], [750, 402]]); teil(g, a, 240, 60, 60); teil(g, a + 60, BY - 9, b - a - 60, 18); teil(g, b, 240, 50, 60); g.spring(b + 50, BY, 950, BY, 5, 20, { w: 2.4 });
      g.m(`p_{1} = ${n(s.p1, 0)} bar`, 706, 128, { size: 18, c: C.press }); if (r) { const w = 16 * (s.A / 100); g.rect(872, 382, 20, 16 - w, { fill: C.ink2 }); g.rect(872, 398 + w, 20, 16 - w, { fill: C.ink2 }); g.text('Drossel', 882, 432, { al: 'c', size: 14 }); g.text('Druckwaage', 620, 200, { al: 'c', size: 14, bg: true }); g.m(`p_{2} = ${n(s.p2, 0)} bar`, 1012, 460, { al: 'r', size: 18, c: cr }); } else { g.m(`p_{2} = ${n(s.k.p, 0)} bar`, 776, 392, { size: 20, c: C.press }); H.tank(g, 917, 146); }
    },
    drossel(g, s) { const C = g.c, y = 292 - 44 * (s.A / 100), zu = s.A < 1; haus(g, 550, 170, 440, 200, [[530, 248, 240, 44, ein(g, s.p1)], [770, 248, 240, 44, ein(g, s.p2)]]); if (!zu) fl(g, s, [[530, BY], [730, BY], [770, Math.min(289, (y + 294) / 2)], [810, BY], [1010, BY]]); g.poly([[752, 110], [788, 110], [788, y - 18], [770, y], [752, y - 18]], { fill: C.fill2, c: C.ink, w: 2 }); g.line(738, 110, 802, 110, { w: 5 }); g.m(`p_{1} = ${n(s.p1, 0)} bar`, 535, 150, { size: 18 }); g.m(`p_{2} = ${n(s.p2, 0)} bar`, 1008, 150, { al: 'r', size: 18 }); },
    teiler(g, s) { const C = g.c, x = s.tx || 0; haus(g, 550, 180, 440, 190, [[590, 240, 360, 60, C.press], [650, 120, 32, 122, C.press], [858, 120, 32, 122, C.press], [754, 298, 32, 110, C.press]]); teil(g, 668 + x, 240, 204, 60); g.rect(668 + x, 262, 204, 16, { fill: C.press, c: C.ink, w: 1.4 }); g.rect(738, 276, 64, 25, { fill: C.press, c: null }); [668, 860].forEach((a) => [252, 274].forEach((b) => g.rect(a + x, b, 12, 14, { fill: C.ink2, c: null }))); fl(g, s, [[770, 408], [770, BY], [640, BY], [660, 236], [660, 120]]); fl(g, s, [[770, 408], [770, BY], [900, BY], [880, 236], [880, 120]]); g.spring(592, BY, 666 + x, BY, 4, 12); g.spring(874 + x, BY, 948, BY, 4, 12); g.m(`Q_{1} = ${n(s.Q / 2, 1)} l/min`, 660, 104, { al: 'c', size: 18, c: C.green }); g.m(`Q_{2} = ${n(s.Q / 2, 1)} l/min`, 880, 104, { al: 'c', size: 18, c: C.green }); g.m(`Q = ${n(s.Q, 0)} l/min`, 800, 396, { size: 18 }); },
    sitz(g, s) { const C = g.c, dx = s.z * 24; haus(g, 550, 180, 440, 180, [[530, 248, 172, 44, C.press], [700, 212, 140, 116, s.z > 0.5 ? C.press : C.tank], [752, 326, 36, 90, s.z > 0.5 ? C.press : C.tank]]); fl(g, s, [[530, BY], [692, BY], [715, 316], [770, 330], [770, 416]]); kegel(g, 700 + dx); teil(g, 715 + dx, BY - 9, 300, 18); if (!s.auf) g.arrow(1085, BY, 1023, BY, { c: C.green, w: 5 }); g.text('P', 520, BY, { al: 'r', size: 17 }); g.text('A', 798, 404, { size: 17 }); g.text(s.auf ? 'offen' : 'dicht: Anpressung schließt den Spalt', CX, 446, { al: 'c', size: 17, b: 1, c: s.auf ? C.green : C.ink }); },
    schieber(g, s) { S.wege(g, s); },
    wege(g, s) {
      // Drei Stege über T, P und T; nach rechts verbindet der Kolben P mit A und B mit T, nach links P mit B und A mit T
      const C = g.c, sch = s.v === 'schieber', typ = sch ? '2/2' : s.typ, sh = s.sh * 40, W = WV[typ].p, mit = !sch && typ[2] === '3' && s.mitte === 'schwimm', b = [], X = { T1: 610, A: 690, P: 770, B: 850, T2: 930 };
      const has = { A: 1, P: 1, T1: !!(W.T || W.R), B: !!W.B, T2: !!(W.B) }, vA = s.sh > 0.38 ? C.press : s.sh < -0.38 || mit ? C.tank : C.fill, vB = s.sh < -0.38 ? C.press : has.B && (s.sh > 0.38 || mit) ? C.tank : has.B ? C.fill : C.bg;
      if (has.T1) b.push([X.T1 - 12, 298, 24, 90, C.tank]); if (has.T2) b.push([X.T2 - 12, 298, 24, 90, C.tank]); b.push([X.P - 12, 298, 24, 110, C.press], [X.A - 12, 150, 24, 92, vA]); if (has.B) b.push([X.B - 12, 150, 24, 92, vB]);
      const k1 = X.T1 + sh, k2 = X.P + sh, k3 = X.T2 + sh, w1 = mit ? 5 : 27; haus(g, 535, 190, 470, 160, [...b, [535, 240, 470, 60, C.bg]]); [[535, k1, has.T1 ? C.tank : C.bg], [k1, k2, vA], [k2, k3, vB], [k3, 1005, has.T2 ? C.tank : C.bg]].forEach(([x0, x1, c]) => g.rect(x0, 240, x1 - x0, 60, { fill: c, c: null }));
      const q = 25; if (s.sh > 0.5) { fl(g, s, [[770, 408], [770, BY + 18], [694, BY + 18], [694, 150]], q); if (has.B) fl(g, s, [[846, 150], [846, BY + 18], [930, BY + 18], [930, 388]], q); } if (s.sh < -0.5 && has.T1) { fl(g, s, [[686, 150], [686, BY + 18], [610, BY + 18], [610, 388]], q); if (has.B) fl(g, s, [[770, 408], [770, BY + 18], [846, BY + 18], [846, 150]], q); }
      teil(g, 485 + sh, BY - 9, 570, 18); /* Stange ragt in jeder Stellung beidseitig heraus */ g.clip(535, 230, 470, 80, () => { teil(g, k1 - w1, 240, 2 * w1, 60); teil(g, k2 - 27, 240, 54, 60); teil(g, k3 - w1, 240, 2 * w1, 60); });
      if (Math.abs(lage(s) - s.sh) > 0.02) { const d = sgn(lage(s) - s.sh); g.arrow(CX - 32 * d, 214, CX + 32 * d, 214, { c: C.green, w: 4 }); }
      const pl = (k, x, y) => g.text(k, x, y, { size: 16 }); pl('A', X.A - 28, 176); pl('P', X.P + 17, 398); if (has.B) pl('B', X.B + 17, 176); if (has.T1) pl(typ === '5/3' ? 'R' : 'T', X.T1 + 17, 380); if (has.T2) pl(typ === '5/3' ? 'S' : 'T', X.T2 + 17, 380);
      if (sch) { if (!s.auf) { for (let i = 0; i < 3; i++) { const u = ((s.t * 0.35 + i / 3) % 1) * 46; g.circ(760 - u, 298.5, 2.6, { fill: C.press }); } g.text('Leckage durch den Spalt', 746, 324, { al: 'r', size: 15, b: 1, c: C.red, bg: true }); } return; }
      if (typ === '2/2') { g.text('zum Verbraucher', X.A, 136, { al: 'c', size: 15 }); return; }
      const xk = 684 + s.cx * 130; g.rect(670, 96, 200, 54, { fill: C.bg, w: 2.4 }); g.rect(671, 97, xk - 671, 52, { fill: vA, c: null }); g.rect(xk + 14, 97, 855 - xk, 52, { fill: has.B ? vB : C.bg, c: null }); g.rect(670, 96, 200, 54, { c: C.ink, w: 2.4 }); teil(g, xk + 14, 115, 196, 16); teil(g, xk, 96, 14, 54); if (!has.B) g.spring(xk + 14, 123, 870, 123, 5, 20);
    },
    ueber(g, s) {
      const C = g.c, px = 46, xA = 770, h = 60, w = h + s.ue * px, sh = s.x * px, oPA = Math.max(0, s.x - s.ue), oAT = Math.max(0, -s.x - s.ue), vA = oPA > 0.02 && oAT > 0.02 ? C.V : oPA > 0.02 ? C.press : oAT > 0.02 ? C.tank : C.fill;
      haus(g, 535, 160, 470, 210, [[xA - h, 90, 2 * h, 132, vA], [535, 220, 470, 90, C.tank]]); g.rect(535, 220, xA + sh - 535, 90, { fill: C.press, c: null }); g.clip(535, 200, 470, 130, () => { teil(g, 500, 252, 540, 26); teil(g, xA + sh - w, 220, 2 * w, 90); }); if (oPA > 0.02) fl(g, s, [[540, 236], [xA - 50, 236], [xA - 50, 90]], 20); if (oAT > 0.02) fl(g, s, [[xA + 50, 90], [xA + 50, 236], [1000, 236]], 20);
      g.text('A', xA, 74, { al: 'c', size: 18 }); g.text('P', 522, 265, { al: 'r', size: 18, c: C.press }); g.text('T', 1014, 265, { size: 18, c: C.tank }); g.text('Schieberkolben', xA + sh, 300, { al: 'c', size: 14 });
      const y = 342; if (Math.abs(s.ue) > 0.04) { [xA + h, xA + h + s.ue * px].forEach((x) => g.line(x, 222, x, y + 8, { c: C.red, w: 1.4, dash: [4, 3] })); g.arrow(xA + h, y, xA + h + s.ue * px, y, { c: C.red, w: 2, s: 9 }); } g.m(`Ü ${s.ue > 0.04 ? '> 0' : s.ue < -0.04 ? '< 0' : '= 0'}`, xA + h + 60, y + 2, { size: 20, c: C.red, bg: true });
      const t = s.ue > 0.04 ? ['Positive Überdeckung', 'Beim Schalten sind kurz alle Wege gesperrt:', 'Druckspitzen, dafür kein Absinken der Last.'] : s.ue < -0.04 ? ['Negative Überdeckung', 'Beim Schalten sind kurz alle Wege verbunden:', 'geringe Druckspitzen, aber Gefahr der Lastabsenkung.'] : ['Nullüberdeckung', 'Der Volumenstrom ändert sich ab der Mittellage:', 'kontinuierliches Steuern, hohe Fertigungsgenauigkeit.']; g.text(t[0], CX, 404, { al: 'c', size: 18, b: 1 }); g.text(t[1], CX, 430, { al: 'c', size: 15 }); g.text(t[2], CX, 452, { al: 'c', size: 15 });
    },
  };
  S.folge = S.dbv; S.srv = S.drv;

  /* ---------- Schaltzeichen ---------- */
  const SX = 235, SY = 270, gross = (g, k, fn) => { g.x.save(); g.x.translate(SX, SY); g.x.scale(k, k); fn(); g.x.restore(); };
  const an = (g, t, x, y) => g.text(t, x, y, { al: 'c', size: 17 }), arcs = (g, x, y, r, q) => { [-1, 1].forEach((d) => { g.x.beginPath(); if (q) g.x.arc(x + d * (r + 5), y, r, d < 0 ? -0.95 : Math.PI - 0.95, d < 0 ? 0.95 : Math.PI + 0.95); else g.x.arc(x, y + d * (r + 5), r, d < 0 ? 0.6 : Math.PI + 0.6, d < 0 ? Math.PI - 0.6 : -0.6); g.st({ w: 2.4 }); g.x.stroke(); }); };
  const druck = (g, s, art) => { // Druckventile: Zulauf oben
    const zu = art !== 'drv', off = zu ? (1 - s.z) * 18 : -(1 - s.z) * 14, dash = { w: 2, dash: [9, 6], c: g.c.ink }; g.line(SX, 120, SX, 225, { w: 2.4 }); g.line(SX, 315, SX, 410, { w: 2.4 }); g.rect(SX - 45, 225, 90, 90, { fill: g.c.bg, w: 2.4 }); g.arrow(SX - off, 229, SX - off, 311, { w: 2.4, s: 15 });
    const y = zu ? 165 : 370; g.circ(SX, y, 4.5, { fill: g.c.ink }); g.poly([[SX, y], [SX - 90, y], [SX - 90, 270], [SX - 45, 270]], dash); g.spring(SX + 45, 270, SX + 105, 270, 5, 14, { w: 2.4 }); g.arrow(SX + 50, 306, SX + 102, 232, { w: 2, s: 13 });
    an(g, zu ? 'P' : 'P (Zulauf)', SX + (zu ? 18 : 52), 132); if (art === 'dbv') H.tank(g, SX, 420, 46); else an(g, 'A', SX + 18, 398); if (art !== 'dbv') { g.poly([[SX + 105, 270], [SX + 130, 270], [SX + 130, 352]], dash); H.tank(g, SX + 130, 364, 34); }
  };
  const Z = {
    rueck(g, s) { g.line(SX - 160, SY, SX - 50, SY, { w: 2.4 }); g.line(SX + 70, SY, SX + 160, SY, { w: 2.4 }); gross(g, 2.8, () => H.rueck(g, 0, 0, 90, s.z > 0.5)); an(g, '1', SX - 150, SY - 18); an(g, '2', SX + 150, SY - 18); g.text('Mit Feder: Öffnungsdruck durch Federkraft', SX, 390, { al: 'c', size: 15, c: g.c.ink2 }); },
    wechsel(g, s) { g.rect(SX - 85, SY - 45, 170, 90, { fill: g.c.bg, w: 2.4 }); [-1, 1].forEach((d) => { g.line(SX + d * 160, SY, SX + d * 68, SY, { w: 2.4 }); g.poly([[SX + d * 46, SY - 24], [SX + d * 68, SY], [SX + d * 46, SY + 24]], { w: 2.4 }); }); g.line(SX, SY - 130, SX, SY - 26, { w: 2.4 }); g.circ(SX - 40 + s.z * 80, SY, 17, { fill: g.c.bg, w: 2.4 }); an(g, 'A', SX + 18, SY - 118); an(g, 'P1', SX - 145, SY - 18); an(g, 'P2', SX + 145, SY - 18); },
    dbv: (g, s) => druck(g, s, 'dbv'), folge: (g, s) => druck(g, s, 'folge'), drv: (g, s) => druck(g, s, 'drv'),
    drossel(g) { g.line(SX - 160, SY, SX + 160, SY, { w: 2.4 }); arcs(g, SX, SY, 46); g.arrow(SX - 55, SY + 70, SX + 55, SY - 70, { w: 2.2, s: 15 }); an(g, 'A', SX - 150, SY - 18); an(g, 'B', SX + 150, SY - 18); g.text('Schräger Pfeil: verstellbar', SX, 390, { al: 'c', size: 15, c: g.c.ink2 }); },
    srv(g) { g.line(SX - 160, SY, SX - 70, SY, { w: 2.4 }); g.line(SX + 70, SY, SX + 160, SY, { w: 2.4 }); g.rect(SX - 70, SY - 55, 140, 110, { fill: g.c.bg, w: 2.4 }); g.arrow(SX - 68, SY, SX + 66, SY, { w: 2.4, s: 15 }); arcs(g, SX, SY, 32); g.arrow(SX - 62, SY + 88, SX + 62, SY - 88, { w: 2.2, s: 15 }); an(g, 'P', SX - 150, SY - 18); an(g, 'A', SX + 150, SY - 18); g.text('Pfeil im Durchfluss: druckkompensiert', SX, 390, { al: 'c', size: 15, c: g.c.ink2 }); },
    teiler(g) { g.rect(SX - 90, SY - 50, 180, 100, { fill: g.c.bg, w: 2.4 }); g.line(SX, SY + 130, SX, SY + 20, { w: 2.4 }); g.line(SX - 50, SY + 20, SX + 50, SY + 20, { w: 2.4 }); [-1, 1].forEach((d) => { g.arrow(SX + d * 50, SY + 20, SX + d * 50, SY - 130, { w: 2.4, s: 14 }); arcs(g, SX + d * 50, SY - 12, 20, true); }); an(g, 'P', SX + 18, SY + 118); an(g, 'A', SX - 70, SY - 116); an(g, 'B', SX + 70, SY - 116); },
    wege(g, s) {
      const C = g.c, T = WV[s.typ], st = s.typ[2] === '3' ? ['a', '0', 'b'] : ['a', '0'], w = 66, i0 = st.length === 3 ? 1 : 1, x0 = SX - w / 2 - (i0 - s.sy) * w, y0 = SY - 33;
      Object.entries(T.p).forEach(([k, [x, d]]) => { g.line(SX + x, SY + d * 33, SX + x, SY + d * 78, { w: 2.4 }); an(g, k, SX + x, SY + d * 92); });
      st.forEach((k, i) => { const x = x0 + i * w, on = s.st === k; g.rect(x, y0, w, 66, { fill: on ? C.wash : C.bg, w: 2.4 }); const v = verb(s, k), used = new Set(v.flat()), P = (p, e = 0) => [x + w / 2 + T.p[p][0], SY + T.p[p][1] * (33 - e)]; v.forEach(([a, b]) => { const A = P(a, 1), B = P(b, 1); g.arrow(A[0], A[1], B[0], B[1], { w: 2.2, s: 12, c: on && s.farbe ? (a === 'P' ? C.press : C.tank) : C.ink }); }); Object.keys(T.p).forEach((p) => { if (!used.has(p)) { const q = P(p); H.sperr(g, q[0], q[1], -T.p[p][1], 12); } }); g.text(k, x + w / 2 + (s.typ === '5/3' ? 12 : 0), y0 + 80, { al: 'c', size: 14, c: C.ink2, bg: true }); });
      const l = x0, r = x0 + st.length * w; H.magnet(g, l - 26, SY - 2, 26, 30, s.st === 'a'); if (st.length === 3) { H.magnet(g, r, SY - 2, 26, 30, s.st === 'b'); g.spring(l - 26, SY - 18, l, SY - 18, 4, 8); } g.spring(r, SY - 18, r + 26, SY - 18, 4, 8);
      const [a, b] = s.typ.split('/'); g.text(s.typ, SX, 420, { al: 'c', size: 38, b: 1, c: C.accent }); g.arrow(SX - 95, 420, SX - 40, 420, { w: 1.6 }); g.arrow(SX + 95, 420, SX + 40, 420, { w: 1.6 }); g.text(`${a} Anschlüsse`, SX - 102, 420, { al: 'r', size: 16 }); g.text(`${b} Stellungen`, SX + 102, 420, { size: 16 });
    },
    sitz(g, s, dicht = true) { const C = g.c, w = 80, x0 = SX - w / 2 - (1 - s.z) * w, y0 = SY - 40; [['A', -1], ['P', 1]].forEach(([k, d]) => { g.line(SX, SY + d * 40, SX, SY + d * 95, { w: 2.4 }); an(g, k, SX + 16, SY + d * 86); }); [0, 1].forEach((i) => g.rect(x0 + i * w, y0, w, 80, { fill: (i === 0) === !!s.auf ? C.wash : C.bg, w: 2.4 })); g.arrow(x0 + 40, SY + 38, x0 + 40, SY - 38, { w: 2.4, s: 14 }); const x = x0 + 120; if (dicht) { g.line(x, SY + 40, x, SY + 18, { w: 2.2 }); g.line(x, SY - 40, x, SY - 14, { w: 2.2 }); g.poly([[x - 16, SY - 14], [x, SY + 4], [x + 16, SY - 14]], { w: 2.2 }); g.circ(x, SY - 7, 9, { fill: C.bg, w: 2.2 }); g.poly([[x - 16, SY + 18], [x + 16, SY + 18]], { w: 2.2 }); } else { H.sperr(g, x, SY - 40, 1, 16); H.sperr(g, x, SY + 40, -1, 16); } H.magnet(g, x0 - 30, SY - 16, 30, 32, s.auf); g.spring(x0 + 160, SY, x0 + 194, SY, 4, 10); g.text(dicht ? '2/2-Wegesitzventil' : '2/2-Wegeschieberventil', SX, 400, { al: 'c', size: 16 }); },
    schieber: (g, s) => Z.sitz(g, s, false),
    ueber(g, s) { const C = g.c; [[1, 'Ü > 0', 'positiv'], [0, 'Ü = 0', 'null'], [-1, 'Ü < 0', 'negativ']].forEach(([u, t, nm], i) => { const y = 140 + i * 105, on = sgn(Math.abs(s.ue) > 0.04 ? s.ue : 0) === u, w = 26 + u * 9; g.rect(70, y - 42, 330, 92, { fill: on ? C.wash : null, c: on ? C.accent : C.line2, w: on ? 2.4 : 1.2, r: 8 }); g.hatch(95, y - 26, 130, 26, { d: 8 }); g.rect(160 - 26, y - 26, 52, 27, { fill: C.bg, c: C.ink, w: 1.6 }); g.rect(160 - 24.5, y - 27, 49, 29, { fill: C.bg, c: null }); g.rect(95, y + 9, 130, 14, { fill: C.fill2, w: 1.4 }); g.rect(160 - w, y, 2 * w, 32, { fill: C.fill2, w: 1.6 }); g.m(t, 262, y - 8, { size: 22, c: on ? C.red : C.ink }); g.text(nm, 262, y + 20, { size: 15, c: C.ink2 }); }); },
  };

  const PR = { rueck: ['p1', 'p2'], wechsel: ['p1', 'p2'], dbv: ['p1', 'pe'], drv: ['p1', 'pe'], folge: ['p1', 'pe'], drossel: ['A', 'p1', 'p2'], srv: ['A', 'p1', 'p2'], teiler: ['Q', 'p1', 'p2'] };
  const vis = (k) => (s) => (PR[s.v] || []).includes(k);
  EA.add({
    id: 'ventile', kap: 3, kurz: 'Ventile', titel: 'Ventile: Benennung und Funktion', W: 1150, H: 500, thumb: { werte: { v: 'wege', typ: '4/3', st: 'a' }, t: 0.9 },
    ctl: [
      { h: 'Ventil', it: [{ ty: 'sel', k: 'v', v: 'wege', l: 'Auswahl', o: Object.entries(VT).map(([k, t]) => [k, t[0]]), on: (s) => { s.lsg = false; } }, { ty: 'hint', t: (s) => (s.quiz && !s.lsg ? 'Welches Ventil ist dargestellt?' : VT[s.v][2]) }] },
      { h: 'Wegeventil', vis: ist('wege'), it: [{ ty: 'seg', k: 'typ', v: '4/3', l: 'Anschlüsse / Stellungen', o: Object.keys(WV).map((k) => [k, k]), on: (s) => { if (s.typ[2] === '2' && s.st === 'b') s.st = '0'; } }, { ty: 'seg', k: 'st', v: '0', l: 'Schaltstellung', o: [['a', 'a'], ['0', '0 (Ruhe)'], ['b', 'b', (s) => s.typ[2] === '3']] }, { ty: 'seg', k: 'mitte', v: 'sperr', l: 'Mittelstellung', o: [['sperr', 'Sperrstellung'], ['schwimm', 'Schwimmstellung']], vis: (s) => s.typ[2] === '3' }] },
      { h: 'Betätigung', vis: ist('sitz', 'schieber'), it: [{ ty: 'chk', k: 'auf', v: false, l: 'Ventil betätigt (offen)' }] },
      { h: 'Schieber', vis: ist('ueber'), it: [{ ty: 'range', k: 'ue', v: 0.5, l: 'Überdeckung Ü', min: -0.8, max: 0.8, st: 0.1, d: 1, u: 'mm' }, { ty: 'range', k: 'x', v: 0, l: 'Kolbenweg $x$', min: -2, max: 2, st: 0.05, d: 2, u: 'mm', on: (s) => { s.auto = false; } }, { ty: 'chk', k: 'auto', v: true, l: 'Kolben langsam hin und her bewegen' }] },
      { h: 'Betriebspunkt', vis: (s) => !!PR[s.v], it: [{ ty: 'range', k: 'A', v: 50, l: 'Drosselöffnung', min: 0, max: 100, st: 5, u: '%', vis: vis('A') }, { ty: 'range', k: 'Q', v: 40, l: 'Zulaufstrom $Q$', min: 0, max: 60, st: 2, u: 'l/min', vis: vis('Q') }, { ty: 'range', k: 'p1', v: 160, l: 'Druck $p_1$', min: 0, max: 250, st: 5, u: 'bar', vis: vis('p1') }, { ty: 'range', k: 'p2', v: 80, l: 'Druck $p_2$', min: 0, max: 250, st: 5, u: 'bar', vis: vis('p2') }, { ty: 'range', k: 'pe', v: 120, l: 'Einstelldruck $p_e$ (Feder)', min: 20, max: 220, st: 5, u: 'bar', vis: vis('pe') }, { ty: 'hint', t: 'Beim Druckbegrenzungsventil ist $p_1$ der Druck, der sich ohne Ventil einstellen würde.', vis: ist('dbv') }] },
      { h: 'Selbsttest', it: [{ ty: 'chk', k: 'quiz', v: false, l: 'Benennung verdecken', on: (s) => { s.lsg = false; } }, { ty: 'btns', o: [['Zufälliges Ventil', (s) => { const k = Object.keys(VT).filter((q) => q !== s.v && q !== 'ueber'); s.v = k[Math.floor(Math.random() * k.length)]; s.quiz = true; s.lsg = false; }], ['Lösung', (s) => { s.lsg = true; }]] }] },
    ],
    init(s) { if (s.typ[2] === '2' && s.st === 'b') s.st = '0'; s.k = calc(s); s.z = s.k.z; s.ph = 0; s.sh = lage(s); s.ty = s.v + s.typ; s.sy = zwei(s) ? (s.sh + 1) / 2 : s.sh; s.cx = 0.15; s.tx = 0; s.farbe = true; s.lsg = false; },
    step(s, dt) {
      s.k = calc(s); const to = (a, b, r) => a + clamp(b - a, -r * dt, r * dt); s.z = to(s.z, s.k.z, 3); s.ph += dt * (s.k.Q > 0 ? 18 + s.k.Q * 1.6 : 0);
      const ty = s.v + s.typ; s.sh = s.ty === ty ? to(s.sh, lage(s), zwei(s) ? 4 : 2) : lage(s); s.ty = ty; s.sy = zwei(s) ? (s.sh + 1) / 2 : s.sh; if (s.v === 'schieber') s.z = s.sh; s.tx = to(s.tx, 14 * clamp((s.p1 - s.p2) / 120, -1, 1), 40);
      if (s.v === 'wege') s.cx = clamp(s.cx + (s.sh > 0.5 ? 0.35 : s.sh < -0.5 ? -0.35 : 0) * dt, 0, 1);
      if (s.v === 'ueber' && s.auto) { s.x = 1.7 * Math.sin(s.t * 0.8); s.touch && s.touch(); }
    },
    draw(g, s) {
      const C = g.c, V = VT[s.v]; if (s.v !== 'ueber' && s.v !== 'wege') s.k = calc(s); g.line(484, 40, 484, 480, { c: C.line2, w: 1.2, dash: [6, 5] });
      g.text(s.quiz && !s.lsg ? '?' : s.v === 'wege' ? `${s.typ}-Wegeventil` : V[0], SX, 36, { al: 'c', size: 24, b: 1 }); g.text(s.v === 'ueber' ? 'Stegbreite zu Kanalbreite' : 'Schaltzeichen nach DIN ISO 1219', SX, 66, { al: 'c', size: 15, c: C.muted }); Z[s.v](g, s); g.x.save(); g.x.translate(50, 0); g.text('Funktionsprinzip', CX, 36, { al: 'c', size: 18, b: 1 }); S[s.v](g, s); g.x.restore();
    },
    info(s) { const k = calc(s), r = []; if (['rueck', 'drossel', 'srv'].includes(s.v)) r.push(['Druckdifferenz $Δp$', n(s.p1 - s.p2, 0), 'bar']); if (s.v in PR && s.v !== 'wechsel' && s.v !== 'drv' && s.v !== 'folge') r.push([s.v === 'dbv' ? 'Volumenstrom zum Tank' : 'Volumenstrom $Q$', n(k.Q, 1), 'l/min']); if (s.v === 'wechsel') r.push(['Ausgangsdruck $p_A$', n(k.pA, 0), 'bar']); if (s.v === 'dbv') r.push(['Druck im System', n(k.p, 0), 'bar']); if (s.v === 'drv') r.push(['Ausgangsdruck $p_2$', n(k.p, 0), 'bar']); if (s.v === 'folge') r.push(['Zustand', k.z ? 'durchgeschaltet' : 'gesperrt', '']); if (s.v === 'ueber') r.push(['Öffnung P → A', n(Math.max(0, s.x - s.ue), 2), 'mm'], ['Öffnung A → T', n(Math.max(0, -s.x - s.ue), 2), 'mm']); if (s.v === 'wege') verb(s, s.st).forEach(([a, b]) => r.push([`Verbindung ${a} → ${b}`, 'offen', ''])); if (s.v === 'wege' && !verb(s, s.st).length) r.push(['Alle Anschlüsse', 'gesperrt', '']); if (s.v === 'sitz' || s.v === 'schieber') r.push(['Leckage in Sperrstellung', s.v === 'sitz' ? 'nein' : 'ja', '']); return r; },
    tabelle: (s) => `<h3>Einteilung der Ventile</h3><table class="tbl">${GR.map((gr) => `<tr><th>${gr}</th></tr>` + Object.entries(VT).filter(([, t]) => t[1] === gr).map(([k, t]) => `<tr data-pick="${k}" class="${s.v === k && (!s.quiz || s.lsg) ? 'on' : ''}"><td>${t[0]}</td></tr>`).join('')).join('')}</table>`,
    pick(s, k) { if (s.quiz && !s.lsg) { if (k === s.v) { s.lsg = true; EA.toast('Richtig'); } else EA.toast('Noch nicht richtig'); } else s.v = k; },
    plots: [{
      h: 'Kennlinie', cfg(s, C) {
        const f = (k, w) => calc(Object.assign({}, s, { [k]: w })), o = { xr: [0, 250], xl: 'p_{1} / bar' };
        switch (s.v) {
          case 'rueck': return { xr: [-100, 100], yr: [0, 65], xl: 'Δp = p_{1} − p_{2} / bar', yl: 'Q / (l/min)', series: [{ f: (d) => (d > 1 ? 6 * Math.sqrt(d) : 0), c: C.press }], pts: [[s.p1 - s.p2, s.k.Q]] };
          case 'wechsel': return Object.assign(o, { yr: [0, 270], yl: 'p_{A} / bar', series: [{ f: (p) => Math.max(p, s.p2), c: C.press }], pts: [[s.p1, s.k.pA]] });
          case 'dbv': return { xr: [0, 250], yr: [0, 270], xl: 'Druck ohne Ventil / bar', yl: 'Druck im System / bar', series: [{ f: (p) => p, c: C.muted, w: 1.4, dash: [5, 4] }, { f: (p) => f('p1', p).p, c: C.press }], pts: [[s.p1, s.k.p]] };
          case 'drv': return Object.assign(o, { yr: [0, 270], yl: 'p_{2} / bar', series: [{ f: (p) => p, c: C.muted, w: 1.4, dash: [5, 4] }, { f: (p) => Math.min(p, s.pe), c: C.press }], pts: [[s.p1, s.k.p]] });
          case 'folge': return Object.assign(o, { yr: [0, 270], yl: 'Druck am Verbraucher 2 / bar', series: [{ f: (p) => (p >= s.pe ? p : 0), n: 800, c: C.press }], pts: [[s.p1, s.k.p]] });
          case 'drossel': case 'srv': return { xr: [0, 250], yr: [0, s.v === 'srv' ? 45 : 70], xl: 'Δp = p_{1} − p_{2} / bar', yl: 'Q / (l/min)', series: [25, 50, 75, 100].map((A) => ({ f: (d) => calc({ v: s.v, A, p1: d, p2: 0 }).Q, c: C.line2, w: 1.4 })).concat([{ f: (d) => calc({ v: s.v, A: s.A, p1: d, p2: 0 }).Q, n: 400, c: C.press }]), pts: [[Math.max(0, s.p1 - s.p2), s.k.Q]] };
          case 'teiler': return { xr: [0, 60], yr: [0, 35], xl: 'Q / (l/min)', yl: 'Q_{1} = Q_{2} / (l/min)', series: [{ f: (q) => q / 2, c: C.press }], pts: [[s.Q, s.Q / 2]] };
          case 'ueber': return { xr: [-2, 2], yr: [0, 3], xl: 'Kolbenweg x / mm', yl: 'Öffnungsquerschnitt', yt: [[0, '0']], series: [{ f: (x) => Math.max(0, x - s.ue), c: C.press, l: 'P → A' }, { f: (x) => Math.max(0, -x - s.ue), c: C.tank, l: 'A → T' }], v: [[s.x, C.ink]] };
          default: return false;
        }
      },
    }],
    merke: ['Benennung der Wegeventile: Zahl der Anschlüsse / Zahl der Stellungen, z. B. 4/3-Wegeventil.', 'Jedes Kästchen im Schaltzeichen ist eine Schaltstellung. Die Leitungen werden an der Ruhestellung gezeichnet.', 'Druckbegrenzungsventil: in Ruhe geschlossen, Steuerleitung vom Zulauf. Druckreduzierventil: in Ruhe offen, Steuerleitung vom Ausgang.', 'Volumenströme und Drücke sind Beispielwerte.'],
  });
})();
