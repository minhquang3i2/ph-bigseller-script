// 5.9: Pickup download. BigSeller giả: đếm, xuất (zip thật), lệnh kẹt, số lệch, ngày sai. Chỉ được gọi các địa chỉ đọc.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os'), cp = require('child_process');
function zip(name, text) {
  const raw = Buffer.from(text), z = zlib.deflateRawSync(raw), n = Buffer.from(name), h = Buffer.alloc(30), c = Buffer.alloc(46), e = Buffer.alloc(22);
  h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 8); e.writeUInt16LE(1, 10); e.writeUInt32LE(46 + n.length, 12); e.writeUInt32LE(30 + n.length + z.length, 16);
  return Buffer.concat([h, n, z, c, n, e]);
}
const HEAD = 'Tracking Number,Order No,Marketplace Status,Order Shipped Time,Transit Time';
const T = (i, d, s) => `PH${1000 + i},58${String(1e15 + i)},${s || 'Shipped'},${d} 10:00,${d} 15:00`;
let mode = '', calls = [], data = {}, jobs = {}, exportsN = 0;
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ acceptDownloads: true, timezoneId: 'Asia/Manila' });
  let fail = 0, errs = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + JSON.stringify(x).slice(0, 240) : '')); if (!ok) fail++; };
  const uniq = l => new Set(l.map(x => x.split(',').slice(0, 2).join())).size;
  await ctx.route('**/*', r => {
    const u = r.request().url(), body = r.request().postData() || '', J = o => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
    if (/\/api\/|cos\.fake/.test(u)) calls.push(new URL(u).pathname);
    if (/getOrderStatusCount/.test(u)) return J({ code: 0, data: { warehouseMap: 'status' in JSON.parse(body) ? {} : mode === 'nowh' ? { 5: 'Kho VN - Bihome' } : { 22168: 'Kho PH - Bulacan', 57311: 'FBS-PHB', 9: 'FBS-VNA', 7: 'Kho VN - Bihome' } } });
    if (/getOrderExportTemplate/.test(u)) return J({ code: 0, data: { exportTemplateList: [{ id: 1, templateName: 'x' }, { id: 6489, templateName: 'Trạng thái đơn hàng (c.h)' }] } });
    if (/pageList/.test(u)) { const q = JSON.parse(body); if (String(q.warehouseIdList) !== '22168,57311') return J({ code: 1, msg: 'bad warehouse' }); const l = data[q.timeType] || []; return J({ code: 0, data: { page: { totalSize: uniq(l) + (mode === 'short' && q.timeType === 9 ? 1 : 0), rows: [] } } }); }
    if (/orderExport\.json/.test(u)) { const q = Object.fromEntries(new URLSearchParams(body)); exportsN++; jobs[q.orderExportProgressMark] = { q, n: 0, stuck: mode === 'stall' && exportsN === 1 }; return J({ code: 0 }); }
    if (/getOrderExportProgress/.test(u)) { const j = jobs[new URLSearchParams(body).get('exportMark')], t = String(uniq(data[j.q.timeType] || [])); if (t === '0') return J({ code: 0, data: { status: 'empty' } }); if (j.stuck || j.n++ < 1) return J({ code: 0, data: { status: 'processing', totalNum: mode === 'huge' ? '2000000' : t, currentNum: '1' } }); return J({ code: 0, data: { status: 'finish', totalNum: t, currentNum: t } }); }
    if (/downloadOrderExportUrl/.test(u)) return J({ code: 0, data: { downloadUrls: ['https://cos.fake/' + new URLSearchParams(body).get('exportMark') + '.zip'] } });
    if (/cos\.fake/.test(u)) { const j = jobs[/(\d+)\.zip/.exec(u)[1]]; return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: zip('a.csv', '\ufeff' + (mode === 'head' ? HEAD.replace('Transit Time', 'Giờ') : HEAD) + '\r\n' + data[j.q.timeType].join('\r\n') + '\r\n') }); }
    if (/\/api\//.test(u)) return J({ code: 0 });
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8') });
  await p.goto('https://www.bigseller.com/web/order/index.htm?status=all'); await p.waitForTimeout(300);
  await p.evaluate(() => { __bssgPD.POLL_MS = 20; __bssgPD.STALL_MS = 400; });
  const q = k => `[data-pd="${k}"]`, msg = () => p.textContent(q('msg'));
  const run = async (day, wantFile) => { calls = []; exportsN = 0; await p.fill(q('day'), day); const d = wantFile ? p.waitForEvent('download', { timeout: 15000 }) : null; await p.click(q('go')); await p.waitForFunction(() => !document.querySelector('[data-pd="go"]').disabled); if (!d) return null;
    const f = path.join(os.tmpdir(), 'pd-' + Date.now() + '.xlsx'), dl = await d; await dl.saveAs(f); const py = `import openpyxl,json,sys\nw=openpyxl.load_workbook(sys.argv[1]).active\nprint(json.dumps([[c.value for c in r] for r in w.iter_rows()]))`;
    const rows = JSON.parse(cp.execFileSync('python3', ['-c', py, f], { maxBuffer: 1e9 })); fs.unlinkSync(f); return { name: dl.suggestedFilename(), rows }; };
  await p.click('[data-bssg="pd-btn"]'); const y = await p.inputValue(q('day'));
  check('mặc định là hôm qua', /^\d{4}-\d\d-\d\d$/.test(y) && y < new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10), y);
  const boxes = await p.evaluate(() => ['mp-btn', 'sl-btn', 'ps-btn', 'pd-btn'].map(k => { const r = document.querySelector('[data-bssg="' + k + '"]').getBoundingClientRect(); return [r.left, r.right]; }));
  check('các nút không đè nhau', boxes.every((x, i) => !i || x[0] >= boxes[i - 1][1]), boxes);

  const D = '24 Dec 2026', big = []; for (let i = 0; i < 12000; i++) { big.push(T(i, D)); if (i % 3 === 0) big.push(T(i, D)); }
  big.push(',LZ900,"Shipped, ""late"" & <ok>",' + D + ' 09:00,' + D + ' 16:00');
  data = { 9: big, 11: [T(1, D, 'Completed'), 'PHX1,ORDX1,Completed,23 Dec 2026 10:00,', 'PHX1,ORDX1,Completed,23 Dec 2026 10:00,', T(77777, '20 Dec 2026', 'Completed')] };
  let f = await run('2026-12-24', true), m = await msg();
  check('đủ đơn, mỗi đơn một dòng', f.rows.length === 1 + 12001 + 1 && new Set(f.rows.map(r => r[0] + '|' + r[1])).size === f.rows.length, [f.rows.length, m]);
  check('tên file và cột', f.name === 'Pickup 2026-12-24.xlsx' && f.rows[0].join() === HEAD + ',Pickup Date,Note', f.rows[0]);
  check('mã đơn dài còn nguyên, là chữ', f.rows[1][1] === '58' + String(1e15), f.rows[1]);
  check('đơn không có mã vận đơn và ký tự lạ vẫn đúng', f.rows.some(r => r[0] === null && r[1] === 'LZ900' && r[2] === 'Shipped, "late" & <ok>'));
  const x = f.rows.slice(1).filter(r => r[6]); check('hoàn thành mà trống Transit Time: thêm và ghi rõ', x.length === 1 && x[0][0] === 'PHX1' && x[0][5] === D && x[0][6] === 'Completed, no transit time', x);
  check('hoàn thành nhưng lấy ngày khác thì không thêm', !f.rows.some(r => r[0] === 'PH78777'));
  check('chỉ gọi địa chỉ đọc', calls.every(c => /getOrderStatusCount|getOrderExportTemplate|pageList|orderExport|getOrderExportProgress|downloadOrderExportUrl|\.zip$/.test(c)), [...new Set(calls)].map(c => c.split('/').pop().slice(0, 24)));

  data = { 9: [T(1, '23 Dec 2026'), 'PHX1,ORDX1,Completed,23 Dec 2026 10:00,23 Dec 2026 20:00'], 11: [] };
  f = await run('2026-12-23', true); check('Transit Time điền sau: không vào hai ngày', f.rows.length === 2 && /Left out, already in the file of another day: 1/.test(await msg()), await msg());
  data = { 9: [T(1, D)], 11: ['PHX1,ORDX1,Completed,23 Dec 2026 10:00,'] }; f = await run('2026-12-24', true); check('tải lại cùng ngày vẫn đủ', f.rows.length === 3);

  mode = 'stall'; f = await run('2026-12-24', true); check('lệnh xuất kẹt thì tự gửi lại', f.rows.length === 3 && exportsN === 3, exportsN);
  const bad = async (md, day, re, name) => { mode = md; await run(day, false); const t = await msg(); check(name, re.test(t) && /^No file was saved|^This day|^Choose/.test(t), t); mode = ''; };
  await bad('short', '2026-12-24', /has 1 orders, but BigSeller counts 2/, 'số đơn lệch thì không lưu');
  await bad('huge', '2026-12-24', /too many/, 'BigSeller bỏ qua bộ lọc thì dừng');
  await bad('head', '2026-12-24', /columns .* changed/, 'cột đổi tên thì dừng');
  await bad('nowh', '2026-12-24', /Cannot find the warehouses/, 'không thấy kho thì dừng');
  await bad('', '2026-12-22', /order of another day/, 'đơn sai ngày thì dừng');
  await bad('', '2099-01-01', /not finished/, 'ngày chưa xong thì không tải');
  data = { 9: [], 11: [] }; await bad('', '2026-12-24', /no picked-up orders/, 'ngày không có đơn');
  await p.click('[data-bssg="sl-btn"]'); check('mở Summary list thì khung này đóng', await p.locator('[data-bssg="pd-box"]').isHidden());
  await p.click('[data-bssg="pd-btn"]'); check('mở lại thì Summary list đóng', await p.locator('[data-bssg="sl-box"]').isHidden() && await p.locator('[data-bssg="pd-box"]').isVisible());
  check('không lỗi trang', errs === 0); await b.close(); console.log(fail ? 'FAILED ' + fail : 'Pickup download: PASS ALL'); process.exit(fail ? 1 : 0);
})();
