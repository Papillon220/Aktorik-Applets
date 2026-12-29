/* Erzeugt die Bild-Links (PNG, 1600 × 1000) für die Vorlesungsfolien neu im Ordner bildlinks/.
   Aufruf im Projektordner:  node tools/bildlinks.mjs      (benötigt Node ab Version 22 und Google Chrome)
   Anderer Browserpfad:      CHROME="C:/…/chrome.exe" node tools/bildlinks.mjs */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..'), port = 9377, prof = fs.mkdtempSync(path.join(os.tmpdir(), 'elanak-'));
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pr = spawn(chrome, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', pathToFileURL(path.join(root, 'index.html')).href], { stdio: 'ignore' });
let t; for (let i = 0; i < 60 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page' && x.url.includes('index.html')); } catch { /* Browser startet noch */ } if (!t) await wait(250); }
if (!t) throw new Error('Chrome nicht erreichbar');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (pend.has(m.id)) pend.get(m.id)(m.result); };
const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
for (let i = 0; i < 40 && !(await ev('!!(window.EA && EA.VERSION)')); i++) await wait(150);
const ziel = path.join(root, 'bildlinks'); fs.mkdirSync(ziel, { recursive: true });
for (const [k, m] of (await ev('EA.mods.map((m) => m.id)')).entries()) {
  const b64 = await ev(`EA.thumb(EA.mods[${k}], document.createElement('canvas'), 1600, 1000, true, false).toDataURL('image/png').split(',')[1]`);
  const name = String(k + 1).padStart(2, '0') + '_' + m + '.png'; fs.writeFileSync(path.join(ziel, name), Buffer.from(b64, 'base64')); console.log(name);
}
await send('Browser.close').catch(() => {}); await wait(800); pr.kill(); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
process.exit(0);
