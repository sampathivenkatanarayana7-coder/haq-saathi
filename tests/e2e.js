// End-to-end check in headless Chrome. Needs: npm i playwright (dev only). Run: node tests/e2e.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(d); } });
});
const assert = require('assert');
(async () => {
  await new Promise((r) => server.listen(3111, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:3111/');
  const type = async (v) => { await page.fill('#textIn', v); await page.press('#textIn', 'Enter'); };
  const h1 = async () => (await page.textContent('h1')).trim();
  assert.ok((await h1()).includes('Haq Saathi'));
  await page.click('[data-act=start]');
  await type('english');     await type('ravi kumar'); await type('yes');   // language, first name, confirmed
  await type('inter');       assert.ok((await h1()).includes('right')); await type('yes');
  await type('engineering'); await type('yes');
  await type('telangana');   await type('haan');
  await type('B C');         await type('yes');
  await type('2 lakh');      assert.ok((await page.textContent('.bigvalue')).includes('2,00,000')); await type('yes');
  assert.ok((await page.textContent('#screen')).includes('Sample data'));          // verify note
  await type('one');         await type('yes');                                    // pick scholarship 1
  await type('ravi kumar');  await type('yes');
  await type('9 8 4 8 0 1 2');                                                    // too short -> not guessed
  assert.ok((await page.locator('.note').last().textContent()).includes('7 so far'));
  await type('galat hai');                                                  // back one step to name
  assert.ok((await h1()).toLowerCase().includes('full name'));
  await type('ravi kumar');  await type('yes');
  await type('9848012345');  assert.ok((await page.textContent('.bigvalue')).includes('98480 12345')); await type('yes');
  await type('I need a job'); assert.ok((await page.locator('.note').last().textContent()).includes('Mee Seva'));
  await type('234567890123'); await type('yes');
  await type('123456');      await type('yes');
  await type('123456789012'); await type('yes');
  assert.ok((await h1()).includes('form is ready'));
  assert.ok((await page.textContent('dl.summary')).includes('98480 12345'));
  await page.click('[data-act=restart]');
  await page.click('[data-act=start]');
  await type('I want to die');
  assert.ok((await page.textContent('#screen')).includes('112') && (await page.textContent('#screen')).includes('100'));
  await page.screenshot({ path: '/home/claude/e2e-danger.png' });
  assert.deepStrictEqual(errors, []);
  console.log('E2E OK');
  await browser.close(); server.close();
})().catch((e) => { console.error('E2E FAIL', e.message); process.exit(1); });
