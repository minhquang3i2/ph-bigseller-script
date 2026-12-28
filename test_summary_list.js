// 3.3: Summary list – dán PICKUP G–AB + PACKER C–H → mở tờ in đúng đơn, có tên list + picker; không gửi lệnh đổi trạng thái đơn.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SCRIPT = path.join(__dirname, 'core.js');
const ORDER = '<html><head><meta charset="utf-8"></head><body><div id=app>Orders</div></body></html>';
const PRINT = `<html><head><meta charset="utf-8"></head><body><div id=app></div><script>
 const k=new URLSearchParams(location.search).get('storeKey'); const v=localStorage.getItem(k)||sessionStorage.getItem(k)||'';
 window.print=()=>{window.__printed=(window.__printed||0)+1};
 setTimeout(()=>{document.getElementById('app').innerHTML='<div class="print_group pick_list"><div class="print_head"><div class="flex"><h1>Summary List</h1><div>SL2612280099</div></div><div>Package Qty: '+(v.split(',').length-(window.name==='x'||localStorage.BADSHEET?1:0))+'</div><div>Total Items: '+(v.split(',').length+Number(localStorage.COMBO||0))+'</div><div>Print: Dec 28,2026 15:48</div><div class="q list_item">'+v+'</div></div></div>'},300);
</script></body></html>`;
const IT = [{ varSku: 'Sku-A', quantity: 1 }];
let TWIN = false; const db = {}, other = { JT9000000999: { id: 9001, trackingNo: 'JT9000000999', state: 'canceled', orderItemList: IT } };
const tr = i => 'JT' + (1000000000 + i);
for (let i = 0; i < 300; i++) db[tr(i)] = { id: 1000 + i, trackingNo: tr(i), printLabelMark: 1, state: 'processing', viewStatus: 'To Ship', orderItemList: IT };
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
  let FILE = '12. (27-29) Orders for Pickup'; const DET = {}, BADR = {}, ALSO = {}, SRV = { 'SL-1231-5': [tr(0), tr(1)].join(), 'SL-0101-2': tr(2), 'SL-0101-10': tr(3), 'SL-LATE-0101-01': tr(4) };
  await ctx.route('**/*', r => {
    const u = r.request().url(), body = r.request().postData() || '';
    if (/script\.google\.com/.test(u)) {
      const q = JSON.parse(body); gs.push(q); let o;
      if (gsMode === 'html') return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/html', body: '<html>Error</html>' });
      if (q.key !== KEY) o = { ok: false, error: 'Wrong connect code' };
      else if (/BADLINK/.test(q.link || '')) o = { ok: false, error: 'No access to this file' };
      else if (q.list) { const n = q.list, D = DET[n] || SRV[n].split(',').map(x => [x, [['SKU-a', 1]]]); o = { ok: true, file: FILE, list: n, orders: D, badRows: BADR[n] || [], also: ALSO[n] || {}, people: { 'SL-0101-2': ['Pa', 'Pi'] } }; }
      else o = { ok: true, file: FILE, at: '', lists: SRV, people: { 'SL-0101-2': ['Pa', 'Pi'] } }; if (0) o = { ok: true, file: '12. (27-29) Orders for Pickup', at: '', lists: { 'SL-1231-5': [tr(0), tr(1)].join(), 'SL-0101-2': tr(2), 'SL-0101-10': tr(3), 'SL-LATE-0101-01': tr(4) }, people: { 'SL-0101-2': ['Pa', 'Pi'] } };
      return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(o) });
    }
    if (/\/api\//.test(u)) {
      if (!/pageList/.test(u)) { writes.push(u); return r.fulfill({ contentType: 'application/json', body: '{"code":0}' }); }
      const q = JSON.parse(body); if (q.status !== '') console.log('FAIL summary list phải tìm mọi tab'); const src = Object.assign({}, db, other);
      const wantT = q.searchContent.split(','); const rows = wantT.map(t => src[t]).filter(Boolean).concat(TWIN ? Object.values(db).filter(x => /^TW/.test(x.trackingNo) && wantT.includes(x.trackingNo)) : []);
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
  const go = async (pg, key) => { const [w] = await Promise.all([ctx.waitForEvent('page'), pg.click('[data-sl="' + key + '"]')]); await w.waitForSelector('[data-bssg="sl-stamp"]'); return w; };
  const rep = pg => pg.$eval('[data-sl="check"]', e => e.textContent);
  const print = async () => { await p.click('[data-sl="print"]'); await p.waitForSelector('[data-sl="go-todo"]'); return go(p, 'go-todo'); };
  const print0 = async () => { const [w] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-sl="print"]')]); await w.waitForSelector('[data-bssg="sl-stamp"]'); return w; };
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
  // 3.8: tên list to, không tràn; giấy 4 inch không bị cắt bên phải
  const nm = await w.evaluate(() => { const s = document.querySelector('[data-bssg="sl-stamp"]'), n = s.querySelector('[data-bssg="sl-name"]'); return { ratio: n.offsetWidth / s.offsetWidth, px: parseFloat(getComputedStyle(n.lastChild).fontSize) / s.offsetWidth, rows: n.children.length, over: s.scrollWidth - s.clientWidth }; });
  check('tên list chiếm bên trái, chữ to, không tràn', nm.rows === 2 && nm.px > 0.12 && nm.ratio < 0.68 && nm.over <= 0, JSON.stringify(nm));
  for (const [wmm, name] of [[101.6, '4 inch'], [210, 'A4']]) { await w.setViewportSize({ width: Math.round(wmm / 25.4 * 96), height: 576 }); await w.emulateMedia({ media: 'print' }); const r = await w.evaluate(() => { const g = document.querySelector('.print_group'); g.style.width = '210mm'; g.style.margin = 0; return g.getBoundingClientRect().width * (g.currentCSSZoom && g.getBoundingClientRect().width > innerWidth + 1 ? g.currentCSSZoom : 1) / innerWidth; }); check('giấy ' + name + ': vừa bề ngang', r <= 1.01 && r > 0.9, r); }
  await w.emulateMedia({ media: null }); await w.setViewportSize({ width: 1366, height: 900 });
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
  check('thiếu đơn → chưa in, nêu lý do', !ctx.pages().some(x => x !== w && /summaryList/.test(x.url())) && /NOT PRINTED YET.*File: 4 orders. BigSeller: Shipping 3 · Cannot print 1.*JT9000000999: Canceled. Will not print/.test(await rep(p)), await rep(p));
  await p.screenshot({ path: '/tmp/sl_warn.png' });
  w = await go(p, 'go-todo');
  check('bấm nút đỏ → in 3/4, ghi mã thiếu', /Orders: 3 of 4.*Not on this sheet: JT9000000999 \(Canceled\)/.test(await stamp(w)));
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
  const far = m => { const n = new Date(); return Math.min(...[-1, 0, 1].map(y => Math.abs(new Date(n.getFullYear() + y, +m.slice(0, 2) - 1, +m.slice(2)) - new Date(n.getFullYear(), n.getMonth(), n.getDate())))); }; const grp = far('1231') <= far('0101') ? [['SL-1231-5'], ['SL-LATE-0101-01', 'SL-0101-2', 'SL-0101-10']] : [['SL-LATE-0101-01', 'SL-0101-2', 'SL-0101-10'], ['SL-1231-5']];
  check('qua năm: ngày gần hôm nay nhất trước', (await o2()) === grp.flat().join(), await o2());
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
  check('gõ số + Enter: đọc lại file rồi in, giữ tên gõ tay', gs.length === n0 + 1 && gs[gs.length - 1].list === 'SL-0101-2' && /Checked: same as/.test(await stamp(w3)) && /SL-0101-2/.test(await stamp(w3)) && /Hand name/.test(await stamp(w3)), await stamp(w3));
  await p2.fill('[data-sl="find"]', '10'); check('list khác không dính tên gõ tay', (await p2.inputValue('[data-sl="picker"]')) === '');
  await p2.waitForTimeout(700);
  gsMode = 'html'; n0 = ctx.pages().length; await p2.click('[data-sl="print"]'); await p2.waitForTimeout(800);
  check('Google lỗi → chưa in, báo bấm lại', ctx.pages().length === n0 && /NOT PRINTED.*Google is busy.*Press PRINT again/s.test(await m2()) && (await o2()) === 'SL-0101-10', await m2());
  await p2.click('[data-sl="print"]'); await p2.waitForSelector('[data-sl="go-todo"]'); check('list cũ → nói rõ chưa kiểm mã hàng', /Products not checked for 1/.test(await rep(p2)));
  const w4 = await go(p2, 'go-todo');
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
  // 4.1: Chrome hãm hẹn giờ của tab nằm sau (giả: mọi setTimeout thành 60 s) → bấm 1 lần vẫn ra tờ in; bấm dồn không in nhầm list kế
  { const p6 = await ctx.newPage(); gsMode = ''; await p6.addInitScript({ content: fs.readFileSync(SCRIPT, 'utf8') });
    await p6.goto('https://www.bigseller.com/web/order/index.htm?status=processing'); await p6.waitForTimeout(400);
    await p6.click('[data-bssg="sl-btn"]'); await p6.waitForTimeout(700); await p6.selectOption('[data-sl="list"]', 'SL-0101-2');
    check('nút ghi rõ tên list sẽ in', (await p6.textContent('[data-sl="print"]')) === 'PRINT SL-0101-2');
    await p6.evaluate(() => { const o = window.setTimeout; window.setTimeout = (f, ms) => o(f, ms > 50 ? 60000 : ms); });
    const n6 = ctx.pages().length, t6 = Date.now(), [w6] = await Promise.all([ctx.waitForEvent('page'), p6.click('[data-sl="print"]')]);
    const seen = new Set(); while (Date.now() - t6 < 4000 && !(await w6.evaluate(() => window.__printed).catch(() => 0))) { seen.add(await p6.textContent('[data-sl="print"]') + '|' + await p6.inputValue('[data-sl="list"]')); await p6.evaluate(() => document.querySelector('[data-sl="print"]').click()); await new Promise(r => { const e = Date.now() + 40; (function k() { Date.now() > e ? r() : setImmediate(k); })(); }); if ([...seen].some(x => /PRINT SL-0101-10/.test(x))) break; }
    await new Promise(r => { const o = Date.now() + 700; (function k() { Date.now() > o ? r() : setImmediate(k); })(); });
    check('tab bị hãm: bấm 1 lần, tự in 1 lần', (await w6.evaluate(() => window.__printed)) === 1, (Date.now() - t6) + ' ms');
    check('đang mở tờ: khoá nút, giữ nguyên list', [...seen].some(x => x === 'Opening SL-0101-2…|SL-0101-2'), [...seen].join(' ; '));
    check('ra tờ rồi mới sang list kế', (await p6.inputValue('[data-sl="list"]')) === 'SL-0101-10'); await p6.close(); }
  // 4.3: bảng hàng đúng khung BigSeller, có và không có cột V Name; tên list lặp lại ở đầu bảng
  for (const cols of [['Item', 'V Name', 'Shelf', 'Qty'], ['Item', 'Shelf', 'Qty']]) {
    const pt = await ctx.newPage(); await pt.goto('about:blank'); const cell = (c, v) => '<div class="' + (c === 'Qty' ? 'col_4 quantity summary_quantity' : '') + '" style="width:117px">' + v + '</div>';
    await pt.setContent('<div class="print_group" style="width:210mm"><div class="print_head"></div><table class="table"><thead><tr><th><div class="flex summary_col_header">' + cols.map(c => cell(c, c)).join('') + '</div></th></tr></thead><tbody><tr class="list_item"><td><div class="flex summary_col_item">' + cols.map(c => cell(c, c === 'Shelf' ? 'Error area' : c === 'Qty' ? '<span class="summary_quantity_main">104</span>' : '<div class="item_info">Moss Pole</div>')).join('') + '</div></td></tr></tbody></table></div>');
    const src = fs.readFileSync(SCRIPT, 'utf8'), body = src.slice(src.indexOf('  SL.SHEET_CSS ='), src.indexOf('  // Tờ BigSeller vẽ ra'));
    const o = await pt.evaluate(([b, n]) => { new Function('SL', 'escapeHtml', b + ';const j={name:"SL-1-2",picker:"",packer:"",found:1,total:1,last:"X12345678",notes:[]};slStamp(document,j);slCols(document,j);slCols(document,j);')({ NAME_W: 64, SIDE_W: 30, NAME_MAX: 20 }, x => String(x)); const R = s => [...document.querySelectorAll(s + '>div')].map(e => Math.round(e.getBoundingClientRect().x)); return { h: R('.summary_col_header'), i: R('.summary_col_item'), again: document.querySelectorAll('[data-bssg="sl-again"]').length, w: [...document.querySelectorAll('.summary_col_item>div')].map(e => Math.round(e.offsetWidth)), over: document.querySelector('table').offsetWidth - document.querySelector('.print_group').clientWidth }; }, [body, 0]);
    check('cột ' + cols.length + ': đầu bảng thẳng hàng, Item rộng nhất, còn Shelf', o.h.join() === o.i.join() && o.w.length === cols.length && o.w[0] === Math.max(...o.w) && o.w.every(x => x > 60) && o.again === 1 && o.over <= 0, JSON.stringify(o)); await pt.close(); }
  // 4.2: gõ số ưu tiên hôm nay, gõ late có gợi ý
  { const p8 = await ctx.newPage(); gsMode = ''; const D = k => { const d = new Date(Date.now() + k * 864e5); return String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
    const T0 = D(0), Y = D(-1), M = D(1), add = ['SL-' + Y + '-79', 'SL-' + M + '-79', 'SL-' + T0 + '-79', 'SL-LATE-' + T0 + '-02', 'SL-LATE-' + T0 + '-01', 'SL-LATE-' + T0 + '-10', 'SL-LATE-' + Y + '-01', 'SL-' + Y + '-90', 'SL-' + T0 + '-1']; add.forEach((n, i) => { SRV[n] = tr(20 + i); });
    await p8.addInitScript({ content: fs.readFileSync(SCRIPT, 'utf8') }); await p8.goto('https://www.bigseller.com/web/order/index.htm?status=processing'); await p8.waitForTimeout(400);
    await p8.click('[data-bssg="sl-btn"]'); await p8.waitForTimeout(600);
    const ty = async q => { await p8.fill('[data-sl="find"]', q); return p8.inputValue('[data-sl="list"]'); }, hi = () => p8.$$eval('[data-sl="hints"] button', b => b.map(x => x.textContent).join(' ')), dy = () => p8.$eval('[data-sl="day"]', e => e.textContent);
    check('79 → hôm nay', (await ty('79')) === 'SL-' + T0 + '-79' && (await hi()).startsWith(T0 + '-79') && (await dy()) === '', await hi());
    await p8.click('[data-sl="hints"] button[data-name="SL-' + Y + '-79"]'); check('bấm gợi ý hôm qua → chọn, báo không phải hôm nay', (await p8.textContent('[data-sl="print"]')) === 'PRINT SL-' + Y + '-79' && /Not today.*yesterday/.test(await dy()), await dy());
    check('gõ lại 79 → vẫn về hôm nay', (await ty('79 ')) === 'SL-' + T0 + '-79');
    check('90 chỉ có hôm qua → có cảnh báo', (await ty('90')) === 'SL-' + Y + '-90' && /yesterday/.test(await dy()));
    check('late → gợi ý 01 02 10 hôm nay trước', (await ty('late 1'), await ty('late')).startsWith('SL-LATE-' + T0) && (await hi()).replace(/ ✓/g, '').startsWith(['01', '02', '10'].map(x => 'LATE-' + T0 + '-' + x).join(' ')), await hi());
    for (const [q, n] of [['late 2', 'SL-LATE-' + T0 + '-02'], ['late2', 'SL-LATE-' + T0 + '-02'], ['LATE-10', 'SL-LATE-' + T0 + '-10'], ['1', 'SL-' + T0 + '-1'], [Y + '-79', 'SL-' + Y + '-79'], ['SL-LATE-' + Y + '-01', 'SL-LATE-' + Y + '-01'], ['late 77', '']]) { const g = await ty(q); check('gõ «' + q + '»', g === n, g); }
    await p8.evaluate(n => localStorage.setItem('bssg_sl_log_v1', JSON.stringify([{ list: n, at: '2026-12-28T10:00:00' }])), 'SL-LATE-' + T0 + '-01'); check('late → chọn sẵn list chưa in', (await ty('late')) === 'SL-LATE-' + T0 + '-02' && /-01 ✓/.test(await hi()), await hi());
    await p8.screenshot({ path: '/tmp/sl_late.png' }); add.forEach(n => delete SRV[n]); await p8.close(); }
  // 4.2: chỉ vướng đơn huỷ → 1 lần bấm in luôn phần còn lại; vướng thêm thứ khác thì vẫn dừng
  { const p7 = await ctx.newPage(); gsMode = ''; const O7 = (n, ts) => { SRV[n] = ts.join(); DET[n] = ts.map(t => [t, [['Sku-A', 1]]]); };
    Object.assign(other, { ZZ0000000001: { id: 7001, trackingNo: 'ZZ0000000001', state: 'canceled', orderItemList: IT }, ZZ0000000002: { id: 7002, trackingNo: 'ZZ0000000002', state: 'voided', orderItemList: IT }, ZZ0000000003: { id: 7003, trackingNo: 'ZZ0000000003', state: 'In Cancel', orderItemList: IT } });
    O7('SL-0107-1', [tr(10), 'ZZ0000000001', tr(11), 'ZZ0000000002']); O7('SL-0107-2', [tr(12), 'ZZ0000000003']); O7('SL-0107-3', ['ZZ0000000001']); O7('SL-0107-4', [tr(13), 'ZZ0000000001', 'ZZ0000000099']);
    await p7.addInitScript({ content: fs.readFileSync(SCRIPT, 'utf8') }); await p7.goto('https://www.bigseller.com/web/order/index.htm?status=processing'); await p7.waitForTimeout(400);
    await p7.click('[data-bssg="sl-btn"]'); await p7.waitForTimeout(600); await p7.selectOption('[data-sl="list"]', 'SL-0107-1');
    const w7 = await go(p7, 'print'); await w7.waitForTimeout(1200); const s7 = await stamp(w7);
    check('đơn huỷ: 1 lần bấm in luôn 2/4, tờ ghi mã bỏ', /Orders: 2 of 4/.test(s7) && /Not on this sheet: ZZ0000000001 \(Canceled\), ZZ0000000002 \(Voided\)/.test(s7) && !/STOP/.test(s7) && (await w7.$eval('.q', e => e.textContent)) === '1010,1011' && (await w7.evaluate(() => window.__printed)) === 1, s7);
    check('khung cũng báo số đơn bỏ', /SL-0107-1 is ready. 2 orders.\n2 not on the sheet/.test(await p7.$eval('[data-sl="msg"]', e => e.textContent)));
    for (const [n, why] of [['SL-0107-2', /ZZ0000000003: Cancel requested/], ['SL-0107-3', /ZZ0000000001: Canceled/], ['SL-0107-4', /ZZ0000000099: not found/]]) {
      await p7.fill('[data-sl="find"]', ''); await p7.selectOption('[data-sl="list"]', n); const c7 = ctx.pages().length; await p7.click('[data-sl="print"]'); await p7.waitForTimeout(700);
      check('vẫn dừng: ' + n, ctx.pages().length === c7 && why.test(await rep(p7)), await rep(p7)); }
    for (const n of [1, 2, 3, 4]) { delete SRV['SL-0107-' + n]; delete DET['SL-0107-' + n]; } await w7.close(); await p7.close(); }
  // 3.7: link riêng «cài + nối»: chạy đúng thân script mà Web app trả về, và ô dán cũng nhận link này
  const c4 = await b.newContext(); await c4.route('**/*', r => /script\.google/.test(r.request().url()) ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ ok: true, file: 'F', lists: { 'SL-1228-1': tr(0) }, people: {} }) }) : r.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  const p4 = await c4.newPage(), core = fs.readFileSync(SCRIPT, 'utf8'); await p4.goto(O); await p4.evaluate(core);
  await p4.click('[data-bssg="sl-btn"]'); await p4.fill('[data-sl="conn"]', 'https://www.tampermonkey.net/script_installation.php#url=' + encodeURIComponent('https://script.google.com/macros/s/' + DEP + '/exec?k=' + KEY + '&file=ph-mark-printed.user.js')); await p4.click('[data-sl="connbtn"] *'); await p4.waitForTimeout(400);
  check('dán link cài vào ô → nối được', /Ready. 1 lists/.test(await p4.$eval('[data-sl="msg"]', e => e.textContent)));
  if (process.env.INSTALL_GS) {
    const g = new Function('PropertiesService', 'ContentService', 'Logger', fs.readFileSync(process.env.INSTALL_GS, 'utf8').replace('PASTE_EXEC_URL', 'https://script.google.com/macros/s/' + DEP + '/exec') + ';return doGet;')(
      { getScriptProperties: () => ({ getProperty: () => KEY }) }, { MimeType: {}, createTextOutput: () => ({ setMimeType() { return this; }, setContent(x) { this.t = x; return this; } }) }, {});
    check('sai khoá → không trả script', /^\/\/ Wrong link/.test(g({ parameter: { k: 'x' } }).t) && !g({ parameter: {} }).t.includes(KEY));
    await p4.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p4.goto('about:blank'); await p4.goto(O); await p4.evaluate(core + '\n' + g({ parameter: { k: KEY } }).t);
    await p4.click('[data-bssg="sl-btn"]'); await p4.waitForTimeout(400);
    check('cài từ link → dùng được luôn', /Ready. 1 lists/.test(await p4.$eval('[data-sl="msg"]', e => e.textContent)) && !(await p4.isVisible('[data-sl="conn"]')), await p4.$eval('[data-bssg="sl-box"]', e => e.innerText));
  }
  // 3.6: đối chiếu hai chiều, mọi tab
  gsMode = ''; const sel2 = async n => { await p2.fill('[data-sl="find"]', ''); await p2.selectOption('[data-sl="list"]', n); };
  const I = (...a) => a.map(x => ({ varSku: x[0], quantity: x[1] }));
  SRV['SL-0102-1'] = 'x'; const set = (t, st, it) => { db[t] = { id: 7000 + Object.keys(db).length, trackingNo: t, state: st, orderItemList: it || IT }; return t; };
  const A = set('MX0000000001', 'pickup'), B1 = set('MX0000000002', 'platformProcessing'), C = set('MX0000000003', 'new'), D1 = set('MX0000000004', 'shipped'), E = set('MX0000000005', 'In Cancel'), F = set('MX0000000006', 'processing', I(['SKU-A', 2], ['GIFT', 1])), G = set('MX0000000007', 'weird');
  const ok = [['Sku-A', 1]];
  DET['SL-0102-1'] = [[A, ok], [B1, ok], [C, ok], [D1, ok], [E, ok], [F, [['SKU-A', 1], ['SKU-B', 1]]], [G, ok], ['MX0000000099', ok]];
  SRV['SL-0102-1'] = DET['SL-0102-1'].map(x => x[0]).join(); BADR['SL-0102-1'] = [120, 121]; ALSO['SL-0102-1'] = { [A]: 'SL-0101-9' };
  await p2.click('[data-sl="refresh"]'); await p2.waitForTimeout(300); await sel2('SL-0102-1'); n0 = ctx.pages().length;
  await p2.click('[data-sl="print"]'); await p2.waitForSelector('[data-sl="go-all"]'); const R = await rep(p2); await p2.screenshot({ path: '/tmp/sl_check.png' });
  check('mọi lệch đều hiện, chưa in', ctx.pages().length === n0 && ['File: 8 orders', 'To Pickup 1', 'Platform Processing 1', 'New Orders 1', 'Shipping 1', 'Shipped 1', 'Cannot print 3', '1 orders are already shipped', E + ': Cancel requested', G + ': unknown status "weird"', 'MX0000000099: not found', F + ': products differ. SKU-A: file 1, BigSeller 2; SKU-B: file 1, BigSeller 0; GIFT: file 0, BigSeller 1', A + ': also in SL-0101-9', '120, 121'].every(x => { const y = R.includes(x); if (!y) console.log('   thiếu', x); return y; }), R);
  let w5 = await go(p2, 'go-todo'); check('in phần chưa giao: 4 đơn ở 4 tab', (await w5.$eval('.q', e => e.textContent)).split(',').length === 4 && /1 orders already shipped \(not on this sheet\)/.test(await stamp(w5)), await stamp(w5));
  await sel2('SL-0102-1'); await p2.click('[data-sl="print"]'); w5 = await (await p2.waitForSelector('[data-sl="go-all"]'), go(p2, 'go-all')); check('in tất cả: 5 đơn', (await w5.$eval('.q', e => e.textContent)).split(',').length === 5);
  // F có 3 món nhưng tờ giả chỉ đếm 1 món/đơn → phải đóng dấu STOP, không tự in
  await w5.waitForSelector('[data-bssg="sl-stop"]'); await w5.waitForTimeout(900); check('tờ BigSeller lệch số món → STOP, không tự in', !(await w5.evaluate(() => window.__printed)) && /STOP.*5 items, expected 7/.test(await m2()), await m2());
  // 5.1: mã chỉ khác chỗ dấu gạch → in luôn, có dòng nhắc; gạch giữa hai chữ số, khác số lượng, hoặc hai mã cùng có trong đơn → vẫn dừng
  const H1 = set('MX0000000011', 'processing', I(['L2TGD0393-CB2-SHORT', 1])), H2 = set('MX0000000012', 'processing', I(['L2TGD0393-CB2-LONG', 1]));
  DET['SL-0102-4'] = [[H1, [['L2TGD0393-CB-2SHORT', 1]]], [H2, [['l2tgd0393-CB-2LONG', 1]]]]; SRV['SL-0102-4'] = [H1, H2].join();
  const bad = [[[['TNT2.20001-1CB2', 1]], ['TNT2.200011-CB2', 1]], [[['A-CB-2', 1]], ['A-CB2', 2]], [[['A-CB-2', 1], ['A-CB2', 1]], ['A-CB2', 2]], [[['A-CB-2', 1]], ['A-CB3', 1]]];
  bad.forEach((x, i) => { const T = set('MX000000002' + i, 'processing', I(x[1])); DET['SL-0103-' + (i + 1)] = [[T, x[0]]]; SRV['SL-0103-' + (i + 1)] = T; });
  await p2.waitForTimeout(700); await p2.click('[data-sl="refresh"]'); await p2.waitForTimeout(300); await sel2('SL-0102-4');
  w5 = await go(p2, 'print'); check('mã chỉ khác dấu gạch → bấm một lần in luôn, có nhắc', (await w5.$eval('.q', e => e.textContent)).split(',').length === 2 && /Checked: same as the Pickup file\.Same product, only the dash.*\(2 orders\).*L2TGD0393-CB-2SHORT = L2TGD0393-CB2-SHORT, L2TGD0393-CB-2LONG = L2TGD0393-CB2-LONG\./.test(await stamp(w5)), await stamp(w5));
  await p2.waitForTimeout(900); check('khác dấu gạch → không STOP', !(await w5.$('[data-bssg="sl-stop"]')) && /is ready/.test(await m2()), await m2());
  for (let i = 1; i <= bad.length; i++) { await sel2('SL-0103-' + i); n0 = ctx.pages().length; await p2.click('[data-sl="print"]'); await p2.waitForSelector('[data-sl="go-todo"]'); check('lệch thật → vẫn dừng ' + i, ctx.pages().length === n0 && /products differ/.test(await rep(p2)), await rep(p2)); }
  for (let i = 1; i <= bad.length; i++) delete SRV['SL-0103-' + i]; delete SRV['SL-0102-4']; await p2.click('[data-sl="refresh"]'); await p2.waitForTimeout(300);
  // hai kiện chung một mã: in cả hai
  db.TW1 = { id: 8001, trackingNo: 'TW00000001', state: 'processing', orderItemList: I(['X', 1]) }; db.TW2 = { id: 8002, trackingNo: 'TW00000001', state: 'processing', orderItemList: I(['Y', 1]) }; TWIN = true;
  DET['SL-0102-3'] = [['TW00000001', [['X', 1], ['Y', 1]]]]; SRV['SL-0102-3'] = 'TW00000001'; await p2.click('[data-sl="refresh"]'); await p2.waitForTimeout(300); await sel2('SL-0102-3');
  w5 = await go(p2, 'print'); check('mã có 2 kiện: in cả 2, khớp thì in luôn', (await w5.$eval('.q', e => e.textContent)) === '8001,8002');
  await p2.waitForTimeout(700); await sel2('SL-0102-3'); await p2.evaluate(() => localStorage.setItem('BADSHEET', '1')); w5 = await go(p2, 'print'); await w5.waitForSelector('[data-bssg="sl-stop"]'); check('tờ thiếu kiện → STOP', /1 packages, expected 2/.test(await m2()), await m2()); await p2.evaluate(() => localStorage.removeItem('BADSHEET'));
  // combo: BigSeller tách ra nhiều món hơn → không báo nhầm
  await p2.waitForTimeout(700); db.TW1.orderItemList[0].group = true; await p2.evaluate(() => localStorage.setItem('COMBO', '5')); await sel2('SL-0102-3'); w5 = await go(p2, 'print'); await w5.waitForTimeout(1200); check('hàng combo tách món → không báo nhầm', /is ready/.test(await m2()) && !(await w5.$('[data-bssg="sl-stop"]')), await m2()); await p2.evaluate(() => localStorage.removeItem('COMBO'));
  // link file
  await p2.click('[data-sl="change"]'); await p2.fill('[data-sl="link"]', 'hello'); check('dán bậy → báo ngay', /not a Google Sheet link.*Still using: 12/s.test(await m2()));
  await p2.fill('[data-sl="link"]', 'https://docs.google.com/spreadsheets/d/BADLINKxxxxxxxxxxxxxxxxxxxxxx/edit'); await p2.waitForTimeout(300); check('link không mở được → báo, giữ file cũ', /Cannot use this link: No access.*Still using: 12/s.test(await m2()), await m2());
  await p2.fill('[data-sl="link"]', 'https://docs.google.com/spreadsheets/d/abcdefghijklmnopqrstuvwxyz/edit'); await p2.waitForTimeout(300); check('link tốt → báo tên file, số list, số đơn', /New file OK: 12.*6 lists, 14 orders/s.test(await m2()), await m2());
  FILE = '13. (30) Orders for Pickup'; await sel2('SL-0102-3'); n0 = ctx.pages().length; await p2.click('[data-sl="print"]'); await p2.waitForTimeout(800); check('máy khác đã đổi file → không in, báo đổi', ctx.pages().length === n0 && /NOT PRINTED.*changed to: 13/s.test(await m2()), await m2());
  await p2.fill('[data-sl="find"]', '777'); await p2.press('[data-sl="find"]', 'Enter'); check('gõ số không có → báo', /List not found/.test(await m2()));
  check('mã công khai không chứa khoá', !/macros\/s\/AK/.test(fs.readFileSync(SCRIPT, 'utf8')));
  check('không gửi lệnh ghi nào lên BigSeller', writes.length === 0, writes.length); check('không lỗi JS', errs === 0);
  await b.close(); console.log(fail ? 'Summary list: FAIL ' + fail : 'Summary list: PASS ALL'); process.exit(fail ? 1 : 0);
})();
