// Telugu chosen at the start: the "not available" screen shows in Telugu, Hindi and English,
// is spoken in English and Hindi, and English or Hindi can be chosen after it.
// Run: node tests/telugu-off.e2e.js   (needs: npm i playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } });
});
const FAKE_SPEECH = `
  window.__spoken = [];
  const fake = { speaking: false, cancel() {}, resume() {}, getVoices() { return []; },
    speak(u) { window.__spoken.push({ t: u.text, l: u.lang });
      setTimeout(() => { if (u.onstart) u.onstart(); setTimeout(() => { if (u.onend) u.onend(); }, 30); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
`;
(async () => {
  await new Promise((r) => server.listen(3114, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE_SPEECH);
  await page.goto('http://localhost:3114/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(1800); };
  const screen = () => page.textContent('#screen');
  await page.click('[data-act=start]');
  await page.waitForTimeout(5000);   // greeting, then the question, are spoken first
  // the opening question now names Telugu too
  const q = await page.evaluate(() => window.__spoken.map((s) => s.t).join(' | '));
  assert.ok(q.includes('English, Hindi, or Telugu'), 'the question names Telugu');

  const before = await page.evaluate(() => window.__spoken.length);
  await type('telugu');
  const s = await screen();
  assert.ok(s.includes('Telugu is not available'), 'English title shown');
  assert.ok(s.includes('तेलुगु उपलब्ध नहीं है'), 'Hindi title shown');
  assert.ok(s.includes('తెలుగు అందుబాటులో లేదు'), 'Telugu title shown');
  assert.ok(s.includes('API key'), 'the reason (API key) is shown');
  assert.ok(s.includes('Please select English or Hindi'), 'English prompt to select shown');
  assert.ok(s.includes('कृपया अंग्रेज़ी या हिंदी चुनिए'), 'Hindi prompt to select shown');
  const spoken = await page.evaluate((n) => window.__spoken.slice(n), before);
  const order = spoken.map((x) => x.l).filter((l, i, a) => i === 0 || a[i - 1] !== l);   // languages in order of speaking
  assert.deepStrictEqual(order, ['en-IN', 'hi-IN'], 'spoken in English, then Hindi');
  assert.ok(!spoken.some((x) => x.l === 'te-IN'), 'nothing spoken in Telugu');

  await type('hindi');
  assert.ok((await page.textContent('h1')).length > 0);
  assert.ok((await screen()).includes('नाम') || (await screen()).includes('नाम'), 'after choosing Hindi, the name question is asked');
  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('TELUGU-OFF OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
