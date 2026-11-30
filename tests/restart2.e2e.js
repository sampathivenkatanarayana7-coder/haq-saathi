// The start page shows the language question as text; after Start over no leftover message is shown.
// Run: node tests/restart2.e2e.js (needs playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } }); });
const FAKE = `window.__spoken=[]; const fake={speaking:false,cancel(){},resume(){},getVoices(){return[]},speak(u){window.__spoken.push({t:u.text,l:u.lang});setTimeout(()=>{if(u.onstart)u.onstart();setTimeout(()=>{if(u.onend)u.onend()},30)},20)}}; Object.defineProperty(window,'speechSynthesis',{value:fake,configurable:true});`;
(async () => {
  await new Promise((r) => server.listen(3145, r));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(FAKE); await p.goto('http://localhost:3145/');
  const type = async (v) => { await p.fill('#textIn', v); await p.press('#textIn', 'Enter'); await p.waitForTimeout(1500); };
  await p.click('[data-act=start]'); await p.waitForTimeout(3000);
  const langShown = await p.textContent('#screen');
  assert.ok(langShown.includes('Which language do you prefer: English, Hindi, or Telugu?'), 'the language question is shown as text');
  assert.ok(langShown.includes('Say or type: English, Hindi, or Telugu.'), 'the choices are shown as text');
  await type('english'); await type('ravi kumar'); await type('yes');
  await type('inter'); await type('yes'); await type('engineering'); await type('yes');
  await type('telangana'); await type('yes'); await type('B C'); await type('yes');
  await type('2 lakh'); await type('yes'); await type('one'); await type('yes');
  await type('ravi kumar'); await type('yes');
  await type('9848012345'); await type('yes'); await type('234567890123'); await type('yes');
  await type('123456'); await type('yes'); await type('123456789012'); await type('yes');
  await p.waitForTimeout(2000);
  await p.click('[data-act=restart]'); await p.waitForTimeout(2500);
  const afterRestart = await p.textContent('#screen');
  assert.ok(!afterRestart.includes('I did not hear anything'), 'no leftover message after Start over');
  assert.ok(afterRestart.includes('Find your course'), 'the start page is shown');
  await p.click('[data-act=start]'); await p.waitForTimeout(3000);
  const second = await p.textContent('#screen');
  assert.ok(second.includes('Which language do you prefer'), 'the language question is shown again as text');
  assert.ok(!second.includes('I did not hear anything'), 'no leftover message on the second start');
  assert.deepStrictEqual(errors, [], errors.join('; '));
  console.log('RESTART2 OK');
  await b.close(); server.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
