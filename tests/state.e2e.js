// State question: "other" asks for the name, a spelling slip gives "Did you mean ...?", and a partial number
// is kept on screen without speaking. Run: node tests/state.e2e.js (needs playwright)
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
  await new Promise((r) => server.listen(3116, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE);
  await page.goto('http://localhost:3116/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); await page.waitForTimeout(1800); };
  const screen = () => page.textContent('#screen');
  const count = () => page.evaluate(() => window.__spoken.length);
  await page.click('[data-act=start]'); await page.waitForTimeout(4000);
  await type('english'); await type('ravi kumar'); await type('yes');
  await type('inter'); await type('yes'); await type('engineering'); await type('yes');
  // at the state question
  assert.ok((await screen()).includes('Which state do you live in?'), 'state question is shown');
  assert.ok((await screen()).includes('Uttar Pradesh'), 'all states are listed, not only two');
  assert.ok((await screen()).includes('Not in the list'), 'the "not in the list" option is shown');

  // "other": the app asks for the name
  await type('other');
  const last = await page.evaluate(() => window.__spoken.slice(-1)[0].t);
  assert.ok(last.includes('say or type the name of your state'), 'asks for the state name');

  // a spelling slip: did you mean, read out, with both choices
  const b = await count();
  await type('Uttar Pardesh');
  assert.ok((await screen()).includes('Did you mean'), 'a close spelling is offered as a question');
  const said = (await page.evaluate(() => window.__spoken.slice(-3))).map((x) => x.t).join(' ');
  assert.ok(said.includes('Uttar Pradesh'), 'the suggestion is read out');
  await page.click('[data-act=cand]');
  await page.waitForTimeout(300);
  assert.ok((await screen()).includes('Uttar Pradesh'), 'tapping the suggestion confirms the state');
  await type('yes'); await page.waitForTimeout(1200);

  // exact name typed with a different state
  await type('no'); await page.waitForTimeout(1200);          // reject: same question again
  await type('telangana'); await type('yes'); await page.waitForTimeout(1200);
  // category, income, pick, name then the mobile number
  await type('B C'); await type('yes'); await type('2 lakh'); await type('yes');
  await type('one'); await type('yes'); await type('ravi kumar'); await type('yes');
  // a partial number: kept on screen, nothing spoken
  const before = await count();
  await type('98480');
  assert.ok((await screen()).includes('5 so far'), 'partial number shown on screen');
  assert.strictEqual(await count(), before, 'partial number is not spoken');
  await type('12345');
  assert.ok((await page.textContent('.bigvalue')).includes('98480 12345'), 'the full number is taken');

  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('STATE OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
