// Numbers said in parts: the app keeps what it heard, waits 5 seconds, then reads back what it has and asks
// for the rest. "Start this number again" clears it. The income certificate number works the same way.
// Run: node tests/numbers.e2e.js (needs playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } }); });
const FAKE = `window.__spoken=[]; const fake={speaking:false,cancel(){},resume(){},getVoices(){return[]},
  speak(u){window.__spoken.push({t:u.text,l:u.lang}); setTimeout(()=>{if(u.onstart)u.onstart(); setTimeout(()=>{if(u.onend)u.onend()},30)},20)}};
  Object.defineProperty(window,'speechSynthesis',{value:fake,configurable:true});`;
(async () => {
  await new Promise((r) => server.listen(3117, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE);
  await page.goto('http://localhost:3117/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(1800); };
  const screen = () => page.textContent('#screen');
  const count = () => page.evaluate(() => window.__spoken.length);
  await page.click('[data-act=start]'); await page.waitForTimeout(4000);
  await type('english'); await type('ravi kumar');
  await type('inter'); await type('yes'); await type('engineering'); await type('yes');
  await type('telangana'); await type('yes'); await type('B C'); await type('yes');
  await type('2 lakh'); await type('yes'); await type('one'); await type('yes');
  await type('ravi kumar'); await type('yes');
  // mobile: full number
  await type('9848012345'); await type('yes');
  // aadhaar: 6 of 12 said, then a pause
  await type('234567');
  assert.ok((await screen()).includes('6 so far'), 'the part heard is kept on screen');
  assert.ok(await page.$('[data-act=redo]'), 'the "start this number again" button is shown');
  const before = await count();
  await page.waitForTimeout(5800);                    // no more digits for 5 seconds
  const after = await page.evaluate((n) => window.__spoken.slice(n).map((x) => x.t).join(' '), before);
  assert.ok(after.includes('I heard only 6 so far'), 'after 5 seconds it says what it heard');
  assert.ok(after.includes('two, three, four, five, six, seven'), 'and reads the digits back');
  // start again from the beginning
  await page.click('[data-act=redo]'); await page.waitForTimeout(1500);
  assert.ok(!(await screen()).includes('6 so far'), 'the part heard is cleared');
  await type('234567890123');
  assert.ok((await page.textContent('.bigvalue')).includes('2345 6789 0123') || (await page.textContent('.bigvalue')).includes('234567890123'), 'the full Aadhaar is taken');
  await type('yes');
  // income certificate number (letters and digits): said in parts
  await type('AB12');
  assert.ok((await screen()).includes('4 so far'), 'the income certificate part is kept');
  await type('34567');
  assert.ok((await page.textContent('.bigvalue')).includes('A B 1 2 3 4 5 6 7'), 'the income certificate number is taken in parts');
  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('NUMBERS OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
