// Language and first-name checks: the start speaks Hindi and English only (no Telugu wait); the first name is read
// back and confirmed; the top buttons and a spoken request change the language at once and say the screen again in it;
// the voice button is there. Run: node tests/language.e2e.js (needs playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } }); });
const FAKE = `window.__spoken = [];
  const fake = { speaking: false, cancel() {}, resume() {}, getVoices() { return []; },
    speak(u) { window.__spoken.push({ t: u.text, l: u.lang, at: Date.now() });
      setTimeout(() => { if (u.onstart) u.onstart(); setTimeout(() => { if (u.onend) u.onend(); }, 30); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });`;
(async () => {
  await new Promise((r) => server.listen(3118, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE);
  await page.goto('http://localhost:3118/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(1800); };
  const screen = () => page.textContent('#screen');
  const spoken = () => page.evaluate(() => window.__spoken.slice());

  // 1. start: no Telugu is spoken, and the first words come at once
  const t0 = Date.now();
  await page.click('[data-act=start]');
  await page.waitForFunction(() => window.__spoken.length > 0, null, { timeout: 4000 });
  const firstAt = (await spoken())[0].at - t0;
  assert.ok(firstAt < 1500, 'the greeting starts at once, not after a wait: ' + firstAt + ' ms');
  await page.waitForTimeout(3000);
  assert.ok(!(await spoken()).some((s) => s.l === 'te-IN'), 'no Telugu is spoken at the start');

  // 2. the first name is read back and confirmed
  await type('english');
  await type('ravi kumar');
  await page.waitForTimeout(2500);
  assert.ok((await page.$('[data-act=yes]')), 'the first name is shown with yes / no buttons');
  assert.ok((await screen()).includes('Ravi Kumar'), 'the name is shown for checking');
  const said = (await spoken()).slice(-6).map((s) => s.t).join(' ');
  assert.ok(said.includes('First name: Ravi Kumar') && said.includes('Is this correct'), 'the name is read back and asked to be confirmed');
  await type('no');
  assert.strictEqual(await page.$('[data-act=yes]'), null, 'after no, the name is asked again');
  await type('ravi kumar'); await type('yes'); await page.waitForTimeout(2500);
  assert.ok((await screen()).toLowerCase().includes('studied') || (await screen()).includes('पढ़ाई') , 'after yes, the questions begin');

  // 3. top button: the screen and the spoken words change to Hindi at once, from the start of the question
  const before = (await spoken()).length;
  await page.click('[data-act=lang][data-l=hi]');
  await page.waitForTimeout(2500);
  assert.ok((await screen()).includes('आपने अब तक क्या पढ़ा है'), 'the question is shown in Hindi at once');
  const after = (await spoken()).slice(before);
  assert.ok(after.length > 0 && after[0].l === 'hi-IN', 'the question is said again, starting in Hindi');
  assert.ok(!after.some((s) => s.l === 'en-IN'), 'nothing English is said after the change');

  // 4. spoken request: "English ko change karo"
  await type('English ko change karo'); await page.waitForTimeout(2500);
  assert.ok((await screen()).includes('What have you studied so far'), 'the English request changes the screen to English');

  // 5. spoken request in English: "change to Hindi"
  await type('change to Hindi'); await page.waitForTimeout(2500);
  assert.ok((await screen()).includes('आपने अब तक क्या पढ़ा है'), 'change to Hindi changes it to Hindi');

  // 6. spoken "change voice" in Hindi: no button, the voice line is said in the current language
  assert.strictEqual(await page.$('[data-act=voice]'), null, 'there is no voice button');
  const beforeVoice = (await spoken()).length;
  await type('आवाज़ बदलो'); await page.waitForTimeout(2500);
  const vs = (await spoken()).slice(beforeVoice).map((s) => s.t).join(' ');
  assert.ok(vs.includes('आवाज़') || vs.includes('आवाज'), 'change voice is answered in Hindi');
  assert.ok((await screen()).includes('आपने अब तक क्या पढ़ा है'), 'and the question is said again');

  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('LANGUAGE OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
