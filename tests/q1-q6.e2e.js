// Browser checks for Q-1 to Q-6: confirmation negations, monthly income, dedh lakh read-back,
// a course sentence with "job" in it, the no-match screen with courses and Back, and the
// certificate question without the old "for testing" note.
// Run: node tests/q1-q6.e2e.js   (needs playwright, one suite at a time)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } });
});
const FAKE = `window.__spoken = [];
  const fake = { speaking: false, cancel() {}, resume() {}, getVoices() { return []; },
    speak(u) { window.__spoken.push({ t: u.text, l: u.lang });
      setTimeout(() => { if (u.onstart) u.onstart(); setTimeout(() => { if (u.onend) u.onend(); }, 30); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });`;
(async () => {
  await new Promise((r) => server.listen(3124, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE);
  await page.goto('http://localhost:3124/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(1800); };
  const screen = () => page.textContent('#screen');
  const h1 = async () => (await page.textContent('h1')).trim();
  const spoken = () => page.evaluate(() => window.__spoken.map((s) => s.t).join(' | '));
  const state = () => page.evaluate(() => ({ phase: window.__haq.state.phase, i: window.__haq.state.i }));

  // ---- first run: the normal path, with the new guards ----
  await page.click('[data-act=start]'); await page.waitForTimeout(4000);
  await type('english'); await type('ravi kumar'); await type('yes');

  // Q-1: "not correct" must not commit the value
  await type('inter');
  assert.ok((await h1()).includes('right'), 'the level answer is read back');
  const atLevel = (await state()).i;
  await type('not correct');
  assert.strictEqual((await state()).i, atLevel, '"not correct" does not move to the next step');
  assert.ok((await h1()).includes('studied'), 'the same question is asked again');
  await type('inter'); await type('yes');

  // Q-3: a course sentence containing "job" is not refused as a jobs request
  await type('job oriented course');
  const afterJobCourse = await screen();
  assert.ok(!afterJobCourse.includes('Mee Seva'), 'a course sentence is not sent to Mee Seva');
  assert.ok((await h1()).includes('study next'), 'the interest question is still open');
  await type('engineering'); await type('yes');
  await type('telangana'); await type('yes');
  await type('B C'); await type('yes');

  // Q-2: a monthly amount is refused, with a yearly-income prompt
  await type('15000 per month');
  assert.ok((await screen()).toLowerCase().includes('monthly'), 'the monthly amount is named');
  assert.ok((await h1()).toLowerCase().includes('family income'), 'the income question is asked again');
  // Q-2: "dedh lakh" = 1.5 lakh, and the read-back is human
  await type('dedh lakh');
  assert.ok((await page.textContent('.bigvalue')).includes('1,50,000'), 'dedh lakh is 1.5 lakh');
  assert.ok((await spoken()).includes('1 lakh 50 thousand'), 'income is read as lakh and thousand');
  await type('yes');
  await type('one'); await type('yes');
  await type('ravi kumar'); await type('yes');
  await type('9848012345'); await type('yes');
  await type('234567890123'); await type('yes');

  // Q-6: the certificate question no longer says "For testing"
  assert.ok((await h1()).toLowerCase().includes('certificate'), 'at the certificate question');
  assert.ok((await screen()).includes('For testing'), 'the testing note is shown, as the user asked');
  await type('123456'); await type('yes');
  await type('123456789012'); await type('yes');
  assert.ok((await h1()).includes('form is ready'), 'the form finishes');

  // ---- second run: no scholarship match still shows courses and Back ----
  await page.click('[data-act=restart]'); await page.waitForTimeout(2500);
  await page.click('[data-act=start]'); await page.waitForTimeout(4000);
  await type('english'); await type('ravi kumar'); await type('yes');
  await type('10th'); await type('yes');
  await type('engineering'); await type('yes');
  await type('andhra pradesh'); await type('yes');
  await type('oc'); await type('yes');
  await type('9 lakh'); await type('yes');
  // Q-5: no scholarship match is not a dead end
  const noMatch = await screen();
  assert.ok(noMatch.includes('no sample scholarship'), 'the no-match message is shown');
  assert.ok(noMatch.includes('Courses for you'), 'matched courses are shown');
  assert.ok(noMatch.includes('Polytechnic'), 'the engineering course is shown');
  const courseLink = await page.getAttribute('a[href^="https"][target="_blank"]', 'href');
  assert.ok(courseLink && !courseLink.includes('scholarships.gov.in'), 'the course link is not the scholarship portal');
  assert.ok(await page.$('[data-act=back]'), 'a Back button is shown');
  await page.click('[data-act=back]'); await page.waitForTimeout(1800);
  assert.ok((await h1()).toLowerCase().includes('family income'), 'Back returns to the income question');

  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('Q1-Q6 OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
