// Màn hình và thao tác của web Học Tiếng Nhật
import { canhMan } from './canh.js';
import * as H from './hoc.js';
import * as N from './nguon.js';
import * as C from './chu-de.js';
const { moc, hira, dangBat, batTat } = H, $ = (q, g = document) => g.querySelector(q), $$ = (q, g = document) => [...g.querySelectorAll(q)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

/* ---------- Dữ liệu và sổ ---------- */
let HAN = {}, VT = new Map(), DOC = new Map(), DUP = new Set(), KH = new Map();
const CD0 = { t: 0, moi: 20, ta: 1, fu: 1, nghia: 1, giong: 'n', cham: 0, kieu: 'bai', hoi: 'nv', chiSao: 0, inTheo: 'bai', ban: 1, l1: 1, l2: 0, kenh: ['ann', 'tbs', 'fnn', 'ntv'], toi: 0, kemCau: 1, bo: 0, pp: H.PP0, bai: {} };
const soMoi = () => ({ v: 1, cd: { ...CD0 }, sao: {}, xoa: {}, kq: {}, toi: {}, cau: {}, bai: {}, pp: {}, diem: [] });
let S = soMoi();
// Điểm và lịch của bộ N2, N1 có sẵn trước đây không còn dùng
const donCu = () => { S.diem = S.diem.filter((x) => !/^N[12]/.test(x.ten) && !/^N[12]:/.test(x.id || '')); delete S.pp.N1; delete S.pp.N2; };
try { const x = JSON.parse(localStorage.getItem('hn-so')); if (x?.v === 1) S = { ...S, ...x, cd: { ...CD0, ...x.cd } }; donCu(); } catch { /* sổ hỏng thì bắt đầu sổ mới */ }
const BO = ['Công việc', 'Hằng ngày', 'Khác'];
let hen = 0, dongBoLoi = '', dongBoLuc = 0;
function luu() {
  henSan();
  try { localStorage.setItem('hn-so', JSON.stringify(S)); } catch { bao('Máy hết chỗ lưu, sổ chưa được ghi'); }
  if (maSo()) { clearTimeout(hen); hen = setTimeout(dongBo, 4000); }
}
const cd = (o) => { Object.assign(S.cd, o); S.cd.t = Date.now(); luu(); };
const maSo = () => localStorage.getItem('hn-ma') || '';
async function dongBo() {
  clearTimeout(hen); hen = 0; const ma = maSo(); if (!ma) return;
  try {
    const xa = await N.goi('/so/' + ma).catch((e) => { if (/Không có sổ/.test(e.message)) return null; throw e; });
    const truoc = JSON.stringify(S), g = H.gopSo(S, xa); g.cd = { ...CD0, ...g.cd }; S = g; donCu(); const sau = JSON.stringify(S);
    if (sau !== truoc) { localStorage.setItem('hn-so', sau); if (!['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) && !KT) ve(); }
    if (!xa || JSON.stringify(H.gopSo(xa, S)) !== JSON.stringify(xa)) await N.goi('/so/' + ma, { method: 'PUT', body: sau, keepalive: sau.length < 20000 });
    dongBoLoi = ''; dongBoLuc = Date.now(); henSan();
  } catch (e) { dongBoLoi = e.message; }
  if (M === 'caidat') $('#tt-so') && ($('#tt-so').textContent = ttSo());
}
const ttSo = () => (dongBoLoi ? 'Chưa đồng bộ được: ' + dongBoLoi : dongBoLuc ? 'Đã đồng bộ lúc ' + new Date(dongBoLuc).toLocaleTimeString('vi', { hour: '2-digit', minute: '2-digit' }) : 'Đang đồng bộ');

const khoaTu = (w, r) => (DUP.has(w) ? w + '|' + r : w);
const hanViet = (w) => { const k = w.match(/[一-龯]/g) || []; const v = k.map((c) => HAN[c]); return k.length && v.every(Boolean) ? v.join(' ') : ''; };
const amCua = (w, r) => N.AM.w.get(w)?.find((x) => !r || hira(x[1]) === hira(r));
// Từ ngoài N2, N1: ghép từ từ điển cách đọc và nghĩa AI đã dịch
const tuNgoai = (w, r, a) => ({ k: khoaTu(w, r), w, moi: !N.AM.w.has(w) && /[一-龯]/.test(w), get r() { return N.NGHIA.r[w] || (/[一-龯]/.test(r) ? '' : r); }, a: a ?? amCua(w, r)?.[2] ?? null, hv: hanViet(w), get m() { return N.NGHIA.t[w] || ''; }, cap: '', c: '', cv: '' });
// Từ dán kèm cách đọc, nghĩa: dùng đúng phần người học dán, thiếu gì mới tra
function tuDan(w, r, m) { const x = timTu(w, hira(r), true), d = !r || hira(x.r) === hira(r); return { k: d ? x.k : khoaTu(w, r), w, moi: x.moi && !r, a: d ? x.a : null, hv: x.hv || hanViet(w), cap: d ? x.cap || '' : '', c: '', cv: '', get r() { return r || x.r; }, get m() { return m || x.m; } }; }
const cuaToi = () => Object.entries(S.toi).filter(([k]) => !dangBat(S.xoa, 't:' + k)).sort((a, b) => a[1].t - b[1].t).map(([k, x]) => ({ ...x, k, cap: KH.get(k)?.cap || '' }));
// Câu: câu tự nhập (khoá bắt đầu bằng #) và câu đi kèm từ, câu trùng chỉ giữ một
const cauNhap = () => Object.entries(S.cau).map(([k, x]) => ({ ...x, k }));
const cuaCau = () => { const co = new Set(); return [...cauNhap(), ...cuaToi().filter((x) => x.c)].sort((a, b) => a.t - b.t).filter((x) => { const c = moc(x.c); return !xoaC(x.k) && !co.has(c) && co.add(c); }).map((x) => ({ ...x, cv: x.cv || N.NGHIA.c[moc(x.c)] || '' })); };
const xoaT = (k) => dangBat(S.xoa, 't:' + k), xoaC = (k) => dangBat(S.xoa, 'c:' + k);
const ngHoc = () => 'toi';
// Một bài: từ thứ i*n đến (i+1)*n theo thứ tự thêm vào
const bai = (ng, i, n, cau) => { const a = cau ? cuaCau() : cuaToi(); return { ds: a.slice(i * n, i * n + n), so: Math.max(1, Math.ceil(a.length / n)), tong: a.length }; };
const thuoc = (k) => (S.kq[k]?.[0] || 0) >= 2;
const dsSao = (l) => { const co = new Map((l === 'c' ? cuaCau() : cuaToi()).map((x) => [x.k, x])); return Object.entries(S.sao).filter(([k, v]) => v > 0 && k.startsWith(l + ':') && !dangBat(S.xoa, k)).sort((a, b) => b[1] - a[1]).map(([k]) => co.get(k.slice(2))).filter(Boolean); };

/* ---------- Mảnh giao diện ---------- */
const I = { anh: 'M4 6h16v12H4zM4 15.500l4.500-4.500 4 4 2.500-2.500 5 5M15.500 9.500h.01', chude: 'M4 5h11v8H9l-3 2.500V13H4zM17.500 9H20v8h-2v2.500L15 17h-4.500v-1.500', sao: 'M12 3.5l2.6 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z', loa: 'M4 10v4h3l4 3.500v-11L7 10zM15 9.500a3.500 3.500 0 010 5M17.500 7a7 7 0 010 10', tick: 'M5 12.500l4.500 4.500L19 7.500', trai: 'M15 5l-7 7 7 7', phai: 'M9 5l7 7-7 7', sai: 'M6 6l12 12M18 6L6 18', in: 'M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z', lk: 'M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700L11.500 6.800M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1.500-1.500', phat: 'M8 5.500v13l10.500-6.500z', them: 'M12 8.500v7M8.500 12h7M4 4h16v16H4z', xoa: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.9 12.500h9.200L17.500 7M10.200 10.500v5.500M13.800 10.500v5.500', lui: 'M9 6L4.500 10.500 9 15M5 10.500h9a5 5 0 010 10h-3', mu: 'M2.500 9.500L12 5l9.500 4.500L12 14zM6.500 11.500V16c1.500 1.600 3.500 2.300 5.500 2.300s4-.7 5.500-2.300v-4.500M21.500 9.500V15', sach: 'M12 6.500C10 5 7 4.500 3.500 4.800v13C7 17.500 10 18 12 19.500c2-1.500 5-2 8.500-1.700v-13C17 4.500 14 5 12 6.500zM12 6.500v13', cau: 'M4 5h16v11H11l-4.500 3.500V16H4zM8 9h8M8 12h5', but: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500', tim: 'M11 4.500a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM16 16l4.500 4.500', nang: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', trang: 'M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z', lich: 'M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4', banh: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800a2.200 2.200 0 100 4.400 2.200 2.200 0 000-4.400zM9 14.800a2.200 2.200 0 100 4.400 2.200 2.200 0 000-4.400z', khoa: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3', tai: 'M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14' };
const ic = (n, on) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${on ? 'on' : ''}"><path d="${I[n]}"/></svg>`;
const nut = (a, v, h, c = '', t = '') => `<button type="button" class="${c}" data-a="${a}"${v !== undefined && v !== '' ? ` data-v="${esc(v)}"` : ''} ${t}>${h}</button>`;
const seg = (a, ds, chon, c = '') => `<div class="seg ${c}" role="group">${ds.map(([v, t]) => nut(a, v, t, String(v) === String(chon) ? 'on' : '', `aria-pressed="${String(v) === String(chon)}"`)).join('')}</div>`;
const tk = (a, v, t, on) => `<button type="button" role="checkbox" aria-checked="${!!on}" class="tk ${on ? 'on' : ''}" data-a="${a}" data-v="${esc(v)}"><b>${on ? ic('tick') : ''}</b>${t}</button>`;
const the = (a, b, c, k = '') => `<div class="s ${k}"><div class="i">${ic(c, c === 'sao')}</div><div><small>${a}</small><b>${b}</b></div></div>`;
const op = (...x) => `<div class="cd op">${x.join('')}</div>`;
const trong = (t) => `<p class="trong">${t}</p>`;
const fj = (a, t, v = '', tat) => `<div class="fj">${canhMan(M, 1)}<div class="w">${nut(a, v, t + ' ' + ic('phai'), 'nut', tat ? 'disabled' : '')}</div></div>`;
const cao = (r, a) => { const m = H.nhip(r); return `<span class="p">${m.map((x, i) => `<i class="${(a === 1 ? i === 0 : a === 0 ? i > 0 || m.length === 1 : i > 0 && i < a) ? 'h' : ''} ${a && i === a - 1 ? 'ha' : ''}">${x}</i>`).join('')}</span>`; };
const doc = (x, luon) => (S.cd.fu || luon ? (x.a == null || !(S.cd.ta || luon) ? (x.r && x.r !== x.w || luon ? `<span class="p tr">${esc(x.r)}</span>` : '') : cao(x.r, x.a)) : S.cd.ta && x.a != null && !/[一-龯]/.test(x.w) ? cao(x.r, x.a) : '');
const ruby = (s) => esc(s).replace(/\[([^:\]]+):([^\]]+)\]/g, S.cd.fu ? '<ruby>$1<rt>$2</rt></ruby>' : '$1');
const nb = (a, v, i, lab, on, c = '') => nut(a, v, ic(i, on), 'nb ' + c, `aria-label="${lab}" title="${lab}"${a === 'sao' ? ` aria-pressed="${!!on}"` : ''}`);
const loaT = (x) => nb('nghe', 't:' + x.k, 'loa', 'Nghe từ ' + x.w, 0, 'loa'), loaC = (x) => nb('nghe', 'c:' + x.k, 'loa', 'Nghe câu', 0, 'loa');
const ba = (l, x) => `<div class="ba">${l === 't' ? loaT(x) : loaC(x)}${nb('sao', l + ':' + x.k, 'sao', 'Đánh dấu sao', dangBat(S.sao, l + ':' + x.k))}${nb('xoa', l + ':' + x.k, 'xoa', l === 't' ? 'Xoá từ' : 'Xoá câu', 0, 'xoa')}</div>`;
// Bấm vào từ thì mở ô cách đọc, nghĩa, 5 câu ví dụ
const bam = (x) => ` data-a="motu" data-v="${esc(JSON.stringify([x.k, x.w, x.r, x.m]))}" role="button" tabindex="0"`;
const dongT = (x) => `<div class="d ${thuoc(x.k) ? 'th' : ''}"><div>${doc(x)}<div class="t jp"${bam(x)}>${esc(x.w)}</div></div><div class="ng">${S.cd.nghia ? esc(x.m) : ''}</div>${ba('t', x)}</div>`;
const dongC = (x) => `<div class="d c"><div><div class="t jp">${ruby(x.c)}</div>${S.cd.nghia ? `<div class="ng">${esc(x.cv)}</div>` : ''}</div>${ba('c', x)}</div>`;
const luoi = (a) => { const h = Math.ceil(a.length / 2); return `<div class="g2">${[a.slice(0, h), a.slice(h)].map((g) => `<div>${g.map(dongT).join('')}</div>`).join('')}</div>`; };
const hien = (cau) => `<h3>Hiển thị</h3><div class="hi">${cau ? '' : tk('bat', 'ta', 'Trọng âm', S.cd.ta)}${tk('bat', 'fu', 'Furigana', S.cd.fu)}${tk('bat', 'nghia', 'Nghĩa', S.cd.nghia)}</div>`;
const giong = () => `<h3>Giọng đọc</h3><div class="hai2 gd">${seg('giong', [['n', 'Nữ'], ['k', 'Nam']], S.cd.giong)}${seg('cham', [[0, 'Thường'], [1, 'Chậm']], S.cd.cham)}</div>`;
const moiB = (cau) => `<h3>Mỗi bài bao nhiêu ${cau ? 'câu' : 'từ'}</h3>${seg('moi', [10, 20, 30, 50, 100].map((x) => [x, x]), S.cd.moi)}`;
const daXoa = (l) => { const n = Object.entries(S.xoa).filter(([k, v]) => v > 0 && k.startsWith(l + ':')).length; return `<div class="dx">${ic('xoa')}<span>Đã xoá <b>${n} ${l === 't' ? 'từ' : 'câu'}</b></span><a href="#daxoa">Xem lại</a></div>`; };
const kB = (cau) => ngHoc() + (cau ? ':c' : ''), iB = (cau) => { const g = kB(cau), so = bai(ngHoc(), 0, S.cd.moi, cau).so; return Math.min(S.cd.bai[g]?.[S.cd.moi] || 0, so - 1); };
const chonBai = (cau) => { const ng = ngHoc(), so = bai(ng, 0, S.cd.moi, cau).so, i = Math.min(S.cd.bai[ng + (cau ? ':c' : '')]?.[S.cd.moi] || 0, so - 1); return `<div class="cbw">${nut('bai', JSON.stringify([ng, cau ? 1 : 0, i - 1]), ic('trai'), 'cbn', `aria-label="Bài trước" ${i ? '' : 'disabled'}`)}<label class="cb"><select data-c="bai" data-g="${ng}" data-k="${cau ? 1 : 0}" aria-label="Chọn bài">${R(so, (k) => `<option value="${k}" ${k === i ? 'selected' : ''}>Bài ${k + 1}</option>`)}</select></label>${nut('bai', JSON.stringify([ng, cau ? 1 : 0, i + 1]), ic('phai'), 'cbn', `aria-label="Bài sau" ${i < so - 1 ? '' : 'disabled'}`)}</div>`; };

const ME = [['pp', 'Học theo phương pháp', 'lich', 'Lộ trình'], ['tu', 'Từ vựng', 'sach', 'Từ vựng'], ['cau', 'Câu', 'cau', 'Câu'], ['chude', 'Chủ đề', 'chude', 'Chủ đề'], ['nhap', 'Từ của tôi', 'them', 'Của tôi'], ['saotu', 'Đánh dấu sao', 'sao', 'Dấu sao'], ['kt', 'Kiểm tra', 'but', 'Kiểm tra'], ['pdf', 'In PDF', 'in', 'In PDF']];
const NHOM = { ppcai: 'pp', ppdoc: 'pp', saocau: 'saotu', nhieu: 'nhap', nhapcau: 'nhap', doan: 'nhap', anh: 'nhap', link: 'nhap', toi: 'nhap', kenh: 'nhap' };
function khung(st, trai, phai) {
  const t = NHOM[M] || M, a = cuaToi(), n = a.filter((x) => thuoc(x.k)).length;
  const me = (k) => ME.map((m) => `<a href="#${m[0]}" class="${k ? 'mn' : ''} ${m[0] === t ? 'on' : ''}" ${m[0] === t ? 'aria-current="page"' : ''}>${ic(m[2])}<span>${m[k ? 1 : 3]}</span></a>`).join('');
  return `<aside class="sb0"><div class="logo">${ic('mu')}<span>Học Tiếng Nhật</span></div><nav class="mns">${me(1)}</nav><div class="ho">Đã thuộc<b>${n} trên ${a.length} từ</b><div class="bar"><i style="width:${(n / (a.length || 1)) * 100}%"></i></div></div></aside>
<main><div class="hd"><label class="tim">${ic('tim')}<input id="tim" type="search" placeholder="Tìm từ, câu" aria-label="Tìm từ, câu" value="${esc(M === 'tim' ? qTim : '')}" autocomplete="off"></label>${nut('nen', '', ic(S.cd.toi ? 'trang' : 'nang'), 'tron sang', `aria-label="${S.cd.toi ? 'Đổi sang nền sáng' : 'Đổi sang nền tối'}"`)}<a class="tron k" href="#caidat" aria-label="Cài đặt và tài khoản">${ic('banh')}</a></div>
${st ? `<div class="st">${st}</div>` : ''}<div class="lu ${M === 'cau' || M === 'saocau' ? 'cau' : ''}"><section class="cd chinh">${trai}<div class="lap">${canhMan(M)}</div></section>${phai ? `<div class="ph ${moTuy ? 'mo' : ''}">${nut('tuy', '', ic('banh') + (moTuy ? 'Thu gọn tuỳ chọn' : 'Tuỳ chọn'), 'tuy', `aria-expanded="${moTuy}"`)}${phai}${phai.includes('class="fj"') ? '' : `<div class="fj tranh">${canhMan(M, 1)}</div>`}</div>` : ''}</div></main><nav class="tab">${me(0)}</nav>`;
}
const S0 = (ds, cau) => the('Bài đang học', `${ds.length} ${cau ? 'câu' : 'từ'}`, 'sach') + the('Đã thuộc', `${ds.filter((x) => thuoc(x.k)).length} từ`, 'tick', 'b') + the('Có dấu sao', `${ds.filter((x) => dangBat(S.sao, (cau ? 'c:' : 't:') + x.k)).length} ${cau ? 'câu' : 'từ'}`, 'sao', 'c');

/* ---------- Từ vựng, câu, dấu sao, đã xoá, tìm ---------- */
const dsBai = (cau) => bai('toi', iB(cau), S.cd.moi, cau).ds;
const MAN = {
  tu() { const a = dsBai(); return khung(S0(a), `<div class="ti"><h1>Từ vựng</h1>${chonBai()}</div>${a.length ? luoi(a) : trong('Chưa có từ nào. Từ bạn nhập ở Từ của tôi sẽ hiện ở đây.')}`, op(moiB(), giong(), hien(), daXoa('t')) + (a.length ? fj('ktbai', 'Kiểm tra bài này', 't') : fj('di', 'Thêm từ', 'nhap'))); },
  cau() { const a = dsBai(1); return khung(S0(a, 1), `<div class="ti"><h1>Câu</h1>${chonBai(1)}</div>${a.map(dongC).join('') || trong('Chưa có câu nào. Bạn nhập câu ở Từ của tôi, hoặc lưu từ kèm câu khi tách đoạn văn.')}`, op(moiB(1), giong(), hien(1), daXoa('c')) + (a.length ? fj('ktbai', 'Kiểm tra bài này', 'c') : fj('di', 'Thêm câu', 'nhapcau'))); },
  saotu: () => sao('t'), saocau: () => sao('c'),
  daxoa() {
    const co = new Map([...KH, ...Object.entries(S.toi), ...Object.entries(S.cau)]);
    const l = (t) => Object.entries(S.xoa).filter(([k, v]) => v > 0 && k.startsWith(t + ':')).sort((a, b) => b[1] - a[1]).map(([k]) => [k, co.get(k.slice(2)) || { w: k.slice(2).split('|')[0], m: '', c: '', cv: '' }]);
    const a = l('t'), c = l('c'), kp = (k) => nut('khoiphuc', k, ic('lui') + 'Khôi phục', 'kp');
    return khung('', `<div class="ti"><h1>Từ và câu đã xoá</h1>${nut('lai', '', ic('trai') + 'Quay lại', 'cb')}</div><h3 class="lt">Từ vựng, ${a.length} từ</h3>${a.map(([k, x]) => `<div class="d kx"><div class="t jp"${bam({ ...x, k })}>${esc(x.w)}</div><div class="ng">${esc(x.m)}</div>${kp(k)}</div>`).join('') || trong('Chưa xoá từ nào')}<h3 class="lt">Câu, ${c.length} câu</h3>${c.map(([k, x]) => `<div class="d kx kc"><div><div class="t jp">${esc(moc(x.c))}</div><div class="ng">${esc(x.cv)}</div></div>${kp(k)}</div>`).join('') || trong('Chưa xoá câu nào')}`, op('<h3>Khi đã xoá</h3><p class="gt">Từ không hiện trong bài học, kiểm tra, lịch và bản in. Đoạn văn, link, tin mới có từ này cũng tự bỏ qua.</p>'));
  },
  tim() {
    const q = qTim.trim(), h = hira(q), b = q.toLowerCase(), a = q ? [...cuaToi(), ...cuaCau().filter((x) => x.k[0] === '#')].filter((x) => (x.k[0] === '#' ? moc(x.c).includes(q) || x.cv.toLowerCase().includes(b) : (x) => x.w.includes(q) || hira(x.r).startsWith(h) || (' ' + x.m.toLowerCase()).includes(b) || moc(x.c).includes(q))) : [];
    const co = new Set(), r = a.filter((x) => !co.has(x.k) && co.add(x.k)).sort((x, y) => (y.w === q || y.r === h) - (x.w === q || x.r === h) || (y.w.startsWith(q) - x.w.startsWith(q))).slice(0, 40);
    return khung('', `<div class="ti"><h1>${q ? `Tìm “${esc(q)}”` : 'Tìm từ, câu'}</h1></div>${r.map((x) => (x.k[0] === '#' ? dongC(x) : dongT(x)) + (x.k[0] !== '#' && x.c && q && moc(x.c).includes(q) ? `<div class="d c"><div><div class="t jp">${ruby(x.c)}</div><div class="ng">${esc(x.cv)}</div></div>${ba('c', x)}</div>` : '')).join('') || trong(q ? 'Trong sổ chưa có từ này. Bạn thêm ở Từ của tôi được.' : 'Gõ tiếng Nhật hoặc nghĩa tiếng Việt')}`, op(giong(), hien()));
  },
};
let qTim = '', moTuy = false;
function sao(l) {
  const t = dsSao('t'), c = dsSao('c').filter((x) => x.c), a = l === 't' ? t : c;
  return khung(the('Từ có sao', t.length + ' từ', 'sao', 'c') + the('Câu có sao', c.length + ' câu', 'cau') + the('Đã thuộc', t.filter((x) => thuoc(x.k)).length + ' từ', 'tick', 'b'),
    `<div class="ti"><div class="sub">${[['saotu', 'Từ vựng', t], ['saocau', 'Câu', c]].map((x) => `<a href="#${x[0]}" class="${M === x[0] ? 'on' : ''}">${x[1]} <small>${x[2].length}</small></a>`).join('')}</div></div>${a.length ? (l === 't' ? luoi(a) : a.map(dongC).join('')) : trong(`Chưa có ${l === 't' ? 'từ' : 'câu'} nào. Bấm ngôi sao cạnh ${l === 't' ? 'từ' : 'câu'} để thêm vào đây.`)}`,
    op(giong(), hien(l === 'c')) + fj('ktsao', `Kiểm tra ${a.length} ${l === 't' ? 'từ' : 'câu'} sao`, l, !a.length));
}

/* ---------- Kiểm tra ---------- */
let KT = null; // {ds, cau, ten, tl: {k: chữ}, ch: {k: đúng?}, i, nop, pp}
const moKT = (ds, ten, o = {}) => { KT = { ds, ten, tl: {}, ch: {}, i: 0, nop: false, hoi: S.cd.hoi, ...o }; };
const cauHoi = (x) => (KT.cau ? `<span class="ck1 jp">${KT.hoi === 'nv' ? ruby(x.c).replace(/$/, '') : esc(moc(x.c)).split(esc(than(x))).join('<u>＿＿</u>')}</span>` : KT.hoi === 'nv' ? `<span class="t jp">${esc(x.w)}</span>` : `<span class="v">${esc(x.m)}</span>`);
// phần của từ xuất hiện trong câu (bỏ đuôi chia động từ)
function than(x) { const c = moc(x.c); let w = x.w; while (w.length > 1 && !c.includes(w)) w = w.slice(0, -1); return c.includes(w) ? w : x.w; }
const dapAn = (x) => (KT.hoi === 'nv' ? x.m : x.w + (x.r !== x.w ? ', ' + x.r : ''));
const oTL = (x, i) => { const c = KT.ch[x.k]; return KT.nop || c !== undefined ? `<div class="o ${c ? 'ok' : 'sai'}"><span>${esc(KT.tl[x.k] || 'Bỏ trống')}</span>${c ? ic('tick') : `<small>${esc(dapAn(x))}</small>`}${!c && KT.tl[x.k] ? nut('dungma', x.k, 'Tính đúng', 'td1') : ''}</div>` : `<input class="o" data-i="${i}" lang="${KT.hoi === 'nv' ? 'vi' : 'ja'}" value="${esc(KT.tl[x.k] || '')}" placeholder="${KT.hoi === 'nv' ? 'Gõ nghĩa' : 'Gõ tiếng Nhật'}" aria-label="Đáp án câu ${i + 1}" autocomplete="off" autocapitalize="off" spellcheck="false">`; };
MAN.kt = () => {
  if (!KT) { const g = ngHoc(), i = iB(), a = S.cd.chiSao ? dsSao('t') : bai(g, i, S.cd.moi).ds; moKT(a, S.cd.chiSao ? 'từ có sao' : `bài ${i + 1}`); KT.tuDo = 1; }
  const a = KT.ds, da = a.filter((x) => KT.ch[x.k] !== undefined || (KT.tl[x.k] || '').trim()).length, d = a.filter((x) => KT.ch[x.k]).length, sai = a.filter((x) => KT.ch[x.k] === false).length, mot = S.cd.kieu === 'tung';
  const dau = `<div class="ti"><h1>${mot && !KT.nop && a.length ? `${KT.cau ? 'Câu' : 'Từ'} ${KT.i + 1} trên ${a.length}` : 'Kiểm tra ' + esc(KT.ten)}</h1>${KT.tuDo && !S.cd.chiSao ? chonBai() : ''}</div>`;
  let giua;
  if (!a.length) giua = trong(S.cd.chiSao ? 'Chưa có từ nào được đánh dấu sao.' : KT.cau ? 'Các câu này chưa gắn từ nào để hỏi.' : 'Chưa có từ nào. Bạn thêm từ trước rồi quay lại.');
  else if (KT.nop) giua = ketQua(a, d);
  else if (mot) {
    const x = a[KT.i], c = KT.ch[x.k];
    giua = `<form class="mot" data-f="tung"><div class="hoi1">${KT.hoi === 'nv' ? (KT.cau ? `Từ <b class="jp">${esc(x.w)}</b> trong câu này nghĩa là gì?` : 'Nghĩa tiếng Việt là gì?') : KT.cau ? `Điền từ có nghĩa: <b>${esc(x.m)}</b>` : 'Tiếng Nhật là gì?'}</div><div class="big ${KT.hoi === 'nv' || KT.cau ? 'jp' : 'vv'} ${KT.cau ? 'cc' : x.w.length > 5 || KT.hoi === 'vn' ? 'dai' : ''}">${cauHoi(x)}</div>${oTL(x, KT.i)}${c === undefined ? '<button class="nut">Trả lời</button>' : `<div class="sau">${KT.hoi === 'vn' || c !== undefined ? doc(x, 1) : ''}${loaT(x)}</div>${nut('ktsau', '', KT.i < a.length - 1 ? 'Từ tiếp theo' : 'Xem kết quả', 'nut')}`}<div class="ch">${a.length <= 50 ? a.map((y, i) => `<i class="${i === KT.i ? 'go' : KT.ch[y.k] === undefined ? '' : KT.ch[y.k] ? 'ok' : 'sai'}"></i>`).join('') : ''}</div></form>`;
  } else giua = `<form data-f="bai"><div class="${KT.cau ? '' : 'g2'}">${(KT.cau ? [a] : [a.slice(0, Math.ceil(a.length / 2)), a.slice(Math.ceil(a.length / 2))]).map((g, n) => `<div>${g.map((x, i) => `<div class="d k ${KT.cau ? 'kcau' : ''}"><div>${KT.cau ? `<small>${KT.hoi === 'nv' ? 'Nghĩa của ' + esc(x.w) : esc(x.m)}</small>` : ''}${cauHoi(x)}</div>${oTL(x, i + n * Math.ceil(a.length / 2))}</div>`).join('')}</div>`).join('')}</div><button hidden></button></form>`;
  return khung(the('Đã làm', `${da} trên ${a.length}`, 'but') + the('Đúng', d + ' từ', 'tick', 'b') + the('Sai', sai + ' từ', 'sai', 'c'), dau + giua,
    op('<h3>Cách kiểm tra</h3>', seg('kieu', [['bai', 'Cả bài'], ['tung', 'Từng từ']], S.cd.kieu), '<h3>Câu hỏi bằng</h3>', seg('hoi', [['nv', 'Tiếng Nhật'], ['vn', 'Tiếng Việt']], KT.hoi), KT.tuDo ? `<div class="hi" style="margin-top:12px">${tk('chisao', '', 'Chỉ từ có sao', S.cd.chiSao)}</div>` : nut('ktbo', '', 'Thoát bài kiểm tra này', 'nut p2 rong')) + (KT.nop ? fj('ktlai', 'Làm lại', '') : fj('nop', 'Nộp bài', '', !a.length)));
};
function ketQua(a, d) {
  const s = a.filter((x) => !KT.ch[x.k]);
  return `<div class="kqt"><div class="so"><span style="--g:${(d / a.length) * 100}%"><b>${d}</b>/${a.length}</span><div><h2>Đúng ${d} từ, sai ${s.length} từ</h2><p>${KT.pp ? 'Giờ đọc lại cả bài 1 lần' + (KT.pp.id[0] === 't' ? ', rồi đi ngủ.' : '.') : s.length ? 'Xem lại các từ sai bên dưới.' : 'Bạn làm đúng hết.'}</p>${KT.pp ? nut('ppdoctiep', '', 'Đọc lại bài', 'nut') : ''}</div></div>${s.length ? `<h3>Từ sai</h3><div class="sais">${s.map((x) => `<div><span class="jp"${bam(x)}>${esc(x.w)}</span><span>${esc(x.m)}${KT.tl[x.k] ? `<small>Bạn gõ: ${esc(KT.tl[x.k])} ${nut('dungma', x.k, 'Tính đúng', 'td1')}</small>` : ''}</span>${ba(KT.cau ? 'c' : 't', x)}</div>`).join('')}</div>${nut('ktsai', '', `Kiểm tra lại ${s.length} từ sai`, 'nut p2')}` : ''}</div>`;
}
const ghiKq = (k, d) => { S.kq[k] = [d ? (S.kq[k]?.[0] || 0) + 1 : 0, Date.now()]; };
function chamMot(x) { if (KT.ch[x.k] === undefined) { KT.ch[x.k] = H.dung(KT.tl[x.k] || '', x, KT.hoi); ghiKq(x.k, KT.ch[x.k]); } }
function nopBai() {
  if (KT.nop || !KT.ds.length) return; KT.ds.forEach(chamMot); KT.nop = true; const d = KT.ds.filter((x) => KT.ch[x.k]).length;
  KT.moc = Date.now(); S.diem = [...S.diem, { t: KT.moc, ten: KT.ten, d, n: KT.ds.length, ...(KT.pp && { id: `${ngHoc()}:${PP().d}:${KT.pp.id}` }) }].slice(-60); if (KT.pp) ppXong(KT.pp.id); luu(); ve(); cuon();
}

/* ---------- In PDF ---------- */
const to = (k, ds, tu, ten) => { const c = k === '1' ? ['Tiếng Nhật', 'Cách đọc', 'Nghĩa'] : [k === '2a' ? 'Tiếng Nhật' : 'Tiếng Việt', '', '', '']; return `<div class="a4 b4"><div class="r sb"><h4>${esc(ten)}</h4><small>Từ ${tu + 1} đến ${tu + ds.length}</small></div><table class="k${k[0]}"><tr>${c.map((x) => `<th>${x}</th>`).join('')}</tr>${ds.map((x, i) => `<tr><td><small>${tu + i + 1}</small>${k === '2b' ? `<span class="v">${esc(x.m)}</span>` : `<span class="t jp ${x.w.length > 7 ? 'nho' : ''}">${esc(x.w)}</span>`}</td>${k === '1' ? `<td class="${x.r.length > 9 ? 'nho' : ''}">${x.a == null ? `<span class="p tr">${esc(x.r)}</span>` : cao(x.r, x.a)}</td><td>${esc(x.m)}</td>` : '<td></td><td></td><td></td>'}</tr>`).join('')}</table></div>`; };
const trangIn = () => { const g = ngHoc(), i = iB(), s = S.cd.inTheo === 'sao', a = s ? dsSao('t') : bai(g, i, S.cd.moi).ds, ten = s ? 'Từ có dấu sao' : `Từ vựng, bài ${i + 1}`; const ks = S.cd.ban == 1 ? ['1'] : [S.cd.l1 && '2a', S.cd.l2 && '2b'].filter(Boolean); return { a, tr: ks.flatMap((k) => H.chia(a, 30).map((p, j) => to(k, p, j * 30, ten))) }; };
MAN.pdf = () => {
  const { a, tr } = trangIn();
  return khung(the('Số từ', a.length + ' từ', 'sach') + the('Số trang', tr.length + ' trang A4', 'in', 'b') + the('Mỗi trang', '30 từ', 'but', 'c'), `<div class="ti"><h1>Xem trước bản in</h1>${S.cd.inTheo === 'bai' ? chonBai() : ''}</div>${tr.length ? `<div class="xem">${tr.join('')}</div>` : trong(a.length ? 'Chọn ít nhất một loại để in.' : 'Chưa có từ nào để in.')}`,
    op('<h3>In theo</h3>', seg('intheo', [['bai', 'Theo bài'], ['sao', 'Dấu sao']], S.cd.inTheo), S.cd.inTheo === 'bai' ? moiB() : '', '<h3>Bản in</h3>', seg('ban', [[1, 'Bản 1'], [2, 'Bản 2']], S.cd.ban), S.cd.ban == 1 ? '<p class="gt">3 cột: tiếng Nhật, cách đọc có trọng âm, nghĩa</p>' : `<div class="lo">${tk('bat', 'l1', 'Loại 1: chỉ tiếng Nhật', S.cd.l1)}${tk('bat', 'l2', 'Loại 2: chỉ tiếng Việt', S.cd.l2)}</div><p class="gt">Mỗi loại có 3 cột trống để viết</p>`) + fj('in', 'In hoặc lưu PDF', '', !tr.length));
};

/* ---------- Học theo phương pháp ---------- */
const cPP = () => ({ ...H.PP0, ...S.cd.pp });
const PP = () => { const g = ngHoc(); let p = S.pp[g]; if (!p) p = S.pp[g] = { d: 0, x: {}, ngay: H.ngayStr(), t: 0 }; return p; };
const baiPP = (b) => b.flatMap((i) => bai(ngHoc(), i - 1, cPP().moi).ds);
const soPP = () => { const b = bai(ngHoc(), 0, cPP().moi); return b.tong ? b.so : 0; };
const viecPP = (d = PP().d) => H.viecNgay(cPP(), d).map((v) => ({ ...v, b: v.b.filter((b) => b <= soPP()) })).filter((v) => v.b.length);
const xongV = (v, p = PP()) => (p.x[v.id] || 0) >= v.n;
function ppXong(id) { const p = PP(); p.x[id] = (p.x[id] || 0) + 1; p.t = Date.now(); if (viecPP().every((v) => xongV(v))) p.xongNgay = H.ngayStr(); luu(); }
function ppSang() { const p = PP(); p.d++; p.x = {}; p.xongNgay = ''; p.t = Date.now(); luu(); }
const tenB = (b) => (b.length > 3 ? `bài ${b[0]} đến ${b.at(-1)}` : 'bài ' + b.join(', ').replace(/, (\d+)$/, ' và $1'));
const LO = { m: 'Bài mới', o: 'Ôn lại', a: 'Ôn cả tuần' }, LC = { m: 'm', o: 'on2', a: 'a' };
const tuan = (c, t, nay) => `<div class="tuan">${H.lichTuan(c).map((x, i) => { const b = H.ngayHoc(c, t * 7 + i).b; return `<div class="ngd ${LC[x.l]} ${i === nay ? 'nay' : ''}"><small>Ngày ${i + 1}${i < nay ? ic('tick') : ''}</small><b>${tenB(b).replace(/^b/, 'B')}</b><em>${LO[x.l]}</em></div>`; }).join('')}</div>`;
MAN.pp = () => {
  const c = cPP(), p = PP(), h = H.ngayHoc(c, p.d), V = viecPP(), xong = V.length > 0 && V.every((v) => xongV(v)), dang = V.find((v) => !xongV(v)), het = !V.length, so = (b) => baiPP(b).length;
  const viec = (v) => { const st = xongV(v) ? 'ok' : v === dang ? 'dang' : 'cho', n = p.x[v.id] || 0, d = v.v === 'kt' && [...S.diem].reverse().find((x) => x.id === `${ngHoc()}:${p.d}:${v.id}`); return `<button type="button" class="vi ${st}" data-a="ppviec" data-v="${v.id}"><i>${ic(st === 'ok' ? 'tick' : 'phai')}</i><div><b>${v.v === 'kt' ? 'Kiểm tra' : v.n > 1 && h.l === 'm' ? 'Đọc' : 'Đọc lại'} ${tenB(v.b)}</b><small>${v.v === 'kt' ? (d ? `Đạt ${d.d}/${d.n}` : `${so(v.b)} từ, tự gõ đáp án`) : v.n > 1 ? `${Math.min(n, v.n)} trên ${v.n} lần, ${so(v.b)} từ` : 'Cả bài, 1 lần'}</small>${v.v === 'doc' && v.n > 1 ? `<div class="lan">${R(v.n, (q) => `<u class="${q < n ? 'x' : ''}"></u>`)}</div>` : ''}</div></button>`; };
  const buoi = (k, i, t) => { const a = V.filter((v) => v.buoi === k); return a.length ? `<div class="bu ${a.every((v) => xongV(v)) ? 'xong' : a.includes(dang) ? 'dang' : 'cho'}"><div class="bh"><span>${ic(i)}</span><b>${t}</b></div>${a.map(viec).join('')}</div>` : ''; };
  const D = S.diem.slice(-5).reverse(), mai = H.ngayHoc(c, p.d + 1);
  return khung(the('Tuần ' + (h.tuan + 1), `Ngày ${h.thu + 1}/7`, 'lich') + the(h.l === 'm' ? 'Từ mới' : 'Hôm nay ôn', so(h.b) + ' từ', 'sach', 'b') + the('Điểm gần nhất', D[0] ? `${D[0].d}/${D[0].n}` : 'Chưa có', 'but', 'c'),
    `<div class="ti"><h1>${het ? (soPP() ? 'Bạn đã học hết các bài' : 'Thêm từ để bắt đầu') : `Hôm nay: ${h.l === 'm' ? 'học' : 'ôn'} ${tenB(h.b)}`}</h1><a class="cb" href="#ppcai">${ic('banh')}<span class="anm">Cài đặt lịch</span></a></div>${tuan(c, h.tuan, h.thu)}${het ? trong(soPP() ? 'Thêm từ mới để học tiếp, hoặc vào Cài đặt lịch để học lại từ đầu.' : `Lịch học dùng từ bạn nhập ở Từ của tôi. Cứ ${c.moi} từ là một bài.`) : `<div class="bus">${buoi('s', 'nang', 'Sáng thức dậy')}${buoi('g', 'sach', 'Trong ngày')}${buoi('t', 'trang', 'Trước khi ngủ')}</div><div class="mai">${ic('lich')}${xong ? `<b>Xong ngày ${h.thu + 1}</b>${nut('ppsang', '', 'Sang ngày tiếp theo', 'nut')}` : `<b>Ngày tiếp theo</b><span>${c.sang ? `Sáng kiểm tra ${tenB(h.b)}, trong ngày` : 'Trong ngày'} ${mai.l === 'm' ? 'học' : 'ôn'} ${tenB(mai.b)}</span>`}</div>`}`,
    (D.length ? `<div class="cd kq"><h3>Kết quả kiểm tra</h3>${D.map((x) => `<div class="kr"><span>${esc(x.ten)}</span><b>${x.d}/${x.n}</b><div class="kb"><i style="width:${(x.d / x.n) * 100}%"></i></div></div>`).join('')}</div>` : '') + (dang ? fj('ppviec', dang.v === 'kt' ? 'Kiểm tra ' + tenB(dang.b) : `Đọc ${tenB(dang.b)}${dang.n > 1 ? `, lần ${(p.x[dang.id] || 0) + 1}` : ''}`, dang.id) : xong ? fj('ppsang', 'Sang ngày tiếp theo') : fj('di', 'Thêm từ', 'nhap')));
};
let DOCB = null; // {id, tr}
MAN.ppdoc = () => {
  const v = DOCB && viecPP().find((x) => x.id === DOCB.id); if (!v) { location.replace('#pp'); return MAN.pp(); }
  const p = PP(), n = p.x[v.id] || 0, a = baiPP(v.b), tr = H.chia(a, 20), i = Math.min(DOCB.tr, Math.max(0, tr.length - 1));
  return khung('', `<div class="ti"><h1>Đọc ${tenB(v.b)}${v.n > 1 ? `, lần ${Math.min(n + 1, v.n)} trên ${v.n}` : ''}</h1><a class="cb" href="#pp">${ic('trai')}Quay lại</a></div>${v.n > 1 ? `<div class="lan">${R(v.n, (q) => `<u class="${q < n ? 'x' : q === n ? 'y' : ''}"></u>`)}</div>` : ''}${luoi(tr[i] || [])}<div class="trd">${nut('trang', i - 1, ic('trai') + 'Trang trước', 'nut p2', i ? '' : 'disabled')}<b>${i + 1}/${tr.length || 1}</b>${i < tr.length - 1 ? nut('trang', i + 1, 'Trang sau' + ic('phai'), 'nut') : nut('docxong', '', 'Đọc xong', 'nut')}</div>`,
    op(`<h3>Từ ${i * 20 + 1} đến ${Math.min(a.length, i * 20 + 20)} trên ${a.length}</h3>`, giong(), hien()) + (i < tr.length - 1 ? fj('trang', 'Trang sau', i + 1) : fj('docxong', 'Đọc xong')));
};
MAN.ppcai = () => {
  const c = cPP(), L = H.lichTuan(c), so = soPP(), m = L.filter((x) => x.l === 'm').length, ch = (a, b, x) => `<div class="chn"><div><b>${a}</b><small>${b}</small></div>${x}</div>`, sg = (k, ds, d) => seg('ppc', ds.map((x) => [k + ':' + x, x + ' ' + d]), k + ':' + c[k]);
  return khung(the('Mỗi bài', c.moi + ' từ', 'sach') + the('Cả bộ', so + ' bài', 'lich', 'b') + the('Học xong sau', Math.ceil(so / m) + ' tuần', 'tick', 'c'), `<div class="ti"><h1>Cài đặt lịch học</h1><a class="cb" href="#pp">${ic('trai')}Quay lại</a></div>${ch('Mỗi bài mới', 'Số từ học trong một ngày', sg('moi', [10, 20, 30, 50, 100], 'từ').replace(/ từ<\/button>/g, '</button>'))}${ch('Đọc bài mới', 'Số lần đọc trong ngày', sg('lan', [5, 6, 7], 'lần'))}${ch('Học bài mới liên tiếp', 'Sau đó có 1 ngày ôn lại', sg('lien', [1, 2, 3], 'ngày'))}${ch('Đọc bài cũ vào ngày ôn', 'Số lần đọc mỗi bài', sg('on', [1, 3, 5], 'lần'))}${ch('Kiểm tra', 'Xong thì đọc lại cả bài 1 lần', `<div class="hai">${tk('ppt', 'toi', 'Trước khi ngủ', c.toi)}${tk('ppt', 'sang', 'Khi thức dậy', c.sang)}</div>`)}${ch('Ngày 7', 'Ôn mọi bài đã học trong tuần', `<div class="hai">${tk('ppt', 'tuan', 'Ôn cả tuần', c.tuan)}</div>`)}<h3 class="lt">Lịch một tuần</h3>${tuan(c, 0, -1)}`,
    op('<h3>Đang ở</h3>', `<p class="gt">Tuần ${Math.floor(PP().d / 7) + 1}, ngày ${(PP().d % 7) + 1}. Đổi số từ mỗi bài hoặc số ngày học thì các bài được chia lại.</p>`, nut('pplai', '', xacNhan === 'pplai' ? 'Bấm lần nữa để học lại từ đầu' : 'Học lại từ đầu', 'nut p2 rong')));
};
let xacNhan = '';

/* ---------- Từ của tôi ---------- */
const CACH = [['nhap', 'Từng từ'], ['nhieu', 'Nhiều từ'], ['nhapcau', 'Câu'], ['doan', 'Đoạn văn'], ['anh', 'Ảnh'], ['link', 'Dán link']];
const coRoi = (x) => S.toi[x.k] && !xoaT(x.k);
const tieuT = () => { const k = M === 'toi' ? 1 : M === 'kenh' ? 2 : 0; return `<div class="ti tt"><div class="sub">${[['nhap', 'Thêm từ'], ['toi', `Danh sách <small>${cuaToi().length}</small>`], ['kenh', 'Tin Nhật']].map((a, i) => `<a href="#${a[0]}" class="${i === k ? 'on' : ''}">${a[1]}</a>`).join('')}</div>${k === 1 ? seg('kemcau', [[0, 'Gọn'], [1, 'Kèm câu']], S.cd.kemCau) : k ? '' : `<div class="seg cach">${CACH.map((x) => `<a href="#${x[0]}" class="${M === x[0] ? 'on' : ''}">${x[1]}</a>`).join('')}</div>`}</div>`; };
const phaiT = () => { const a = cuaToi(); return op('<h3>Bộ từ</h3>', `<div class="bt">${['Tất cả', ...BO].map((b, i) => nut('locbo', i - 1, `${b}<b>${i ? a.filter((t) => t.bo === i - 1).length : a.length}</b>`, locBo === i - 1 && M === 'toi' ? 'on' : '')).join('')}</div>`, daXoa('t'), M === 'toi' ? giong() : '') + fj('kttoi', 'Kiểm tra từ của tôi', '', !a.length); };
const Stoi = () => { const a = cuaToi(), h = H.ngayStr(); return the('Từ của tôi', a.length + ' từ', 'them') + the('Thêm hôm nay', a.filter((t) => H.ngayStr(t.t) === h).length + ' từ', 'tick', 'b') + the('Có dấu sao', a.filter((t) => dangBat(S.sao, 't:' + t.k)).length + ' từ', 'sao', 'c'); };
const nhan = (x) => `<span class="nh ${x.cap ? '' : 'ai'}">${x.cap || 'Khác'}</span>`;
const luuBo = () => `<span>Lưu vào</span>${seg('bo', BO.map((b, i) => [i, b]), S.cd.bo, 'bo')}`;
function them(x, m, o = {}) { S.toi[x.k] = { w: x.w, r: x.r, a: x.a, hv: x.hv, m: m || x.m, bo: S.cd.bo, c: x.c || '', cv: x.cv || '', ...o, t: Date.now() }; if (xoaT(x.k)) batTat(S.xoa, 't:' + x.k, false); }
let locBo = -1, q1 = '', chonI = 0, qn = '', nhieuBo = {}, loiDich = '', nghiaSua = null;
// Tra một từ gõ vào: N2, N1 trước, rồi từ điển cách đọc
function tra(q) {
  q = q.trim(); if (!q) return []; const h = hira(q), kana = /^[ぁ-んー]+$/.test(h);
  const a = [...(VT.get(q) || (kana ? DOC.get(h) : null) || [])], co = new Set(a.map((x) => x.k));
  const b = N.AM.w.get(q) || (kana && !a.length ? N.AM.r.get(h) : null) || [];
  for (const [w, r, am] of b) if (!a.some((x) => x.w === w && hira(x.r) === hira(r)) && !co.has(khoaTu(w, r))) { const y = tuNgoai(w, r, am); co.add(y.k); a.push(y); }
  if (!a.length && TK && /^[ぁ-んァ-ヶー一-龯々]+$/.test(q)) {
    const t = TK.tokenize(q), g = t[0].basic_form;
    if (t.length > 1 && ['動詞', '形容詞'].includes(t[0].pos) && g && g !== '*' && g !== q && t.slice(1).every((x) => ['助動詞', '助詞', '動詞'].includes(x.pos))) return tra(g);
    const r = hira(t.map((x) => (x.reading && x.reading !== '*' ? x.reading : /[一-龯]/.test(x.surface_form) ? '' : x.surface_form)).join('')); return [tuNgoai(q, r)];
  }
  return a.slice(0, 6);
}
const tra1 = () => { const d = /[\s:：(（【=\-]/.test(q1.trim()) ? H.docDan(q1) : []; return d.length === 1 && d[0].w ? [tuDan(d[0].w, d[0].r, d[0].m)] : tra(q1); };
let TK = null; const canTra = () => {
  const loi = (e) => { loiDich = e.message; veTra(); };
  if (!N.AM.co) N.taiAm().then(veTra, loi);
  if (!TK) N.taiTach().then((t) => { if (!TK) { TK = t; veTra(); } }, loi);
};
const veTra = () => { if (M === 'nhap' && $('#kq')) { $('#kq').innerHTML = kq1(); xinNghia(tra1()); } if (M === 'nhieu' && $('#kn')) { $('#kn').innerHTML = kqN(); xinNghia(dongN().map((q) => traN(q)[nhieuBo[q] || 0]).filter(Boolean)); } };
const thieu = (x) => !x.m || (x.moi && !x.r);
let henDich = 0; const xinNghia = (a) => { clearTimeout(henDich); const t = a.filter(thieu); if (t.length) henDich = setTimeout(() => N.dich(t.map((x) => ({ w: x.w, d: x.moi })), [], (l) => { loiDich = l; veTraNhe(); }), 700); };
const veTraNhe = () => { if (document.activeElement?.id !== 'ngh') { if (M === 'nhap' && $('#kq')) $('#kq').innerHTML = kq1(); if (M === 'nhieu' && $('#kn')) $('#kn').innerHTML = kqN(); } };
const choNghia = () => (loiDich ? `<span class="loi2">${esc(loiDich)}</span>` : '<span class="cho2">Đang tra nghĩa</span>');
function kq1() {
  if (!q1.trim()) return trong('Gõ kanji, hiragana hay katakana đều được. Ví dụ: 辛い, しめきり, 職場');
  if (!/[ぁ-んァ-ヶ一-龯々]/.test(q1)) return trong('Bạn gõ bằng chữ Nhật nhé.');
  const a = tra1(); if (!a.length) return trong(N.AM.co && TK ? 'Không tìm thấy từ này. Bạn thử gõ bằng kanji.' : loiDich || 'Đang mở từ điển');
  chonI = Math.min(chonI, a.length - 1); const x = a[chonI], c = coRoi(x);
  return `${a.length > 1 ? `<p class="hoi">Có ${a.length} từ khớp, chọn từ bạn muốn học</p>` : ''}<div class="the n${Math.min(a.length, 2)}">${a.map((y, i) => `<div class="mt ${i === chonI ? 'on' : ''}" data-a="chontu" data-v="${i}" role="button" tabindex="0"><div>${doc(y, 1)}<div class="t jp">${esc(y.w)}</div></div><div class="ng"><b>${y.m ? esc(y.m) : choNghia()}</b><small>${esc(y.hv)}</small></div>${nb('docchu', i, 'loa', 'Nghe từ', 0, 'loa')}</div>`).join('')}</div>${xoaT(x.k) ? '<p class="bq">Bạn đã xoá từ này trước đây. Bấm Lưu từ để học lại.</p>' : ''}<form class="ct" data-f="luutu"><label>Nghĩa, sửa được nếu muốn<input id="ngh" value="${esc(nghiaSua ?? x.m)}" autocomplete="off"></label><div class="luu">${luuBo()}<button class="nut lg" ${c || !(nghiaSua ?? x.m) ? 'disabled' : ''}>${c ? 'Đã có trong danh sách' : 'Lưu từ'}</button></div></form>`;
}
MAN.nhap = () => { canTra(); const v = cuaToi().slice(-3).reverse(); return khung(Stoi(), tieuT() + `<div class="onh">${ic('but')}<input id="o1" class="jp" lang="ja" value="${esc(q1)}" placeholder="Gõ tiếng Nhật" autocomplete="off" autocapitalize="off" aria-label="Từ tiếng Nhật"></div><div id="kq">${kq1()}</div>${v.length ? `<h3 class="lt">Vừa thêm</h3><div class="vt">${v.map((t) => `<div><b class="jp"${bam(t)}>${esc(t.w)}</b><span>${esc(t.m)}</span>${loaT(t)}</div>`).join('')}</div>` : ''}`, phaiT()); };
let DAN = new Map(), danQ = null;
const dongN = () => {
  if (danQ !== qn) { danQ = qn; DAN = new Map(); const co = (w, r = '', m = '') => { if (/[ぁ-んァ-ヶ一-龯々]/.test(w) && !DAN.has(w)) DAN.set(w, { r, m }); }; const ds = H.docDan(qn), coMuc = ds.some((d) => d.w); ds.filter((d) => d.w || !coMuc || !/[。！？!?]$/.test(d.c)).forEach((d) => (d.w ? co(d.w, d.r, d.m) : d.cv ? co(d.c, '', d.cv) : d.c.split(/[、,，;。\s]+/).forEach((x) => co(x)))); }
  return [...DAN.keys()].slice(0, 100);
};
const traN = (q) => { const d = DAN.get(q); return d && (d.r || d.m) ? [tuDan(q, d.r, d.m)] : tra(q); };
function kqN() {
  let n = 0; const h = dongN().map((q) => {
    const k = traN(q), i = nhieuBo[q] || 0, x = k[i]; if (!x) return `<div class="d nn"><div class="t jp">${esc(q)}</div><div class="ng">${N.AM.co && TK ? 'Không tìm thấy' : 'Đang mở từ điển'}</div><i></i><i></i></div>`;
    const c = coRoi(x), xo = !c && xoaT(x.k), j = (i + 1) % k.length; if (!c && !xo && x.m) n++;
    return `<div class="d nn ${c || xo ? 'mo' : ''}"><div>${doc(x, 1)}<div class="t jp"${bam(x)}>${esc(x.w)}</div></div><div class="ng">${x.m ? esc(x.m) : choNghia()}${k.length > 1 ? nut('doitu', JSON.stringify([q, j]), `Đổi sang ${esc(k[j].w === x.w ? k[j].r : k[j].w)}`, 'dn') : ''}</div>${c || xo ? `<span class="nh da">${c ? 'Đã có' : 'Đã xoá'}</span>` : nhan(x)}${nb('docn', q, 'loa', 'Nghe từ', 0, 'loa')}</div>`;
  }).join('');
  return `<div class="dsn">${h || trong('Kết quả hiện ở đây')}</div><div class="luu">${luuBo()}${nut('luunhieu', '', `Lưu ${n} từ`, 'nut', n ? '' : 'disabled')}</div>`;
}
MAN.nhieu = () => { canTra(); return khung(Stoi(), tieuT() + `<div class="hc"><div class="trn"><textarea id="on" class="jp" lang="ja" aria-label="Danh sách từ" placeholder="締め切り&#10;至急（しきゅう）: khẩn cấp&#10;見積もり">${esc(qn)}</textarea><small>Mỗi dòng 1 từ, tối đa 100 từ. Dán kèm cách đọc, nghĩa cũng được.</small></div><div id="kn">${kqN()}</div></div>`, phaiT()); };
MAN.toi = () => {
  const a = cuaToi().filter((t) => locBo < 0 || t.bo === locBo).reverse();
  return khung(Stoi(), tieuT() + (!a.length ? trong('Chưa có từ nào ở đây. Bấm Thêm từ để bắt đầu.') : S.cd.kemCau ? a.map((t) => { const c = moc(t.c); return `<div class="d tc2"><div>${doc(t, 1)}<div class="t jp"${bam(t)}>${esc(t.w)}</div></div><div class="cg"><div><div class="ng">${esc(t.m)}</div>${c ? `<div class="jp">${esc(c).split(esc(than(t))).join(`<mark>${esc(than(t))}</mark>`)}</div><small>${esc(t.cv || N.NGHIA.c[c] || '')}</small>` : ''}${t.u ? `<a class="nguon" href="${esc(t.u)}" target="_blank" rel="noopener">Mở nguồn</a>` : ''}</div>${c ? loaC(t) : ''}</div>${ba('t', t)}</div>`; }).join('') : luoi(a)), phaiT());
};

/* ---------- Đoạn văn, link, tin Nhật: cùng một bảng kết quả ---------- */
const KQ = { chude: null, doan: null, anh: null, link: null, kenh: null }; // {ten, nguon, link, ds, tu, bo: Set bỏ chọn, loc, dang, loi}
let qd = '', ql = '', TIN = null, tinI = '';
const coTu = (w, td) => VT.has(w) || (!td && N.AM.w.has(w));
function timTu(w, r, nguyen) {
  const h = (a, f) => (a && a.length > 1 && r ? a.find((x) => hira(f(x)) === r) || (!nguyen && a.find((x) => hira(f(x))[0] === r[0] && hira(f(x)).slice(0, -1).startsWith(r.slice(0, Math.max(1, r.length - 1)).slice(0, hira(f(x)).length - 1)))) || a.find((x) => hira(f(x))[0] === r[0]) || a[0] : a?.[0]);
  const x = h(VT.get(w), (y) => y.r); if (x) return x; const y = h(N.AM.w.get(w), (z) => z[1]);
  return tuNgoai(w, y ? y[1] : nguyen ? r : '', y?.[2]);
}
const cauCua = (g, y) => y.k.find((i) => !g.ds[i].muc); // câu chứa từ; mục từ dán riêng thì không có
const canDich = (g) => [g.tu.filter((y) => thieu(y.x) && !xoaT(y.x.k)).map((y) => ({ w: y.x.w, c: g.ds[cauCua(g, y)]?.c || '', d: y.x.moi })), g.ds.filter((d) => d.m.length && !d.muc).map((d) => d.c)];
async function chay(m, lay) {
  const g = (KQ[m] = { dang: 1, bo: new Set(), loc: 0 }); ve();
  const capnhat = () => veKdCho(g, m);
  try {
    const b = await lay(); if (KQ[m] !== g) return; g.dang = Math.max(g.dang, 2); if (M === m) ve();
    g.ds = await N.phanTich(b, coTu, timTu, b.dan && tuDan); Object.assign(g, b); g.tu = H.gopTu(g.ds); if (g.cd) apCD(g); if (!g.tu.length) throw new Error('Không thấy từ tiếng Nhật nào để học ở đây');
    g.dang = 0; if (KQ[m] !== g) return; if (M === m) ve();
    N.dich(...canDich(g), (l) => { g.loiDich = l; capnhat(); });
  } catch (e) { g.dang = 0; g.loi = e.message; g.khoa = e.khoa; if (KQ[m] === g && M === m) ve(); }
}
const LV = [['Tất cả', () => 1], ['N2', (y) => y.x.cap === 'N2'], ['N1', (y) => y.x.cap === 'N1'], ['Khác', (y) => !y.x.cap]];
const gio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const cauTo = (d, k, bam) => { let h = '', p = 0; d.m.forEach((t) => { if (bam && xoaT(t.x.k)) return; h += esc(d.c.slice(p, t.i)); const c = esc(d.c.substr(t.i, t.n)); h += bam ? `<span role="button" tabindex="0" class="hw l${t.x.cap || '0'}" data-a="toitu" data-v="${esc(t.x.k)}">${c}</span>` : t.x.k === k ? `<mark>${c}</mark>` : c; p = t.i + t.n; }); return h + esc(d.c.slice(p)); };
const chonDuoc = (g) => g.tu.filter((y) => y.x.m && !xoaT(y.x.k) && !coRoi(y.x) && !g.bo.has(y.x.k));
function bang(g) {
  const bq = g.tu.filter((y) => xoaT(y.x.k)), a = g.tu.filter((y) => !xoaT(y.x.k)), l = a.filter(LV[g.loc][1]), n = chonDuoc(g).length;
  const cho = g.loiDich ? `<span class="loi2">${esc(g.loiDich)}</span>` : '<span class="cho2">Đang dịch</span>';
  return `<div class="ltv">${seg('loc', LV.map((v, i) => [i, `${v[0]} <small>${a.filter(v[1]).length}</small>`]), g.loc, 'lvs')}${nut('chonhet', '', n ? 'Bỏ chọn hết' : 'Chọn hết', 'dn')}</div>${bq.length ? `<p class="bq">${ic('xoa')}<span>Bỏ qua ${bq.length} từ bạn đã xoá: <b class="jp">${bq.slice(0, 8).map((y) => esc(y.x.w)).join('、')}</b></span><a href="#daxoa">Xem lại</a></p>` : ''}${g.loiDich ? `<p class="bq loi3"><span>${esc(g.loiDich)}</span>${nut('dichlai', '', 'Dịch lại', 'dn')}</p>` : ''}<div class="dsn">${l.map((y) => { const x = y.x, c = coRoi(x), ci = cauCua(g, y), d = g.ds[ci], sc = y.k.filter((i) => !g.ds[i].muc).length; return `<div class="tc" data-w="${esc(x.k)}"><button type="button" role="checkbox" aria-checked="${!c && !g.bo.has(x.k)}" class="ck ${c || g.bo.has(x.k) ? '' : 'on'}" data-a="tick" data-v="${esc(x.k)}" ${c ? 'disabled' : ''} aria-label="Chọn ${esc(x.w)}">${ic('tick')}</button><div>${doc(x, 1)}<div class="t jp"${bam(x)}>${esc(x.w)}</div></div><div class="ng">${x.m ? esc(x.m) : cho}</div>${c ? '<span class="nh da">Đã có</span>' : nhan(x)}<div class="ba2">${nb('docw', x.k, 'loa', 'Nghe từ', 0, 'loa')}${nb('boqua', x.k, 'xoa', 'Xoá từ, lần sau bỏ qua', 0, 'xoa')}</div>${d ? `<div class="cg"><div><div class="jp">${cauTo(d, x.k)}</div><small>${N.NGHIA.c[d.c] ? esc(N.NGHIA.c[d.c]) : cho}${sc > 1 ? ` <b>Có trong ${sc} câu</b>` : ''}</small></div>${d.s !== undefined && (g.video || g.yt) ? nut('xemluc', d.s, ic('phat') + gio(d.s), 'gio', `aria-label="Xem đoạn video lúc ${gio(d.s)}"`) : ''}${nb('doccau', ci, 'loa', 'Nghe câu', 0, 'loa')}</div>` : ''}</div>`; }).join('') || trong('Không có từ nào ở mức này')}</div><div class="luu dinh">${luuBo()}${nut('luudoan', '', `Lưu ${n} từ`, 'nut', n ? '' : 'disabled')}</div>`;
}
const veKd = () => { if (M === 'anh' && $('#ca') && KQ.anh?.tu) $('#ca').innerHTML = cauAnh(KQ.anh); const k = $('#kd'), g = KQ[M]; if (!k || !g?.tu) return; const y = $('.chinh').scrollTop, d = $('.dsn')?.scrollTop; k.innerHTML = bang(g); $('.chinh').scrollTop = y; if (d) $('.dsn').scrollTop = d; const v = $('.dv'), h = v && vanBan(g); if (v && v.dataset.h !== H.khoa(h)) { v.innerHTML = h; v.dataset.h = H.khoa(h); } };
// Có bản dịch mới: đang bôi đen thì chờ, vẽ lại lúc đó sẽ mất vùng chọn
const veKdCho = (g, m) => { clearTimeout(g.hen); if (KQ[m] !== g || M !== m || g.dang) return; if (dangKeo || chuBoi()) g.hen = setTimeout(() => veKdCho(g, m), 700); else veKd(); };
const vanBan = (g) => g.ds.map((d) => (d.muc ? `<p class="mz">${xoaT(d.m[0].x.k) ? esc(d.c) : cauTo(d, null, 1)}<small>${esc(d.m[0].x.m)}</small></p>` : `<span>${cauTo(d, null, 1)}</span>`)).join('');
const dangChay = (g, b) => `<div class="qd"><i class="quay"></i>${b.map((x, i) => `<div class="${i < g.dang ? 'on' : ''}">${i + 1}. ${x}</div>`).join('')}<small>Lần đầu cần tải từ điển 17 MB, mất chừng 10 đến 30 giây. Lần sau nhanh hơn.</small></div>`;
const loiK = (g) => `<div class="loi">${esc(g.loi)}${g.khoa ? ' <a href="#caidat">Mở Cài đặt</a>' : ''}</div>`;
/* ---------- Chủ đề: bài giải thích dài, đủ cách đọc và nghĩa ---------- */
let CDE = null; // {bo: từ máy cắt vụn thì bỏ, ds: [{ten, cau: [[câu có cách đọc, nghĩa]], tu: [[từ, đọc, nghĩa]], cum: [[cụm, đọc, nghĩa, câu số]]}]}
fetch('du-lieu/chu-de.json').then((r) => r.json()).then((d) => { CDE = d; if (M === 'chude' && !KQ.chude) ve(); }).catch(() => { /* chưa có mạng thì chưa hiện chủ đề */ });
// 書[か]く thành 書く・かく để ghi trong nghĩa
const docV = (s) => (s.includes('[') ? `${moc(s)}・${s.replace(/\[[^:\]]+:([^\]]+)\]/g, '$1')}` : s);
function apCD(g) {
  const d = g.cd, ghi = (w, n) => (d.vv?.[w] ? `${n} (văn viết, khi nói: ${docV(d.vv[w])})` : n), m = new Map(d.tu.map(([w, r, n]) => [w, tuDan(w, r, ghi(w, n))])), i0 = new Map(d.cau.map((c, i) => [moc(c[0]), i]));
  g.ds.forEach((x) => { const c = d.cau[i0.get(x.c)]; if (c) { x.ru = c[0]; N.NGHIA.c[x.c] = c[1]; } x.m = x.m.filter((t) => !(d.bo || CDE.bo).includes(t.x.w)).map((t) => (m.has(t.x.w) ? { ...t, x: m.get(t.x.w) } : t)); });
  g.tu = H.gopTu(g.ds); const co = new Set(g.tu.map((y) => y.x.k));
  g.tu.push(...d.cum.map(([w, r, n, i]) => ({ x: tuDan(w, r, ghi(w, n)), k: [i] })).filter((y) => !co.has(y.x.k))); g.tu.sort((a, b) => a.k[0] - b.k[0]);
}
// Câu có cách đọc trên chữ Hán, từng từ bấm được
function cauRu(d) {
  let p = 0, h = '', t = null; const ds = [...d.m].sort((a, b) => a.i - b.i);
  for (const x of H.ruCau(d).match(/\[[^\]]+\]|[^[]/g) || []) {
    if (t && p >= t.i + t.n) { h += '</span>'; t = null; }
    while (!t && ds[0]?.i < p) ds.shift(); // từ bắt đầu giữa một cụm đã ghép cách đọc thì không tô
    if (!t && ds[0] && p >= ds[0].i) { t = ds.shift(); h += `<span role="button" tabindex="0" class="hw" data-a="toitu" data-v="${esc(t.x.k)}">`; }
    const r = x.match(/^\[([^:]+):([^\]]+)\]$/); h += r ? `<ruby>${esc(r[1])}<rt>${esc(r[2])}</rt></ruby>` : esc(x); p += r ? r[1].length : x.length;
  }
  return h + (t ? '</span>' : '');
}
const chuaLuuCau = (g) => g.ds.filter((d) => { if (d.muc || g.boC?.has(d.c)) return false; const k = '#' + H.khoa(d.c); return !S.cau[k] || xoaC(k); });
// Từ văn viết có trong một câu, kèm cách nói hằng ngày
const vvCau = (g, d, i) => { const v = g.cd.vv || {}, a = [...new Set([...d.m.map((t) => t.x.w), ...g.cd.cum.filter((c) => c[3] === i).map((c) => c[0])])].filter((w) => v[w]), b = a.filter((w) => !a.some((y) => y !== w && y.includes(w.replace('〜', '')))); return b.length ? `<div class="vvi"><b>văn viết</b>${b.map((w) => `<span><i class="jp">${esc(w)}</i>, khi nói: <i class="jp">${ruby(v[w])}</i></span>`).join('')}</div>` : ''; };
const manCD = (g) => { const n = chuaLuuCau(g).length; return `<div class="cdm"><div class="ngl"><div><small>Chủ đề</small><b>${esc(g.ten)}</b><span>${g.ds.length} câu, ${g.tu.length} từ</span></div><div class="cdv">${g.cd.k[0] === 'b' ? nut('xoabai', '', xacNhan === 'xoabai' ? 'Bấm lần nữa để xoá' : 'Xoá bài', 'cdx') : ''}${nut('dongchude', '', 'Về danh sách', 'nut p2')}</div></div><ol class="cdc">${g.ds.map((d, i) => `<li><div class="jp">${cauRu(d)}</div><p>${esc(N.NGHIA.c[d.c] || '')}</p>${nb('doccau', i, 'loa', 'Nghe câu ' + (i + 1), 0, 'loa')}${vvCau(g, d, i)}</li>`).join('')}</ol><div class="luu"><small>Bấm vào từ để xem nghĩa và câu ví dụ</small>${nut('luucd', '', n ? `Lưu ${n} câu vào phần Câu` : 'Đã lưu cả bài', 'nut', n ? '' : 'disabled')}</div><h3 class="lt">Từ vựng trong bài</h3><div id="kd">${bang(g)}</div></div>`; };
// Mọi bài: bài tự gõ chủ đề (nằm trong sổ, mới nhất trước) rồi tới bài có sẵn
const dsCD = () => [...Object.entries(S.bai).filter(([, x]) => x.cau).sort((a, b) => b[1].t - a[1].t).map(([k, x]) => ({ ...x, k, bo: [] })), ...(CDE?.ds || []).map((x, i) => ({ ...x, k: String(i) }))];
const soTuCD = (d) => d.tu.length + d.cum.length, daLuuCD = (d) => d.cau.filter((c) => { const k = '#' + H.khoa(moc(c[0])); return S.cau[k] && !xoaC(k); }).length;
let qcd = '';
const buocCD = (n) => { const g = KQ.chude; if (!g?.dang || !g.viet) return; g.dang = n; if (M === 'chude') ve(); };
async function taoBai(ten) {
  const b = await N.vietBai(ten); buocCD(2);
  const ds = await N.phanTich({ doan: b.cau.map((x) => ({ t: x.c })) }, coTu, timTu), v = new Map(b.cau.map((x) => [x.c, x.v]));
  let ru = ds.map((d) => C.danhDau(d.ru)); const sua = await N.soatDoc(ru).catch(() => []), doc = new Map(sua.map((x) => [x.w, x.r]));
  sua.forEach((x) => { const i = +x.i - 1; if (ru[i]) ru[i] = C.suaRu(ru[i], x.w, x.r); }); ru = ru.map(C.boDau); buocCD(3);
  const cum = C.cumBai(b.tu, ds.map((d) => d.c)), co = new Set(cum.map((x) => x[0])), tu = H.gopTu(ds).filter((y) => !co.has(y.x.w));
  await N.dich(tu.filter((y) => !y.x.m).map((y) => ({ w: y.x.w, c: ds[y.k[0]].c, d: 1 })), ds.filter((d) => !v.has(d.c)).map((d) => d.c), () => {});
  const x = { ten, mt: b.mt, cau: ds.map((d, i) => [ru[i], v.get(d.c) || N.NGHIA.c[d.c] || '']), tu: tu.map(({ x: t }) => [t.w, doc.get(t.w) || (t.m ? t.r : N.NGHIA.r[t.w] || t.r), t.m || N.NGHIA.t[t.w] || '']).filter((t) => t[1] && t[2]), cum, vv: b.vv || {}, t: Date.now() };
  const k = 'b' + H.khoa(ten.toLowerCase()); S.bai[k] = x; luu(); return { ...x, k, bo: [] };
}
const boBai = (d) => ({ ten: d.ten, nguon: 'Chủ đề', cd: d, doan: d.cau.map((c) => ({ t: moc(c[0]) })) });
MAN.chude = () => {
  const g = KQ.chude, ds = dsCD(), luuR = ds.map(daLuuCD), mo = g?.tu && g.cd;
  const st = the('Chủ đề', ds.length + ' bài', 'chude') + the('Câu đã lưu', `${luuR.reduce((a, b) => a + b, 0)} trên ${ds.reduce((a, d) => a + d.cau.length, 0)}`, 'tick', 'b') + the('Từ vựng', ds.reduce((a, d) => a + soTuCD(d), 0) + ' từ', 'sach', 'c');
  const phai = op('<h3>Các bài</h3>', `<div class="bt cdb">${ds.map((d, i) => nut('mochude', d.k, `<span>${esc(d.ten)}</span><b>${luuR[i]}/${d.cau.length}</b>`, mo && g.cd.k === d.k ? 'on' : '')).join('')}</div>`) + fj('kttoi', 'Kiểm tra từ của tôi', '', !cuaToi().length);
  if (mo) return khung(st, manCD(g), phai);
  return khung(st, `<h2 class="cdt">Chủ đề</h2><form class="cdo" data-f="chude"><input id="ocd" value="${esc(qcd)}" maxlength="80" placeholder="Gõ chủ đề, ví dụ: Tết ở quê" aria-label="Chủ đề muốn viết" autocomplete="off"><button class="nut" ${g?.dang ? 'disabled' : ''}>Viết bài</button></form><p class="cdg">Web viết một bài giải thích cho người Nhật nghe, có cách đọc, nghĩa và từ vựng.</p>${g?.dang ? dangChay(g, g.viet ? ['Viết bài', 'Soát cách đọc chữ Hán', 'Ghi nghĩa từng từ'] : ['Mở bài']) : g?.loi ? loiK(g) : ''}<div class="cdn">${ds.map((d, i) => nut('mochude', d.k, `<b>${esc(d.ten)}</b><span>${esc(d.mt || '')}</span><i class="bar"><i style="width:${(luuR[i] / d.cau.length) * 100}%"></i></i><small>${d.cau.length} câu, ${soTuCD(d)} từ<em class="${luuR[i] === d.cau.length ? 'da2' : ''}">${luuR[i] === d.cau.length ? 'Đã lưu cả bài' : luuR[i] ? `Đã lưu ${luuR[i]} câu` : 'Chưa lưu'}</em></small>`)).join('')}</div>`, phai);
};
MAN.doan = () => { canTra(); const g = KQ.doan, x = g?.tu; return khung(Stoi(), tieuT() + `<div class="hc h2"><div class="trn">${x ? `<div class="dv jp">${vanBan(g)}</div><small class="gy">Bấm vào từ, hoặc bôi đen chữ bất kỳ, để xem cách đọc, nghĩa và câu ví dụ</small>${nut('suadoan', '', 'Dán đoạn khác', 'nut p2')}` : `<textarea id="od" class="jp" lang="ja" aria-label="Đoạn văn tiếng Nhật" placeholder="Dán đoạn văn, hoặc danh sách từ kèm cách đọc và nghĩa">${esc(qd)}</textarea>${nut('tachdoan', '', 'Tách từ vựng', 'nut', g?.dang ? 'disabled' : '')}`}</div><div id="kd">${!g ? trong('Dán đoạn văn thì web tách mọi từ, mỗi từ kèm câu chứa nó. Dán danh sách từ thì web giữ nguyên từng từ, cách đọc và nghĩa của bạn.') : g.dang ? dangChay(g, ['Đọc đoạn văn', 'Tách từ, gắn câu']) : g.loi ? loiK(g) : bang(g)}</div></div>`, phaiT()); };
const dauNguon = (g) => `<div class="ngl"><div><small>${esc(g.nguon)}</small><b>${esc(g.ten)}</b><span>${g.ds.length} câu, ${g.tu.length} từ</span></div>${g.link ? `<a class="nut p2 xb" href="${esc(g.link)}" target="_blank" rel="noopener">${ic(g.k === 'bao' ? 'sach' : 'phat')} Mở nguồn</a>` : ''}</div><div id="vid">${g.video ? `<video src="${g.video}" controls playsinline preload="metadata"></video>` : ''}</div>`;
/* ---------- Ảnh: đọc chữ rồi lấy từ, câu ---------- */
let qa = '', anhX = [];
async function docAnhs(fs) {
  const ds = [...fs].filter((f) => f.type.startsWith('image/')).slice(0, 5); if (!ds.length) return bao('Bạn chọn file ảnh nhé');
  anhX.forEach((u) => URL.revokeObjectURL(u)); anhX = ds.map((f) => URL.createObjectURL(f)); qa = '';
  await chay('anh', async () => { const chu = []; for (const f of ds) chu.push(await N.docAnh(f)); const c = chu.filter(Boolean).join('\n'); if (!/[ぁ-んァ-ヶ一-龯]/.test(c)) throw new Error('Không đọc được chữ Nhật nào trong ảnh. Bạn thử ảnh rõ hơn, chữ nằm ngang.'); qa = c; return { ten: 'Ảnh', nguon: 'Ảnh', dan: 1, chu: c.slice(0, 8000) }; });
}
const cauAnh = (g) => { const a = g.ds.map((d, i) => [d, i]).filter(([d]) => !d.muc && !g.boC?.has(d.c)), n = chuaLuuCau(g).length; return a.length ? `<h3 class="lt">Câu trong ảnh</h3><ol class="cdc">${a.map(([d, i]) => `<li><div class="jp">${cauRu(d)}</div><p>${esc(N.NGHIA.c[d.c] || (g.loiDich ? 'Chưa dịch được' : 'Đang dịch'))}</p><div class="ba2">${nb('doccau', i, 'loa', 'Nghe câu', 0, 'loa')}${nb('bocau', i, 'sai', 'Bỏ câu này', 0)}</div></li>`).join('')}</ol><div class="luu"><small>Bấm vào từ để xem nghĩa và câu ví dụ</small>${nut('luucd', '', n ? `Lưu ${n} câu vào phần Câu` : 'Đã lưu các câu', 'nut', n ? '' : 'disabled')}</div>` : ''; };
MAN.anh = () => { canTra(); const g = KQ.anh, x = g?.tu;
  const chon = (t, c) => `<label class="nut ${c} chonf">${t}<input type="file" id="tepanh" accept="image/*" multiple></label>`;
  if (!x) return khung(Stoi(), tieuT() + (g?.dang ? `<div class="anhs">${anhX.map((u) => `<img src="${u}" alt="Ảnh đang đọc">`).join('')}</div>${dangChay(g, ['Đọc chữ trong ảnh', 'Tách từ và câu'])}` : `${g?.loi ? loiK(g) : ''}<div class="tha">${ic('anh')}<b>Gửi ảnh có chữ Nhật</b><p>Ảnh chụp màn hình, trang sách, tin nhắn. Web đọc chữ, tách từ và câu cho bạn lưu. ${N.khoaGem() ? 'Ảnh được gửi cho Gemini đọc bằng khoá của bạn.' : 'Ảnh chỉ nằm trên máy này.'}</p>${chon('Chọn ảnh', '')}<small>Tối đa 5 ảnh. Trên máy tính có thể dán hoặc kéo ảnh vào đây.</small></div>`), phaiT());
  return khung(Stoi(), tieuT() + `<div class="hc h2 ha"><div class="trn"><div class="anhs">${anhX.map((u) => `<a href="${u}" target="_blank"><img src="${u}" alt="Ảnh đã gửi"></a>`).join('')}</div><textarea id="oa" class="jp" lang="ja" aria-label="Chữ đọc được trong ảnh">${esc(qa)}</textarea><small class="gy">Chữ web đọc được. Sai chỗ nào thì sửa rồi bấm Tách lại.</small>${nut('tachanh', '', 'Tách lại', 'nut p2')}${chon('Ảnh khác', 'p2')}</div><div><div id="ca">${cauAnh(g)}</div><h3 class="lt">Từ trong ảnh</h3><div id="kd">${bang(g)}</div></div></div>`, phaiT()); };
addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])]; if (M === 'anh' && f.length && !KQ.anh?.dang) { e.preventDefault(); docAnhs(f); } });
addEventListener('dragover', (e) => { if (M === 'anh') e.preventDefault(); });
addEventListener('drop', (e) => { if (M !== 'anh') return; e.preventDefault(); if (e.dataTransfer.files.length && !KQ.anh?.dang) docAnhs(e.dataTransfer.files); });
MAN.link = () => { canTra(); const g = KQ.link, n = N.nguonCua(ql); return khung(Stoi(), tieuT() + `<form class="onh ol" data-f="quet">${ic('lk')}<input id="ol" type="url" value="${esc(ql)}" placeholder="Dán link TikTok, YouTube, báo Nhật" inputmode="url" autocomplete="off" aria-label="Link cần quét"><span id="nl">${n ? `<span class="nh ng-${n.k}">${n.ten}</span>` : ''}</span><button class="nut ql" ${g?.dang ? 'disabled' : ''}>Quét từ</button></form><div id="dl">${!g || g.loi ? `${g ? loiK(g) : ''}<div class="hdl"><p>Dán link TikTok, YouTube hoặc bài báo Nhật. Facebook, Instagram thì lưu video về máy rồi chọn file.</p><label class="nut p2 chonf">Chọn file video, âm thanh<input type="file" id="tep" accept="video/*,audio/*"></label></div>` : g.dang ? dangChay(g, [n?.k === 'bao' ? 'Mở link, đọc chữ trong bài' : 'Mở video, nghe lời nói', 'Tách từ, gắn câu']) : `${dauNguon(g)}<div id="kd" class="kl">${bang(g)}</div>`}</div>`, phaiT()); };
const TENK = { ann: 'テレ朝 ANN', tbs: 'TBS NEWS DIG', fnn: 'FNNプライム', ntv: '日テレNEWS' };
let loiTin = '';
async function layTin() { if (TIN === 0) return; TIN = 0; loiTin = ''; if (M === 'kenh') ve(); try { TIN = await N.goi('/kenh?k=' + Object.keys(TENK).join(',')); } catch (e) { TIN = {}; loiTin = e.message; } if (M === 'kenh') ve(); }
MAN.kenh = () => { canTra();
  if (TIN === null) setTimeout(layTin); const g = KQ.kenh, ds = TIN ? S.cd.kenh.map((k) => (TIN[k] || []).map((x) => ({ ...x, d: k }))) : [];
  const tr = []; for (let i = 0; i < 12; i++) ds.forEach((d) => d[i] && tr.push(d[i])); const tg = (x) => { const t = Date.parse(x.gio), p = (Date.now() - t) / 60000; return !t || p < 0 ? '' : p < 60 ? `${Math.max(1, Math.round(p))} phút trước` : p < 1440 ? `${Math.round(p / 60)} giờ trước` : `${Math.round(p / 1440)} ngày trước`; };
  const duoi = !TIN ? '<div class="qd"><i class="quay"></i><div class="on">Đang lấy tin mới</div></div>' : loiTin ? `<div class="loi">${esc(loiTin)}</div>` : !tr.length ? trong(S.cd.kenh.length ? 'Chưa lấy được tin, bấm Lấy tin mới để thử lại.' : 'Chọn ít nhất một kênh.') : `<div class="vds">${tr.map((x) => `<div role="button" tabindex="0" class="vid ${x.link === tinI ? 'on' : ''}" data-a="motin" data-v="${esc(x.link)}"><small>${TENK[x.d]}${tg(x) ? ', ' + tg(x) : ''}</small><b class="jp">${esc(x.ten)}</b></div>`).join('')}</div>`;
  return khung(Stoi(), tieuT() + (g ? `${nut('dongtin', '', ic('trai') + 'Danh sách tin', 'cb')}${g.dang ? dangChay(g, ['Mở tin, đọc chữ trong bài', 'Tách từ, gắn câu']) : g.loi ? loiK(g) : `${dauNguon(g)}<div id="kd" class="kk">${bang(g)}</div>`}` : duoi), op('<h3>Kênh theo dõi</h3>', `<div class="hi kes">${Object.entries(TENK).map(([k, t]) => tk('kenh', k, t, S.cd.kenh.includes(k))).join('')}</div>`, daXoa('t')) + fj('laytin', 'Lấy tin mới'));
};

/* ---------- Tự nhập câu ---------- */
let qc = '', KC = null; // KC: {dang, loi, ds: [{k, c, ru, cv, x: từ để hỏi khi kiểm tra}]}
async function xemCau() {
  if (!qc.trim()) return $('#oc').focus(); const g = (KC = { dang: 1, ds: [] }); ve();
  const capnhat = () => { if (KC === g && M === 'nhapcau') ve(); };
  try {
    const ds = (await N.phanTich({ chu: qc.slice(0, 3000) }, coTu, timTu, tuDan)).slice(0, 30); if (!ds.length) throw new Error('Bạn gõ câu bằng tiếng Nhật nhé');
    const co = new Set(); g.ds = ds.map((d) => ({ k: '#' + H.khoa(d.c), c: d.c, ru: d.ru, m: d.m, cv: (d.muc && d.m[0].x.m) || N.NGHIA.c[d.c] || '', x: (d.m.find((t) => /[一-龯]/.test(t.x.w) && KH.has(t.x.k)) || d.m.find((t) => /[一-龯]/.test(t.x.w)) || d.m[0])?.x })).filter((d) => !co.has(d.k) && co.add(d.k));
    g.dang = 0; g.cho = 1; capnhat();
    await N.dich(g.ds.filter((d) => d.x && !d.x.m).map((d) => ({ w: d.x.w, c: d.c, d: d.x.moi })), g.ds.map((d) => d.c), (l) => { g.loi = l; g.ds.forEach((d) => { d.cv ||= N.NGHIA.c[d.c] || ''; }); capnhat(); }); g.cho = 0; capnhat();
  } catch (e) { g.dang = 0; g.loi = e.message; capnhat(); }
}
MAN.nhapcau = () => {
  canTra(); const g = KC, n = g?.ds.filter((d) => d.cv.trim()).length, v = cauNhap().filter((x) => !xoaC(x.k)).sort((a, b) => b.t - a.t).slice(0, 5);
  return khung(Stoi(), tieuT() + (g?.ds.length ? `<div class="kcau2">${g.loi ? `<p class="bq loi3"><span>${esc(g.loi)}. Bạn tự gõ nghĩa cũng được.</span></p>` : ''}${g.ds.map((d, i) => `<div class="cn"><div class="jp">${ruby(H.ruCau(d))}</div>${nb('doccau2', i, 'loa', 'Nghe câu', 0, 'loa')}<input id="cn${i}" data-cn="${i}" value="${esc(d.cv)}" placeholder="${g.cho && !g.loi ? 'Đang dịch' : 'Gõ nghĩa tiếng Việt'}" aria-label="Nghĩa câu ${i + 1}" autocomplete="off"></div>`).join('')}<div class="luu">${nut('suacau', '', 'Sửa câu', 'nut p2')}${nut('luucau', '', `Lưu ${n} câu`, 'nut', n ? '' : 'disabled')}</div></div>`
    : `<div class="trn trc"><textarea id="oc" class="jp" lang="ja" aria-label="Câu tiếng Nhật" placeholder="Gõ hoặc dán câu tiếng Nhật, mỗi dòng 1 câu">${esc(qc)}</textarea>${g?.dang ? dangChay(g, ['Đọc câu, thêm cách đọc']) : nut('xemcau', '', 'Dịch câu', 'nut')}${g?.loi ? loiK(g) : ''}</div>`)
    + (v.length ? `<h3 class="lt">Câu vừa thêm</h3>${v.map((x) => dongC(x)).join('')}` : ''), phaiT());
};

/* ---------- Đăng nhập ---------- */
const tkNay = () => { try { return JSON.parse(localStorage.getItem('hn-tk')); } catch { return null; } }, daVao = () => !!(maSo() && tkNay());
const DN = { v: 'vao', email: '', loi: '', dang: 0 };
const veLoiDN = () => { const l = $('#dn-l'), b = $('.dnh .nut'); if (!l) return; l.textContent = DN.loi; b.disabled = !!DN.dang; b.textContent = DN.dang ? 'Chờ một chút' : DN.v === 'tao' ? 'Tạo tài khoản' : 'Đăng nhập'; };
MAN.dangnhap = () => `<div class="dnk"><div class="dnh"><div class="logo">${ic('mu')}<span>Học Tiếng Nhật</span></div>${seg('dnv', [['vao', 'Đăng nhập'], ['tao', 'Tạo tài khoản']], DN.v)}<form data-f="dangnhap"><label>Email<input id="dn-e" type="email" autocomplete="username" autocapitalize="off" spellcheck="false" value="${esc(DN.email)}"></label><label>Mật khẩu<span class="mk"><input id="dn-p" type="password" autocomplete="${DN.v === 'tao' ? 'new-password' : 'current-password'}">${nut('hienmk', '', 'Hiện')}</span></label><p class="loi2" id="dn-l" role="alert">${esc(DN.loi)}</p><button class="nut">${DN.v === 'tao' ? 'Tạo tài khoản' : 'Đăng nhập'}</button></form><p class="gt">${DN.v === 'tao' ? 'Hãy nhớ mật khẩu này, web không gửi lại được khi bạn quên.' : 'Lần đầu dùng web thì chọn Tạo tài khoản.'}</p></div>${canhMan('dangnhap')}</div>`;

/* ---------- Cài đặt ---------- */
MAN.caidat = () => { const k = N.khoaGem(); return khung('', `<div class="ti"><h1>Cài đặt và tài khoản</h1></div>
<div class="kcd"><h3>Tài khoản</h3><p>Đang đăng nhập bằng <b>${esc(tkNay().email)}</b>. Từ, câu, dấu sao, điểm và lịch học tự lưu vào tài khoản này.</p><p id="tt-so">${esc(ttSo())}</p><form class="ma dmk" data-f="doimk"><input type="email" autocomplete="username" value="${esc(tkNay().email)}" hidden><input id="mkcu" type="password" placeholder="Mật khẩu đang dùng" aria-label="Mật khẩu đang dùng" autocomplete="current-password"><input id="mkmoi" type="password" placeholder="Mật khẩu mới, từ 8 ký tự" aria-label="Mật khẩu mới" autocomplete="new-password"><button class="nut p2">Đổi mật khẩu</button></form>${nut('dangxuat', '', xacNhan === 'dangxuat' ? 'Chưa lưu được lên mạng. Bấm lần nữa để vẫn thoát' : 'Đăng xuất', 'cb')}</div>
<div class="kcd"><h3>Khoá Gemini để quét YouTube</h3><p>Không bắt buộc. Có khoá thì quét được link YouTube, phần dịch cũng dùng Gemini. Khoá chỉ lưu trên máy này. Lấy miễn phí ở <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>.</p><form class="ma" data-f="khoa"><input id="khoa" type="password" placeholder="${k ? 'Đã có khoá, dán khoá mới để đổi' : 'Dán khoá Gemini'}" aria-label="Khoá Gemini" autocomplete="off"><button class="nut p2">Lưu khoá</button></form>${k ? nut('xoakhoa', '', 'Xoá khoá khỏi máy này', 'cb') : ''}</div>
<div class="kcd"><h3>Bản sao lưu</h3><p>Tải cả sổ về thành một file, hoặc mở lại từ file.</p><div class="ma">${nut('tailuu', '', ic('tai') + ' Tải sổ về máy', 'nut p2')}<label class="nut p2 chonf">Mở sổ từ file<input type="file" id="moluu" accept="application/json,.json"></label></div></div>
<p class="gt">Nghĩa từ N2, N1 theo open-anki-jlpt-decks (MIT). Trọng âm theo Kanjium của Uros O. (CC BY-SA 4.0). Tách từ bằng kuromoji.js (Apache 2.0).</p>`, op(giong(), hien())); };

/* ---------- Vẽ và thao tác ---------- */
let M = 'pp', cuM = '';
function ve() {
  const f = document.activeElement?.id, y = $('.chinh')?.scrollTop || 0, gi = cuM === M; document.body.className = 'm-' + M; document.documentElement.classList.toggle('toi', !!S.cd.toi);
  $('meta[name=theme-color]').content = '#191d3a'; $('#web').innerHTML = MAN[M](); if (gi) { if ($('.chinh')) $('.chinh').scrollTop = y; } else if (innerWidth <= 1100) scrollTo(0, 0); cuM = M;
  if (f && gi) { const o = document.getElementById(f); if (o && o !== document.activeElement) { o.focus(); try { o.setSelectionRange(o.value.length, o.value.length); } catch { /* ô không có con trỏ */ } } }
  if (M === 'pdf') coIn();
}
const cuon = () => { $('.chinh').scrollTop = 0; if (innerWidth <= 1100) scrollTo(0, 0); };
const coIn = () => { const x = $('.xem'); if (x) x.style.setProperty('--co', Math.min(12.5, (Math.min(x.clientWidth - 24, 620)) / 46) + 'px'); };
let henBao = 0;
function bao(h, f) { const b = $('#bao'); b.innerHTML = `<div class="bao"><span>${h}</span>${f ? `<button type="button" class="ht">${ic('lui')}Hoàn tác</button>` : ''}</div>`; if (f) $('.ht').onclick = () => { b.innerHTML = ''; f(); }; clearTimeout(henBao); henBao = setTimeout(() => { b.innerHTML = ''; }, 6500); }
let nutDoc = null;
function doc1(el, chu, file) { const cu = nutDoc === el; N.dungDoc(); if (cu) return; nutDoc = el; el.classList.add('doc'); N.docTo(chu, file, S.cd.giong, +S.cd.cham, () => { el.classList.remove('doc'); if (nutDoc === el) nutDoc = null; }); }
const tuK = (k) => (S.cau[k] ? { ...S.cau[k], k } : S.toi[k] ? { ...S.toi[k], k } : KH.get(k));
const fileT = (x) => (KH.has(x.k) ? KH.get(x.k).w + '|' + KH.get(x.k).r : ''), docChu = (x) => (x.r && (N.AM.w.get(x.w)?.length > 1 || DUP.has(x.w)) ? x.r : x.w);
const docTu = (el, x) => doc1(el, docChu(x), fileT(x));
const datBai = (ng, cau, i) => { const k = ng + (+cau ? ':c' : ''); cd({ bai: { ...S.cd.bai, [k]: { ...S.cd.bai[k], [S.cd.moi]: Math.max(0, i) } } }); };
const boKT = () => { if (KT?.tuDo) KT = null; };
const doi = (o) => { cd(o); boKT(); ve(); };
const A = {
  tuy: () => { moTuy = !moTuy; ve(); },
  di: (v) => { location.hash = v; }, moi: (v) => doi({ moi: +v }), nen: () => doi({ toi: S.cd.toi ? 0 : 1 }),
  bat: (v) => { cd({ [v]: S.cd[v] ? 0 : 1 }); ve(); }, giong: (v) => { N.dungDoc(); cd({ giong: v }); ve(); }, cham: (v) => { N.dungDoc(); cd({ cham: +v }); ve(); },
  bai: (v) => { const [g, c, i] = JSON.parse(v); datBai(g, c, i); boKT(); ve(); cuon(); },
  nghe: (v, el) => { const x = tuK(v.slice(2)); if (x) v[0] === 't' ? docTu(el, x) : doc1(el, x.c, ''); },
  sao: (v, el) => { batTat(S.sao, v, !dangBat(S.sao, v)); luu(); const on = dangBat(S.sao, v); el.firstChild.classList.toggle('on', on); el.setAttribute('aria-pressed', on); },
  xoa: (v) => { N.dungDoc(); batTat(S.xoa, v, true); luu(); const x = tuK(v.slice(2)); if (KT) KT.ds = KT.ds.filter((y) => y.k !== x.k); ve(); bao(v[0] === 't' ? `Đã xoá <b class="jp">${esc(x.w)}</b>, sau này sẽ bỏ qua` : 'Đã xoá 1 câu', () => { batTat(S.xoa, v, false); luu(); ve(); }); },
  khoiphuc: (v) => { batTat(S.xoa, v, false); luu(); ve(); }, lai: () => history.back(),
  ktbai: (v) => { const c = v === 'c'; moKT(dsBai(c).filter((x) => x.w), `${c ? 'câu ' : ''}bài ${iB(c) + 1}`, { cau: c }); location.hash = 'kt'; },
  ktsao: (v) => { moKT(dsSao(v).filter((x) => x.w), v === 't' ? 'từ có sao' : 'câu có sao', { cau: v === 'c' }); location.hash = 'kt'; },
  kttoi: () => { moKT(cuaToi().filter((t) => locBo < 0 || M !== 'toi' || t.bo === locBo).slice(-100), 'từ của tôi'); location.hash = 'kt'; },
  kieu: (v) => { cd({ kieu: v }); ve(); }, hoi: (v) => { cd({ hoi: v }); if (KT.tuDo) KT = null; else { KT.hoi = v; KT.tl = {}; KT.ch = {}; KT.i = 0; KT.nop = false; } ve(); }, chisao: () => { cd({ chiSao: S.cd.chiSao ? 0 : 1 }); KT = null; ve(); },
  ktbo: () => { const p = KT.pp; KT = null; if (p) location.hash = 'pp'; else ve(); }, nop: () => nopBai(),
  ktsau: () => { if (KT.i < KT.ds.length - 1) { KT.i++; ve(); $('.mot input')?.focus(); } else nopBai(); },
  dungma: (k) => { KT.ch[k] = true; ghiKq(k, 1); if (KT.nop) { const d = S.diem.find((x) => x.t === KT.moc); if (d) d.d = KT.ds.filter((x) => KT.ch[x.k]).length; } luu(); ve(); },
  ktlai: () => { if (KT.tuDo) KT = null; else moKT(KT.ds, KT.ten, { cau: KT.cau, hoi: KT.hoi }); ve(); cuon(); }, ktsai: () => { moKT(KT.ds.filter((x) => !KT.ch[x.k]), 'các từ sai', { cau: KT.cau, hoi: KT.hoi }); ve(); cuon(); },
  intheo: (v) => doi({ inTheo: v }), ban: (v) => doi({ ban: +v }), in: () => { $('#in').innerHTML = trangIn().tr.join(''); (document.fonts?.ready || Promise.resolve()).then(() => print()); },
  ppviec: (v) => { const x = viecPP().find((y) => y.id === v); if (!x) return; if (x.v === 'doc') { DOCB = { id: v, tr: 0 }; location.hash = 'ppdoc'; } else { moKT(baiPP(x.b), `${tenB(x.b)}, ${x.buoi === 's' ? 'buổi sáng' : 'buổi tối'}`, { pp: x }); location.hash = 'kt'; } },
  ppdoctiep: () => { DOCB = { id: KT.pp.id.replace('kt', 'doc'), tr: 0 }; KT = null; location.hash = 'ppdoc'; }, ppsang: () => { ppSang(); ve(); cuon(); },
  trang: (v) => { DOCB.tr = +v; ve(); cuon(); }, docxong: () => { const v = viecPP().find((x) => x.id === DOCB.id); ppXong(DOCB.id); DOCB.tr = 0; const n = PP().x[v.id]; bao(v.n > 1 ? `Đã đọc ${n} trên ${v.n} lần` : 'Đã đọc lại 1 lần'); location.hash = 'pp'; },
  ppc: (v) => { const [k, x] = v.split(':'); cd({ pp: { ...cPP(), [k]: +x } }); ve(); }, ppt: (v) => { cd({ pp: { ...cPP(), [v]: cPP()[v] ? 0 : 1 } }); ve(); },
  pplai: () => { if (xacNhan !== 'pplai') { xacNhan = 'pplai'; return ve(); } xacNhan = ''; S.pp[ngHoc()] = { d: 0, x: {}, ngay: H.ngayStr(), t: Date.now() }; luu(); location.hash = 'pp'; },
  kemcau: (v) => { cd({ kemCau: +v }); ve(); }, locbo: (v) => { locBo = +v; M === 'toi' ? ve() : (location.hash = 'toi'); }, bo: (v, el) => { cd({ bo: +v }); $$('button', el.parentNode).forEach((x) => { x.classList.toggle('on', x === el); x.setAttribute('aria-pressed', x === el); }); },
  chontu: (v) => { chonI = +v; nghiaSua = null; $('#kq').innerHTML = kq1(); }, docchu: (v, el) => docTu(el, tra1()[v]), docn: (v, el) => docTu(el, traN(v)[nhieuBo[v] || 0]), doitu: (v) => { const [q, j] = JSON.parse(v); nhieuBo[q] = j; veTra(); },
  luunhieu: () => { const a = dongN().map((q) => traN(q)[nhieuBo[q] || 0]).filter((x) => x?.m && !coRoi(x) && !xoaT(x.k)); a.forEach((x) => them(x)); luu(); const con = dongN().filter((q) => { const x = traN(q)[nhieuBo[q] || 0]; return !x?.m; }); qn = con.map((q) => { const r = DAN.get(q).r; return r ? `${q}（${r}）` : q; }).join('\n'); ve(); veTra(); bao(`Đã lưu ${a.length} từ vào ${BO[S.cd.bo]}${con.length ? `, còn ${con.length} từ đang tra nghĩa` : ''}`); },
  mochude: (k) => { const d = dsCD().find((x) => x.k === k); if (!d) return; chay('chude', async () => boBai(d)); $('.chinh')?.scrollTo(0, 0); scrollTo(0, 0); },
  dongchude: () => { KQ.chude = null; ve(); },
  xoabai: () => { if (xacNhan !== 'xoabai') { xacNhan = 'xoabai'; return ve(); } xacNhan = ''; S.bai[KQ.chude.cd.k] = { t: Date.now() }; KQ.chude = null; luu(); ve(); bao('Đã xoá bài, câu và từ bạn đã lưu vẫn còn'); },
  luucd: () => { const g = KQ[M], a = chuaLuuCau(g), t = Date.now(); a.forEach((d, i) => { const k = '#' + H.khoa(d.c), x = (d.m.find((y) => /[一-龯]/.test(y.x.w)) || d.m[0])?.x; S.cau[k] = { c: H.ruCau(d), cv: N.NGHIA.c[d.c] || '', w: x?.w || '', r: x?.r || '', a: x?.a ?? null, hv: x?.hv || '', m: x?.m || '', t: t + i }; if (xoaC(k)) batTat(S.xoa, 'c:' + k, false); }); luu(); ve(); bao(`Đã lưu ${a.length} câu vào phần Câu`); },
  tachanh: () => { if (!qa.trim()) return $('#oa').focus(); const chu = qa.slice(0, 8000); chay('anh', async () => ({ ten: 'Ảnh', nguon: 'Ảnh', dan: 1, chu })); },
  bocau: (i) => { const g = KQ[M]; (g.boC ??= new Set()).add(g.ds[i].c); $('#ca').innerHTML = cauAnh(g); },
  tachdoan: () => { if (!qd.trim()) return $('#od').focus(); chay('doan', async () => ({ ten: 'Đoạn văn', nguon: 'Đoạn văn', dan: 1, chu: qd.slice(0, 8000) })); }, suadoan: () => { KQ.doan = null; boiCu = chuanBoi(qd); ve(); $('#od').focus(); $('#od').select(); },
  loc: (v) => { KQ[M].loc = +v; veKd(); }, tick: (k) => { const b = KQ[M].bo; b.has(k) ? b.delete(k) : b.add(k); veKd(); }, chonhet: () => { const g = KQ[M]; if (chonDuoc(g).length) g.tu.forEach((y) => g.bo.add(y.x.k)); else g.bo.clear(); veKd(); },
  docw: (k, el) => docTu(el, KQ[M].tu.find((y) => y.x.k === k).x), doccau: (i, el) => doc1(el, KQ[M].ds[i].c, ''),
  boqua: (k) => { const x = KQ[M].tu.find((y) => y.x.k === k).x; if (!KH.has(k) && !S.toi[k]) S.toi[k] = { w: x.w, r: x.r, a: x.a, hv: x.hv, m: x.m, bo: 2, c: '', cv: '', t: Date.now() }; batTat(S.xoa, 't:' + k, true); luu(); veKd(); bao(`Đã xoá <b class="jp">${esc(x.w)}</b>, sau này sẽ bỏ qua`, () => { batTat(S.xoa, 't:' + k, false); if (!S.toi[k]?.c && !KH.has(k)) delete S.toi[k]; luu(); veKd(); }); },
  toitu: (k, el) => { const g = KQ[M], x = g.tu.find((y) => y.x.k === k)?.x; if (x) moTu(coRoi(x) ? { ...S.toi[k], k } : x, el); if (innerWidth <= 1100 || g.cd) return; if (g.loc) { g.loc = 0; veKd(); } $$('.tc.on').forEach((x) => x.classList.remove('on')); const t = $$('.tc').find((x) => x.dataset.w === k); if (t) { t.classList.add('on'); t.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } },
  dichlai: () => { const g = KQ[M]; g.loiDich = ''; veKd(); N.dich(...canDich(g), (l) => { g.loiDich = l; veKdCho(g, M); }); },
  luudoan: () => { const g = KQ[M], a = chonDuoc(g); a.forEach((y) => { const d = g.ds[cauCua(g, y)]; them(y.x, '', d ? { c: H.ruCau(d), cv: N.NGHIA.c[d.c] || '', u: g.link || '' } : {}); }); luu(); ve(); bao(`Đã lưu ${a.length} từ vào ${BO[S.cd.bo]}`); },
  xemluc: (s) => { const g = KQ[M], v = $('#vid video'); if (v) { v.currentTime = +s; v.play(); v.scrollIntoView({ block: 'nearest' }); } else if (g.yt) { $('#vid').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${g.yt}?start=${Math.max(0, Math.floor(s) - 1)}&autoplay=1&playsinline=1" allow="autoplay; encrypted-media" allowfullscreen title="Video"></iframe>`; $('#vid').scrollIntoView({ block: 'nearest' }); } },
  kenh: (v) => { const k = S.cd.kenh; cd({ kenh: k.includes(v) ? k.filter((x) => x !== v) : [...k, v] }); ve(); }, laytin: () => { KQ.kenh = null; layTin(); }, dongtin: () => { KQ.kenh = null; ve(); },
  motin: (v) => { tinI = v; const x = Object.values(TIN).flat().find((y) => y.link === v), d = Object.keys(TIN).find((k) => TIN[k].includes(x)); chay('kenh', async () => (x.chu ? { ten: x.ten, nguon: TENK[d], link: v, k: 'yt', chu: x.chu } : { ...(await N.goi('/bai?u=' + encodeURIComponent(v))), nguon: TENK[d], link: v, k: 'bao' })); },
  dangxuat: async () => { const ep = xacNhan === 'dangxuat'; xacNhan = ''; if (!ep) { await dongBo(); if (dongBoLoi) { xacNhan = 'dangxuat'; return ve(); } } clearTimeout(hen); hen = 0; ['hn-so', 'hn-ma', 'hn-tk'].forEach((k) => localStorage.removeItem(k)); S = soMoi(); KT = null; dongBoLuc = 0; dongBoLoi = ''; location.hash = ''; dinhTuyen(); },
  dnv: (v) => { DN.v = v; DN.loi = ''; DN.email = $('#dn-e').value; ve(); }, hienmk: (v, el) => { const o = $('#dn-p'), h = o.type === 'password'; o.type = h ? 'text' : 'password'; el.textContent = h ? 'Ẩn' : 'Hiện'; },
  luucau: () => { const g = KC, a = g.ds.filter((d) => d.cv.trim()); a.forEach((d) => { const x = d.x; S.cau[d.k] = { c: H.ruCau(d), cv: d.cv.trim(), w: x?.w || '', r: x?.r || '', a: x?.a ?? null, hv: x?.hv || '', m: x?.m || '', t: Date.now() }; if (xoaC(d.k)) batTat(S.xoa, 'c:' + d.k, false); }); g.ds = g.ds.filter((d) => !d.cv.trim()); if (!g.ds.length) { KC = null; qc = ''; } luu(); ve(); bao(`Đã lưu ${a.length} câu`); }, suacau: () => { KC = null; ve(); $('#oc').focus(); }, doccau2: (i, el) => doc1(el, KC.ds[i].c, ''), xemcau: () => xemCau(),
  xoakhoa: () => { localStorage.removeItem('hn-gemini'); ve(); },
  tailuu: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `so-hoc-nhat-${H.ngayStr()}.json`; a.click(); },
};
const F = {
  dangnhap: async () => {
    const email = $('#dn-e').value.trim(), mk = $('#dn-p').value; DN.email = email; DN.loi = !/^\S+@\S+\.\S+$/.test(email) ? 'Email chưa đúng' : mk.length < 8 ? 'Mật khẩu cần từ 8 ký tự' : '';
    if (DN.loi) return veLoiDN(); DN.dang = 1; veLoiDN();
    try { const k = await N.khoaTK(email, mk), r = await N.taiKhoan({ v: DN.v, ...k, ma: maSo() }); localStorage.setItem('hn-ma', r.ma); localStorage.setItem('hn-tk', JSON.stringify({ email })); DN.dang = 0; dongBoLuc = 0; await dongBo(); luu(); dinhTuyen(); bao(DN.v === 'tao' ? 'Đã tạo tài khoản. Mọi từ bạn thêm sẽ tự lưu.' : dongBoLoi ? 'Đã đăng nhập, sổ sẽ tải về khi có mạng' : `Đã mở sổ, có ${cuaToi().length} từ và ${cuaCau().length} câu`); }
    catch (e) { DN.dang = 0; DN.loi = e.message; veLoiDN(); }
  },
  doimk: async () => { const a = $('#mkcu').value, b = $('#mkmoi').value; if (b.length < 8) return bao('Mật khẩu mới cần từ 8 ký tự'); try { const c = await N.khoaTK(tkNay().email, a), d = await N.khoaTK(tkNay().email, b); await N.taiKhoan({ v: 'doi', ...c, moi: d.p }); $('#mkcu').value = $('#mkmoi').value = ''; bao('Đã đổi mật khẩu'); } catch (e) { bao(esc(e.message)); } },
  tung: () => { const x = KT.ds[KT.i]; if (KT.ch[x.k] !== undefined) return A.ktsau(); if (!(KT.tl[x.k] || '').trim()) return $('.mot input').focus(); chamMot(x); luu(); ve(); $('.mot>.nut')?.focus(); },
  bai: () => { const o = $$('.k input'), i = o.indexOf(document.activeElement); o[i + 1] ? o[i + 1].focus() : document.activeElement.blur(); },
  luutu: () => { const x = tra1()[chonI], m = $('#ngh').value.trim(); if (!x || !m || coRoi(x)) return; them(x, m); luu(); q1 = ''; chonI = 0; nghiaSua = null; ve(); $('#o1').focus(); bao(`Đã lưu <b class="jp">${esc(x.w)}</b> vào ${BO[S.cd.bo]}`); },
  chude: () => { qcd = $('#ocd').value.trim(); if (!qcd) return $('#ocd').focus(); const ten = qcd; chay('chude', async () => { KQ.chude.viet = 1; ve(); const b = await taoBai(ten); if (qcd === ten) qcd = ''; return boBai(b); }); },
  quet: () => { if (!ql.trim()) return $('#ol').focus(); chay('link', () => N.tuLink(ql)); },
  khoa: () => { const k = $('#khoa').value.trim(); if (k) { localStorage.setItem('hn-gemini', k); ve(); bao('Đã lưu khoá trên máy này'); } },
};

/* ---------- Bôi đen chữ Nhật ở bất kỳ đâu: hiện cách đọc và nghĩa ---------- */
const CHU = '.hw,.vid,[data-a=motu]'; // chữ vừa bấm được vừa bôi đen được
let boiCu = '', henBoi = 0, dangKeo = false, BD = null; // BD: {s, x: từ | null, ru, r: vị trí vùng chọn, loi}
const chuanBoi = (s) => H.boNgoac(s.replace(/\s*\n\s*/g, '')).replace(/^[\s、。，,.・「」『』（）()！？!?:：]+|[\s、，,.・「『（(:：]+$/g, '').slice(0, 300);
function vungBoi() {
  const o = document.activeElement;
  if (o?.matches?.('textarea,input[type=search],input:not([type])')) { const s = o.value.slice(o.selectionStart, o.selectionEnd); if (s) return s === o.value && s.length > 60 ? null : { s, r: o.getBoundingClientRect() }; }
  const v = getSelection(); if (!v?.rangeCount || v.isCollapsed) return null; const g = v.getRangeAt(0), n = g.commonAncestorContainer, cha = n.nodeType === 1 ? n : n.parentElement;
  if (!cha || cha.closest('#tra,#in,.p')) return null; const d = document.createElement('div'); d.append(g.cloneContents()); d.querySelectorAll('rt,.p,small,svg').forEach((x) => x.remove());
  const hw = cha.closest('.hw'), k = hw?.textContent.includes(d.textContent.trim()) && hw.dataset.v; // bôi trong một từ đã tách thì lấy đúng từ đó
  return { s: d.textContent, r: g.getBoundingClientRect(), x: k ? KQ[M]?.tu?.find((y) => y.x.k === k)?.x : null };
}
const chuBoi = () => { const v = vungBoi(); return v && /[ぁ-んァ-ヶ一-龯]/.test(v.s) ? chuanBoi(v.s) : ''; };
const dongBoi = () => { BD = null; $('#tra').innerHTML = ''; };
// Chữ bôi đen là một từ (kể cả dạng chia, hay cụm danh từ) thì trả về từ, không thì là câu
function tuBoi(s) {
  if (VT.has(s) || N.AM.w.has(s)) return timTu(s, '', true);
  const t = TK.tokenize(s), m = H.nhatTu(t, coTu, timTu).m, duoi = (x) => ['助動詞', '助詞', '記号'].includes(x.pos) || ['非自立', '接尾'].includes(x.pos_detail_1);
  if (m.length === 1) { let p = 0; if (t.every((x) => { const ok = (p >= m[0].i && p < m[0].i + m[0].n) || duoi(x); p += x.surface_form.length; return ok; })) return m[0].x; }
  return s.length <= 14 && t.every((x) => ['名詞', '接頭詞'].includes(x.pos)) ? tuNgoai(s, hira(t.map((x) => (x.reading && x.reading !== '*' ? x.reading : x.surface_form)).join(''))) : null;
}
function veBoi() {
  const g = BD; if (!g) return; const x = g.x, cu = x && coRoi(x) ? S.toi[x.k] : null, k = '#' + H.khoa(g.s), m = x ? cu?.m || x.m : N.NGHIA.c[g.s] || S.cau[k]?.cv || '';
  const co = x ? cu : S.cau[k] && !xoaC(k), ru = g.ru && esc(g.ru).replace(/\[([^:\]]+):([^\]]+)\]/g, '<ruby>$1<rt>$2</rt></ruby>');
  const cuon0 = $('.tra')?.scrollTop || 0; $('#tra').innerHTML = `<div class="tra${x ? ' cvd' : ''}" role="dialog" aria-label="Cách đọc và nghĩa"><div class="tr1"><div>${g.cho ? `<div class="jp ts">${esc(g.s)}</div>` : x ? `${doc(x, 1)}<div class="t jp">${esc(x.w)}</div>` : `<div class="jp ts">${ru}</div>`}</div>${g.cho ? '' : nb('docboi', '', 'loa', 'Nghe', 0, 'loa')}<button type="button" class="nb dg" data-a="dongboi" aria-label="Đóng">×</button></div><p>${m ? esc(m) : g.loi ? `<span class="loi2">${esc(g.loi)}</span>` : `<span class="cho2">${g.cho ? 'Đang mở từ điển' : 'Đang dịch'}</span>`}</p>${x?.hv ? `<small>${esc(x.hv)}</small>` : ''}${g.cho ? '' : nut('luuboi', '', co ? 'Đã có trong sổ' : x ? 'Lưu từ' : 'Lưu câu', 'nut', co || !m ? 'disabled' : '')}${x && !g.cho ? veVD(g) : ''}</div>`;
  const h = $('.tra'), r = g.r; h.scrollTop = cuon0; if (innerWidth <= 1100) { h.classList.toggle('tren', !x && !g.cho && r.bottom > innerHeight * 0.55 && r.top > h.offsetHeight + 70); return; }
  // máy tính: đặt ở phía còn nhiều chỗ, neo cạnh từ để ô không nhảy khi câu ví dụ hiện thêm
  const duoi = innerHeight - r.bottom - 22, tren = r.top - 22, xuong = duoi >= Math.min(480, tren); h.style.left = Math.max(12, Math.min(r.left, innerWidth - h.offsetWidth - 12)) + 'px'; h.style.maxHeight = Math.min(620, xuong ? duoi : tren) + 'px'; h.style[xuong ? 'top' : 'bottom'] = (xuong ? r.bottom + 10 : innerHeight - r.top + 10) + 'px';
}
// Câu ví dụ: thêm cách đọc trên chữ Hán, tô đậm từ đang học
function cauVD(c, x) {
  if (!TK) return esc(c); const d = H.nhatTu(TK.tokenize(c), coTu, timTu), t = d.m.find((y) => y.x.k === x.k || y.x.w === x.w), g = H.goc(x.w), i = t ? t.i : c.indexOf(g), j = t ? t.i + t.n : i + g.length; let p = 0;
  // cách đọc của từ đang học lấy theo từ đó, vì máy tách từ có thể đọc 辛い (つらい) thành からい
  const q = x.w.match(/^([一-龯々]+)([ぁ-ん]*)$/), dau = q && x.r && x.r.endsWith(q[2]) && !x.w.endsWith('来る') ? `[${q[1]}:${x.r.slice(0, x.r.length - q[2].length)}]` : '';
  return d.manh.map((s) => { const a = p; p += moc(s).length; if (dau && a === i) s = s.replace(new RegExp(`^\\[${q[1]}:[^\\]]+\\]`), dau); const h = esc(s).replace(/\[([^:\]]+):([^\]]+)\]/g, '<ruby>$1<rt>$2</rt></ruby>'); return i >= 0 && a < j && p > i ? `<b>${h}</b>` : h; }).join('');
}
const veVD = (g) => `<h4>Câu hay dùng hằng ngày</h4>${g.vd ? `<ol class="vdu">${g.vd.map((c, i) => `<li><div><div class="jp">${cauVD(c.c, g.x)}</div><small>${esc(c.v)}</small></div>${nb('docvd', i, 'loa', 'Nghe câu ' + (i + 1), 0, 'loa')}</li>`).join('')}</ol>` : g.vdLoi ? `<p class="bq loi3"><span>${esc(g.vdLoi)}</span>${nut('layvd', '', 'Thử lại', 'dn')}</p>` : '<p class="cho2">Đang viết và soát câu ví dụ, chừng 10 giây</p>'}`;
async function layVD(g) {
  const x = g.x, m = x && ((coRoi(x) && S.toi[x.k].m) || x.m); if (!m || g.vd || g.vdDang) return; g.vdDang = 1; g.vdLoi = '';
  try { g.vd = await N.viDu(x.w, x.r || '', m); } catch (e) { g.vdLoi = e.message; } g.vdDang = 0; if (BD === g) veBoi();
}
// Viết sẵn câu ví dụ ở nền, từng từ một: 10 từ đầu của đoạn đang đọc, rồi từ trong sổ (mới thêm viết trước)
let sanHen = 0, sanDang = false, sanNghi = 0; const sanThu = new Set();
function henSan() { clearTimeout(sanHen); sanHen = setTimeout(vietSan, 1500); }
async function vietSan() {
  if (!TK && daVao() && cuaToi().length) Promise.all([N.taiTach(), N.taiAm()]).then(([t]) => { TK = t; if (BD) veBoi(); }, () => {}); // mở sẵn từ điển để câu có ngay cách đọc
  if (sanDang) return; sanDang = true; let hong = 0; const kh = (x) => [x.w, x.r || '', x.m];
  while (daVao() && !document.hidden && Date.now() > sanNghi && hong < 3) {
    const x = [...(KQ[M]?.tu || []).slice(0, 10).map((y) => (coRoi(y.x) ? { ...S.toi[y.x.k] } : y.x)), ...cuaToi().reverse().slice(0, 800)].find((y) => y?.w && y.m && !N.coVD(...kh(y)) && !sanThu.has(kh(y).join('|')));
    if (!x) break; sanThu.add(kh(x).join('|'));
    try { await N.viDu(...kh(x), 1); } catch (e) { if (/lượt AI/.test(e.message)) sanNghi = Date.now() + 1800000; hong++; }
  }
  sanDang = false;
}
document.addEventListener('hn-nghia', henSan);
function moTu(x, el) {
  if (!daVao()) return; const g = (BD = { s: x.w, x, r: el.getBoundingClientRect() }); veBoi(); if (!g.x.m) dichBoi(g); layVD(g);
  if (!TK || !N.AM.co) Promise.all([N.taiTach(), N.taiAm()]).then(([t]) => { TK = t; if (BD === g) veBoi(); }, () => { /* chưa có từ điển thì câu hiện không kèm cách đọc */ });
}
async function xemBoi() {
  const v = vungBoi(), s = v && /[ぁ-んァ-ヶ一-龯]/.test(v.s) ? chuanBoi(v.s) : ''; if (!s) { if (!v) boiCu = ''; return; }
  if (s === boiCu || !daVao()) return; boiCu = s; const g = (BD = { s, r: v.r, cho: 1 }); veBoi();
  try {
    TK = (await Promise.all([N.taiTach(), N.taiAm()]))[0]; if (BD !== g) return; g.cho = 0; g.x = v.x ? (coRoi(v.x) ? { ...S.toi[v.x.k], k: v.x.k } : v.x) : tuBoi(s); if (!g.x) { const n = H.nhatTu(TK.tokenize(s), coTu, timTu); g.ru = n.c; g.m = n.m; } veBoi();
    layVD(g); await dichBoi(g);
  } catch (e) { if (BD === g) { g.cho = 0; g.x ??= null; g.ru ??= s; g.loi = e?.message || 'Chưa mở được từ điển'; veBoi(); } }
}
const thieuBoi = (g) => (g.x ? thieu(g.x) && !(coRoi(g.x) && S.toi[g.x.k].m) : !N.NGHIA.c[g.s]);
const dichBoi = (g) => { const s = g.s; g.lan = (g.lan || 0) + 1; return N.dich(g.x ? (thieu(g.x) ? [{ w: g.x.w, d: g.x.moi }] : []) : g.m.filter((y) => y.x.moi && !y.x.r).map((y) => ({ w: y.x.w, c: s, d: 1 })), g.x ? [] : [s], (l) => { g.loi = l; }); };
// Có nghĩa mới (kể cả do phần khác của trang đang dịch dở): cập nhật ô, thiếu thì thử thêm 2 lần rồi báo
document.addEventListener('hn-nghia', () => setTimeout(() => { const g = BD; if (!g || g.cho) return; if (g.m) g.ru = H.ruCau(g); if (thieuBoi(g) && !g.loi) { if (g.lan < 3) dichBoi(g); else g.loi = 'Chưa dịch được, bạn thử bôi đen lại'; } veBoi(); layVD(g); }));
const henXem = () => { clearTimeout(henBoi); henBoi = setTimeout(() => { if (!dangKeo) xemBoi(); }, 350); };
['selectionchange', 'select'].forEach((n) => document.addEventListener(n, henXem));
document.addEventListener('pointerdown', (e) => { const trong = e.target.closest?.('#tra'); if (e.pointerType === 'mouse' && !trong) dangKeo = true; $$(CHU).forEach((x) => x.removeAttribute('tabindex')); /* chữ có tabindex thì trình duyệt không cho kéo bôi đen */ if (!trong) { boiCu = ''; if (BD) dongBoi(); } });
['pointerup', 'pointercancel'].forEach((n) => document.addEventListener(n, () => { $$(CHU).forEach((x) => { x.tabIndex = 0; }); if (dangKeo) { dangKeo = false; henXem(); } }));
document.addEventListener('mousedown', (e) => { if (e.target.closest?.('#tra')) e.preventDefault(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && BD) dongBoi(); });
addEventListener('hashchange', dongBoi);
Object.assign(A, {
  motu: (v, el) => { const [k, w, r, m] = JSON.parse(v); moTu(S.toi[k] ? { ...S.toi[k], k } : tuDan(w, r, m), el); }, layvd: () => { layVD(BD); veBoi(); }, docvd: (i, el) => doc1(el, BD.vd[i].c, ''),
  dongboi: dongBoi, docboi: (_, el) => (BD.x ? docTu(el, BD.x) : doc1(el, BD.s, '')),
  luuboi: () => { const g = BD, k = '#' + H.khoa(g.s); if (g.x) them(g.x); else { const x = (g.m.find((t) => /[一-龯]/.test(t.x.w)) || g.m[0])?.x; S.cau[k] = { c: g.ru, cv: N.NGHIA.c[g.s], w: x?.w || '', r: x?.r || '', a: x?.a ?? null, hv: x?.hv || '', m: x?.m || '', t: Date.now() }; if (xoaC(k)) batTat(S.xoa, 'c:' + k, false); } dongBoi(); getSelection()?.removeAllRanges(); luu(); ve(); bao(g.x ? `Đã lưu <b class="jp">${esc(g.x.w)}</b> vào ${BO[S.cd.bo]}` : 'Đã lưu câu'); },
});

document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || (b.matches(CHU) && chuBoi())) return; if (!['pplai', 'dangxuat', 'xoabai'].includes(b.dataset.a)) xacNhan = ''; A[b.dataset.a](b.dataset.v ?? '', b); });
// Dán nhiều dòng vào ô Từng từ thì chuyển sang Nhiều từ
document.addEventListener('paste', (e) => { const s = e.clipboardData?.getData('text') || ''; if (e.target.id === 'o1' && s.trim().includes('\n')) { e.preventDefault(); qn = s.trim(); loiDich = ''; location.hash = 'nhieu'; } });
document.addEventListener('submit', (e) => { e.preventDefault(); F[e.target.dataset.f]?.(); });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.mt,' + CHU)) { e.preventDefault(); e.target.click(); } if (e.key === 'Enter' && !e.isComposing && e.target.id === 'o1') { e.preventDefault(); F.luutu(); } });
document.addEventListener('input', (e) => {
  const t = e.target, v = t.value;
  if (t.id === 'o1') { q1 = v; chonI = 0; nghiaSua = null; loiDich = ''; veTra(); }
  else if (t.id === 'ngh') { nghiaSua = v; const x = tra1()[chonI]; $('.lg').disabled = !v.trim() || !!coRoi(x); }
  else if (t.id === 'on') { qn = v; loiDich = ''; veTra(); }
  else if (t.id === 'od') qd = v;
  else if (t.id === 'oc') qc = v;
  else if (t.dataset.cn) { KC.ds[t.dataset.cn].cv = v; const n = KC.ds.filter((d) => d.cv.trim()).length, b = $('[data-a=luucau]'); b.textContent = `Lưu ${n} câu`; b.disabled = !n; }
  else if (t.id === 'ocd') qcd = v;
  else if (t.id === 'oa') qa = v;
  else if (t.id === 'ol') { ql = v; const n = N.nguonCua(v); $('#nl').innerHTML = n ? `<span class="nh ng-${n.k}">${n.ten}</span>` : ''; }
  else if (t.id === 'tim') { qTim = v; if (M !== 'tim') { if (v) location.hash = 'tim'; } else { const h = document.createElement('div'); h.innerHTML = MAN.tim(); $('.chinh').innerHTML = $('.chinh', h).innerHTML; } }
  else if (t.matches('input.o')) { KT.tl[KT.ds[t.dataset.i].k] = v; const b = $('.s b'); if (b) b.textContent = `${KT.ds.filter((x) => KT.ch[x.k] !== undefined || (KT.tl[x.k] || '').trim()).length} trên ${KT.ds.length}`; }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.c === 'bai') { datBai(t.dataset.g, t.dataset.k, +t.value); boKT(); ve(); cuon(); }
  else if (t.id === 'tepanh' && t.files[0]) docAnhs(t.files);
  else if (t.id === 'tep' && t.files[0]) { const f = t.files[0]; chay('link', () => N.tuFile(f)); }
  else if (t.id === 'moluu' && t.files[0]) { try { const x = JSON.parse(await t.files[0].text()); if (x?.v !== 1 || !x.toi || !x.sao) throw 0; S = H.gopSo(S, x); S.cd = { ...CD0, ...S.cd }; luu(); ve(); bao('Đã gộp sổ từ file vào sổ trên máy này'); } catch { bao('File này không phải sổ học'); } }
});
function dinhTuyen() {
  const h = location.hash.slice(1); if (!daVao()) { N.dungDoc(); M = 'dangnhap'; return ve(); }
  const cu = M; M = Object.hasOwn(MAN, h) && h !== 'dangnhap' ? h : 'pp'; if (cu !== M) { N.dungDoc(); if (cu === 'kt') KT = null; if (M === 'tim') { ve(); const o = $('#tim'); o.focus(); return o.setSelectionRange(o.value.length, o.value.length); } } ve();
}
addEventListener('resize', () => M === 'pdf' && coIn());
addEventListener('visibilitychange', () => { if (document.hidden ? hen : maSo() && Date.now() - dongBoLuc > 60000) dongBo(); if (!document.hidden) henSan(); });
try {
  const [t, h] = await Promise.all(['tra', 'han'].map((f) => fetch(`du-lieu/${f}.json`).then((r) => { if (!r.ok) throw 0; return r.json(); })));
  HAN = h; const c = {}; t.forEach((x) => { c[x[0]] = (c[x[0]] || 0) + 1; }); DUP = new Set(Object.keys(c).filter((k) => c[k] > 1));
  // Từ điển này chỉ để tra nghĩa, cách đọc khi gõ từ
  const vao = (m, k, x) => (m.has(k) ? m.get(k).push(x) : m.set(k, [x])); t.forEach(([w, r, hv, m, a, cap]) => { const x = { k: khoaTu(w, r), w, r, hv, m, a, cap }; KH.set(x.k, x); vao(VT, x.w, x); vao(DOC, hira(x.r), x); });
  addEventListener('hashchange', dinhTuyen); dinhTuyen(); dongBo();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
} catch (e) { console.error(e); $('#web').innerHTML = '<p class="cho-web">Chưa tải được dữ liệu. Kiểm tra mạng rồi mở lại trang.</p>'; }
