// Bộ nạp: chạy bản kèm sẵn, nhận bản mới, nút Update now, bản lỗi thì quay về, mất mạng vẫn chạy.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BR = fs.readFileSync(path.join(__dirname, 'mark-printed.user.js'), 'utf8');
const CORE = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const ver = /@version\s+(\S+)/.exec(CORE)[1];
const as = v => CORE.replace('// @version      ' + ver, '// @version      ' + v).replace("var VERSION = '" + ver + "'", "var VERSION = '" + v + "'");
let served = CORE, up = true, apiHits = 0;
(async () => {
  const b = await chromium.launch(); let fail = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  const open = async () => {
    const ctx = await b.newContext();
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (/github/.test(u)) { if (/api\.github/.test(u)) apiHits++; return up ? r.fulfill({ headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, contentType: 'text/plain; charset=utf-8', body: served }) : r.abort(); }
      return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(5000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.addInitScript({ content: 'addEventListener("DOMContentLoaded",function(){' + BR + '\n})' });
    await p.goto('https://www.bigseller.com/web/order/index.htm'); await p.waitForTimeout(600); return p;
  };
  const st = p => p.evaluate(() => [window.__phmpLoader, window.__phmpStarted, document.querySelectorAll('[data-bssg="mp-btn"]').length].join());
  const say = p => p.$eval('[data-bssg="mp-box"] [data-bssg="update"] + span', e => e.textContent);

  up = false; let p = await open();
  check('mất mạng, lần đầu: chạy bản kèm sẵn', (await st(p)) === `${ver},${ver},1`, await st(p));
  await p.click('[data-bssg="mp-btn"]'); await p.click('[data-bssg="mp-box"] [data-bssg="update"]'); await p.waitForTimeout(400);
  check('Update lúc mất mạng → báo lỗi, vẫn chạy', /Update failed/.test(await say(p)), await say(p));
  up = true; await p.click('[data-bssg="mp-box"] [data-bssg="update"]'); await p.waitForTimeout(400);
  check('đang bản mới nhất', /latest/.test(await say(p)), await say(p));
  served = as('5.100'); await p.click('[data-bssg="mp-box"] [data-bssg="update"]'); await p.waitForTimeout(2500);
  check('Update now → tự tải lại, lên 5.100 (lớn hơn 3.3)', (await st(p)) === ver + ',5.100,1', await st(p));
  check('nút Update hỏi thẳng API', apiHits >= 2, apiHits);
  up = false; await p.reload(); await p.waitForTimeout(600);
  check('mất mạng sau đó: vẫn chạy 5.100 đã lưu', (await st(p)) === ver + ',5.100,1', await st(p)); up = true;
  served = '<html>login</html>'; const bad1 = await p.evaluate(() => window.__phmpUpdate().catch(e => e.message));
  check('link trả trang lạ → từ chối', /did not return the script/.test(bad1), bad1);
  served = as('5.111').slice(0, 30000); const bad2 = await p.evaluate(() => window.__phmpUpdate().then(x => x.status, e => 'ERR ' + e.message));
  check('file tải dở → từ chối', /^ERR/.test(bad2), bad2);
  served = as('5.112').replace("'use strict';", "'use strict'; throw new Error('boom');");
  await p.evaluate(() => window.__phmpUpdate()); await p.reload(); await p.waitForTimeout(600);
  check('bản mới chạy lỗi → quay về bản kèm sẵn', (await st(p)) === `${ver},${ver},1`, await st(p));
  const again = await p.evaluate(() => window.__phmpUpdate().then(x => x.status));
  check('không tải lại đúng bản lỗi', again === 'latest', again);
  served = as('5.113'); await p.evaluate(() => window.__phmpUpdate()); await p.reload(); await p.waitForTimeout(600);
  check('có bản sửa thì nhận tiếp', (await st(p)) === ver + ',5.113,1', await st(p));

  served = as('5.114'); p = await open(); await p.waitForTimeout(3200);
  check('tự hỏi bản mới, chưa nghỉ tay thì chưa F5', (await p.evaluate(() => window.__phmpStarted)) === ver && (await p.evaluate(() => JSON.parse(localStorage.phmp_core_v1).v)) === '5.114' && !(await p.evaluate(() => window.__phmpIdle())));
  // nghỉ tay đủ 3 phút: tự lên bản mới; đang tích đơn thì chưa
  served = CORE; p = await b.newContext().then(async c => { await c.route('**/*', r => /github/.test(r.request().url()) ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain; charset=utf-8', body: served }) : r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' })); const x = await c.newPage(); x.errs = []; await x.clock.install(); await x.addInitScript({ content: 'addEventListener("DOMContentLoaded",function(){' + BR + '\n})' }); await x.goto('https://www.bigseller.com/web/order/index.htm'); return x; });
  const vv = () => p.evaluate(() => window.__phmpStarted), adv = async s => { for (let i = 0; i < s / 15; i++) { await p.clock.runFor(15000).catch(() => {}); await p.waitForLoadState().catch(() => {}); } await new Promise(r => { const e = Date.now() + 150; (function k() { Date.now() > e ? r() : setImmediate(k); })(); }); };
  await p.evaluate(() => { const c = document.createElement('i'); c.className = 'ant-checkbox-checked'; document.body.appendChild(c); });
  served = as('5.20'); await adv(330); check('5 phút: đã tải, đang tích đơn nên chưa F5', (await vv()) === ver && /"5\.20"/.test(await p.evaluate(() => localStorage.phmp_core_v1 || '')), await vv());
  await p.evaluate(() => document.querySelector('.ant-checkbox-checked').remove()); await adv(45); check('rảnh → tự lên bản mới, không ai bấm', (await vv()) === '5.20', await vv());
  // trang chặn eval: vẫn chạy bản kèm sẵn
  { const c = await b.newContext(); await c.route('**/*', r => r.fulfill({ contentType: 'text/html', headers: { 'content-security-policy': "script-src 'unsafe-inline'" }, body: '<html><body>x<script>' + BR.replace(/<\/script/gi, '<\\/script') + '</script></body></html>' })); const x = await c.newPage(); await x.goto('https://www.bigseller.com/web/order/index.htm'); await x.waitForTimeout(400); check('trang chặn eval: vẫn chạy', (await st(x)) === `${ver},${ver},1`, await st(x)); }
  // localStorage đầy
  served = CORE; p = await open();
  await p.evaluate(() => { let s = 'x'.repeat(1 << 20), i = 0; while (s.length > 1) { try { localStorage.setItem('f' + i++, s); } catch (e) { s = s.slice(s.length >> 1); } } });
  served = as('5.115'); await p.evaluate(() => window.__phmpUpdate()); await p.reload(); await p.waitForTimeout(600);
  check('localStorage đầy vẫn cập nhật được', (await st(p)) === ver + ',5.115,1', await st(p));
  check('không lỗi JS', p.errs.length === 0, p.errs.join());
  await b.close(); console.log(fail ? 'Loader: FAIL ' + fail : 'Loader: PASS ALL'); process.exit(fail ? 1 : 0);
})();
