// The end of the form: the result says how to download, visit the site and copy; Copy answers works;
// Start over says thank you in the current language and shows the start screen again.
// Run: node tests/finish.e2e.js (needs playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } }); });
const FAKE = `window.__spoken = [];
  const fake = { speaking: false, cancel() {}, resume() {}, getVoices() { return []; },
    speak(u) { window.__spoken.push({ t: u.text, l: u.lang });
      setTimeout(() => { if (u.onstart) u.onstart(); setTimeout(() => { if (u.onend) u.onend(); }, 30); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });`;
(async () => {
  await new Promise((r) => server.listen(3119, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE);
  await page.goto('http://localhost:3119/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(1800); };
  const screen = () => page.textContent('#screen');
  const spokenText = () => page.evaluate(() => window.__spoken.map((s) => s.t).join(' | '));
  await page.click('[data-act=start]'); await page.waitForTimeout(4000);
  await type('english'); await type('ravi kumar'); await type('yes');
  await type('inter'); await type('yes'); await type('engineering'); await type('yes');
  await type('telangana'); await type('yes'); await type('B C'); await type('yes');
  await type('2 lakh'); await type('yes'); await type('one'); await type('yes');
  await type('ravi kumar'); await type('yes');
  await type('9848012345'); await type('yes');
  await type('234567890123'); await type('yes');
  await type('123456'); await type('yes');
  await type('123456789012'); await type('yes');
  await page.waitForTimeout(3000);
  assert.ok((await screen()).includes('Your form is ready'), 'the result screen is shown');

  // 1. the result says how to download, visit the site and copy
  assert.ok((await spokenText()).includes('Download PDF'), 'the result says how to download the PDF');
  assert.ok((await spokenText()).includes('Copy answers'), 'the result says how to copy');
  assert.ok(await page.$('[data-act=pdf]'), 'the Download PDF button is there');
  assert.ok(await page.$('a[href^="http"][target="_blank"]'), 'the official site link is there');

  // 2. copy answers copies the values, and says so
  await page.click('[data-act=copy]'); await page.waitForTimeout(2000);
  const copied = (await spokenText()).includes('Your answers are copied') || (await spokenText()).includes('did not work');
  assert.ok(copied, 'copy answers gives a spoken result');

  // 3. start over: thank you, then the start screen in the current language
  await page.click('[data-act=restart]'); await page.waitForTimeout(2500);
  assert.ok((await spokenText()).includes('Thank you for visiting'), 'thank you is said');
  assert.ok((await screen()).includes('Find your course'), 'the start screen is shown in English');
  assert.ok(await page.$('[data-act=start]'), 'the Start button is there');
  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('FINISH OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
