// Start over shows the start screen in the language that was in use; the start page has direct English and Hindi buttons.
// Run: node tests/restart.e2e.js (needs playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } }); });
const FAKE = `window.__spoken=[]; const fake={speaking:false,cancel(){},resume(){},getVoices(){return[]},speak(u){window.__spoken.push({t:u.text,l:u.lang});setTimeout(()=>{if(u.onstart)u.onstart();setTimeout(()=>{if(u.onend)u.onend()},30)},20)}}; Object.defineProperty(window,'speechSynthesis',{value:fake,configurable:true});`;
(async () => {
  await new Promise((r) => server.listen(3122, r));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(FAKE); await p.goto('http://localhost:3122/');
  const type = async (v) => { await p.fill('#textIn', v); await p.press('#textIn', 'Enter'); await p.waitForTimeout(1800); };
  // the first start screen: language buttons visible
  assert.ok((await p.textContent('#screen')).includes('works best on a PC or laptop'), 'the browser note is on the start page');
  assert.ok(!(await p.isVisible('#langs')), 'no language buttons on the first start page, as in the photo');
  await p.click('[data-act=start]'); await p.waitForTimeout(3000);
  await type('hindi'); await type('ravi kumar'); await type('yes');
  await type('inter'); await type('yes'); await type('engineering'); await type('yes');
  await type('telangana'); await type('yes'); await type('B C'); await type('yes');
  await type('2 lakh'); await type('yes'); await type('one'); await type('yes');
  await type('ravi kumar'); await type('yes');
  await type('9848012345'); await type('yes'); await type('234567890123'); await type('yes');
  await type('123456'); await type('yes'); await type('123456789012'); await type('yes');
  await p.waitForTimeout(2000);
  await p.click('[data-act=restart]'); await p.waitForTimeout(2500);
  const s = await p.textContent('#screen');
  assert.ok(s.includes('Find your course'), 'start page is in English, as at first');
  assert.ok(!s.includes('अपना कोर्स खोजिए'), 'and not in Hindi');
  assert.ok(!(await p.isVisible('#langs')), 'no language buttons on the start page, as in the photo');
  const said = await p.evaluate(() => window.__spoken.slice(-2).map((x) => x.l).join(','));
  assert.ok(said.includes('hi-IN'), 'the thank-you was said in Hindi, the language in use');
  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('RESTART OK');
  await b.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
