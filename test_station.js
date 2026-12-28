// 5.4: Scan station. Plugin in, BigSeller và Web app đều là giả, không in thật, tên người đặt ra.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const two = x => String(x).padStart(2, '0'), D = new Date(), day = d => { const x = new Date(D.getFullYear(), D.getMonth(), D.getDate() + d); return two(x.getMonth() + 1) + two(x.getDate()); };
const T = day(0), Y = day(-1);
const db = {}, tr = i => 'JT' + (1000000000 + i);
for (let i = 0; i < 40; i++) db[1000 + i] = { id: 1000 + i, trackingNo: tr(i), platformOrderId: 'OD' + i, state: 'processing', orderItemList: [{ varSku: i % 2 ? 'B' : 'A', inventorySku: i % 2 ? 'B' : 'A', inventorySkuTitle: 'x', quantity: 1 }] };
const range = (a, b) => Array.from({ length: b - a }, (_, i) => 1000 + a + i);
const byGoods = (a, b) => { const g = [0, 1].map(k => range(a, b).filter(i => i % 2 === k)); return (g[1].length > g[0].length && g[1].length > 2 ? [g[1], g[0]] : g).flat().join(); };
const SLS = { SL2612280001: range(0, 5).reverse(), SL2612280002: range(5, 10), SL2612280003: range(10, 15) };
const printed = new Set(), row = (t, l) => { const c = Array(22).fill(''); c[0] = t; c[21] = l; return c.join('\t'); };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(); let fail = 0, errs = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  let logs = 0; const jobs = [], marks = [], bad = [], P = { on: true, busy: false, printer: 'P1', failAt: 0, dropAt: 0, stuck: 0, logFail: 0, noMark: false, ver: '1.2.6.3', other: 0 };
  const W = { calls: [], down: false, answer: q => ({ ok: true, done: Object.fromEntries(Object.entries(q.write).map(([k, v]) => [k, Object.fromEntries(Object.keys(v).map(c => [c, 'ok']))])) }) };
  const H = { on: false, jobs: {}, seq: [], live: 0, max: 0, err: '', lost: 0 };
  await ctx.route('**/*', r => {
    if (/script.google.com/.test(r.request().url())) { const q = JSON.parse(r.request().postData()); W.calls.push(q); if (W.down) return r.abort(); return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(W.answer(q)) }); }
    if (/localhost:21420/.test(r.request().url())) {
      if (!H.on) return r.abort();
      const u = new URL(r.request().url()), R = o => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(o) });
      if (u.pathname === '/ping') return R({ ok: true, version: '1.0', printers: [] });
      if (u.pathname === '/print') {
        const j = JSON.parse(r.request().postData());
        if (!H.jobs[j.id]) { H.jobs[j.id] = { state: 'printing', done: 0, pages: j.orders.length }; H.seq.push(j); H.live++; H.max = Math.max(H.max, H.live); setTimeout(() => { H.live--; Object.assign(H.jobs[j.id], H.err ? { state: 'error', done: 2, error: H.err } : { state: 'done' }); }, 600); }
        if (H.lost-- > 0) return r.abort(); return R({ ok: true });
      }
      return R(Object.assign({ ok: true }, H.jobs[u.searchParams.get('id')]));
    }
    const u = r.request().url(), q = new URLSearchParams(r.request().postData() || ''), J = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (/getPuidNew/.test(u)) return J({ code: 0, data: { encryptId: 'e', uid: 1 } });
    if (/orderByPackingListNo/.test(u)) return J({ code: 0, data: (SLS[q.get('packingListNo')] || []).map(i => db[i]) });
    if (/beforeCheck/.test(u)) return J({ code: 0, data: { allList: q.get('orderIdList').split(',').map(Number).sort().map(i => ({ orderId: i, trackingNo: db[i].trackingNo, supportPrint: db[i].state === 'processing' && !db[i].why, reason: db[i].why || '', printed: true, platformOrderId: db[i].platformOrderId })) } });
    if (/operate\/log/.test(u)) {
      const id = +new URL(u).searchParams.get('id'); logs++; if (r.request().headers().language !== 'en_US') bad.push('log không tiếng Anh'); if (P.logFail-- > 0) return J({ code: -1, msg: 'busy' });
      const L = [{ contentKey: 'Print Summary List', operateDate: '28/12/2026 23:02:06', userName: 'admin@1' }, { contentKey: 'Mark as shipping label printed successfully', operateDate: '28/12/2026 22:23:27', userName: 'admin@1' }];
      if (printed.has(id)) L.unshift({ contentKey: 'Auto mark as shipping label printed successfully', operateDate: id % 2 ? '28 Dec 2026 23:56:27' : '28 Dec 2026 23:50:01', userName: 'printer_a@5XK1' });
      return J({ code: 0, data: [{ orderId: id, orderStatus: 'x', logs: L }] });
    }
    if (/confirmLabelPrint/.test(u)) { marks.push(q.get('markCode') + ':' + q.get('orderIds')); return J({ code: 0 }); }
    if (/pageList/.test(u)) { const B = JSON.parse(r.request().postData()), w = B.searchContent.split(','), rows = Object.values(db).filter(x => w.includes(B.searchType === 'orderNo' ? x.platformOrderId : x.trackingNo)).map(x => Object.assign({ printNum: printed.has(x.id) ? 2 : 1 }, x)); return J({ code: 0, data: { page: { totalSize: rows.length, rows } } }); }
    if (/\/api\//.test(u)) { bad.push(u); return J({ code: 0 }); }
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
  });
  await ctx.routeWebSocket('ws://localhost:21319', ws => {
    if (!P.on) { ws.close(); return; }
    const S = o => ws.send(JSON.stringify(o));
    ws.onMessage(m => {
      m = JSON.parse(m);
      if (m.method === 'getPrinter') S({ method: 'getPrinterResponse', code: 'SUCCESS', data: ['P1', 'P2', 'P3', 'Batch Export'], message: P.printer });
      if (m.method === 'getVersion') S({ method: 'getVersion', code: 'SUCCESS', data: P.ver });
      if (m.method === 'changePrinter') { if (P.stuck > 0 && m.params[0] !== 'Batch Export') P.stuck--; else P.printer = m.params[0]; S({ method: 'changePrinterResponse', code: 'SUCCESS' }); }
      if (m.method !== 'scanPrint') return;
      if (P.busy || P.other > 0) { P.other--; S({ method: 'print', code: 'FAIL', message: 'The current client is under printing, please wait until printing is complete!' }); return; }
      const l = m.params[0].orderList, job = { printer: P.printer, ids: l.map(x => x.orderId) }; jobs.push(job); P.busy = true; let ok = 0, err = 0; const got = [];
      S({ method: 'scanPrint', code: 'SUCCESS' });
      const t = setInterval(() => {
        if (P.dropAt && ok + 1 === P.dropAt) { clearInterval(t); P.busy = false; P.dropAt = 0; ws.close(); return; }
        if (P.failAt && ok + 1 === P.failAt) { err++; P.failAt = 0; } else { const o = l[ok + err].orderId; printed.add(o); got.push({ orderId: o, markSuccess: !P.noMark, localFile: 'D:\\BigSeller Print Plugin\\temp\\' + o + '.pdf' }); ok++; }
        const end = ok + err === l.length; if (end) { clearInterval(t); P.busy = false; }
        S({ method: 'printProcess', code: 'SUCCESS', data: { printing: l, printSuccess: got.slice(), printError: [], printSuccessCount: ok, printErrorCount: err, printCount: l.length } });
      }, 15);
    });
  });
  H.on = true;
  const A = `SL-${T}-1`, B = `SL-${T}-2`, L = `SL-LATE-${T}-02`, C = `SL-${T}-7`, E = `SL-${T}-9`;
  // Đồng hồ giả: bắt đầu 9:00 hôm nay, cộng thêm phút theo ý; các bộ đếm vẫn chạy thật.
  const CLOCK = `(() => { const D = Date, h = new D(); h.setHours(9, 0, 0, 0); const t0 = +(sessionStorage.t0 || (sessionStorage.t0 = D.now())), now = () => D.now() - t0 + h.getTime() + (+(sessionStorage.add || 0)); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }; })()`;
  const open = async () => {
    const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
    p.on('console', m => { if (m.type() === 'error' && /Scan station|Sort Guard/.test(m.text())) { errs++; console.log('ERR', m.text()); } });
    await p.addInitScript({ content: CLOCK }); await p.addInitScript({ content: SRC });
    await p.addInitScript(() => { Object.assign(window.__bssgPS, { BUSY_EVERY_MS: 40, BACK_MS: 30, LOG_WAIT_MS: 10, POLL_MS: 30, TITLE_WAIT_MS: 5 }); window.__bssgMP.LOOKUP_PAUSE_MS = 5; Object.assign(window.__bssgSC, { WRITE_EVERY_MS: 150, SETTLE_MS: 100 }); });
    await p.goto('https://www.bigseller.com/web/order/index.htm'); await p.waitForTimeout(400); return p;
  };
  let p = await open();
  const paste = t => p.evaluate(t => { const d = new DataTransfer(); d.setData('text/plain', t); document.querySelector('[data-sl="txt"]').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, t);
  const names = (...a) => paste(a.map(x => [x[0], '', '', '', x[1], x[2]].join('\t')).join('\n'));
  await p.evaluate(() => { localStorage.setItem('bssg_ps_slots', JSON.stringify(['P1', 'P2', 'P3'])); });
  await p.evaluate(([l]) => localStorage.setItem('bssg_sl_log_v1', JSON.stringify([{ list: l, bs: 'SL2612280001' }])), [A]);
  await paste([...range(0, 5).map(i => row(tr(i - 1000), A)), ...range(5, 10).map(i => row(tr(i - 1000), B)), ...range(20, 24).map(i => row(tr(i - 1000), L)), ...range(24, 28).map(i => row('PH' + (2600000000 + i), C)), ...range(28, 30).map(i => row(tr(i - 1000), E))].join('\n'));
  range(24, 28).forEach(i => { db[i].trackingNo = 'PH' + (2600000000 + i); });
  await names([`SL-${Y}-7`, 'Test Packer One', 'Test Picker'], [`SL-${Y}-2`, 'Test Packer Two', 'Test Picker']);
  const PK = 'PICKER-TEST-PICKER', P1 = 'PACKER-TEST-PACKER-ONE', P2 = 'PACKER-TEST-PACKER-TWO';
  const wait = m => p.evaluate(m => { sessionStorage.add = +(sessionStorage.add || 0) + m * 60000; }, m);
  const scr = () => p.evaluate(() => { const m = document.querySelector('[data-sc="msg"]'); return m.className.slice(7) + '|' + [...m.children].map(x => x.innerText.replace(/\n+/g, ' / ')).join('|'); });
  const scan = async t => { await p.evaluate(() => { sessionStorage.add = +(sessionStorage.add || 0) + 2000; }); await p.keyboard.type(t); await p.keyboard.press('Enter'); await p.waitForTimeout(60); await p.waitForFunction(() => !/Checking…/.test(document.querySelector('[data-sc="msg"]').textContent)); await p.waitForTimeout(60); return scr(); };
  const idle = async () => { await p.waitForTimeout(60); await p.waitForFunction(() => !document.querySelector('[data-sc-job="wait"],[data-sc-job="run"]'), null, { timeout: 15000 }); };
  const btn = t => p.locator('[data-sc="msg"] button', { hasText: t }).first().click().then(() => p.waitForTimeout(80)).then(scr);
  const recs = () => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('bssg_station'); r.onsuccess = () => { const g = r.result.transaction('lists').objectStore('lists').getAll(); g.onsuccess = () => { r.result.close(); ok(Object.fromEntries(g.result.map(l => [l.id, l]))); }; }; }));
  const is = (n, s, re) => check(n, re.test(s), s);
  const reload = async () => { const add = await p.evaluate(() => [sessionStorage.add, sessionStorage.t0, sessionStorage.bssg_sl_data_v1]); await p.reload(); await p.waitForTimeout(700); return add; };

  // ----- chưa mở thì không có gì xảy ra -----
  check('chưa mở: không có kho dữ liệu, không hiện', await p.evaluate(async () => !(await indexedDB.databases()).length && document.querySelector('[data-bssg="sc"]').style.display === 'none'));
  await p.click('[data-bssg="sc-btn"]'); await p.waitForTimeout(400);
  is('mở trạm: mời quét thẻ', await scr(), /Scan your badge/);
  check('ô quét sẵn sàng', await p.evaluate(() => document.querySelector('[data-sc="in"]').placeholder === 'SCAN NOW'));

  // ===== THỬ NHỎ NHẤT: 1 picker, 2 packer =====
  is('list quét trước thẻ → nhắc quét thẻ', await scan('SL2612280001'), /no\|.*Scan a picker badge first/);
  is('thẻ picker', await scan(PK), /Hi Test Picker\|Scan 1 to 4 lists/);
  is('list 1 (mã trên tờ BigSeller) → khu 1', await scan('SL2612280001'), /list 1 of 4.*\|1: Area 1/);
  is('list 2 (gõ số) cùng khu', await scan('2'), /list 2 of 4.*\|2: Area 1/);
  is('packer khi chưa có list nào nhặt xong', await scan(P1), /No list is ready/);
  await wait(30);
  is('picker quay lại, quét thẻ một lần', await scan(PK), /ok\|Welcome back, Test Picker\. 2 lists finished/);
  is('packer 1 quét thẻ → có list, khu, máy in', await scan(P1), new RegExp(`Test Packer One, your list:\\|.*\\|${A} / Area 1\\|Take 5 stickers from printer 1`));
  is('packer 2 quét ngay sau → list khác, máy in khác', await scan(P2), new RegExp(`Test Packer Two, your list:\\|.*\\|${B} / Area 1\\|Take 5 stickers from printer 2`));
  await p.screenshot({ path: '/tmp/sc1.png' });
  await idle();
  check('hai tập tem ra hai máy, đủ 5 + 5, không trùng', H.seq.length === 2 && H.seq.map(j => j.printer).join() === 'P1,P2' && new Set(H.seq.flatMap(j => j.orders)).size === 10, H.seq.map(j => j.printer + ':' + j.orders.length).join());
  check('sticker tiêu đề có khu, đúng picker, packer', JSON.stringify(H.seq[0].title.big).includes('AREA 1') && JSON.stringify(H.seq[0].title.rows).includes('Test Packer One') && JSON.stringify(H.seq[1].title.rows).includes('Test Packer Two'), JSON.stringify(H.seq[0].title.big));
  is('packer 1 quét lại ngay → không đổi gì', await scan(P1), /you just got this list/);
  await wait(12);
  is('packer 1 xong, hết list', await scan(P1), new RegExp(`${A} is finished, 1\\d min\\. Test Packer One\\|No list is ready`));
  await scan('DONE'); is('packer 2 về: DONE + thẻ', await scan(P2), new RegExp(`${B} is finished, Test Packer Two\\|See you later`));
  let R = await recs();
  check('giờ đủ và đúng thứ tự', [A, B].every(k => R[k].st === 'done' && R[k].ps < R[k].pe && R[k].pe <= R[k].as && R[k].as < R[k].ae), JSON.stringify(R[A]));
  check('quét lại list đã xong → chặn', /STOP .*Already given/.test(await scan('SL2612280001')));
  check('không gọi gì lạ, không in trùng', !bad.length && jobs.length === 2, bad.join());

  // ===== Các trường hợp khác =====
  await names([C, 'Test Packer Two', '']);
  await scan(PK); await scan(E); is('list có tên packer → đưa thẳng', await scan(C), new RegExp('7: give to Test Packer Two')); is('list LATE', await scan('late 2'), /LATE-02: Area/);
  is('quét thẻ sớm → hỏi', await scan(PK), /Finished already\?/);
  is('máy quét đọc hai lần không tự xác nhận', await (async () => { await p.keyboard.type(PK); await p.keyboard.press('Enter'); await p.waitForTimeout(100); return scr(); })(), /Finished already\?/);
  is('packer 2 tới trước khi picker quét → hỏi thùng ở bàn chưa', await scan(P2), /Is the box at your table\?/);
  is('chưa có → list khác thì hết', await btn('No, give me another list'), /No list is ready/);
  await names([C, '', '']); await wait(20);
  is('admin đổi ý lúc đang nhặt → chỉ khu mới, báo đỏ', await scan(PK), /no\|.*Take 7 to Area 1/);
  is('thùng để khu khác', await scan('AREA-6'), /saved\.\|.*Area 6/);
  is('bấm bỏ list chưa xong', await btn('✓ 9'), /9: not finished/);
  is('LATE trước', await scan(P1), new RegExp(`Late list\\|${L} / Area 6`)); await idle();
  await p.evaluate(() => { document.querySelector('[data-sc="admin"]').open = true; }); await p.waitForTimeout(100);
  await p.click('[data-sc="undo"]'); await p.waitForTimeout(100); is('hoàn tác', await scr(), /Last step taken back/);
  is('đưa lại → list đã in thì phải báo', await scan(P1), new RegExp(L)); await idle();
  check('ALREADY PRINTED hiện trên trạm, không in lần hai', /ALREADY PRINTED: all 4/.test(await p.innerText('[data-sc="pr"]')) && jobs.length === 3, String(jobs.length));
  await p.screenshot({ path: '/tmp/sc2.png', fullPage: false });
  // khu: chia đều, đánh dấu đầy, đầy hết
  await p.fill('[data-old="1"]', '9'); await p.keyboard.press('Tab'); await p.waitForTimeout(100);
  await p.click('[data-a="full"][data-id="2"]'); await p.waitForTimeout(100);
  check('khu đóng ghi rõ', /Area 2 closed/.test(await p.innerText('[data-sc="areas"]')));
  // tải lại trang: trạm tự mở, không mất gì
  const n0 = JSON.stringify(await recs()); await reload();
  check('trang tự tải lại → trạm mở lại, dữ liệu còn nguyên', await p.evaluate(() => document.querySelector('[data-bssg="sc"]').style.display === 'block') && JSON.stringify(await recs()) === n0);
  const p0 = p, two2 = await open(); await two2.waitForTimeout(300); await two2.click('[data-bssg="sc-btn"]'); await two2.waitForTimeout(200);
  check('tab thứ hai không mở được trạm', /already open in another tab/.test(await two2.innerText('body')) && await two2.evaluate(() => document.querySelector('[data-bssg="sc"]').style.display === 'none')); await two2.close(); p = p0; await p.bringToFront();
  // qua đêm không đóng: không bịa giờ
  await wait(13 * 60); is('list từ hôm trước → không bịa giờ xong', await scan(P1), /was never closed\. No finish time saved/);
  R = await recs(); check('giờ xong để trống', R[L].st === 'done' && R[L].ae === 0 && R[L].nu === 1);

  // ===== ghi vào tab PACKER (Web app giả) =====
  check('chưa có mã thì không gọi Google', W.calls.length === 0);
  await p.evaluate(() => { document.querySelector('[data-sc="setup"]').open = true; }); await p.fill('[data-sc="conn"]', 'https://script.google.com/macros/s/AKtest/exec#' + 'a'.repeat(32)); await p.click('[data-a="conn"]'); await p.waitForTimeout(700);
  const all = Object.assign({}, ...W.calls.map(c => c.write)), a = all[A] || {};
  check('đúng cột, giờ là số thuần, không đụng K D N–Y', Object.keys(a).sort().join('') === 'GHIJLMS' && a.G[0] === 'Test Packer One' && a.H[0] === 'Test Picker' && a.M[0] === 1 && a.I[0] > 0.37 && a.I[0] < a.J[0] && a.J[0] <= a.S[0] && a.S[0] < a.L[0], JSON.stringify(a));
  check('giờ không rõ thì không ghi', all[L] && !all[L].L, JSON.stringify(all[L]));
  const c0 = W.calls.length; await p.waitForTimeout(500); check('đã ghi rồi thì không ghi lại', W.calls.length === c0);
  W.down = true; await p.evaluate(() => { document.querySelector('[data-sc="setup"]').open = false; }); await p.click('[data-sc="msg"]'); await scan(PK); const s0 = Date.now(); await scan(B); await p.waitForTimeout(500);
  is('Google đứng: trạm vẫn chạy, báo chưa ghi', await p.innerText('[data-sc="sheet"]'), /not written yet|writing/);

  // ===== thẻ và tờ mã =====
  await p.evaluate(() => { document.querySelector('[data-sc="setup"]').open = true; window.print = () => {}; }); await p.click('[data-a="all"][data-id="picker"]'); await p.click('[data-a="all"][data-id="packer"]');
  const sheet = async (sel, png) => { const [w] = await Promise.all([ctx.waitForEvent('page'), p.click(sel)]); await w.waitForTimeout(200); await w.setViewportSize({ width: 760, height: 900 }); await w.screenshot({ path: png }); const x = await w.innerText('body'); await w.close(); return x; };
  is('thẻ tên', (await sheet('[data-a="badges"]', '/tmp/sc_badges.png')).replace(/\n+/g, ' '), /PICKER Test Picker PACKER Test Packer One PACKER Test Packer Two/);
  is('tờ mã khu', (await sheet('[data-a="areasheet"]', '/tmp/sc_areas.png')).replace(/\n+/g, ' '), /AREA 1 .*AREA 6 LUNCH \/ HOME DONE/);
  check('không lỗi trang', errs === 0); console.log(fail ? 'FAIL ' + fail : 'PASS ALL'); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
