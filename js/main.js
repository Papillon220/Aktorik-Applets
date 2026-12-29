/* ElAnAk – Einstieg: Kapitelreiter, Unterreiter, Direktlinks (#id bzw. #id?wert=…), Übersicht, Folien-Links */
(function () {
  'use strict';
  const EA = window.EA, el = EA.el, $ = (i) => document.getElementById(i), main = $('main');
  EA.VERSION = 'V1.13';
  let cur = null, page = null;
  const last = {}; // je Kapitel zuletzt gewähltes Beispiel
  const base = () => location.href.split('#')[0];

  const TABS = [['uebersicht', 'Übersicht'], ...[1, 2, 3, 4].map((k) => ['kapitel' + k, k + '. ' + EA.KAP[k]]), ['folienlinks', 'Folien-Links']];
  TABS.forEach(([id, t]) => $('tabs').append(el('a', { class: 'tab-btn', href: '#' + id, 'data-tab': id, role: 'tab' }, t)));

  function overview(root) {
    root.append(el('div', { class: 'intro' }, el('h1', {}, 'Elektrische Antriebe & Aktorik'), el('p', {}, 'Interaktive Animationen zur Vorlesung. Bezeichnungen, Farben und Zahlenbeispiele entsprechen Skript und Übungen; alle Größen lassen sich während der Animation verändern.')));
    for (const k of [1, 2, 3, 4]) root.append(el('h2', { class: 'kap' }, k + '. ' + EA.KAP[k]), el('div', { class: 'tiles' }, EA.mods.filter((m) => m.kap === k).map((m) => { const c = el('canvas', { 'aria-hidden': true }); EA.thumb(m, c, 640, 360, false, EA.dark()); return el('a', { class: 'tile', href: '#' + m.id }, c, el('span', { class: 'cap' }, m.titel)); })));
  }
  function links(root) {
    const lokal = !/^https?:/.test(location.protocol) || /^(localhost|127\.)/.test(location.hostname);
    root.append(el('div', { class: 'intro' }, el('h1', {}, 'Bild-Links für die Folien'), el('p', {}, 'Jedes Beispiel hat ein Bild mit einheitlichem blauem Balken und Abspielsymbol. In PowerPoint: Bild einfügen, dann Rechtsklick → Link → Adresse einfügen. Der Link öffnet direkt das Beispiel.'), el('p', {}, 'Bestimmte Einstellungen verlinken: im Beispiel einstellen und dort „Link kopieren“ wählen.'), lokal ? el('p', { class: 'warn' }, 'Die Seite läuft gerade lokal. Die Links unten gelten nur auf diesem Rechner; für die Folien die veröffentlichte Seite öffnen und die Links dort kopieren.') : null));
    for (const k of [1, 2, 3, 4]) root.append(el('h2', { class: 'kap' }, k + '. ' + EA.KAP[k]), el('div', { class: 'tiles links' }, EA.mods.filter((m) => m.kap === k).map((m) => {
      const c = el('canvas', { role: 'img', 'aria-label': 'Bild-Link ' + m.kurz }), u = base() + '#' + m.id; EA.thumb(m, c, 960, 600, true, false);
      const save = () => c.toBlob((b) => { const a = el('a', { href: URL.createObjectURL(b), download: 'Aktorik_' + m.id + '.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
      const copyImg = () => { if (!navigator.clipboard || !window.ClipboardItem || !window.isSecureContext) return save(); c.toBlob((b) => navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(() => EA.toast('Bild kopiert'), save)); };
      return el('div', { class: 'tile' }, c, el('div', { class: 'cap' }, m.kurz, el('code', {}, '#' + m.id), el('div', { class: 'btn-row' }, el('button', { class: 'btn', type: 'button', onclick: copyImg }, 'Bild kopieren'), el('button', { class: 'btn', type: 'button', onclick: save }, 'PNG speichern'), el('button', { class: 'btn', type: 'button', onclick: () => EA.copy(u, 'Link kopiert') }, 'Link kopieren'))));
    })));
  }

  function route() {
    let [id, q] = decodeURI(location.hash.slice(1)).split('?');
    const km = /^kapitel([1-4])$/.exec(id || ''); if (km) id = last[km[1]] || EA.mods.find((m) => m.kap === +km[1]).id;
    const m = EA.mods.find((x) => x.id === id);
    if (cur) { cur.stop(); cur = null; }
    main.textContent = ''; page = m ? m.id : id === 'folienlinks' ? id : 'uebersicht';
    const tab = m ? 'kapitel' + m.kap : page;
    document.querySelectorAll('.tab-btn').forEach((b) => { const a = b.dataset.tab === tab; b.classList.toggle('active', a); b.setAttribute('aria-selected', a); if (a) { const n = b.parentElement; n.scrollLeft = b.offsetLeft - n.offsetLeft - (n.clientWidth - b.offsetWidth) / 2; } });
    document.title = (m ? m.kurz + ' – ' : '') + 'Elektrische Antriebe & Aktorik';
    if (m) {
      last[m.kap] = m.id;
      const nav = el('nav', { class: 'subtabs', 'aria-label': 'Beispiele' }, EA.mods.filter((x) => x.kap === m.kap).map((x) => el('a', { href: '#' + x.id, class: x === m ? 'active' : undefined, 'aria-current': x === m ? 'page' : undefined }, x.kurz)));
      main.append(nav);
      const over = {}; new URLSearchParams(q || '').forEach((v, k) => m.ctl.forEach((c) => c.it.forEach((i) => { if (i.k !== k) return; if (i.ty === 'range') { if (Number.isFinite(+v)) over[k] = EA.clamp(+v, i.min, i.max); } else if (i.ty === 'chk') over[k] = v === 'true'; else { const o = i.o.find((z) => String(z[0]) === v); if (o) over[k] = o[0]; } })));
      cur = EA.cur = EA.mount(m, main, over);
    } else if (page === 'folienlinks') links(main); else overview(main);
    window.scrollTo(0, 0);
  }

  /* Darstellung: automatisch (wie das System), hell, dunkel */
  const THEMES = [['auto', '◐ Auto'], ['light', '☀ Hell'], ['dark', '☾ Dunkel']], dq = matchMedia('(prefers-color-scheme: dark)');
  let theme = 'auto'; try { theme = localStorage.getItem('elanak-theme') || 'auto'; } catch (e) { /* ignorieren */ }
  const qt = new URLSearchParams(location.search).get('theme'); if (qt) theme = qt;
  if (!THEMES.some((t) => t[0] === theme)) theme = 'auto';
  function apply(redraw) { const d = theme === 'dark' || (theme === 'auto' && dq.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; { const [zeichen, wort] = THEMES.find((t) => t[0] === theme)[1].split(' '); $('themeBtn').replaceChildren(zeichen, el('span', { class: 'wort' }, ' ' + wort)); } if (!redraw) return; if (cur) cur.touch(); else route(); }
  $('themeBtn').addEventListener('click', () => { theme = THEMES[(THEMES.findIndex((t) => t[0] === theme) + 1) % 3][0]; try { localStorage.setItem('elanak-theme', theme); } catch (e) { /* ignorieren */ } apply(true); });
  dq.addEventListener('change', () => theme === 'auto' && apply(true));

  $('version').textContent = EA.VERSION;
  const lm = (t) => ($('lastModified').textContent = new Date(t).toLocaleDateString('de-DE')); lm(Date.parse(document.lastModified) || Date.now());
  if (location.protocol.startsWith('http')) Promise.all([...document.scripts].filter((x) => x.src).map((x) => fetch(x.src, { method: 'HEAD' }).then((r) => Date.parse(r.headers.get('Last-Modified')) || 0, () => 0))).then((t) => Math.max(...t) && lm(Math.max(...t)));
  apply(false); route(); window.addEventListener('hashchange', route);
})();
