/* Kapitel 2: Elektromagnetische Direktantriebe, feldorientierte Regelung */
(function () {
  'use strict';
  const EA = window.EA, { clamp, n, mod, sgn, RAD } = EA;

  /* ---------------- Direktantriebe ---------------- */
  const MU0 = 4e-7 * Math.PI, lin = (s) => s.bau !== 'tauch';
  const kr = (s) => { const B = s.chi * s.B, t = s.tau / 1000, l = s.l / 1000, FP = B * l * s.A * 100 * t, FAP = (B * B * t * l) / 2 / MU0; return { B, FP, F: s.nP * FP, FAP, FA: s.nP * FAP, v: (2 * s.tau * s.f) / 1000 }; };
  const Itau = (s) => s.Imax * Math.sin(2 * Math.PI * 0.5 * s.t), Ftau = (s) => s.BL * s.N * 0.1 * Itau(s);
  EA.add({
    id: 'direktantriebe', kap: 2, kurz: 'Direktantriebe', titel: 'Elektromagnetische Direktantriebe: Linearmotor und Tauchspule', uebung: '2.5', thumb: { werte: {}, t: 1.5 },
    ctl: [
      { h: 'Bauform', it: [{ ty: 'seg', k: 'bau', v: 'flach', o: [['flach', 'Flachmotor'], ['u', 'U-förmig'], ['tub', 'Tubular'], ['tauch', 'Tauchspule']] }] },
      { h: 'Linearmotor', vis: lin, it: [{ ty: 'range', k: 'f', v: 5, l: 'Frequenz $f$', min: 0, max: 25, st: 0.5, d: 1, u: 'Hz' }, { ty: 'range', k: 'tau', v: 20, l: 'Polteilung $τ_P$', min: 10, max: 40, st: 1, u: 'mm' }, { ty: 'range', k: 'nP', v: 22, l: 'Anzahl Pole $n_P$', min: 4, max: 40, st: 2 }, { ty: 'range', k: 'l', v: 180, l: 'Leiterlänge $l$', min: 50, max: 300, st: 10, u: 'mm' }, { ty: 'range', k: 'A', v: 600, l: 'Strombelag $A_I$', min: 0, max: 1000, st: 50, u: 'A/cm' }, { ty: 'range', k: 'B', v: 1.2, l: 'Max. Flussdichte $B̂$', min: 0.4, max: 1.4, st: 0.05, d: 2, u: 'T' }, { ty: 'range', k: 'chi', v: 0.8, l: 'Korrekturfaktor $χ_B$', min: 0.5, max: 1, st: 0.05, d: 2 }, { ty: 'chk', k: 'welle', v: true, l: 'Wanderfeld anzeigen' }, { ty: 'hint', t: 'Startwerte aus Übung 2.5. Bewegung in Zeitlupe 1 : 5.' }] },
      { h: 'Tauchspule', vis: (s) => !lin(s), it: [{ ty: 'range', k: 'Imax', v: 3, l: 'Stromamplitude $Î$', min: 0, max: 6, st: 0.5, d: 1, u: 'A' }, { ty: 'range', k: 'BL', v: 0.8, l: 'Flussdichte im Luftspalt $B_L$', min: 0.2, max: 1.2, st: 0.05, d: 2, u: 'T' }, { ty: 'range', k: 'N', v: 50, l: 'Effektive Windungszahl $N_{eff}$', min: 10, max: 100, st: 5 }, { ty: 'hint', t: 'Die Auslenkung folgt hier der Kraft, wie bei einer federnd aufgehängten Lautsprecherspule.' }] },
    ],
    init(s) { s.x = 0; s.dir = 1; },
    step(s, dt) { if (lin(s)) { const v = kr(s).v * 1000 * 3 / 5; if (s.x > 285) s.dir = -1; if (s.x < -285) s.dir = 1; s.x += s.dir * v * dt * (20 / s.tau); } EA.rec(s, { i: Itau(s), F: Ftau(s) }, 6); },
    draw(g, s) {
      const C = g.c, T = 60, k = kr(s);
      const mag = (y, h, off = 0, flip = 0, x0 = 30, x1 = 930) => g.clip(x0, y, x1 - x0, h, () => { for (let j = Math.floor((x0 - off) / T); j * T + off < x1; j++) { const N = mod(j + flip, 2) === 0; g.rect(j * T + off, y, T, h, { fill: N ? C.N : C.S, c: C.bg, w: 1.5 }); g.text(N ? 'N' : 'S', j * T + off + T / 2, y + h / 2, { al: 'c', c: '#fff', b: 1, size: 17 }); } });
      const names = ['U', 'W', 'V', 'U', 'W', 'V'], sg = [1, -1, 1, -1, 1, -1], cols = [C.U, C.W, C.V, C.U, C.W, C.V], amp = Math.min(1, s.A / 700);
      const spulen = (X, y, rel, inv, txt = 1) => { for (let q = 0; q < 12; q++) { const x = X - 120 + q * 20 + 10, i = Math.sin((Math.PI * (x - rel)) / T) * s.dir * amp * inv; g.cond(x, y, 8, Math.abs(i) < 0.08 ? 0 : i, { c: cols[q % 6], w: 2.2 }); if (txt) g.text((sg[q % 6] < 0 ? '−' : '') + names[q % 6], x, y + txt * 20, { al: 'c', size: 12, c: cols[q % 6], b: 1 }); } };
      const vpf = (X, y) => { if (s.f > 0) { const L = s.dir * clamp(k.v * 260, 24, 150); g.arrow(X, y, X + L, y, { c: C.green, w: 4 }); g.m('v_{Mo}', X + L + s.dir * 26, y, { al: 'c', c: C.green, size: 20 }); } };
      const X = 480 + s.x;
      if (s.bau === 'flach') {
        g.hatch(30, 368, 900, 40, { d: 9 }); g.text('Maschinenbett', 40, 430, { size: 15, c: C.ink2 }); mag(334, 34);
        if (s.welle && s.A) { const p = []; for (let x = X - 150; x <= X + 150; x += 3) p.push([x, 305 - 13 * s.dir * amp * Math.sin((Math.PI * (x - 0)) / T)]); g.poly(p, { c: C.V, w: 2.2 }); }
        g.rect(X - 135, 190, 270, 95, { fill: C.fill2, w: 1.8, r: 4 }); g.text('Primärteil (bewegt)', X, 207, { al: 'c', size: 15, b: 1 }); spulen(X, 266, 0, 1, -1); vpf(X, 165);
        const LA = clamp(k.FA / 420, 0, 90); const xa = X - s.dir * 170; g.arrow(xa, 240, xa, 240 + LA, { c: C.mag, w: 4 }); g.m('F_{A}', xa, 222, { al: 'c', c: C.mag, size: 20 }); const LF = s.dir * clamp(k.F / 60, 0, 110); if (Math.abs(LF) > 5) { const a = X + s.dir * 137; g.arrow(a, 235, a + LF, 235, { c: C.red, w: 5 }); g.m('F_{Mo}', a + LF / 2, 214, { al: 'c', c: C.red, size: 20 }); }
        g.text('Permanentmagnete', 40, 318, { size: 14, c: C.ink2 }); g.arrow(480 + 0, 455, 540, 455, { both: true, w: 1.4 }); g.m('τ_{P}', 510, 474, { al: 'c' }); g.line(480, 410, 480, 462, { c: C.muted, w: 1 }); g.line(540, 410, 540, 462, { c: C.muted, w: 1 });
      } else if (s.bau === 'u') {
        g.hatch(30, 150, 900, 30, { d: 9 }); mag(180, 34, 0, 1); mag(326, 34, 0, 0); // gegenüber liegen ungleichnamige Pole
        g.hatch(30, 360, 900, 30, { d: 9 }); g.rect(X - 130, 240, 260, 60, { fill: C.fill, w: 1.8, r: 4 }); spulen(X, 262, 0, 1, 1); vpf(X, 118);
        const LF = s.dir * clamp(k.F / 60, 0, 110); if (Math.abs(LF) > 5) { const a = X + s.dir * 132; g.arrow(a, 270, a + LF, 270, { c: C.red, w: 5 }); g.m('F_{Mo}', a + LF / 2, 250, { al: 'c', c: C.red, size: 20 }); }
        g.arrow(X - 150, 238, X - 150, 220, { c: C.mag, w: 3.5 }); g.arrow(X - 150, 302, X - 150, 320, { c: C.mag, w: 3.5 }); g.text('Permanentmagnete auf beiden Seiten, eisenloser Wicklungsteil dazwischen', 480, 425, { al: 'c', size: 16, c: C.ink2 });
      } else if (s.bau === 'tub') {
        const o = s.x; g.hatch(330, 165, 300, 32, { d: 9 }); g.hatch(330, 353, 300, 32, { d: 9 }); g.rect(330, 197, 300, 42, { fill: C.fill, w: 1.6 }); g.rect(330, 311, 300, 42, { fill: C.fill, w: 1.6 }); mag(246, 58, 480 + o, 0, 480 + o - 420, 480 + o + 420); spulen(480, 226, 480 + o, -1, -1); spulen(480, 324, 480 + o, 1, 1); // Gegenkraft wirkt auf den Läufer
        if (s.f > 0) { const L = s.dir * clamp(k.v * 260, 24, 150); g.arrow(480, 425, 480 + L, 425, { c: C.green, w: 4 }); g.m('v_{Mo}', 480 + L + s.dir * 28, 425, { al: 'c', c: C.green, size: 20 }); } g.text('Zylindrischer Stator (feststehend)', 480, 145, { al: 'c', size: 16, c: C.ink2 }); g.text('Läufer mit Permanentmagneten', 480, 460, { al: 'c', size: 16, c: C.ink2 });
      } else {
        const F = Ftau(s), x = clamp(F * 4.2, -56, 56), cy = 260; g.rect(150, 90, 40, 340, { fill: C.fill2, w: 1.8 }); g.rect(190, 90, 260, 50, { fill: C.fill2, w: 1.8 }); g.rect(190, 380, 260, 50, { fill: C.fill2, w: 1.8 }); g.rect(190, cy - 72, 260, 144, { fill: C.fill2, w: 1.8 }); g.text('Joch', 320, cy, { al: 'c', size: 17 });
        [[140, 1], [350, -1]].forEach(([y, q]) => { g.rect(330, y, 120, 30, { fill: q > 0 ? C.N : C.S }); g.text('Magnet', 390, y + 15, { al: 'c', c: '#fff', size: 15, b: 1 }); for (let j = 0; j < 4; j++) { const X_ = 345 + j * 30, a = q > 0 ? y + 30 : y; g.arrow(X_, a, X_, a + 12 * q, { c: C.N, w: 1.2, s: 7 }); } });
        g.rect(300 + x, 174, 370, 9, { fill: C.V, w: 1.2 }); g.rect(300 + x, 337, 370, 9, { fill: C.V, w: 1.2 }); g.rect(660 + x, 174, 14, 172, { fill: C.V, w: 1.2 }); const i = Itau(s) / Math.max(1, s.Imax); for (let j = 0; j < 8; j++) { g.cond(338 + j * 14 + x, 178, 6, -i, { c: C.V, w: 1.5 }); g.cond(338 + j * 14 + x, 342, 6, i, { c: C.V, w: 1.5 }); }
        const L = clamp(F * 7, -120, 120); if (Math.abs(L) > 4) { const a = 675 + x; g.arrow(L > 0 ? a : a - L, cy, L > 0 ? a + L : a, cy, { c: C.red, w: 5 }); } g.m('F_{Mo}', 765, cy - 34, { al: 'c', c: C.red, size: 22 }); g.text('Tauchspule (bewegt)', 590, 155, { al: 'c', size: 16, c: C.ink2 }); g.m(`F_{Mo} = B_{L} · N_{eff} · l · I = ${n(F, 1)} N`, 480, 480, { al: 'c', size: 22 });
      }
      if (lin(s)) { g.m(`v_{Mo} = 2 · τ_{P} · f = ${n(k.v, 2)} m/s`, 60, 46, { size: 23, c: C.green }); g.m(`F_{Mo} = ${n(k.F / 1000, 2)} kN`, 480, 46, { size: 23, c: C.red }); g.m(s.bau === 'flach' ? `F_{A} = ${n(k.FA / 1000, 1)} kN` : 'F_{A} hebt sich auf', 720, 46, { size: 23, c: C.mag }); if (s.bau === 'flach') g.text(`Die Anziehungskraft ist ${n(k.F ? k.FA / k.F : 0, 1)}-mal so groß wie die Motorkraft und belastet die Führung.`, 480, 510, { al: 'c', size: 16, c: C.ink2 }); else g.text('Symmetrischer Aufbau: Die Anziehungskräfte beider Seiten heben sich auf.', 480, 500, { al: 'c', size: 16, c: C.ink2 }); }
    },
    info(s) { if (!lin(s)) return [['Strom $I$', n(Itau(s), 2), 'A'], ['Motorkraft $F_{Mo}$', n(Ftau(s), 1), 'N'], ['Kraftkonstante $c_F$', n(s.BL * s.N * 0.1, 2), 'N/A']]; const k = kr(s); return [['Geschwindigkeit $v_{Mo}$', n(k.v, 2), 'm/s'], ['Äquiv. Flussdichte $B̄$', n(k.B, 2), 'T'], ['Kraft pro Pol $F_P$', n(k.FP, 1), 'N'], ['Motorkraft $F_{Mo}$', n(k.F / 1000, 2), 'kN'], ['Anziehungskraft pro Pol $F_{AP}$', n(k.FAP / 1000, 2), 'kN'], ['Resultierende Anziehungskraft', s.bau === 'flach' ? n(k.FA / 1000, 1) : '0', 'kN']]; },
    plots: [{ h: 'Strom und Motorkraft', cfg: (s, C) => { const m = Math.max(4, s.BL * s.N * 0.1 * s.Imax * 1.15); return !lin(s) && EA.tp(s, 6, [-m, m], [['i', C.V, 'I / A'], ['F', C.red, 'F_{Mo} / N']]); } }],
    formeln: ['v_{Mo} = 2 τ_P f', 'B̄ = χ_B B̂,   A_I = \\frac{N_P I}{τ_P}', 'F_P = A_I τ_P χ_B B̂ l,   F_{Mo} = n_P F_P', 'F_{AP} = \\frac{χ_B^2 B̂^2}{2 μ_0} τ_P l', 'F_{Mo} = B_L N_{eff} l I = c_F I   \\t{(Tauchspule)}', ['Tauchspule: Leiterlänge einer Schleife $l$ = 0,1 m angenommen.']],
    merke: ['Beim Linearmotor entsteht statt eines Drehfelds ein Wanderfeld.', 'Flachmotor: hohe Anziehungskräfte durch den Eisenrückschluss. Bei symmetrischem Aufbau heben sie sich auf.', 'Tauchspule: kleine bewegte Masse, höchste Dynamik, kleine Verfahrwege.'],
  });

  /* ---------------- Feldorientierte Regelung (Maschine aus Übung 3.5) ---------------- */
  const Q = { zP: 3, R: 0.5, L: 0.004, Psi: 0.15, J: 0.003, Umax: 190, Imax: 18 }, rpm = 60 / (2 * Math.PI);
  EA.add({
    id: 'feldorientierte-regelung', kap: 2, kurz: 'Feldorientierte Regelung', titel: 'Feldorientierte Regelung einer PMSM', uebung: '3.5', W: 1040, H: 600, thumb: { werte: { ML: 5 }, t: 6 },
    ctl: [
      { h: 'Sollwerte', it: [{ ty: 'range', k: 'nS', v: 1000, l: 'Solldrehzahl $n_{soll}$', min: -3000, max: 4500, st: 100, u: 'min⁻¹' }, { ty: 'range', k: 'idS', v: 0, l: '$i_{d,soll}$', min: -15, max: 5, st: 0.5, d: 1, u: 'A' }, { ty: 'range', k: 'ML', v: 3, l: 'Lastmoment $M_L$', min: 0, max: 10, st: 0.5, d: 1, u: 'Nm' }] },
      { h: 'Szenarien', it: [{ ty: 'btns', o: [['Übung 3.5: 2000 min⁻¹, 9 Nm', (s) => Object.assign(s, { nS: 2000, ML: 9, idS: 0 })], ['Reversieren', (s) => (s.nS = -s.nS || 1000)], ['4500 min⁻¹ ohne Feldschwächung', (s) => Object.assign(s, { nS: 4500, ML: 1, idS: 0 })], ['4500 min⁻¹ mit Feldschwächung', (s) => Object.assign(s, { nS: 4500, ML: 1, idS: -10 })]] }] },
      { h: 'Anzeige', it: [{ ty: 'seg', k: 'ko', v: 'dq', l: 'Zerlegung des Stromzeigers', o: [['uvw', 'U, V, W'], ['ab', 'α, β'], ['dq', 'd, q']] }, { ty: 'seg', k: 'zl', v: 100, l: 'Zeitlupe', o: [[25, '1 : 25'], [100, '1 : 100'], [400, '1 : 400']] }] },
    ],
    init(s) { Object.assign(s, { id: 0, iq: 0, w: 0, th: 20 * RAD, Iw: 0, Id: 0, Iq: 0, ud: 0, uq: 0, iqS: 0, sat: false, r: { t: 0, h: [] } }); },
    step(s, dt) {
      const T = dt / s.zl, N = Math.max(1, Math.ceil(T / 2e-5)), h = T / N;
      for (let k = 0; k < N; k++) {
        const e = s.nS / rpm - s.w, KP = 0.45, KI = 14; let q = KP * e + s.Iw; const ql = clamp(q, -Q.Imax, Q.Imax); if (q === ql && !s.sat) s.Iw += KI * e * h; s.iqS = ql;
        const we = Q.zP * s.w, ed = s.idS - s.id, eq = ql - s.iq; let ud = 6 * ed + s.Id - we * Q.L * s.iq, uq = 6 * eq + s.Iq + we * (Q.L * s.id + Q.Psi); const a = Math.hypot(ud, uq); s.sat = a > Q.Umax; if (s.sat) { const ld = clamp(ud, -Q.Umax * 0.95, Q.Umax * 0.95); uq = sgn(uq) * Math.sqrt(Q.Umax ** 2 - ld ** 2); ud = ld; } else { s.Id += 750 * ed * h; s.Iq += 750 * eq * h; } s.ud = ud; s.uq = uq;
        s.id += ((ud - Q.R * s.id + we * Q.L * s.iq) / Q.L) * h; s.iq += ((uq - Q.R * s.iq - we * (Q.L * s.id + Q.Psi)) / Q.L) * h;
        const M = 1.5 * Q.zP * Q.Psi * s.iq; if (Math.abs(s.w) < 0.05 && Math.abs(M) <= s.ML) s.w = 0; else { const w = s.w + ((M - s.ML * (sgn(s.w) || sgn(M))) / Q.J) * h; s.w = s.w && sgn(w) !== sgn(s.w) ? 0 : w; } s.th += Q.zP * s.w * h;
      }
      s.r.t += T * 1000; const i = uvw(s); EA.rec(s.r, { u: i[0], v: i[1], w: i[2], d: s.id, q: s.iq, qs: s.iqS, n: s.w * rpm, ns: s.nS, M: 1.5 * Q.zP * Q.Psi * s.iq }, 40 * (s.zl < 100 ? 3 : s.zl > 100 ? 0.5 : 1));
    },
    draw(g, s) {
      const C = g.c, ox = 262, oy = 300, k = 11, R = 205, th = s.th, i = uvw(s), ia = s.id * Math.cos(th) - s.iq * Math.sin(th), ib = s.id * Math.sin(th) + s.iq * Math.cos(th);
      const P = (a, b) => [ox + a * k, oy - b * k], ax = (w, r0, r1) => [ox + r0 * Math.cos(w), oy - r0 * Math.sin(w), ox + r1 * Math.cos(w), oy - r1 * Math.sin(w)];
      g.circ(ox, oy, R, { c: C.line2, w: 1.4 }); [['U', 0, C.U], ['V', 120, C.V], ['W', 240, C.W]].forEach(([t, w, c]) => { g.line(...ax(w * RAD, 0, R + 4), { c, w: 1.2, dash: [3, 4] }); g.at(ox + R * Math.cos(w * RAD), oy - R * Math.sin(w * RAD), -w, () => g.rect(-13, -9, 26, 18, { fill: c })); const q = ax(w * RAD, 0, R + 30); g.text(t, q[2], q[3], { al: 'c', b: 1, size: 18, c }); });
      g.arrow(ox - R, oy, ox + R - 18, oy, { c: C.muted, w: 1.2 }); g.arrow(ox, oy + R, ox, oy - R - 14, { c: C.muted, w: 1.2 }); g.m('α', ox + R - 34, oy + 16, { c: C.muted, size: 20 }); g.m('β', ox + 10, oy - R - 10, { c: C.muted, size: 20 });
      g.alpha(0.85, () => g.at(ox, oy, -th / RAD, () => { g.rect(0, -13, 52, 26, { fill: C.N }); g.rect(-52, -13, 52, 26, { fill: C.S }); }));
      [['d', th, C.green], ['q', th + Math.PI / 2, C.red]].forEach(([t, w, c]) => { g.arrow(...ax(w, 0, R - 14), { c, w: 1.8, dash: [8, 5] }); const q = ax(w, 0, R - 2); g.m(t, q[2] - 16 * Math.sin(w), q[3] - 16 * Math.cos(w), { al: 'c', c, size: 23, bg: true }); });
      const O = [ox, oy], I = P(ia, ib), Lz = Math.hypot(ia, ib) > 0.3;
      if (s.ko === 'dq') { const D = P(s.id * Math.cos(th), s.id * Math.sin(th)), QQ = P(-s.iq * Math.sin(th), s.iq * Math.cos(th)); g.line(...D, ...I, { c: C.muted, w: 1.2, dash: [4, 4] }); g.line(...QQ, ...I, { c: C.muted, w: 1.2, dash: [4, 4] }); g.arrow(...O, ...D, { c: C.green, w: 5 }); g.arrow(...O, ...QQ, { c: C.red, w: 5 }); }
      else if (s.ko === 'ab') { const A = P(ia, 0), B = P(0, ib); g.line(...A, ...I, { c: C.muted, w: 1.2, dash: [4, 4] }); g.line(...B, ...I, { c: C.muted, w: 1.2, dash: [4, 4] }); g.arrow(...O, ...A, { c: C.accent, w: 5 }); g.arrow(...O, ...B, { c: C.mag, w: 5 }); g.m('i_{α}', A[0], A[1] + 22, { al: 'c', c: C.accent, size: 20 }); g.m('i_{β}', B[0] - 20, B[1], { al: 'c', c: C.mag, size: 20 }); }
      else { let a = O; i.forEach((v, q) => { const w = q * 120 * RAD, z = [a[0] + v * k * (2 / 3) * Math.cos(w), a[1] - v * k * (2 / 3) * Math.sin(w)]; g.arrow(...a, ...z, { c: [C.U, C.V, C.W][q], w: 4 }); a = z; }); }
      if (Lz) { g.arrow(...O, ...I, { c: C.ink, w: s.ko === 'dq' && Math.abs(s.id) < 0.5 ? 2.4 : 4 }); const L = Math.hypot(I[0] - ox, I[1] - oy); g.m('\\u{i}', I[0] + ((I[0] - ox) / L) * 20, I[1] + ((I[1] - oy) / L) * 20, { al: 'c', size: 24, bg: true }); }
      g.m(`φ_{R} = ${n(mod(th / RAD, 360), 0)}°`, 16, 26, { size: 19 });
      // Blockschaltbild (vereinfacht nach Vorlesung, ohne Lageregler)
      const B = (x, y, w, h, t, f) => { g.rect(x, y, w, h, { fill: f || C.fill, w: 1.6 }); g.lines(t, x + w / 2, y + h / 2 - (t.length - 1) * 9, { al: 'c', size: 14, lh: 18 }); }, A = (...p) => { g.poly(p.slice(0, -1).concat([p[p.length - 1]]), { w: 1.7 }); const a = p[p.length - 2], b = p[p.length - 1]; g.head(b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), 10); }, S = (x, y) => g.circ(x, y, 8, { fill: C.bg, w: 1.6 });
      const gr = EA.dark() ? '#1f4a33' : '#ccf3cc', bl = EA.dark() ? '#2b3466' : '#cfd0f2', m = (t, x, y, o) => g.m(t, x, y, Object.assign({ al: 'c', size: 16 }, o));
      A([505, 92], [532, 92]); S(540, 92); B(560, 70, 56, 44, ['PI-', 'Regler']); A([548, 92], [560, 92]); A([616, 92], [646, 92]); S(654, 92); B(674, 70, 56, 44, ['PI-', 'Regler']); A([662, 92], [674, 92]); S(654, 162); A([612, 162], [646, 162]); B(674, 140, 56, 44, ['PI-', 'Regler']); A([662, 162], [674, 162]);
      B(764, 62, 62, 130, ['Park', 'invers'], gr); B(850, 62, 62, 130, ['Clarke', 'invers'], bl); B(936, 62, 76, 130, ['PWM +', 'Wechsel-', 'richter']); A([730, 92], [764, 92]); A([730, 162], [764, 162]); A([826, 92], [850, 92]); A([826, 162], [850, 162]); [82, 127, 172].forEach((y) => A([912, y], [936, y]));
      m('n_{soll}', 512, 74); m('i_{q,soll}', 634, 60, { size: 15 }); m('i_{d,soll}', 594, 146, { size: 15 }); m('u_{q}', 747, 78); m('u_{d}', 747, 148); m('u_{α}', 838, 78, { size: 14 }); m('u_{β}', 838, 148, { size: 14 });
      g.rect(944, 236, 60, 62, { fill: C.fill2, w: 1.8, r: 6 }); g.rect(966, 224, 16, 12, { fill: C.fill }); g.text('PSM', 974, 260, { al: 'c', b: 1 }); g.rect(944, 298, 60, 22, { fill: C.accent }); g.text('Encoder', 974, 309, { al: 'c', size: 12, c: EA.dark() ? '#062a28' : '#fff' }); [958, 974, 990].forEach((x) => A([x, 192], [x, x === 974 ? 224 : 236]));
      B(850, 224, 62, 58, ['Clarke'], bl); B(764, 224, 62, 58, ['Park'], gr); A([958, 206], [926, 206], [926, 242], [912, 242]); A([974, 214], [932, 214], [932, 264], [912, 264]); A([850, 240], [826, 240]); A([850, 266], [826, 266]); m('i_{α}', 838, 226, { size: 14 }); m('i_{β}', 838, 280, { size: 14 });
      A([764, 240], [640, 240], [640, 106], [654, 106], [654, 100]); A([764, 266], [654, 266], [654, 170]); m('i_{q}', 744, 226); m('i_{d}', 744, 254); A([974, 320], [974, 346], [795, 346], [795, 282]); A([795, 346], [540, 346], [540, 100]); m('φ_{R}', 812, 312); m('n_{ist}', 562, 330); g.circ(795, 346, 3.5, { fill: C.ink });
      // Aktuelle Werte
      const M = 1.5 * Q.zP * Q.Psi * s.iq, z = (x, y, t, v, u, c) => { g.m(t, x, y, { size: 19, c }); g.m(`= ${v} ${u}`, x + 38, y, { size: 19 }); }; g.line(505, 376, 1015, 376, { c: C.line2, w: 1 });
      z(510, 402, 'i_{d}', n(s.id, 1), 'A', C.green); z(510, 434, 'i_{q}', n(s.iq, 1), 'A', C.red); z(680, 402, 'u_{d}', n(s.ud, 0), 'V'); z(680, 434, 'u_{q}', n(s.uq, 0), 'V'); z(850, 402, 'n', n(s.w * rpm, 0), 'min^{−1}'); z(850, 434, 'M', n(M, 2), 'Nm');
      g.lines(s.sat ? ['Spannungsgrenze erreicht: Die Solldrehzahl lässt sich', 'nur mit negativem i_{d} (Feldschwächung) halten.'] : ['Im mitrotierenden d,q-Koordinatensystem sind die Ströme', 'stationär konstant. Nur i_{q} erzeugt Drehmoment.'], 510, 480, { size: 16, c: s.sat ? C.red : C.ink2 });
      g.m('|\\u{u}|', 510, 545, { size: 19 }); g.rect(550, 536, 300, 18, { fill: C.fill, c: C.line2, w: 1 }); g.rect(550, 536, 300 * clamp(Math.hypot(s.ud, s.uq) / Q.Umax, 0, 1), 18, { fill: s.sat ? C.red : C.accent }); g.text(`${n(Math.hypot(s.ud, s.uq), 0)} / ${Q.Umax} V`, 862, 545, { size: 15 });
    },
    info(s) { return [['Elektrische Kreisfrequenz $ω_{el}$', n(Q.zP * s.w, 0), 'rad/s'], ['Drehzahl $n_{Mo}$', n(s.w * rpm, 0), 'min⁻¹'], ['Drehmoment $M_{Mo}$', n(1.5 * Q.zP * Q.Psi * s.iq, 2), 'Nm'], ['$i_{q,soll}$', n(s.iqS, 2), 'A'], ['$u_d$', n(s.ud, 1), 'V'], ['$u_q$', n(s.uq, 1), 'V'], ['Spannungsgrenze', s.sat ? '<span class="fail">erreicht</span>' : 'nicht erreicht']]; },
    plots: (() => { const F = (s) => 40 * (s.zl < 100 ? 3 : s.zl > 100 ? 0.5 : 1), o = { xl: 't / ms' }; return [{ h: 'Strangströme', cfg: (s, C) => EA.tp(s.r, F(s), [-20, 20], [['u', C.U, 'i_{U}'], ['v', C.V, 'i_{V}'], ['w', C.W, 'i_{W} / A']], o) }, { h: 'Ströme in $d,q$-Koordinaten', cfg: (s, C) => EA.tp(s.r, F(s), [-20, 20], [['d', C.green, 'i_{d}'], ['qs', C.muted, 'i_{q,soll}', 1], ['q', C.red, 'i_{q} / A']], o) }, { h: 'Drehzahl', cfg: (s, C) => EA.tp(s.r, F(s), [Math.min(0, s.nS, ...s.r.h.map((e) => e.n)) - 200, Math.max(1500, s.nS, ...s.r.h.map((e) => e.n)) * 1.1], [['ns', C.muted, 'Soll', 1], ['n', C.N, 'Ist / min^{−1}']], Object.assign({ lm: 54 }, o)) }]; })(),
    formeln: ['u_d = R i_d + L_d \\frac{\\t{d}i_d}{\\t{d}t} − ω_{el} L_q i_q', 'u_q = R i_q + L_q \\frac{\\t{d}i_q}{\\t{d}t} + ω_{el} L_d i_d + ω_{el} Ψ_{pm}', 'M_{Mo} = \\frac{3}{2} z_P Ψ_{pm} i_q   \\t{für} L_d = L_q', 'ω_{el} = z_P · ω_{Mo}', ['$z_P$ = 3, $R$ = 0,5 Ω, $L_d = L_q$ = 4 mH, $Ψ_{pm}$ = 0,15 Vs (Übung 3.5). Angenommen: $J$ = 0,003 kg m², Spannungsgrenze 190 V, Stromgrenze 18 A.']],
    merke: ['Clarke-Transformation: drei Strangströme → $α,β$ (ruhend). Park-Transformation: $α,β$ → $d,q$ (mit dem Rotor umlaufend).', 'Stationär sind $i_d$ und $i_q$ Gleichgrößen, daher genügen PI-Regler.', 'Nur die q-Komponente erzeugt ein Drehmoment; $i_d$ < 0 schwächt das Feld und ermöglicht höhere Drehzahlen.'],
  });
  function uvw(s) { return [0, 120, 240].map((d) => s.id * Math.cos(s.th - d * RAD) - s.iq * Math.sin(s.th - d * RAD)); }
})();
