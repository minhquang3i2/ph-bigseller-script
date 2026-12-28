// 3.3: Summary list – dán PICKUP G–AB + PACKER C–H → mở tờ in đúng đơn, có tên list + picker; không gửi lệnh đổi trạng thái đơn.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SCRIPT = path.join(__dirname, 'mark-printed.user.js');
const ORDER = '<html><head><meta charset="utf-8"></head><body><div id=app>Orders</div></body></html>';
const PRINT = `<html><head><meta charset="utf-8"></head><body><div id=app></div><script>
 const k=new URLSearchParams(location.search).get('storeKey'); const v=localStorage.getItem(k)||sessionStorage.getItem(k)||'';
 window.print=()=>{window.__printed=(window.__printed||0)+1};
 setTimeout(()=>{document.getElementById('app').innerHTML='<div class="print_group pick_list"><div class="print_head"><div class="flex"><h1>Summary List</h1><div>SL2612280099</div></div><div class="q list_item">'+v+'</div></div></div>'},300);
</script></body></html>`;
const db = {}, other = { JT9000000999: { id: 9001, trackingNo: 'JT9000000999', viewStatus: 'cancelled' } };
const tr = i => 'JT' + (1000000000 + i);
for (let i = 0; i < 300; i++) db[tr(i)] = { id: 1000 + i, trackingNo: tr(i), printLabelMark: 1, viewStatus: 'toShip' };
// dòng PICKUP cột G..AB (22 cột); mỗi đơn 2 dòng; 1 ô có xuống dòng + dấu "
const pk = (t, l) => { const c = Array(22).fill(''); c[0] = t; c[1] = '5880'; c[17] = '"1 x Kem ""A""\nroll"'; c[21] = l; return c.join('\t'); };
const L = [pk('Tracking ID ', ''), pk('', '')];
for (let i = 0; i < 100; i++) L.push(pk(tr(i), 'SL-1228-9'), pk(tr(i), 'SL-1228-9'));
for (let i = 100; i < 200; i++) L.push(pk(tr(i), 'SL-1228-10'));
for (let i = 200; i < 203; i++) L.push(pk(tr(i), 'SL-LATE-1228-01'));
L.push(pk('JT9000000999', 'SL-LATE-1228-01'));
const PACK = ['List\tNote order\tsummary list\tprint sticker\t  \tName of Picker', 'SL-1228-9\t\tR\t\tPacker A\tPick <b>A</b>', 'SL-1228-10\t24\t\t\tPacker B\tPicker B', 'SL-LATE-1228-01\t\t\t\tP1\tP2'].join('\r\n');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  let errs = 0, gsMode = ''; const writes = [], gs = [], KEY = 'k'.repeat(64), URL0 = 'https://script.google.com/macros/s/AKtest/exec';
  await ctx.route('**/*', r => {
    const u = r.request().url(), body = r.request().postData() || '';
    if (/script\.google\.com/.test(u)) {
      const q = JSON.parse(body); gs.push(q); let o;
      if (gsMode === 'html') return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/html', body: '<html>Error</html>' });
      if (q.key !== KEY) o = { ok: false, error: 'Wrong connect code' };
      else o = { ok: true, file: '12. (27-29) Orders for Pickup', at: '', lists: { 'SL-1231-5': [tr(0), tr(1)].join(), 'SL-0101-2': tr(2), 'SL-0101-10': tr(3), 'SL-LATE-0101-01': tr(4) }, people: { 'SL-0101-2': ['Pa', 'Pi'] } };
      return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(o) });
    }
    if (/\/api\//.test(u)) {
      if (!/pageList/.test(u)) { writes.push(u); return r.fulfill({ contentType: 'application/json', body: '{"code":0}' }); }
      const q = JSON.parse(body); const src = q.status === '' ? Object.assign({}, db, other) : db;
      const rows = q.searchContent.split(',').map(t => src[t]).filter(Boolean);
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ code: 0, data: { page: { totalSize: rows.length, rows } } }) });
    }
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: /summaryList/.test(u) ? PRINT : ORDER });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  await p.addInitScript({ content: fs.readFileSync(SCRIPT, 'utf8') });
  await p.goto('https://www.bigseller.com/web/order/index.htm?status=processing'); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__bssgMP.LOOKUP_PAUSE_MS = 20; });
  let fail = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  const msg = () => p.$eval('[data-sl="msg"]', e => e.textContent);
  const paste = t => p.evaluate(t => { const d = new DataTransfer(); d.setData('text/plain', t); document.querySelector('[data-sl="txt"]').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, t);
  const print = async () => { const [w] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-sl="print"]')]); await w.waitForSelector('[data-bssg="sl-stamp"]'); return w; };
  const stamp = w => w.$eval('[data-bssg="sl-stamp"]', e => e.textContent);
  check('nút Mark printed vẫn còn', !!(await p.$('[data-bssg="mp-btn"]')));
  await p.click('[data-bssg="sl-btn"]');
  await p.evaluate(() => { document.querySelector('[data-bssg="sl-box"] details').open = true; });
  await paste('hello\tworld'); check('dán sai → báo', /No SL-/.test(await msg()));
  await paste(L.join('\r\n')); check('đọc 3 list, bỏ trùng', /3 lists \(204 tracking/.test(await msg()), await msg());
  await paste(PACK); check('đọc tên picker/packer', /names for 3 lists/.test(await msg()), await msg());
  const opts = await p.$$eval('[data-sl="list"] option', o => o.map(x => x.textContent));
  check('late trước, 9 trước 10', opts.join('|') === 'SL-LATE-1228-01 (4)|SL-1228-9 (100)|SL-1228-10 (100)', opts.join('|'));
  await p.selectOption('[data-sl="list"]', 'SL-1228-9');
  check('picker tự điền', (await p.inputValue('[data-sl="picker"]')) === 'Pick <b>A</b>');
  let w = await print(); await w.waitForTimeout(1200);
  const st = await stamp(w);
  check('khung có tên list, picker, packer, last tracking', /SL-1228-9/.test(st) && st.includes('Pick <b>A</b>') && /Packer A/.test(st) && st.includes(tr(99)), st);
  const ids = (await w.$eval('.q', e => e.textContent)).split(',').map(Number);
  check('đúng 100 đơn của list', ids.length === 100 && ids.every((x, i) => x === 1000 + i));
  check('tự mở hộp in đúng 1 lần', (await w.evaluate(() => window.__printed)) === 1);
  await w.reload(); await w.waitForSelector('[data-bssg="sl-stamp"]', { timeout: 5000 });
  check('F5 tờ in vẫn có tên, vẫn đủ đơn', (await w.$$('[data-bssg="sl-stamp"]')).length === 1 && (await w.$eval('.q', e => e.textContent)).split(',').length === 100);
  await w.screenshot({ path: '/tmp/sl_print.png' });
  check('nhớ số BigSeller', /SL2612280099/.test(await p.evaluate(() => localStorage.bssg_sl_log_v1)));
  check('nhảy sang list kế, picker đổi theo', (await p.inputValue('[data-sl="list"]')) === 'SL-1228-10' && (await p.inputValue('[data-sl="picker"]')) === 'Picker B');
  // list thiếu đơn: không in ngay, phải bấm lần 2
  await p.selectOption('[data-sl="list"]', 'SL-LATE-1228-01');
  await p.click('[data-sl="print"]'); await p.waitForTimeout(800);
  check('thiếu đơn → chưa in, nêu lý do', !ctx.pages().some(x => x !== w && /summaryList/.test(x.url())) && /Only 3 of 4.*JT9000000999 \(cancelled\)/.test(await msg()), await msg());
  await p.screenshot({ path: '/tmp/sl_warn.png' });
  w = await print();
  check('bấm nút đỏ → in 3/4, ghi mã thiếu', /Orders: 3 of 4.*Not on this sheet: JT9000000999/.test(await stamp(w)));
  await p.reload(); await p.waitForTimeout(500); check('tải lại trang vẫn còn list', (await p.$$('[data-sl="list"] option')).length === 3);
  // localStorage đầy (gặp trên máy thật)
  await p.evaluate(() => { let s = 'x'.repeat(1 << 20), i = 0; while (s.length > 1) { try { localStorage.setItem('f' + i++, s); } catch (e) { s = s.slice(s.length >> 1); } } });
  await p.click('[data-bssg="sl-btn"]'); await p.selectOption('[data-sl="list"]', 'SL-1228-10');
  w = await print();
  check('localStorage đầy vẫn in được', (await w.$eval('.q', e => e.textContent)).split(',').length === 100);
  // tốc độ dán lớn
  const big = []; for (let i = 0; i < 60000; i++) big.push(pk(tr(5000 + (i >> 1)), 'SL-1229-' + (i / 200 | 0)));
  const t0 = Date.now(); await paste(big.join('\n')); check('dán 60.000 dòng', /300 lists \(30000/.test(await msg()), (Date.now() - t0) + ' ms');
  // tự đọc file qua Web app
  const p2 = await ctx.newPage(); p2.setDefaultTimeout(8000); p2.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  await p2.addInitScript({ content: fs.readFileSync(SCRIPT, 'utf8') }); await p2.goto('https://www.bigseller.com/web/order/index.htm'); await p2.waitForTimeout(300);
  await p2.evaluate(() => { for (const k of Object.keys(localStorage)) if (/^f\d/.test(k)) localStorage.removeItem(k); });
  const m2 = () => p2.$eval('[data-sl="msg"]', e => e.textContent), o2 = () => p2.$$eval('[data-sl="list"] option', o => o.map(x => x.value).join());
  await p2.click('[data-bssg="sl-btn"]');
  check('chưa có mã kết nối → hỏi, chưa gọi Google', (await p2.isVisible('[data-sl="conn"]')) && gs.length === 0);
  await p2.fill('[data-sl="conn"]', 'abc'); await p2.click('[data-sl="connbtn"] button'); check('mã kết nối sai dạng → báo', /Wrong link/.test(await m2()));
  await p2.fill('[data-sl="conn"]', URL0 + '#' + KEY); await p2.click('[data-sl="connbtn"] button'); await p2.waitForTimeout(300);
  check('lưu mã → tự đọc file', /Ready. 4 lists/.test(await m2()) && /27-29/.test(await p2.$eval('[data-sl="file"]', e => e.textContent)) && !(await p2.isVisible('[data-sl="conn"]')), await m2());
  check('năm mới: tháng 1 trước tháng 12', (await o2()) === 'SL-LATE-0101-01,SL-0101-2,SL-0101-10,SL-1231-5', await o2());
  await p2.fill('[data-sl="find"]', '2'); check('tìm số 2 chỉ ra list 2', (await o2()) === 'SL-0101-2' && (await p2.inputValue('[data-sl="picker"]')) === 'Pi', await o2() + ' picker=' + await p2.inputValue('[data-sl="picker"]') + ' ' + await p2.evaluate(() => sessionStorage.bssg_sl_data_v1));
  await p2.fill('[data-sl="find"]', '1'); check('tìm 1 ra LATE-01', (await o2()) === 'SL-LATE-0101-01', await o2()); await p2.fill('[data-sl="find"]', '');
  await p2.click('[data-sl="change"]'); await p2.fill('[data-sl="link"]', 'https://docs.google.com/spreadsheets/d/abcdefghijklmnopqrstuvwxyz/edit#gid=0'); await p2.waitForTimeout(300);
  check('gửi link mới lên Web app, xong thì xoá ô', /abcdefghij/.test(gs[gs.length - 1].link) && (await p2.inputValue('[data-sl="link"]')) === '');
  await p2.fill('[data-sl="find"]', '2'); await p2.screenshot({ path: '/tmp/sl_auto.png' });
  await p2.fill('[data-sl="find"]', '10');
  const [w2] = await Promise.all([ctx.waitForEvent('page'), p2.click('[data-sl="print"]')]); await w2.waitForSelector('[data-bssg="sl-stamp"]');
  check('in list cuối ngày: đứng yên, không nhảy sang ngày cũ', (await p2.inputValue('[data-sl="list"]')) === 'SL-0101-10', await p2.inputValue('[data-sl="list"]'));
  // dữ liệu cũ hơn 1 phút: tự đọc lại ngay trước khi in
  const old = () => p2.evaluate(() => { window.__bssgSL.STALE_MS = -1; });
  await old(); let n0 = gs.length; await p2.fill('[data-sl="find"]', '2'); await p2.fill('[data-sl="picker"]', 'Hand name');
  const [w3] = await Promise.all([ctx.waitForEvent('page'), p2.press('[data-sl="find"]', 'Enter')]); await w3.waitForSelector('[data-bssg="sl-stamp"]');
  check('gõ số + Enter: đọc lại file rồi in, giữ tên gõ tay', gs.length === n0 + 1 && /SL-0101-2/.test(await stamp(w3)) && /Hand name/.test(await stamp(w3)), await stamp(w3));
  await p2.fill('[data-sl="find"]', '10'); check('list khác không dính tên gõ tay', (await p2.inputValue('[data-sl="picker"]')) === '');
  await p2.waitForTimeout(700);
  gsMode = 'html'; n0 = ctx.pages().length; await p2.click('[data-sl="print"]'); await p2.waitForTimeout(800);
  check('Google lỗi → chưa in, báo bấm lại', ctx.pages().length === n0 && /Google is busy.*Press PRINT again/s.test(await m2()) && (await o2()) === 'SL-0101-10', await m2());
  const [w4] = await Promise.all([ctx.waitForEvent('page'), p2.click('[data-sl="print"]')]); await w4.waitForSelector('[data-bssg="sl-stamp"]');
  check('bấm lại → in bằng list đã đọc', /SL-0101-10/.test(await stamp(w4)));
  check('giao diện không còn tiếng Việt', !/[À-ÖØ-öø-ỹ]/.test(await p2.evaluate(() => [...document.querySelectorAll('[data-bssg]')].map(e => e.textContent).join(' '))));
  // 3.4: mở link cài đặt
  const DEP = 'AKtest_-' + 'a'.repeat(20), c3 = await b.newContext(); let hits = 0;
  await c3.route('**/*', r => { if (/script\.google/.test(r.request().url())) { hits++; const q = JSON.parse(r.request().postData()); return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(q.key === KEY && r.request().url().includes(DEP) ? { ok: true, file: 'F', lists: { 'SL-1228-1': tr(0) }, people: {} } : { ok: false, error: 'Wrong connect code' }) }); } return r.fulfill({ contentType: 'text/html', body: ORDER.replace('<body>', '<body><script>history.replaceState(null,"","/web/order/index.htm?status=new")</script>') }); });
  const p3 = await c3.newPage(); await p3.addInitScript({ content: fs.readFileSync(SCRIPT, 'utf8') });
  const O = 'https://www.bigseller.com/web/order/index.htm', m3 = () => p3.$eval('[data-sl="msg"]', e => e.textContent);
  await p3.goto(O + '#phcode=' + DEP + '.' + KEY); await p3.waitForTimeout(500);
  check('mở link cài đặt → tự nối, tự đọc file, mở sẵn khung', /Ready. 1 lists/.test(await m3()) && await p3.isVisible('[data-sl="print"]') && !(await p3.isVisible('[data-sl="conn"]')), await m3());
  check('mã đã xoá khỏi thanh địa chỉ', p3.url() === O + '?status=new', p3.url());
  await p3.goto('about:blank'); await p3.goto(O + '#phcode=' + 'B'.repeat(30) + '.' + KEY); await p3.waitForTimeout(400);
  check('link lạ không đổi được Web app', /already set up/.test(await m3()) && (await p3.evaluate(() => localStorage.bssg_sl_conn_v1)).includes(DEP));
  await p3.reload(); await p3.waitForTimeout(400); check('lần sau không hiện lại', !(await p3.isVisible('[data-bssg="sl-box"]')));
  check('mã công khai không chứa khoá', !/macros\/s\/AK/.test(fs.readFileSync(SCRIPT, 'utf8')));
  check('không gửi lệnh ghi nào lên BigSeller', writes.length === 0, writes.length); check('không lỗi JS', errs === 0);
  await b.close(); console.log(fail ? 'Summary list: FAIL ' + fail : 'Summary list: PASS ALL'); process.exit(fail ? 1 : 0);
})();
