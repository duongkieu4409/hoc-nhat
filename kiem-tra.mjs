import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import * as H from './hoc.js';
import { linkSach, rutBai, layJson, taiKhoan } from './may-chu/index.js';
const eq = assert.deepEqual, ok = assert.ok;

test('lịch tuần đúng như đã chốt: mới, mới, ôn, mới, mới, ôn, ôn cả 4 bài', () => {
  eq(H.lichTuan(H.PP0).map((x) => x.l + x.b), ['m1', 'm2', 'o1,2', 'm3', 'm4', 'o3,4', 'a1,2,3,4']);
  eq(H.ngayHoc(H.PP0, 7).b, [5]); eq(H.ngayHoc(H.PP0, 13).b, [5, 6, 7, 8]);
  eq(H.lichTuan({ ...H.PP0, lien: 1 }).map((x) => x.l).join(''), 'momomoa');
  eq(H.lichTuan({ ...H.PP0, lien: 3 }).map((x) => x.l).join(''), 'mmmomma');
});
test('việc trong ngày', () => {
  eq(H.viecNgay(H.PP0, 0).map((x) => x.id), ['g-1', 't-kt', 't-doc']);
  const v = H.viecNgay(H.PP0, 1); eq(v[0].b, [1]); eq(v[2], { id: 'g-2', buoi: 'g', v: 'doc', b: [2], n: 7 });
  eq(H.viecNgay(H.PP0, 2).filter((x) => x.buoi === 'g').map((x) => x.n), [3, 3]);
  eq(H.viecNgay(H.PP0, 7)[0].b, [1, 2, 3, 4]);
});
test('chấm đáp án', () => {
  const x = { w: '呆れる', r: 'あきれる', m: 'ngán ngẩm, chịu thua, ngao ngán' };
  for (const s of ['ngán ngẩm', 'Ngan ngam', 'chịu thua ', 'ngán ngẩm lắm']) ok(H.dung(s, x, 'nv'), s);
  for (const s of ['', ' ', 'ngắn ngầm', 'chịu', 'vui']) ok(!H.dung(s, x, 'nv'), s);
  for (const s of ['呆れる', 'あきれる', 'アキレル']) ok(H.dung(s, x, 'vn'), s);
  ok(!H.dung('あきる', x, 'vn')); ok(H.dung('khoan', { w: 'x', r: '', m: 'quyển (sách), khoan' }, 'nv'));
});
test('gộp sổ hai máy: lần bấm sau thắng, không mất từ', () => {
  const a = { v: 1, cd: { t: 5, cap: 'N2' }, sao: { x: 10, y: -30 }, xoa: { q: 5 }, kq: { x: [1, 9] }, toi: { a: { t: 1 } }, pp: { N2: { t: 3, d: 1 } }, diem: [{ t: 1, ten: 'a' }] };
  const b = { v: 1, cd: { t: 9, cap: 'N1' }, sao: { x: -20, y: 25, z: 1 }, xoa: {}, kq: { x: [0, 12] }, toi: { b: { t: 2 } }, pp: { N2: { t: 8, d: 2 }, N1: { t: 1 } }, diem: [{ t: 1, ten: 'a' }, { t: 2, ten: 'b' }] };
  const r = H.gopSo(a, b); eq(r, H.gopSo(b, a));
  ok(!H.dangBat(r.sao, 'x')); ok(!H.dangBat(r.sao, 'y')); ok(H.dangBat(r.sao, 'z')); ok(H.dangBat(r.xoa, 'q'));
  eq([r.cd.cap, r.kq.x[0], Object.keys(r.toi).length, r.pp.N2.d, r.diem.length], ['N1', 0, 2, 2, 2]); eq(H.gopSo(r, r), r);
});
test('gắn furigana', () => { eq(H.gan('見合わせ', 'みあわせ'), '[見合:みあ]わせ'); eq(H.gan('お風呂', 'おふろ'), 'お[風呂:ふろ]'); eq(H.gan('する', 'する'), 'する'); eq(H.moc('[雨:あめ]で'), '雨で'); });
test('mã file tiếng', () => { eq(H.khoa('意義|いぎ'), '2bff229kh4g'); eq(H.khoa('文化'), '10022u2v46l'); });

const T = JSON.parse(fs.readFileSync('du-lieu/tra.json')), TD = new Map(T.map((x) => [x[0], x])), AM = new Map(fs.readFileSync('du-lieu/trong-am.txt', 'utf8').split('\n').map((l) => l.split('\t')).map((x) => [x[0], x[1]]));
// bản kuromoji cho trình duyệt đọc từ điển bằng XHR, ở đây đọc từ ổ đĩa
globalThis.XMLHttpRequest = class { open(_, u) { this.u = u; } send() { const b = fs.readFileSync(this.u); this.status = 200; this.response = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); setTimeout(() => this.onload()); } };
const kuromoji = createRequire(import.meta.url)('./tach/kuromoji.js');
const tk = await new Promise((a, b) => kuromoji.builder({ dicPath: 'tach/dict' }).build((e, t) => (e ? b(e) : a(t))));
const nhat = (s) => H.gopTu(H.tachCau(s).map((c) => H.nhatTu(tk.tokenize(c), (w, td) => TD.has(w) || (!td && AM.has(w)), (w, r) => ({ k: w, w, r })))).map((y) => y.x.w);
test('tách từ: đủ từ, đưa về nguyên dạng, bỏ trợ từ và số', () => {
  const a = nhat('昨日の夜、関東地方で強い地震がありました。この影響で、電車が一時運転を見合わせました。駅では多くの人が運転の再開を待っていました。気象庁は、今後も余震に注意するよう呼びかけています。');
  console.log(a.join(' '));
  for (const w of ['昨日', '夜', '強い', '地震', '影響', '電車', '運転', '見合わせる', '駅', '人', '再開', '待つ', '余震', '注意', '呼びかける']) ok(a.includes(w), w);
  for (const w of ['の', 'が', 'ある', 'する', 'この', 'いる']) ok(!a.includes(w), w);
  eq(new Set(a).size, a.length);
  const b = nhat('来月から電気料金が値上がりします。私は推し活で忙しいですが、至急チケットを予約しました。二時間かかりました。'); console.log(b.join(' '));
  for (const w of ['来月', '電気', '料金', '値上がり', '忙しい', '至急', 'チケット', '予約']) ok(b.includes(w), w);
});
test('tách từ: từ mới và từ ghép giữ nguyên cả từ', () => {
  const co = { '婚活してる女の子が': '婚活 女の子', '就活で忙しい大学生が推し活もする': '就活 忙しい 大学生 推し活', '終活や妊活、朝活、腸活': '終活 妊活 朝活 腸活', 'コスパのいい居酒屋で飲み会をした': 'コスパ 居酒屋 飲み会', '既読スルーされた': '既読 スルー', '闇バイトの感染者数と利用客': '闇バイト 感染者数 利用客', '三人の人が会社側に水を出した': '人 会社 水 出す', '首都高速で飲酒運転': '首都 高速 飲酒 運転' };
  for (const c in co) eq(nhat(c).join(' '), co[c]);
  const d = H.nhatTu(tk.tokenize('既読スルーされた'), () => false, (w, r) => ({ w, r: 'きどく', moi: w === '既読' })); eq(d.c, '既読スルーされた'); eq(H.ruCau({ ru: d.c, m: d.m }), '[既読:きどく]スルーされた');
});
test('dữ liệu từ', () => { ok(T.length > 4400); ok(T.every((x) => x[0] && x[1] && x[3] && x.length === 6)); eq(new Set(T.map((x) => x[0] + '|' + x[1])).size, T.length); });
test('máy chủ: chặn link nội bộ, đọc bài, đọc JSON', () => {
  for (const u of ['http://127.0.0.1/', 'http://localhost/', 'file:///etc/passwd', 'http://[::1]/', 'http://a.local/', 'https://x.com:8080/', 'abc']) assert.throws(() => linkSach(u), u);
  ok(linkSach('https://www.fnn.jp/articles/-/1'));
  const b = rutBai('<title>題 | FNN</title><p>外の文章です、関係ありません。</p><div class="article-body"><p>大阪で新しい水族館がオープンしました。</p><script>x</script><p>朝から多くの人が並びました&amp;。</p></div></article><p>別の記事の文章です、これは要りません。</p>');
  eq(b, { ten: '題', anh: '', chu: '大阪で新しい水族館がオープンしました。\n朝から多くの人が並びました&。' });
  eq(layJson('```json\n{"a":1}\n```'), { a: 1 });
});
test('tài khoản: tạo, sai mật khẩu, đổi mật khẩu, khoá khi thử quá nhiều', async () => {
  const kho = new Map(), env = { SO: { get: async (k) => kho.get(k) ?? null, put: async (k, v) => void kho.set(k, v) } }, e = 'a'.repeat(64), p = 'b'.repeat(64), q = 'c'.repeat(64);
  const { ma } = await taiKhoan(env, { v: 'tao', e, p }); ok(/^[a-z2-9]{20}$/.test(ma)); ok(!kho.get('tk:' + e).includes(p));
  eq((await taiKhoan(env, { v: 'vao', e, p })).ma, ma);
  await assert.rejects(taiKhoan(env, { v: 'tao', e, p: q }), /đã có tài khoản/); await assert.rejects(taiKhoan(env, { v: 'vao', e, p: q }), /chưa đúng/); await assert.rejects(taiKhoan(env, { v: 'vao', e: 'x', p }), /dạng/);
  eq((await taiKhoan(env, { v: 'doi', e, p, moi: q })).ma, ma); await assert.rejects(taiKhoan(env, { v: 'vao', e, p }), /chưa đúng/); eq((await taiKhoan(env, { v: 'vao', e, p: q })).ma, ma);
  for (let i = 0; i < 9; i++) await taiKhoan(env, { v: 'vao', e, p }).catch(() => {});
  await assert.rejects(taiKhoan(env, { v: 'vao', e, p: q }), /quá nhiều lần/);
});
test('dán danh sách từ: đủ kiểu viết', () => {
  const m = (s) => H.docDan(s).map((x) => (x.w ? `${x.w}/${x.r}/${x.m}` : `C:${x.c}/${x.cv}`));
  const a = ['小雨/こさめ/Mưa nhỏ'];
  for (const s of ['小雨（こさめ）: Mưa nhỏ', '小雨（こさめ）：Mưa nhỏ', '小雨(こさめ) - Mưa nhỏ', '1. 小雨【こさめ】 Mưa nhỏ.', '• **小雨** （こさめ）→ Mưa nhỏ', '小雨 こさめ Mưa nhỏ', '小雨 - こさめ - Mưa nhỏ', '小雨\tこさめ\tMưa nhỏ', '| 小雨 | こさめ | Mưa nhỏ |', '小雨 | Mưa nhỏ | こさめ', '小雨 [TIỂU VŨ] こさめ: Mưa nhỏ', '小雨（こさめ - kosame）: Mưa nhỏ', '小雨 (こさめ) kosame: Mưa nhỏ', '小雨\nこさめ\nMưa nhỏ', 'Mưa nhỏ: 小雨（こさめ）', '🌧️ 小雨（こさめ）: Mưa nhỏ', '① 小雨（こさめ）＝ Mưa nhỏ'.replace('＝', '=')]) eq(m(s), a, s);
  eq(m('小雨: Mưa nhỏ\n大雨 mưa lớn'), ['小雨//Mưa nhỏ', '大雨//mưa lớn']);
  eq(m('Các loại mưa\n小雨（こさめ）: Mưa nhỏ, lất phất\n豪雨（ごうう）: Mưa dữ dội\n\n土砂降り（どしゃぶり）: Mưa như trút'), ['小雨/こさめ/Mưa nhỏ, lất phất', '豪雨/ごうう/Mưa dữ dội', '土砂降り/どしゃぶり/Mưa như trút']);
  eq(m('小雨（こさめ）: Mưa nhỏ, 大雨（おおあめ）: Mưa lớn'), ['小雨/こさめ/Mưa nhỏ', '大雨/おおあめ/Mưa lớn']);
  eq(m('小雨（こさめ）: Mưa nhỏ. Ví dụ: 小雨が降っています。'), ['小雨/こさめ/Mưa nhỏ', 'C:小雨が降っています。/']);
  eq(m('雨が降っています。(Trời đang mưa)'), ['C:雨が降っています。/Trời đang mưa']); eq(m('雨（あめ）が降っています。\nTrời đang mưa.'), ['C:雨が降っています。/Trời đang mưa']);
  eq(m('Ví dụ: 雨が降っています。'), ['C:雨が降っています。/']); eq(m('雨が降る（あめがふる）: trời mưa'), ['雨が降る/あめがふる/trời mưa']);
  eq(m('今日はSNSで話題のPayPayを使いました。明日も使います。'), ['C:今日はSNSで話題のPayPayを使いました。/', 'C:明日も使います。/']);
  eq(m('向井圭斗さん（27）は射楯兵主（いたてつわものぬし）神社へ行った。'), ['C:向井圭斗さん（27）は射楯兵主神社へ行った。/']);
});
test('câu ví dụ: chỉ nhận câu có đúng từ, đủ bản dịch', async () => {
  const { locViDu, chon5 } = await import('./may-chu/index.js');
  eq(locViDu({ cau: [{ c: "「在留資格、更新できた？', ", v: '“Gia hạn được chưa?” (hỏi bạn)' }, { c: '「在留資格」って何？', v: 'Là gì?' }] }, '在留資格'), [{ c: '在留資格、更新できた？', v: 'Gia hạn được chưa?' }, { c: '在留資格って何？', v: 'Là gì?' }]);
  eq(chon5(['a', 'b', 'c', 'd', 'eです', 'fです', 'gです'].map((c) => ({ c }))).map((x) => x.c), ['a', 'b', 'c', 'eです', 'fです']); eq(chon5(['a', 'bです', 'cです', 'dです', 'eです', 'fです'].map((c) => ({ c }))).length, 5); eq(['食べる', '行く', '婚活', '勉強する', 'です'].map(H.goc), ['食べ', '行', '婚活', '勉強', 'で']);
  eq(locViDu({ cau: [{ c: '昨日（きのう）は落ち込んでた。', v: 'Hôm qua tôi buồn.' }, { c: '元気だよ。', v: 'Khoẻ mà.' }, { c: 'もう落ち込まないで！', v: '' }, { c: '昨日は落ち込んでた。', v: 'trùng' }] }, '落ち込む'), [{ c: '昨日は落ち込んでた。', v: 'Hôm qua tôi buồn.' }]);
});
test('viết sẵn câu ví dụ: từ mới trước, bỏ từ đã xoá, từ hỏng không lặp, hết lượt thì dừng', async () => {
  const { vietSan } = await import('./may-chu/index.js'), ma = 'a'.repeat(20), luc = Date.UTC(2026, 11, 28);
  const kho = new Map([['hen', JSON.stringify({ [ma]: luc - 200000 })], ['so:' + ma, JSON.stringify({ toi: { 雨: { w: '雨', r: 'あめ', m: 'mưa', t: 1 }, 風: { w: '風', r: 'かぜ', m: 'gió', t: 3 }, 雪: { w: '雪', r: 'ゆき', m: 'tuyết', t: 2 }, 空: { w: '空', m: '', t: 4 } }, xoa: { 't:雪': 5 } })]]);
  const env = { SO: { get: async (k, j) => { const v = kho.get(k) ?? null; return j && v ? JSON.parse(v) : v; }, put: async (k, v) => void kho.set(k, v) } }, viet = [], cho = () => JSON.parse(kho.get('hen'))[ma];
  eq(await vietSan(env, async (_, b) => { viet.push(b.w); throw Object.assign(new Error(), { st: 429 }); }, luc), 1); eq(viet, ['風']); ok(cho() > 0);
  viet.length = 0; eq(await vietSan(env, async (_, b) => { viet.push(b.w); return { tam: 1 }; }, luc), 2); eq(viet, ['風', '雨']); eq(cho(), 0);
  kho.set('hen', JSON.stringify({ [ma]: 1 })); eq(await vietSan(env, async () => ok(false), luc), 0); eq(cho(), 0);
  kho.set('dem:ai:2026-12-28', '200'); kho.set('hen', JSON.stringify({ [ma]: 1 })); eq(await vietSan(env, async () => ok(false), luc), 0); eq(cho(), 1);
});
test('chủ đề có sẵn: mọi chữ Hán có cách đọc, mọi từ có cách đọc và nghĩa', async () => {
  const d = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('./du-lieu/chu-de.json', import.meta.url)));
  for (const x of d.ds) { ok(x.cau.length >= 14); for (const [c, v] of x.cau) { ok(v); ok(!/[一-龯々]/.test(c.replace(/\[[^\]]+\]/g, '')), c); } for (const [w, r, m] of [...x.tu, ...x.cum]) ok(w && m && /^[ぁ-んァ-ヶー]+$/.test(r), w + r); for (const y of x.cum) ok(x.cau[y[3]]); for (const w in x.vv) ok(x.vv[w] && [...x.tu, ...x.cum].some((t) => t[0] === w), w); }
});
test('bài theo chủ đề: lọc câu AI viết, sửa cách đọc, gộp sổ', async () => {
  const C = await import('./chu-de.js'), cau = Array.from({ length: 13 }, (_, i) => ({ c: `家系図（かけいず）は${'あいうえおかきくけこさしす'[i]}大切です。`, v: 'Gia phả quan trọng.' }));
  const b = C.locBai({ mt: 'Gia phả', cau: [...cau, { c: 'これは違う', v: 'thiếu dấu chấm' }, { c: '訳なしです。', v: '' }], tu: [{ w: '大切', r: 'たいせつ', m: 'quan trọng' }, { w: '無い語', r: 'ないご', m: 'không có trong bài' }, { w: '図', r: 'zu', m: 'hình' }] });
  eq(b.cau.length, 13); ok(!b.cau[0].c.includes('（')); eq(C.locBai({ cau, tu: [], vv: [{ w: '慣習', noi: '習慣' }, { w: 'x', noi: '' }] }).vv, { 慣習: '習慣' }); eq(C.cumBai(b.tu, b.cau.map((x) => x.c)), [['大切', 'たいせつ', 'quan trọng', 0]]);
  assert.throws(() => C.locBai({ cau: cau.slice(0, 5) })); eq(C.suaBai(b, { sua: [{ i: 1, c: '直しました。', v: 'Đã sửa.' }, { i: 2, c: 'x', v: '' }, { i: 99, c: '外です。', v: 'ngoài' }] }).cau.slice(0, 2).map((x) => x.c), ['直しました。', '家系図はい大切です。']);
  eq(C.danhDau('家系図は[大切:たいせつ]'), '[家系図:?]は[大切:たいせつ]'); eq(C.boDau('[家:?]は[大:だい]'), '家は[大:だい]');
  eq(C.suaRu('[宝:たから][玉:たま]と[日本:にっぽん]', '宝玉', 'ほうぎょく'), '[宝玉:ほうぎょく]と[日本:にっぽん]'); eq(C.suaRu('[宝:たから]', '玉', 'x'), '[宝:たから]'); eq(C.suaRu('[宝石:ほうせき]', '宝', 'たから'), '[宝石:ほうせき]');
  eq(H.gopSo({ v: 1, bai: { a: { t: 1, cau: [] } } }, { v: 1, bai: { a: { t: 2 }, b: { t: 1 } } }).bai, { a: { t: 2 }, b: { t: 1 } });
});
test('đọc ảnh: ghép lượt tiếng Nhật với lượt tiếng Việt', async () => {
  const { ghepDong } = await import('./docanh.js'), m = JSON.parse(fs.readFileSync(new URL('./kiem-tra/anh-mau.json', import.meta.url))), d = H.docDan(ghepDong(m.jp, m.vi));
  eq(d.filter((x) => x.w).map((x) => x.w + '/' + x.r), ['正月/しょうがつ', 'おまけ/', 'みたいなもの/', '本番/ほんばん', '旧正月/きゅうしょうがつ', 'みたいなもの/']); eq(d.find((x) => x.w === '旧正月').m, 'Tết âm lịch');
  eq(d.filter((x) => x.c).map((x) => x.cv), ['Tết dương lịch chỉ như phụ thôi, Tết chính thức là Tết âm lịch', 'Công việc gần như là sở thích', 'Luyện tập giống như bước chuẩn bị']); eq(ghepDong([], m.vi), '');
});
