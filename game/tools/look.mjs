// SPDX-License-Identifier: GPL-3.0-or-later
// Opens the page in a headless Chromium, does what a list says and takes pictures. Never opens a window.
// deno run -A tools/look.mjs PAGE.html OUTFOLDER WIDTHxHEIGHT@DPR[touch] STEP…   steps: wait:SECONDS, tap:X,Y (or a selector, or =CODE that gives [x, y]), js:CODE, shot:NAME, key:KEY, move:X,Y,
// run:SECONDS (the game goes on at once by so much, and somebody builds)
import { extname } from 'node:path';
const [page, out, size, ...steps] = Deno.args, [, w, h, dpr, touch] = size.match(/(\d+)x(\d+)@([\d.]+)(touch)?/);
const base = new URL('../', import.meta.url).pathname, TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'";
const server = Deno.serve({ port: 0, hostname: '127.0.0.1', onListen() {} }, async r => {
  const p = decodeURIComponent(new URL(r.url).pathname);
  try { return new Response(await Deno.readFile(base + p), { headers: { 'content-type': TYPES[extname(p)] || 'text/plain', 'content-security-policy': CSP, 'cache-control': 'no-store' } }); } catch { return new Response('', { status: 404 }); }
});
const profile = await Deno.makeTempDir({ dir: Deno.env.get('SCRATCH') || undefined });
const browser = new Deno.Command('nice', { args: ['chromium', '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--renderer-process-limit=1', ...(Deno.env.get('GPU')?.split(' ') ?? ['--disable-gpu']), 'about:blank'], stderr: 'piped', stdout: 'null' }).spawn();
let text = '', ws = '';
for await (const part of browser.stderr) { text += new TextDecoder().decode(part); const m = text.match(/ws:\/\/\S+/); if (m) { ws = m[0]; break; } }
const pages = await (await fetch(`http://${new URL(ws).host}/json`)).json();
const sock = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.onopen = r);
let id = 0; const open = new Map(), logs = [];
sock.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)?.(d); open.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value ?? a.description).join(' ')); else if (d.method === 'Log.entryAdded') logs.push(d.params.entry.text + ' ' + (d.params.entry.url || '')); };
const cdp = (method, params = {}) => new Promise(r => { open.set(++id, r); sock.send(JSON.stringify({ id, method, params })); });
const sleep = s => new Promise(r => setTimeout(r, s * 1000));
await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: +dpr, mobile: !!touch });
if (touch) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
if (Deno.env.get('LANG_')) await cdp('Emulation.setLocaleOverride', { locale: Deno.env.get('LANG_') });
if (Deno.env.get('CALM')) await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
if (Deno.env.get('CLEAR')) await cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
if (Deno.env.get('NOJS')) await cdp('Emulation.setScriptExecutionDisabled', { value: true });
if (Deno.env.get('SLOW')) await cdp('Emulation.setCPUThrottlingRate', { rate: +Deno.env.get('SLOW') });
await cdp('Page.navigate', { url: `http://127.0.0.1:${server.addr.port}/${page}` });
await sleep(1.5);
const js = async code => { const r = (await cdp('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) return 'ERROR ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
for (const step of steps) {
  const [, what, more] = step.match(/^(\w+):?([^]*)$/);
  if (what === 'wait') await sleep(+more);
  else if (what === 'js') { const v = await js(more); if (v !== undefined) console.log(typeof v === 'object' ? JSON.stringify(v) : v); }
  else if (what === 'run') {                           // so many seconds of the game at once, with somebody quick building
    const v = await js(`(async () => { const { player, QUICK } = await import('/tools/bot.mjs'), g = wuselGame; const bot = globalThis.bot_ ||= player(g.state, QUICK);
      for (let i = 0; i < ${+more} * 10; i++) { bot(); g.S.tick(g.state); } g.refresh?.(); return 'at ' + (g.state.tick / 10) + ' s'; })()`);
    console.log(v);
  } else if (what === 'tap') {
    const [x, y] = /^[\d.]+,[\d.]+$/.test(more) ? more.split(',').map(Number) : more[0] === '=' ? await js(more.slice(1)) : await js(`(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })(document.querySelector(${JSON.stringify(more)}))`);
    if (touch) { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
  } else if (what === 'move') { const [x, y] = more.split(',').map(Number); await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' }); }
  else if (what === 'key') for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: more, code: more, text: type === 'keyDown' && more.length === 1 ? more : undefined, windowsVirtualKeyCode: { Enter: 13, Escape: 27, Tab: 9 }[more] });
  else if (what === 'shot') { const r = await cdp('Page.captureScreenshot', { format: 'png' }); await Deno.writeFile(`${out}/${more}.png`, Uint8Array.from(atob(r.result.data), c => c.charCodeAt(0))); }
}
for (const l of [...new Set(logs)].slice(0, 12)) console.log('LOG', l);
try { await cdp('Browser.close'); } catch { /* gone */ }
await browser.status; await server.shutdown();
await Deno.remove(profile, { recursive: true }).catch(() => {});
Deno.exit(0);
