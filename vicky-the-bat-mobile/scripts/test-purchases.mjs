// Checks what happens to a player's hearts around purchases, in a real
// (headless) Chrome with a pretend App Store. No packages needed, and no real
// payment page is ever opened.
// Run: node scripts/test-purchases.mjs [path/to/game.html]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const game = await readFile(process.argv[2] || new URL('../source/vicky.html', import.meta.url));
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer((req, res) => {
  const isGame = req.url.startsWith('/play.html');
  res.writeHead(isGame ? 200 : 404, { 'content-type': 'text/html' });
  res.end(isGame ? game : '');
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/play.html`;

const profile = await mkdtemp(join(tmpdir(), 'becky-test-'));
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', '--mute-audio', '--window-size=420,800', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const endpoint = await new Promise((resolve, reject) => {
  let log = '';
  browser.stderr.on('data', (d) => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) resolve(m[0]); });
  browser.on('exit', () => reject(new Error(`Chrome didn't start: ${log}`)));
});

const ws = new WebSocket(endpoint);
await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
let nextId = 0, sessionId;
const waiting = new Map(), errors = [], stripeVisits = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description);
  if (m.method === 'Fetch.requestPaused') {
    stripeVisits.push(m.params.request.url);
    send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 204 });
  }
};
function send(method, params = {}) {
  const id = ++nextId;
  ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((resolve, reject) => waiting.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result))));
}
async function js(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || expression);
  return r.result.value;
}
async function until(expression, ms = 10000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await js(expression).catch(() => false)) return;
  throw new Error(`timed out waiting for ${expression}`);
}

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
await send('Page.enable'); await send('Runtime.enable');
await send('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });

const PRODUCT = 'com.beckybat.game.hearts100';
const PENDING = 'beckyPendingHeartTransactionV1', CREDITED = 'beckyCreditedHeartTransactionsV1', CHECKOUT = 'beckyWebCheckoutStartedV1';
const run = { cityIndex: 3, distance: 900, runTime: 30, cityTime: 3, runCityCount: 3, heartCount: 5, nextHeartCelebration: 20 };
const store = `window.__tx=[];window.Capacitor={isNativePlatform:()=>true,Plugins:{NativePurchases:{
  addListener:async(n,f)=>{window.__fire=f},restorePurchases:async()=>{},getPurchases:async()=>({purchases:window.__tx}),
  getProducts:async()=>({products:[]}),purchaseProduct:async()=>window.__buy}}};`;
let injected;
// Opens the game with this saved data, as a fresh visit.
async function open({ saved = {}, query = '', native = false, keep = false } = {}) {
  if (injected) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: injected });
  const seed = keep ? '' : `if(!sessionStorage.seeded){localStorage.clear();sessionStorage.seeded=1;for(const [k,v] of Object.entries(${JSON.stringify(saved)}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));}`;
  injected = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `if(location.protocol==='http:'){${seed}${native ? store : ''}}` })).identifier;
  await send('Page.navigate', { url: 'about:blank' });
  if (!keep) { await send('Page.navigate', { url: `${url}?clear` }); await until('document.readyState==="complete"'); await js('sessionStorage.clear()'); }
  await send('Page.navigate', { url: url + query });
  await until(`location.pathname==='/play.html' && location.search!=='?clear' && document.readyState==='complete' && !document.getElementById('pill').textContent.includes('undefined')`);
  await sleep(300);
}
const hearts = () => js(`Number(localStorage.beckyHeartBank||0)`);
const has = (key) => js(`localStorage.getItem('${key}')!==null`);
const shown = (id) => js(`!document.getElementById('${id}').classList.contains('hidden')`);
const playing = async () => !(await shown('intro')) && !(await shown('gameover'));
async function click(selector) {
  const { x, y } = await js(`(()=>{const r=document.querySelector('${selector}').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+Math.min(r.height/2,20)}})()`);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
}
async function crash() {
  await js(`dispatchEvent(new PointerEvent('pointerdown',{cancelable:true}));dispatchEvent(new PointerEvent('pointerup'))`);
  await until(`!document.getElementById('gameover').classList.contains('hidden')`, 90000);
}

const tests = {
  'a leftover marker for hearts already added spends nothing': async () => {
    await open({ saved: { beckyHeartBank: '150', [CREDITED]: ['t1'], [PENDING]: { transactionId: 't1', productIdentifier: PRODUCT }, beckyContinueCheckpointV1: run } });
    assert.equal(await hearts(), 150); assert.equal(await has(PENDING), false); assert.equal(await shown('intro'), true);
  },
  'a paid purchase that was cut off is added once and continues the run': async () => {
    await open({ saved: { beckyHeartBank: '150', [PENDING]: { transactionId: 't2', productIdentifier: PRODUCT }, beckyContinueCheckpointV1: run } });
    assert.equal(await hearts(), 150); assert.equal(await playing(), true); assert.equal(await has(PENDING), false);
    await open({ keep: true });
    assert.equal(await hearts(), 150); assert.equal(await shown('intro'), true);
  },
  'an unfinished App Store payment is not saved or credited': async () => {
    await open({ native: true });
    await js(`__fire({transactionId:'t3',productIdentifier:'${PRODUCT}',purchaseState:'PENDING'})`);
    assert.equal(await has(PENDING), false); assert.equal(await hearts(), 0);
    await js(`__fire({transactionId:'t3',productIdentifier:'${PRODUCT}',purchaseState:'PURCHASED'})`);
    assert.equal(await hearts(), 100);
    await js(`__fire({transactionId:'t3',productIdentifier:'${PRODUCT}',purchaseState:'PURCHASED'})`);
    assert.equal(await hearts(), 100); assert.equal(await has(PENDING), false);
  },
  'returning from Stripe adds hearts once and clears the reminder': async () => {
    await open({ query: '?stripe_success=1&session_id=cs_1', saved: { beckyHeartBank: '150', [CHECKOUT]: String(Date.now()), beckyContinueCheckpointV1: run } });
    assert.equal(await hearts(), 150); assert.equal(await playing(), true); assert.equal(await has(CHECKOUT), false); assert.equal(await shown('checkoutNote'), false);
    await open({ keep: true, query: '?stripe_success=1&session_id=cs_1' });
    assert.equal(await hearts(), 150); assert.equal(await shown('intro'), true);
  },
  'an abandoned checkout shows how to get help, until dismissed': async () => {
    await open({ saved: { [CHECKOUT]: String(Date.now() - 1000) } });
    assert.equal(await shown('checkoutNote'), true);
    await click('#checkoutNote'); assert.equal(await shown('intro'), true);
    await js(`dispatchEvent(new PointerEvent('pointerdown',{cancelable:true}))`); assert.equal(await shown('checkoutNote'), false);
    await open({ keep: true }); assert.equal(await shown('checkoutNote'), true);
    await click('#checkoutNoteOk'); assert.equal(await shown('checkoutNote'), false); assert.equal(await shown('intro'), true);
    await open({ keep: true }); assert.equal(await shown('checkoutNote'), false); assert.equal(await hearts(), 0);
    await open({ saved: { [CHECKOUT]: String(Date.now() - 40 * 864e5) } }); assert.equal(await shown('checkoutNote'), false);
  },
  'buying on the web remembers the checkout and goes to Stripe': async () => {
    await open(); assert.equal(await has(CHECKOUT), false);
    await crash(); await js(`document.getElementById('continuePurchase').click()`); await sleep(500);
    assert.equal(await has(CHECKOUT), true); assert.equal(stripeVisits.filter((u) => u.startsWith('https://buy.stripe.com/')).length, 1);
  },
  'buying in the app continues the run once; a repeat spends nothing': async () => {
    await open({ native: true }); await crash();
    await js(`__buy={transactionId:'t9',productIdentifier:'${PRODUCT}',purchaseState:'PURCHASED'};document.getElementById('continuePurchase').click()`);
    await until(`document.getElementById('gameover').classList.contains('hidden')`);
    assert.equal(await hearts(), 0); assert.equal(await has(CHECKOUT), false);
    await until(`!document.getElementById('gameover').classList.contains('hidden')`, 90000);
    await js(`localStorage.beckyHeartBank`); const before = await hearts();
    await js(`__fire(__buy)`); assert.equal(await hearts(), before); assert.equal(await shown('gameover'), true);
  },
};

let failed = 0;
try {
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); }
  }
  if (errors.length) { failed++; console.log('FAIL page errors:', errors); }
} finally {
  browser.removeAllListeners('exit');
  const gone = new Promise((r) => browser.once('exit', r));
  browser.kill(); server.close(); server.closeAllConnections(); ws.close();
  await gone; await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit(failed ? 1 : 0);
