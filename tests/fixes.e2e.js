// Browser check for the voice fixes: language of prompts, repeat by voice, numbers said in parts or as guesses,
// and no device-voice check on the welcome screen. Uses a fake speech engine that records what would be spoken.
// Run: node tests/fixes.e2e.js   (needs: npm i playwright, and a Chromium for Playwright)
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
  const fake = {
    speaking: false, cancel() {}, resume() {}, getVoices() { return []; },
    speak(u) {
      window.__spoken.push({ t: u.text, l: u.lang });
      setTimeout(() => { if (u.onstart) u.onstart(); setTimeout(() => { if (u.onend) u.onend(); }, 30); }, 20);
    }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
`;
(async () => {
  await new Promise((r) => server.listen(3112, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE_SPEECH);
  await page.goto('http://localhost:3112/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(900); };   // the app waits ~800 ms before it speaks
  const spoken = () => page.evaluate(() => window.__spoken.slice());
  const screen = () => page.textContent('#screen');

  // 1. no device-voice check on the welcome screen
  assert.strictEqual(await page.$('[data-act=voices]'), null, 'voice check button must be gone');
  assert.ok(!(await screen()).includes('Check voices'), 'voice check text must be gone');

  // 2. English chosen: no Hindi lines are spoken from the first name on
  await page.click('[data-act=start]');
  await page.waitForTimeout(400);
  await type('english');
  const beforeName = (await spoken()).length;
  await type('ravi kumar'); await type('yes');
  await page.waitForTimeout(1200);          // greeting plus the first question take a little longer to speak
  const afterName = (await spoken()).slice(beforeName);
  assert.ok(afterName.length >= 2, 'the name, then the first question, is spoken');
  assert.ok(!afterName.some((s) => s.l === 'hi'), 'English chosen: nothing is spoken in Hindi after the name');
  assert.ok(afterName.some((s) => s.t.includes('Hi Ravi')), 'the greeting uses the first name');

  // 3. "repeat" by voice replays the last question
  const before = (await spoken()).length;
  const lastQ = (await spoken()).slice(-2)[0].t;
  await type('repeat');
  await page.waitForTimeout(300);
  const after = await spoken();
  assert.ok(after.length > before, '"repeat" must speak again');
  assert.ok(after.some((s, i) => i >= before && s.t === lastQ), 'the same question is spoken again');

  // 4. Hindi "phir se" also repeats
  const before2 = (await spoken()).length;
  await type('phir se');
  await page.waitForTimeout(300);
  assert.ok((await spoken()).length > before2, '"phir se" must speak again');

  // move on to the mobile number: level, interest, state, category, income, pick, name
  await type('inter'); await type('yes');
  await type('engineering'); await type('yes');
  await type('telangana'); await type('haan');
  await type('B C'); await type('yes');
  await type('2 lakh'); await type('yes');
  await type('one'); await type('yes');
  await type('ravi kumar'); await type('yes');
  assert.ok((await screen()).includes('mobile') || (await screen()).toLowerCase().includes('mobile'), 'now at the mobile step');

  // 5. a number said in parts: first part is kept, then the rest completes it
  await type('98480');
  await page.waitForTimeout(200);
  assert.ok((await screen()).includes('5 so far'), 'the partial number is acknowledged');
  await type('12345');
  await page.waitForTimeout(200);
  assert.ok((await page.textContent('.bigvalue')).includes('98480 12345'), 'the full number is taken');
  await type('no');                       // wrong: back to the same question, partial cleared
  await page.waitForTimeout(200);
  assert.ok(!(await screen()).includes('5 so far'), 'a rejected answer starts clean');

  // 6. recogniser guesses: the first guess is short, the second is the full number -> it is used
  await page.evaluate(() => window.__haq.handleInput('nine eight four', {
    source: 'voice', conf: 0.3,
    alts: [{ t: 'nine eight four', c: 0.3 }, { t: '9 8 4 8 0 1 2 3 4 5', c: 0.4 }]
  }));
  await page.waitForTimeout(200);
  assert.ok((await page.textContent('.bigvalue')).includes('98480 12345'), 'a valid guess is used even with low confidence');
  await type('no');
  await page.waitForTimeout(200);

  // 7. two different valid guesses: shown as choices, nothing is chosen by the app
  await page.evaluate(() => window.__haq.handleInput('nine eight', {
    source: 'voice', conf: 0.2,
    alts: [{ t: '9 8 4 8 0 1 2 3 4 5', c: 0.2 }, { t: '9 8 4 8 0 1 2 3 4 6', c: 0.2 }]
  }));
  await page.waitForTimeout(200);
  assert.ok((await screen()).includes('Did you mean') || (await screen()).includes('mean'), 'two guesses are offered as choices');

  assert.deepStrictEqual(errors, [], 'no page errors: ' + errors.join('; '));
  console.log('FIXES OK');
  await browser.close();
  server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
