// Number answers by voice, with a fake microphone that behaves like Chrome (it stops by itself after ~8 s
// of silence). Checks: a complete number is taken after 1 s; a part is kept while speaking continues;
// a part followed by 15 s of silence is read back and asked again from the start; a wrong number is said
// to be wrong and asked again; nothing said for 15 s asks again. Run: node tests/numbers.e2e.js (needs playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } }); });
const FAKE = `
  window.__spoken = [];
  const fake = { speaking: false, cancel() {}, resume() {}, getVoices() { return []; },
    speak(u) { window.__spoken.push({ t: u.text, l: u.lang });
      setTimeout(() => { if (u.onstart) u.onstart(); setTimeout(() => { if (u.onend) u.onend(); }, 30); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  // fake microphone: starts, takes pieces of speech, stops by itself after 8 s of silence
  class FakeSR {
    constructor() { this.results = []; this.active = false; window.__rec = this; }
    start() { this.active = true; this.results = []; setTimeout(() => { if (this.onstart) this.onstart(); this.arm(); }, 10); }
    arm() { clearTimeout(this.timer); this.timer = setTimeout(() => this.finish(null), 8000); }
    stop() { this.finish(null); }
    abort() { this.finish('aborted'); }
    finish(err) {
      if (!this.active) return; this.active = false; clearTimeout(this.timer);
      if (err && this.onerror) this.onerror({ error: err });
      if (this.onend) this.onend();
    }
  }
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  window.__say = (text, isFinal) => {
    const r = window.__rec; if (!r || !r.active) return false;
    r.results.push(Object.assign([{ transcript: text, confidence: 0.9 }], { isFinal: isFinal }));
    r.arm();
    if (r.onresult) r.onresult({ results: r.results });
    return true;
  };
  window.__endSession = () => { const r = window.__rec; if (r) r.finish(null); };
`;
(async () => {
  await new Promise((r) => server.listen(3117, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE);
  await page.goto('http://localhost:3117/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(1800); };
  const screen = () => page.textContent('#screen');
  const spokenSince = (n) => page.evaluate((n) => window.__spoken.slice(n).map((x) => x.t).join(' '), n);
  const count = () => page.evaluate(() => window.__spoken.length);
  const say = (t, f) => page.evaluate(([t, f]) => window.__say(t, f), [t, f]);
  const sayAfterListening = async (t, f) => { for (let i = 0; i < 40; i++) { if (await say(t, f)) return; await page.waitForTimeout(250); } throw new Error('microphone never opened'); };

  await page.click('[data-act=start]'); await page.waitForTimeout(4000);
  await type('english'); await type('ravi kumar'); await type('yes');
  await type('inter'); await type('yes'); await type('engineering'); await type('yes');
  await type('telangana'); await type('yes'); await type('B C'); await type('yes');
  await type('2 lakh'); await type('yes'); await type('one'); await type('yes');
  await type('ravi kumar'); await type('yes');

  // 1. phone number said in two parts with a pause: the first part is kept, not cut off, and then taken
  await page.waitForTimeout(2500);
  assert.ok((await screen()).includes('mobile number'), 'at the mobile number question');
  await sayAfterListening('9 8 4 8 0', true);
  await page.waitForTimeout(400);
  assert.ok((await screen()).includes('5 so far'), 'the first part is kept on screen');
  await sayAfterListening('1 2 3 4 5', true);
  await page.waitForTimeout(1600);
  assert.ok((await page.textContent('.bigvalue')).includes('98480 12345'), 'the full phone number is taken after 1 second');
  await type('yes'); await page.waitForTimeout(2000);

  // 2. Aadhaar: 6 digits, then silence for 15 seconds -> read back and asked again from the start
  assert.ok((await screen()).includes('Aadhaar'), 'at the Aadhaar question');
  const beforeStall = await count();
  await sayAfterListening('2 3 4 5 6 7', true);
  await page.waitForTimeout(19000);   // 15 s of silence, then the read-back is spoken
  const stall = await spokenSince(beforeStall);
  assert.ok(stall.includes('I heard only 6'), 'after 15 s the part heard is read back');
  assert.ok(stall.includes('two, three, four, five, six, seven'), 'the digits are read back');
  assert.ok(!(await screen()).includes('so far'), 'the part is cleared: the number starts again');
  assert.strictEqual(await page.$('[data-act=redo]'), null, 'there is no restart button');

  // 3. Aadhaar said fluently in one go: taken
  await page.waitForTimeout(2000);
  await sayAfterListening('2 3 4 5 6 7 8 9 0 1 2 3', true);
  await page.waitForTimeout(1600);
  assert.ok((await page.textContent('.bigvalue')).includes('2345 6789 0123'), 'the full Aadhaar is taken');
  await type('yes'); await page.waitForTimeout(2000);

  // 4. (income certificate, digits 6 to 10) the browser stops listening in the middle: the part is kept
  assert.ok((await screen()).toLowerCase().includes('certificate'), 'at the income certificate question');
  await sayAfterListening('1 2 3', true);
  await page.evaluate(() => window.__endSession());
  await page.waitForTimeout(1200);
  assert.ok((await screen()).includes('so far'), 'a part is still kept after the browser stops listening');
  await sayAfterListening('4 5 6', true);
  await page.waitForTimeout(1600);
  assert.ok(((await page.textContent('.bigvalue')) || '').replace(/\s/g, '').includes('123456'), 'the rest completes the certificate number');
  await type('yes'); await page.waitForTimeout(2000);

  // 5. bank number: too many digits is said to be wrong and asked again from the start
  assert.ok((await screen()).toLowerCase().includes('bank'), 'at the bank account question');
  await sayAfterListening('1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0', true);
  await page.waitForTimeout(1800);
  const wrong = await screen();
  assert.ok(wrong.includes('but I need 9-18'), 'a wrong number is said to be wrong, with the count');
  assert.ok(wrong.includes('from the start'), 'and asked again from the start');
  assert.ok(!(await page.$('.bigvalue')), 'the wrong number is not taken');

  // 6. nothing said for 15 seconds: asked again
  await page.waitForTimeout(1000);
  const beforeNothing = await count();
  await page.waitForTimeout(17000);
  const nothing = await spokenSince(beforeNothing);
  assert.ok(nothing.includes('I did not hear any number'), 'nothing said for 15 seconds: asked again');

  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('NUMBERS OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
