/* ElAnAk – Kern: Modulverwaltung, Bedienelemente, Zeichenfunktionen, Diagramme.
   Ein Beispiel (Modul) wird mit EA.add({...}) angemeldet:
     id, kap (1–4), titel, kurz, uebung        Stammdaten (id = Direktlink #id)
     W, H                                      Größe der Zeichenfläche in Zeicheneinheiten
     ctl: [{h, it: [...]}]                     Bedienelemente (range, seg, sel, chk, btns, hint)
     init(s), step(s, dt), draw(g, s)          Zustand anlegen, simulieren, zeichnen
     info(s), formeln, merke, plots            Kennwerte, Formeln, Merksätze, Diagramme
     hit(s, x, y, typ)                         Maus/Touch in Zeicheneinheiten (typ: down, move, up)
     thumb: {werte, t}                         Zustand und Simulationszeit für das Vorschaubild */
(function () {
  'use strict';
  const EA = (window.EA = { mods: [], KAP: ['', 'Grundlagen', 'Elektrische Antriebstechnik', 'Fluidtechnik', 'Unkonventionelle Aktoren'] });
  EA.add = (m) => EA.mods.push(Object.assign({ W: 960, H: 540, ctl: [], plots: [], formeln: [], merke: [] }, m));

  /* ---------- Farben: Pole, Stränge und Drücke wie in den Vorlesungsfolien ---------- */
  EA.PAL = {
    light: { bg: '#fcfcfb', ink: '#0b0b0b', ink2: '#52514e', muted: '#77756f', line: '#e4e3dc', line2: '#b9b8ad', fill: '#e9e9e4', fill2: '#d2d2cb', N: '#0b6fb8', S: '#d9531e', U: '#1a1a1a', V: '#e68a00', W: '#1c8ad6', accent: '#2a78d6', wash: '#dbe9fa', red: '#e2001a', green: '#0f8a3c', mag: '#c62fc0', blue: '#2036e8', yel: '#f3c33c', press: '#d92b2b', tank: '#2a78d6', pilot: '#e68a00', white: '#ffffff', skin: '#f2c9a5', skin2: '#b9825a' },
    dark: { bg: '#161a20', ink: '#e4e8ef', ink2: '#bcc5d3', muted: '#8f9aab', line: '#2b323d', line2: '#566072', fill: '#2c333f', fill2: '#414b5a', N: '#2f8fd8', S: '#e8683a', U: '#e4e8ef', V: '#f5a52b', W: '#4aa8f0', accent: '#19b6ae', wash: '#17383c', red: '#ff5a66', green: '#3fc46d', mag: '#ea6be3', blue: '#8492ff', yel: '#f3c33c', press: '#ff5f5a', tank: '#4aa8f0', pilot: '#f5a52b', white: '#ffffff', skin: '#d9a982', skin2: '#8a5d3d' },
  };
  EA.dark = () => document.documentElement.dataset.theme === 'dark';

  /* ---------- Zahlen, Formelsatz ---------- */
  EA.n = (x, d = 1) => (Number.isFinite(x) ? (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'min2' }).replace('-', '−') : '–');
  EA.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  EA.mod = (x, m) => ((x % m) + m) % m;
  EA.sgn = (x) => (x > 0) - (x < 0);
  const RAD = (EA.RAD = Math.PI / 180);
  // Mini-Formelsatz: _{..} ^{..} \frac{a}{b} \sqrt{..} \u{..} (komplexer Zeiger) \t{..} (aufrecht)
  const group = (s, i) => { if (s[i] !== '{') return [s[i] || '', i + 1]; let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') d++; if (s[j] === '}' && --d === 0) break; } return [s.slice(i + 1, j), j + 1]; };
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  EA.f = (s, up) => {
    let o = '', i = 0;
    while (i < s.length) {
      const r = s.slice(i);
      let a, b, m;
      if (r.startsWith('\\frac')) { [a, i] = group(s, i + 5); [b, i] = group(s, i); o += `<span class="frac"><span>${EA.f(a)}</span><span>${EA.f(b)}</span></span>`; }
      else if (r.startsWith('\\sqrt')) { [a, i] = group(s, i + 5); o += `√<span class="sqrt">${EA.f(a)}</span>`; }
      else if (r.startsWith('\\u{')) { [a, i] = group(s, i + 2); o += `<span class="ul">${EA.f(a)}</span>`; }
      else if (r.startsWith('\\t{')) { [a, i] = group(s, i + 2); o += esc(a); }
      else if (s[i] === '_') { [a, i] = group(s, i + 1); o += `<sub>${EA.f(a, true)}</sub>`; }
      else if (s[i] === '^') { [a, i] = group(s, i + 1); o += `<sup>${EA.f(a, true)}</sup>`; }
      else if ((m = r.match(/^[A-Za-zα-ωϑΔΦΨΣÄÖÜäöüß̂]+/))) { const w = m[0]; o += !up && (w.length === 1 || /^[α-ωϑΔΦΨ]/.test(w)) ? `<i class="mi">${w}</i>` : w; i += w.length; }
      else { o += esc(s[i]); i++; }
    }
    return o;
  };

  /* ---------- Zeichenfläche ---------- */
  class G {
    constructor(ctx, pal) { this.x = ctx; this.c = pal; this.dunkel = pal === EA.PAL.dark; } // dunkel: Schema dieser Zeichnung, bei Vorschaubildern unabhängig von der Seite
    st(o = {}) { const x = this.x; x.lineWidth = o.w || 1.6; x.strokeStyle = o.c || this.c.ink; x.setLineDash(Array.isArray(o.dash) ? o.dash : o.dash ? [6, 4] : []); x.lineCap = o.cap || 'butt'; x.lineJoin = 'round'; }
    end(o) { if (o.fill) { this.x.fillStyle = o.fill; this.x.fill(); } if (o.c !== null && (o.c || o.w || !o.fill)) { this.st(o); this.x.stroke(); } this.x.setLineDash([]); }
    alpha(a, fn) { this.x.save(); this.x.globalAlpha *= a; fn(); this.x.restore(); }
    at(x, y, deg, fn) { this.x.save(); this.x.translate(x, y); this.x.rotate(deg * RAD); fn(); this.x.restore(); }
    clip(x, y, w, h, fn) { this.x.save(); this.x.beginPath(); this.x.rect(x, y, w, h); this.x.clip(); fn(); this.x.restore(); }
    line(a, b, c, d, o) { this.x.beginPath(); this.x.moveTo(a, b); this.x.lineTo(c, d); this.st(o); this.x.stroke(); this.x.setLineDash([]); }
    poly(p, o = {}) { if (p.length < 2) return; this.x.beginPath(); p.forEach((q, i) => (i ? this.x.lineTo(q[0], q[1]) : this.x.moveTo(q[0], q[1]))); if (o.close || o.fill) this.x.closePath(); this.end(o); }
    /* Linienzug mit gerundeten Ecken */
    weg(p, r = 12, o = {}) { const X = this.x, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); X.beginPath(); X.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) X.arcTo(...p[i], ...p[i + 1], Math.min(r, d(p[i - 1], p[i]) / 2, d(p[i], p[i + 1]) / 2)); X.lineTo(...p[p.length - 1]); this.end(o); }
    rect(x, y, w, h, o = {}) { this.x.beginPath(); if (o.r) this.x.roundRect(x, y, w, h, o.r); else this.x.rect(x, y, w, h); this.end(o); }
    circ(x, y, r, o = {}) { this.x.beginPath(); this.x.arc(x, y, Math.max(0, r), 0, 7); this.end(o); }
    ell(x, y, a, b, rot = 0, o = {}) { this.x.beginPath(); this.x.ellipse(x, y, a, b, rot, 0, 7); this.end(o); }
    /* Kompasswinkel: 0° = oben, im Uhrzeigersinn positiv (wie der Rotorwinkel φ in den Folien) */
    pol(x, y, r, deg) { return [x + r * Math.sin(deg * RAD), y - r * Math.cos(deg * RAD)]; }
    arc(x, y, r, d0, d1, o = {}) { this.x.beginPath(); this.x.arc(x, y, r, (d0 - 90) * RAD, (d1 - 90) * RAD, d1 < d0); this.end(o); }
    sector(x, y, r0, r1, d0, d1, o) { const a = (d0 - 90) * RAD, b = (d1 - 90) * RAD; this.x.beginPath(); this.x.arc(x, y, r1, a, b); if (r0 > 0) this.x.arc(x, y, r0, b, a, true); else this.x.lineTo(x, y); this.x.closePath(); this.end(o); }
    head(x, y, ang, s, c) { const X = this.x; X.beginPath(); X.moveTo(x, y); X.lineTo(x - s * Math.cos(ang - 0.38), y - s * Math.sin(ang - 0.38)); X.lineTo(x - s * Math.cos(ang + 0.38), y - s * Math.sin(ang + 0.38)); X.closePath(); X.fillStyle = c || this.c.ink; X.fill(); }
    arrow(a, b, c, d, o = {}) { const L = Math.hypot(c - a, d - b); if (L < 1.5) return; const s = Math.min(o.s || 6 + 3 * (o.w || 1.6), L), t = Math.atan2(d - b, c - a); this.line(a, b, c - 0.8 * s * Math.cos(t), d - 0.8 * s * Math.sin(t), o); this.head(c, d, t, s, o.c); if (o.both) this.head(a, b, t + Math.PI, s, o.c); }
    carr(x, y, r, d0, d1, o = {}) { if (Math.abs(d1 - d0) < 2) return; const s = o.s || 11, k = Math.min(Math.abs(d1 - d0) * 0.8, s / r / RAD * 0.8) * Math.sign(d1 - d0); this.arc(x, y, r, d0, d1 - k, o); const p = this.pol(x, y, r, d1), t = (d1 - 90) * RAD + (d1 > d0 ? 1 : -1) * (Math.PI / 2 - (0.5 * s) / r); this.head(p[0], p[1], t, s, o.c); }
    /* Text mit _{} und ^{}; m: Formelzeichen (kursiv, Serifen) */
    text(str, x, y, o = {}) {
      const X = this.x, sz = o.size || 15, fam = o.m ? 'Cambria Math, Cambria, Georgia, serif' : 'system-ui, "Segoe UI", Roboto, sans-serif', parts = []; let i = 0, buf = ''; const flush = () => { if (buf) parts.push([buf, 0]); buf = ''; };
      str = String(str);
      while (i < str.length) { let t; if (str[i] === '_' || str[i] === '^') { const k = str[i] === '_' ? 1 : 2; flush(); [t, i] = group(str, i + 1); parts.push([t, k]); } else if (str.startsWith('\\u{', i)) { flush(); [t, i] = group(str, i + 2); parts.push([t, 3]); } else buf += str[i++]; }
      flush();
      const font = (k) => `${o.m && k !== 1 && k !== 2 ? 'italic ' : ''}${o.b ? '600 ' : ''}${k === 1 || k === 2 ? sz * 0.72 : sz}px ${fam}`;
      let w = 0; for (const p of parts) { X.font = font(p[1]); p[2] = X.measureText(p[0]).width + (p[1] === 1 || p[1] === 2 ? 1 : 0); w += p[2]; }
      let px = x - (o.al === 'c' ? w / 2 : o.al === 'r' ? w : 0); X.textAlign = 'left'; X.textBaseline = 'alphabetic';
      const y0 = o.top ? y + sz * 0.8 : y + sz * 0.34;
      if (o.bg) { X.fillStyle = o.bg === true ? this.c.bg : o.bg; X.fillRect(px - 3, y0 - sz * 0.92, w + 6, sz * 1.28); }
      const teile = (f) => { let q = px; for (const p of parts) { X.font = font(p[1]); f(p[0], q, y0 + (p[1] === 1 ? sz * 0.22 : p[1] === 2 ? -sz * 0.36 : 0)); q += p[2]; } };
      if (o.frei) { X.save(); X.setLineDash([]); X.strokeStyle = this.c.bg; X.lineWidth = sz * 0.4; X.lineJoin = 'round'; teile((t, a, b) => X.strokeText(t, a, b)); X.restore(); } // Linien hinter der Schrift freistellen
      X.fillStyle = o.c || this.c.ink;
      for (const p of parts) { X.font = font(p[1]); const yy = y0 + (p[1] === 1 ? sz * 0.22 : p[1] === 2 ? -sz * 0.36 : 0); X.fillText(p[0], px, yy); if (p[1] === 3) X.fillRect(px, yy + sz * 0.16, p[2], Math.max(1, sz / 15)); px += p[2]; }
      return w;
    }
    m(str, x, y, o = {}) { return this.text(str, x, y, Object.assign({ m: true, size: 18 }, o)); }
    lines(arr, x, y, o = {}) { const lh = o.lh || (o.size || 15) * 1.35; arr.forEach((t, i) => this.text(t, x, y + i * lh, o)); }
    /* Leitersymbol: i > 0 = ⊗ (in die Zeichenebene hinein), i < 0 = ⊙ (heraus), 0 = stromlos */
    cond(x, y, r, i, o = {}) { const c = o.c || this.c.ink; this.circ(x, y, r, { fill: o.fill || this.c.bg, c, w: o.w || 2.4 }); if (Math.abs(i) < 0.02) return; const k = 0.45 + 0.55 * Math.min(1, Math.abs(i)); if (i > 0) { const d = r * 0.68 * k; this.line(x - d, y - d, x + d, y + d, { c, w: 2.4 }); this.line(x - d, y + d, x + d, y - d, { c, w: 2.4 }); } else this.circ(x, y, r * 0.42 * k, { fill: c }); }
    spring(x1, y1, x2, y2, n = 6, a = 8, o = {}) { const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, p = [[x1, y1]]; for (let i = 0; i < 2 * n; i++) { const t = ((i + 0.5) / (2 * n)) * L, q = i % 2 ? -a : a; p.push([x1 + ux * t - uy * q, y1 + uy * t + ux * q]); } p.push([x2, y2]); this.poly(p, Object.assign({ w: 1.8 }, o)); }
    /* wandernde Punkte entlang eines Linienzugs (Strom, Volumenstrom); phase in Zeicheneinheiten */
    flow(p, phase, o = {}) { const gap = o.gap || 26, L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); let k = 1; for (let d = EA.mod(phase, gap); d < L[L.length - 1]; d += gap) { while (L[k] < d) k++; const f = (d - L[k - 1]) / (L[k] - L[k - 1] || 1); this.circ(p[k - 1][0] + f * (p[k][0] - p[k - 1][0]), p[k - 1][1] + f * (p[k][1] - p[k - 1][1]), o.r || 3.6, { fill: o.c || this.c.red }); } }
    hatch(x, y, w, h, o = {}) { this.clip(x, y, w, h, () => { const d = o.d || 8; for (let i = -h; i < w; i += d) this.line(x + i, y + h, x + i + h, y, { c: o.c || this.c.line2, w: 1 }); }); if (!o.open) this.rect(x, y, w, h, { c: o.b || this.c.ink, w: o.w || 1.6 }); }
    /* Zweipoliger Rotor: rho = Kompassrichtung des Nordpols */
    rotor(x, y, r, rho, o = {}) { const C = this.c; this.sector(x, y, o.r0 || 0, r, rho - 90, rho + 90, { fill: C.N }); this.sector(x, y, o.r0 || 0, r, rho + 90, rho + 270, { fill: C.S }); const k = o.r0 ? (r + o.r0) / 2 : r * 0.62, a = this.pol(x, y, k, rho), b = this.pol(x, y, k, rho + 180), sz = o.size || 20; this.text('N', a[0], a[1], { al: 'c', c: '#fff', size: sz, b: 1 }); this.text('S', b[0], b[1], { al: 'c', c: '#fff', size: sz, b: 1 }); }
    shaft(x, y, r = 11) { this.circ(x, y, r, { fill: this.c.fill2, c: this.c.ink, w: 1.4 }); this.line(x - r - 7, y, x + r + 7, y, { w: 1, dash: [6, 3, 2, 3] }); this.line(x, y - r - 7, x, y + r + 7, { w: 1, dash: [6, 3, 2, 3] }); }

    /* ---------- Diagramm ---------- */
    plot(o) {
      const C = this.c, fs = o.fs || 12, { x, y, w, h } = o, [x0, x1] = o.xr, [y0, y1] = o.yr;
      const X = (v) => x + ((v - x0) / (x1 - x0)) * w, Y = (v) => y + h - ((v - y0) / (y1 - y0)) * h;
      const ticks = (a, b, n, given) => { if (given) return given; const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), q = r / p, st = (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p, t = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + 1e-9 * st; v += st) t.push(+v.toPrecision(10)); return t; };
      const lab = (v) => (Array.isArray(v) ? v[1] : String(v).replace('.', ',').replace('-', '−')), val = (v) => (Array.isArray(v) ? v[0] : v);
      (o.bands || []).forEach((b) => this.clip(x, y, w, h, () => this.rect(X(b[0]), y, X(b[1]) - X(b[0]), h, { fill: b[2] || C.wash })));
      for (const t of ticks(x0, x1, o.nx || Math.max(3, w / 75), o.xt)) { const p = X(val(t)); this.line(p, y, p, y + h, { c: C.line, w: 1 }); this.text(lab(t), p, y + h + fs * 0.95, { al: 'c', size: fs, c: C.muted }); }
      for (const t of ticks(y0, y1, o.ny || Math.max(2, h / 42), o.yt)) { const p = Y(val(t)); this.line(x, p, x + w, p, { c: C.line, w: 1 }); this.text(lab(t), x - 6, p, { al: 'r', size: fs, c: C.muted }); }
      this.clip(x, y - 1, w + 1, h + 2, () => {
        if (y0 < 0 && y1 > 0) this.line(x, Y(0), x + w, Y(0), { c: C.line2, w: 1.2 });
        if (x0 < 0 && x1 > 0 && !o.time) this.line(X(0), y, X(0), y + h, { c: C.line2, w: 1.2 });
        for (const s of o.series || []) {
          let p = s.pts; if (s.f) { p = []; const n = s.n || 160; for (let i = 0; i <= n; i++) { const v = x0 + ((x1 - x0) * i) / n; p.push([v, s.f(v)]); } }
          p = p.filter((q) => Number.isFinite(q[1])).map((q) => [X(q[0]), Y(q[1])]); if (p.length < 2) continue;
          if (s.step) { const q = []; p.forEach((v, i) => { if (i) q.push([v[0], p[i - 1][1]]); q.push(v); }); p = q; }
          if (s.fill) this.poly([...p, [p[p.length - 1][0], Y(s.base || 0)], [p[0][0], Y(s.base || 0)]], { fill: s.fill, c: null });
          if (s.c) this.poly(p, { c: s.c, w: s.w || 2.2, dash: s.dash });
        }
        (o.v || []).forEach((v) => this.line(X(v[0]), y, X(v[0]), y + h, { c: v[1] || C.red, w: v[2] || 1.6, dash: v[3] }));
        (o.hl || []).forEach((v) => this.line(x, Y(v[0]), x + w, Y(v[0]), { c: v[1] || C.muted, w: 1.4, dash: v[2] || [6, 4] }));
      });
      this.line(x, y, x, y + h, { c: C.line2, w: 1.2 }); this.line(x, y + h, x + w, y + h, { c: C.line2, w: 1.2 });
      (o.pts || []).forEach((p) => { const a = EA.clamp(X(p[0]), x, x + w), b = EA.clamp(Y(p[1]), y, y + h); this.circ(a, b, p[3] || 5.5, { fill: p[2] || C.red, c: C.bg, w: 1.5 }); if (p[4]) this.text(p[4], a + (p[5] || 9), b + (p[6] || -11), { size: fs + 1, c: p[2] || C.red, m: /_/.test(p[4]) }); });
      if (o.xl) this.text(o.xl, x + w, y + h + fs * 2.25, { al: 'r', size: fs, c: C.ink2 });
      const leg = (o.series || []).filter((s) => s.l); let lx = x + w; for (const s of leg.slice().reverse()) { this.x.font = `${fs}px system-ui`; const tw = this.text(s.l, lx, y - fs * 0.95, { al: 'r', size: fs, c: C.ink2 }); lx -= tw + 5; this.line(lx - 16, y - fs * 0.95, lx, y - fs * 0.95, { c: s.lc || s.c, w: s.lc ? 8 : 2.6, dash: s.dash && [4, 3] }); lx -= 26; }
      if (o.yl) { this.x.font = `${fs}px system-ui`; const w0 = this.x.measureText(o.yl).width, hoch = leg.length && x - (o.yo || 0) + w0 > lx + 8; this.text(o.yl, x - (o.yo || 0) - (hoch ? 40 : 0), y - fs * 0.95, { size: fs, c: C.ink2 }); }
      return { X, Y };
    }
  }
  EA.G = G;

  /* Zeitverlauf: EA.rec(s, {werte}, fenster) aufzeichnen, EA.tp(...) als Diagramm */
  EA.rec = (s, v, win) => { const h = (s._h = s._h || []); if (h.length && s.t - h[h.length - 1].t < win / 600) return; v.t = s.t; h.push(v); while (h.length && h[0].t < s.t - win * 1.02) h.shift(); };
  EA.tp = (s, win, yr, keys, o = {}) => { const h = s._h || [], t1 = Math.max(win, s.t); return Object.assign({ time: true, xr: [t1 - win, t1], yr, series: keys.map(([k, c, l, dash]) => ({ pts: h.map((e) => [e.t, e[k]]), c, l, dash })), xl: 't / s' }, o); };

  /* ---------- Instanz eines Beispiels ---------- */
  const each = (m, fn) => m.ctl.forEach((c) => c.it.forEach(fn));
  EA.TEMPO = 0.5; // Grundtempo aller Animationen; bei 1,00× stimmen angegebene Geschwindigkeiten und Zeitlupen
  EA.state = (m, over) => { const s = { t: 0, play: true, sp: EA.TEMPO }; each(m, (i) => { if (i.k) s[i.k] = i.v; }); Object.assign(s, over); if (m.init) m.init(s); return s; };
  EA.sim = (m, s, T) => { if (m.step) for (let t = 0; t < T; t += 0.02) { s.t += 0.02; m.step(s, 0.02); } };
  EA.paint = (cv, m, s, pal, w, h) => { const k = Math.min(w / m.W, h / m.H), x = cv.getContext('2d'); x.save(); x.translate((w - m.W * k) / 2, (h - m.H * k) / 2); x.scale(k, k); m.draw(new G(x, pal), s); x.restore(); return k; };
  const size = (cv) => { const r = cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };

  const el = (EA.el = (tag, a = {}, ...ch) => { const e = document.createElement(tag); for (const k in a) if (k === 'html') e.innerHTML = a[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), a[k]); else if (a[k] !== undefined && a[k] !== false) e.setAttribute(k, a[k] === true ? '' : a[k]); ch.flat().forEach((c) => c !== null && c !== undefined && e.append(c)); return e; });
  // Beschriftung: Text mit $Formelzeichen$
  EA.lab = (t) => t.split('$').map((p, i) => (i % 2 ? EA.f(p) : esc(p))).join('');

  EA.mount = (m, root, over) => {
    const s = EA.state(m, over), upd = [];
    let dirty = true; const touch = () => { dirty = true; upd.forEach((f) => f()); };
    s.touch = touch;
    const set = (k, v, item) => { s[k] = v; if (item && item.on) item.on(s, v); touch(); };
    const ctl = (i) => {
      let e;
      if (i.ty === 'range') {
        const inp = el('input', { type: 'range', min: i.min, max: i.max, step: i.st || 'any', 'aria-label': i.l.replace(/[$_{}\\]/g, '') }), out = el('output');
        inp.addEventListener('input', () => set(i.k, +inp.value, i));
        upd.push(() => { if (+inp.value !== s[i.k]) inp.value = s[i.k]; out.textContent = (i.fmt ? i.fmt(s[i.k], s) : EA.n(s[i.k], i.d ?? 0)) + (i.u ? ' ' + i.u : ''); });
        e = el('div', { class: 'ctl' }, el('div', { class: 'row' }, el('span', { html: EA.lab(i.l) }), out), inp);
      } else if (i.ty === 'seg') {
        const bs = i.o.map(([v, l]) => el('button', { type: 'button', html: EA.lab(l), onclick: () => set(i.k, v, i) }));
        upd.push(() => bs.forEach((b, j) => { const a = s[i.k] === i.o[j][0]; b.classList.toggle('active', a); b.setAttribute('aria-pressed', a); if (i.o[j][2]) b.hidden = !i.o[j][2](s); })); // dritter Eintrag einer Option: Sichtbarkeit
        e = el('div', { class: 'ctl' }, i.l && el('span', { html: EA.lab(i.l) }), el('div', { class: 'seg' }, bs));
      } else if (i.ty === 'sel') {
        const sel = el('select', { 'aria-label': i.l || i.k, onchange: () => set(i.k, i.o[sel.selectedIndex][0], i) }, i.o.map(([, l]) => el('option', {}, l)));
        upd.push(() => (sel.selectedIndex = i.o.findIndex((o) => o[0] === s[i.k])));
        e = el('div', { class: 'ctl' }, i.l && el('span', { html: EA.lab(i.l) }), sel);
      } else if (i.ty === 'chk') {
        const c = el('input', { type: 'checkbox', onchange: () => set(i.k, c.checked, i) });
        upd.push(() => (c.checked = !!s[i.k]));
        e = el('label', { class: 'chk' }, c, el('span', { html: EA.lab(i.l) }));
      } else if (i.ty === 'btns') e = el('div', { class: 'btn-row' }, i.o.map(([l, fn]) => el('button', { class: 'btn', type: 'button', html: EA.lab(l), onclick: () => { fn(s); touch(); } })));
      else e = el('p', { class: 'hint', html: typeof i.t === 'string' ? EA.lab(i.t) : '' });
      if (typeof i.t === 'function') upd.push(() => (e.innerHTML = EA.lab(i.t(s))));
      if (i.vis) upd.push(() => (e.hidden = !i.vis(s)));
      return e;
    };
    const left = el('aside', { class: 'panel left' }, m.ctl.map((c) => { const e = el('div', { class: 'card' }, el('h3', {}, c.h), c.it.map(ctl)); if (c.vis) upd.push(() => (e.hidden = !c.vis(s))); return e; }));

    const cv = el('canvas', { role: 'img', 'aria-label': 'Animation: ' + m.titel }), stage = el('div', { class: 'stage' + (m.hit ? ' drag' : '') }, cv);
    const play = el('button', { class: 'btn primary play', type: 'button', onclick: () => { s.play = !s.play; touch(); } });
    upd.push(() => (play.textContent = s.play ? '❚❚ Pause' : '▶ Start'));
    const spd = el('input', { type: 'range', min: -2, max: 1, step: 0.25, 'aria-label': 'Zeitfaktor' }), spo = el('output');
    spd.addEventListener('input', () => set('sp', 2 ** +spd.value));
    upd.push(() => { spd.value = Math.log2(s.sp); spo.textContent = EA.n(s.sp, 2) + '×'; });
    const sec = el('section', { class: 'mod' });
    const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (sec.requestFullscreen) sec.requestFullscreen(); };
    const reset = () => { for (const k in s) delete s[k]; Object.assign(s, EA.state(m)); s.touch = touch; touch(); };
    const step1 = () => { s.play = false; if (m.step) for (let i = 0; i < 5; i++) { s.t += 0.02; m.step(s, 0.02); } touch(); };
    // Link mit den aktuellen (geänderten) Einstellungen
    const link = () => { const q = []; each(m, (i) => { if (i.k && s[i.k] !== i.v) q.push(i.k + '=' + encodeURIComponent(s[i.k])); }); const u = location.href.split('#')[0] + '#' + m.id + (q.length ? '?' + q.join('&') : ''); EA.copy(u, 'Link mit aktuellen Einstellungen kopiert'); };
    const bar = el('div', { class: 'toolbar' }, m.step && [play, el('button', { class: 'btn', type: 'button', title: 'Einzelschritt (→)', onclick: step1 }, 'Schritt ▸'), el('label', {}, 'Tempo', spd, spo)], el('span', { class: 'spacer' }), el('button', { class: 'btn', type: 'button', title: 'Zurücksetzen (R)', onclick: reset }, '↺ Zurücksetzen'), el('button', { class: 'btn', type: 'button', title: 'Direktlink mit den aktuellen Einstellungen kopieren', onclick: link }, 'Link kopieren'), el('button', { class: 'btn', type: 'button', title: 'Vollbild für die Vorlesung (F)', onclick: full }, '⛶ Vollbild'));
    const pl = m.plots.map((p) => { const c = el('canvas', { role: 'img', 'aria-label': 'Diagramm: ' + p.h.replace(/[$_{}]/g, '') }); return { p, c, e: el('div', { class: 'plot' }, el('h3', { html: EA.lab(p.h), title: p.h.replace(/[$_{}]/g, '') }), c) }; });
    const plots = el('div', { class: 'plots' }, pl.map((p) => p.e));
    const head = el('div', { class: 'mod-head' }, el('h2', { class: 'mod-title' }, m.titel), m.uebung && el('span', { class: 'ref' }, 'passend zu Übung ' + m.uebung)), view = el('div', { class: 'view' }, stage, pl.length ? plots : null), center = el('div', { class: 'center' }, head, view, bar);

    const stats = el('div', { class: 'stats' }); let lastInfo = '';
    // Formel { f, zu(s) } mit Zusatz, der vom Zustand abhängt: zu liefert [Text, gilt] oder null; der Platz bleibt reserviert
    const zus = [], zusatz = (f) => { const z = el('span', { class: 'zusatz' }); zus.push([f, z]); return el('div', { class: 'formel' }, el('span', { html: EA.f(f.f) }), ' ', z); };
    const right = el('aside', { class: 'panel right' }, m.info && el('div', { class: 'card' }, el('h3', {}, 'Kennwerte'), stats), m.formeln.length ? el('div', { class: 'card' }, el('h3', {}, 'Formeln'), m.formeln.map((f) => (f.zu ? zusatz(f) : typeof f === 'string' ? el('div', { class: 'formel', html: EA.f(f) }) : el('div', { class: 'hint', html: EA.lab(f[0]) })))) : null, m.merke.length ? el('div', { class: 'card' }, el('h3', {}, 'Merke'), el('ul', { class: 'merke' }, m.merke.map((t) => el('li', { html: EA.lab(t) })))) : null);
    let ext = null; if (m.tabelle) { ext = el('div', { class: 'card' }); right.prepend(ext); ext.addEventListener('click', (e) => { const r = e.target.closest('[data-pick]'); if (r) { m.pick(s, r.dataset.pick); touch(); } }); }
    sec.append(el('div', { class: 'layout' }, left, center, right)); root.append(sec);

    if (m.hit) {
      const pos = (e) => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / m.W, r.height / m.H); return [(e.clientX - r.left - (r.width - m.W * k) / 2) / k, (e.clientY - r.top - (r.height - m.H * k) / 2) / k]; };
      let down = false;
      cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); m.hit(s, ...pos(e), 'down'); touch(); });
      cv.addEventListener('pointermove', (e) => { const p = pos(e); if (down) { m.hit(s, ...p, 'move'); touch(); } else cv.style.cursor = m.over && m.over(s, ...p) ? 'pointer' : 'default'; });
      const up = (e) => { if (down) { down = false; m.hit(s, ...pos(e), 'up'); touch(); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    const key = (e) => { if (/^(INPUT|SELECT|BUTTON|A)$/.test(e.target.tagName) && e.key === ' ') return; if (e.target.tagName === 'INPUT' && /Arrow/.test(e.key)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === ' ' && m.step) { s.play = !s.play; touch(); } else if (e.key === 'ArrowRight' && m.step) step1(); else if (k === 'f') full(); else if (k === 'r') reset(); else return; e.preventDefault(); };
    window.addEventListener('keydown', key);

    /* Animation, Diagramme und Werkzeugleiste passen zusammen in den sichtbaren Bereich und bleiben beim Scrollen
       der Bedienelemente stehen. Die Diagramme liegen unter oder neben der Animation, je nachdem, was sie größer lässt. */
    const fit = () => {
      const fs = document.fullscreenElement === sec, ih = window.innerHeight, W = center.clientWidth, GAP = 12, ar = m.W / m.H, k = pl.filter((p) => !p.e.hidden).length, px = (v) => Math.floor(v) + 'px';
      if (!W) return;
      const mob = window.innerWidth <= 860, hd = document.querySelector('.app-header'), hh = fs || mob ? 0 : hd.offsetHeight, rest = head.offsetHeight + bar.offsetHeight + 2 * GAP;
      if (mob) {
        const fest = ih >= 600, pH = 150, h = Math.min(W / ar, fest ? ih * 0.3 : ih * 0.7);
        center.style.position = fest ? '' : 'static'; center.style.top = px(-head.offsetHeight - 4); view.className = 'view unten'; stage.style.width = ''; stage.style.height = px(h); plots.style.width = '';
        plots.style.gridTemplateColumns = k > 1 ? `repeat(${k}, minmax(${W >= 560 ? 0 : 250}px, 1fr))` : '1fr'; plots.style.gridAutoRows = px(pH); dirty = true; return;
      }
      const oben = fs ? 14 : sec.getBoundingClientRect().top + window.scrollY, H = Math.max(ih - oben - 14, Math.min(ih - hh - 24, 520)) - rest, hMax = fs ? 1e4 : m.H * 1.12;
      let best = { sc: Math.min(W / m.W, Math.min(H, hMax) / m.H), art: 'unten', h: Math.min(H, hMax, W / ar), ph: 0, c: 1 };
      if (k) {
        const c = W / k >= 215 ? k : 2, r = Math.ceil(k / c), pMin = r > 1 ? 122 : 150, ph = EA.clamp(Math.max(pMin, (H - Math.min(W / ar, hMax)) / r - GAP), pMin, 250), h = Math.min(H - r * (Math.max(ph, Math.min(H * (r > 1 ? 0.2 : 0.3), 220)) + GAP), hMax, W / ar), phe = Math.min(250, (H - h) / r - GAP);
        best = { sc: Math.min(W / m.W, h / m.H), art: 'unten', h, ph: phe, c };
        const pw = EA.clamp(W * 0.3, 240, 430), w = W - pw - GAP, hs = Math.min(H, hMax, w / ar), pn = Math.min(260, (H - (k - 1) * GAP) / k);
        if (pn >= 125 && hs / m.H > best.sc * 1.03) best = { sc: hs / m.H, art: 'neben', h: hs, ph: Math.max(pn > 200 ? 200 : pn, Math.min(pn, (hs - (k - 1) * GAP) / k)), c: 1, w, pw };
      }
      view.className = 'view ' + best.art; stage.style.height = px(Math.max(170, best.h)); stage.style.width = best.w ? px(best.w) : ''; plots.style.width = best.pw ? px(best.pw) : ''; plots.style.gridTemplateColumns = `repeat(${best.c}, minmax(0, 1fr))`; plots.style.gridAutoRows = px(best.ph);
      center.style.position = ''; center.style.top = px(hh + (fs ? 0 : 12)); dirty = true;
    };
    let raf = 0, last = 0, lastText = 0, anz = '';
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      const run = s.play && m.step;
      if (run) { s.t += dt * s.sp; m.step(s, dt * s.sp); dirty = true; }
      if (!dirty) return;
      const pal = EA.PAL[EA.dark() ? 'dark' : 'light'];
      const [w, h] = size(cv); EA.paint(cv, m, s, pal, w, h);
      const cf = pl.map((p) => { const c = p.p.cfg(s, pal); p.e.hidden = !c; return c; }), z = cf.map((c) => +!!c).join(''); if (z !== anz) { anz = z; fit(); }
      for (const [i, p] of pl.entries()) { const c = cf[i]; if (!c) continue; const [pw, ph] = size(p.c); new G(p.c.getContext('2d'), pal).plot(Object.assign({ x: c.lm || 46, y: 22, w: pw - (c.lm || 46) - 20, h: ph - 58 }, c)); }
      if (!run || now - lastText > 100) {
        lastText = now;
        if (m.info) { const t = m.info(s).map(([k, v, u]) => `<div class="stat"><span class="k">${EA.lab(k)}</span><span class="v"><b>${v}</b>${u ? ' ' + EA.lab(u) : ''}</span></div>`).join(''); if (t !== lastInfo) stats.innerHTML = lastInfo = t; }
        for (const [f, z] of zus) { const r = f.zu(s), c = 'zusatz' + (r ? (r[1] ? ' an ok' : ' an') : ''); if (r && z._t !== r[0]) z.innerHTML = EA.f((z._t = r[0])); if (z.className !== c) z.className = c; }
        if (ext) { const t = m.tabelle(s); if (t !== ext._t) ext.innerHTML = ext._t = t; }
      }
      dirty = false;
    };
    const ro = new ResizeObserver(() => (dirty = true)); ro.observe(cv); const rf = new ResizeObserver(fit); [center, head, bar, document.querySelector('.app-header')].forEach((e) => rf.observe(e)); window.addEventListener('resize', fit); document.addEventListener('fullscreenchange', fit); fit();
    touch(); raf = requestAnimationFrame(frame);
    return { s, m, touch, stop() { cancelAnimationFrame(raf); ro.disconnect(); rf.disconnect(); window.removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', fit); window.removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen(); sec.remove(); } };
  };

  /* ---------- Vorschaubild und Bild-Link (einheitliches Erkennungszeichen für die Folien) ---------- */
  EA.thumb = (m, cv, w, h, badge, dark) => {
    const pal = EA.PAL[dark ? 'dark' : 'light'], x = cv.getContext('2d'), t = m.thumb || {};
    if (!m._ts) { m._ts = EA.state(m, t.werte); EA.sim(m, m._ts, t.t ?? 1); }
    const bar = badge ? h * 0.2 : 0, g = new G(x, pal); cv.width = w; cv.height = h;
    x.fillStyle = pal.bg; x.fillRect(0, 0, w, h);
    const p = w * 0.03; x.save(); x.translate(p, p); EA.paint(cv, m, m._ts, pal, w - 2 * p, h - bar - 2 * p); x.restore();
    if (!badge) return cv;
    x.fillStyle = pal.accent; x.fillRect(0, h - bar, w, bar);
    const r = bar * 0.31, cx = bar * 0.55, cy = h - bar / 2; g.circ(cx, cy, r, { fill: '#fff' }); g.poly([[cx - r * 0.32, cy - r * 0.5], [cx - r * 0.32, cy + r * 0.5], [cx + r * 0.55, cy]], { fill: pal.accent });
    g.text('ANIMATION · ELEKTRISCHE ANTRIEBE & AKTORIK', bar * 1.08, h - bar * 0.7, { size: bar * 0.19, c: '#fff', b: 1 });
    let fs = bar * 0.36; x.font = `600 ${fs}px system-ui`; const tw = x.measureText(m.kurz).width, av = w - bar * 1.25; if (tw > av) fs *= av / tw; g.text(m.kurz, bar * 1.08, h - bar * 0.36, { size: fs, c: '#fff', b: 1 });
    x.strokeStyle = pal.accent; x.lineWidth = w * 0.008; x.strokeRect(w * 0.004, w * 0.004, w * 0.992, h - w * 0.008);
    return cv;
  };
  EA.toast = (t) => { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(EA._tt); EA._tt = setTimeout(() => e.classList.remove('show'), 2200); };
  EA.copy = (t, msg) => { const ok = () => EA.toast(msg); const old = () => { const a = el('textarea', {}); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); ok(); }; if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, old); else old(); };
})();
