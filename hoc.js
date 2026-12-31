// Phần tính toán, không đụng tới màn hình. Kiểm tra bằng: node --test kiem-tra.mjs
export const moc = (s) => String(s || '').replace(/\[([^:\]]+):[^\]]+\]/g, '$1');
export const hira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
export const nhip = (r) => r.match(/.[ゃゅょぁぃぅぇぉャュョァィゥェォ]?/g) || [];
export const chia = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
export const ngayStr = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Mã file tiếng của một đoạn chữ (cyrb53), giống scripts/khoa.py
export function khoa(str) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/* ---------- Chấm đáp án ---------- */
const gon = (s) => s.normalize('NFC').toLowerCase().replace(/[.!?…"“”'~～]/g, ' ').replace(/\s+/g, ' ').trim();
const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export function dung(tl, x, hoi) {
  if (!tl.trim()) return false;
  if (hoi === 'vn') { const q = tl.normalize('NFKC').replace(/[\s～~]/g, ''), b = (s) => s.replace(/～/g, ''); return q === b(x.w) || hira(q) === hira(b(x.r || x.w)); }
  let q = gon(tl); const khong = boDau(q) === q, f = (s) => { s = gon(s); return khong ? boDau(s) : s; };
  const y = x.m.replace(/\([^)]*\)/g, ' ').split(/[,;/]| hoặc /).map(f).filter(Boolean);
  return [...y, f(x.m)].some((p) => {
    if (p === q) return true;
    const a = p.split(' '), b = q.split(' '), co = (l, n) => (' ' + l + ' ').includes(' ' + n + ' ');
    return (co(p, q) && b.length / a.length >= 0.6) || (a.length > 1 && co(q, p) && b.length <= a.length + 3);
  });
}

/* ---------- Học theo phương pháp ---------- */
export const PP0 = { moi: 50, lan: 7, lien: 2, on: 3, toi: 1, sang: 1, tuan: 1 };
// Một tuần: [{l: 'm' bài mới | 'o' ôn | 'a' ôn cả tuần, b: [số thứ tự bài trong tuần, từ 1]}]
export function lichTuan(c) {
  const r = []; let n = 0, cho = [];
  for (let i = 0; i < 7; i++) {
    if (i === 6 && c.tuan) r.push({ l: 'a', b: Array.from({ length: n }, (_, k) => k + 1) });
    else if (cho.length === c.lien) { r.push({ l: 'o', b: cho }); cho = []; }
    else { r.push({ l: 'm', b: [++n] }); cho.push(n); }
  }
  return r;
}
export function ngayHoc(c, d) {
  const L = lichTuan(c), moi = L.filter((x) => x.l === 'm').length, t = Math.floor(d / 7);
  return { tuan: t, thu: d % 7, l: L[d % 7].l, b: L[d % 7].b.map((x) => x + t * moi) };
}
// Việc của ngày thứ d (từ 0): [{id, buoi: 's' sáng | 'g' trong ngày | 't' tối, v: 'kt' | 'doc', b: [bài], n: số lần}]
export function viecNgay(c, d) {
  const h = ngayHoc(c, d), v = [];
  if (d > 0 && c.sang) { const b = ngayHoc(c, d - 1).b; v.push({ id: 's-kt', buoi: 's', v: 'kt', b, n: 1 }, { id: 's-doc', buoi: 's', v: 'doc', b, n: 1 }); }
  h.b.forEach((b) => v.push({ id: 'g-' + b, buoi: 'g', v: 'doc', b: [b], n: h.l === 'm' ? c.lan : c.on }));
  if (c.toi) v.push({ id: 't-kt', buoi: 't', v: 'kt', b: h.b, n: 1 }, { id: 't-doc', buoi: 't', v: 'doc', b: h.b, n: 1 });
  return v;
}

/* ---------- Gộp sổ của hai máy ---------- */
// sao, xoa: số dương là đang bật, số âm là đã tắt, độ lớn là thời điểm. Lần bấm sau cùng thắng.
export const batTat = (o, k, on, t = Date.now()) => { o[k] = on ? t : -t; };
export const dangBat = (o, k) => (o[k] || 0) > 0;
export function gopSo(a, b) {
  if (!a || !b) return a || b;
  const so = (x, y, f) => { const r = { ...x }; for (const k in y || {}) if (!(k in r) || f(y[k]) > f(r[k])) r[k] = y[k]; return r; };
  const moi = (x, y) => ((y?.t || 0) > (x?.t || 0) ? y : x);
  const pp = { ...a.pp }; for (const k in b.pp || {}) pp[k] = moi(pp[k], b.pp[k]);
  const d = new Map(); [...(a.diem || []), ...(b.diem || [])].forEach((x) => d.set(x.t + x.ten, x));
  return { v: 1, cd: moi(a.cd, b.cd), sao: so(a.sao, b.sao, Math.abs), xoa: so(a.xoa, b.xoa, Math.abs), kq: so(a.kq, b.kq, (x) => x[1]), toi: so(a.toi, b.toi, (x) => x.t), cau: so(a.cau, b.cau, (x) => x.t), bai: so(a.bai, b.bai, (x) => x.t), pp, diem: [...d.values()].sort((x, y) => x.t - y.t).slice(-60) };
}

// Phần không đổi của từ khi chia: 食べる → 食べ, 行く → 行
export const goc = (w) => w.replace(/(する|[ぁ-ん])$/, '') || w;
/* ---------- Hiểu chữ người học dán vào ---------- */
const JP = 'ぁ-んァ-ヶー一-龯々〜～', CO_JP = new RegExp(`[${JP}]`), KANA = /^[ぁ-んァ-ヶー・\s]+$/, CO_LA = /\p{Script=Latin}/u;
const CUOI_CAU = /(です|ます|ました|ません|でした|ましょう|ください|だった|[ねよか])$|[。！？!?]/;
// Bỏ cách đọc trong ngoặc sau chữ Hán: 小雨（こさめ）が → 小雨が
export const boNgoac = (s) => s.replace(/([一-龯々][ぁ-ん]{0,4})\s*[（(【\[［][ぁ-んァ-ヶー・\s]+[）)】\]］]/g, '$1');
const donNghia = (s) => s.replace(/^[\s:=\-–—→⇒|,;.・*]+|[\s:=\-–—→|,;.*]+$/g, '').replace(/\s+/g, ' ').trim();
const laHoa = (s) => s === s.toUpperCase();
// Một mục từ: 小雨（こさめ）: Mưa nhỏ | 小雨 こさめ mưa nhỏ | 小雨 - mưa nhỏ | mưa nhỏ: 小雨 | bảng có | hoặc tab. Trả {w, r, m, con: phần còn lại}
function mucTu(l) {
  const o = l.split(/\s*[|\t]\s*/).map((x) => x.trim()).filter(Boolean);
  if (o.length > 1) {
    const w = o.find((x) => CO_JP.test(x)); if (!w) return null;
    const r = o.find((x) => x !== w && KANA.test(x)), m = o.find((x) => x !== w && CO_LA.test(x) && !CO_JP.test(x) && !laHoa(x));
    return mucTu(`${w}${r ? `（${r}）` : ''}${m ? ': ' + m : ''}`);
  }
  let g = l.match(new RegExp(`^([^${JP}（(【\\[]*?\\p{Script=Latin}[^${JP}（(【\\[]*?)\\s*[:=→\\-–—]\\s*([${JP}].*)$`, 'u'));
  if (g) return /^(ví dụ|vd|ex|câu|từ|nghĩa|mẫu|ngữ pháp|chủ đề|bài|n[1-5])/i.test(g[1].trim()) ? { con: g[2] } : (() => { const x = mucTu(g[2]) || (new RegExp(`^[${JP}]{1,14}$`).test(g[2].trim()) && !CUOI_CAU.test(g[2].trim()) ? { w: g[2].trim(), r: '', m: '' } : null); return x?.w && !x.m ? { ...x, m: donNghia(g[1]) } : null; })();
  g = l.match(new RegExp(`^([${JP}・]+)(?:[／/、]\\s*[${JP}]+)*\\s*`)); if (!g) return null;
  const w = g[1].replace(/^[・〜～ー]+|・+$/g, ''); let k = l.slice(g[0].length), r = '', ng = '', b;
  while ((b = k.match(/^[（(【\[［「〔]([^）)】\]］」〕]*)[）)】\]］」〕]\s*/))) { const t = b[1].split(/[,、;/／\-–:]/).map((x) => x.trim()).find((x) => x && KANA.test(x)); if (t && !r) r = t; else if (CO_LA.test(b[1]) && !CO_JP.test(b[1]) && !laHoa(b[1])) ng ||= b[1]; else if (CO_JP.test(b[1]) && !t) return null; k = k.slice(b[0].length); }
  if (!r && /[一-龯々]/.test(w) && (b = k.match(/^[\s:=\-–—→]*([ぁ-んァ-ヶー]+)(?=$|[\s:=\-–—→(（])/))) { r = b[1]; k = k.slice(b[0].length); }
  k = k.replace(/^[\s:=\-–—→]+/, '').replace(/^[a-zāīūēōâîûêô'-]+\s*[:=→–—]\s*(?=\p{L})/u, ''); while ((b = k.match(/^[（(\[]([^）)\]]*)[）)\]]\s*(?=.)/)) && laHoa(b[1])) k = k.slice(b[0].length);
  const j = k.search(CO_JP), m = donNghia(j < 0 ? k : k.slice(0, j).replace(/(ví dụ|vd|ex)\s*[:.]?\s*$/i, '')), con = j < 0 ? '' : k.slice(j);
  if (w.length > 14 || CUOI_CAU.test(w) || (con && !m) || (m && (!CO_LA.test(m) || laHoa(m))) || !(m || r || ng)) return null;
  const pr = r.replace(/[\s・]/g, ''); return { w, r: pr && pr.length <= w.length * 5 + 2 ? pr : '', m: m || donNghia(ng), con };
}
// Chữ dán vào → [{w, r, m}] là mục từ có sẵn, {c, cv} là câu (cv: bản dịch dán kèm, nếu có)
export function docDan(s) {
  const kq = [], dong = String(s).split(/\n+/).filter((x) => x.trim()), them = (l0, sau = '') => {
    let l = l0.replace(/\*\*|__|`/g, '').replace(/\u3000/g, ' ').replace(/：/g, ':').trim().replace(/^\|\s*|\s*\|$/g, '');
    l = l.replace(/^(?:[-+*•・●○■□▪◆◇★☆▶►→✓✔✅☑※#>]\uFE0F?|\p{Extended_Pictographic}\uFE0F?|\(?\d{1,3}\s*[.)、．:]|[①-⑳]|\s)+/u, '').trim(); if (!l) return;
    const cuoi = kq.at(-1);
    if (!CO_JP.test(l)) { if (cuoi && !cuoi.nghi && CO_LA.test(l) && !laHoa(l)) { const m = donNghia(l.replace(/^(nghĩa|dịch)\s*:/i, '')); if (cuoi.w && !cuoi.m) cuoi.m = m; else if (cuoi.c && !cuoi.cv) { if (cuoi.c.length <= 14 && !CUOI_CAU.test(cuoi.c) && new RegExp(`^[${JP}]+$`).test(cuoi.c)) kq[kq.length - 1] = { w: cuoi.c, r: '', m }; else cuoi.cv = m; } cuoi.nghi = 1; } return; }
    if (cuoi && !cuoi.nghi && CO_LA.test(sau) && !CO_JP.test(sau) && KANA.test(l) && !/[。！？]/.test(l) && ((cuoi.w && !cuoi.r && /[一-龯々]/.test(cuoi.w)) || (cuoi.c && /^[一-龯々][一-龯々ぁ-ん]{0,11}$/.test(cuoi.c)))) { const r = l.replace(/[\s・]/g, ''); if (cuoi.w) cuoi.r = r; else kq[kq.length - 1] = { w: cuoi.c, r, m: '' }; return; }
    const x = mucTu(l); if (x) { if (x.w) kq.push({ w: x.w, r: x.r, m: x.m }); if (x.con) them(x.con); return; }
    l = boNgoac(l);
    // câu kèm bản dịch trên cùng một dòng
    const g = l.match(new RegExp(`^(.*[${JP}][。！？!?」』）)]*)\\s*[:=→\\-–—|(（]*\\s*((?=[^${JP}]*(?:[\\s]|[^\\x00-\\x7F]))\\p{Script=Latin}[^${JP}]*)$`, 'u'));
    const ds = tachCau(g ? g[1] : l).map((c) => ({ c, cv: '' })); if (g && ds.length) { ds.at(-1).cv = donNghia(g[2].replace(/[)）]\s*$/, '')); if (ds.length > 1) { ds.splice(0, ds.length, { c: g[1].trim(), cv: ds.at(-1).cv }); } }
    kq.push(...ds);
  };
  dong.forEach((d, i) => d.split(new RegExp(`(?<=\\p{Script=Latin}[.,;)]?)[\\s,;]*(?=[${JP}]+\\s*[（(【][ぁ-んァ-ヶー]+[）)】]\\s*[:：=\\-–])`, 'u')).forEach((x) => them(x, dong[i + 1])));
  return kq.map(({ nghi, ...x }) => x);
}

/* ---------- Tách từ trong đoạn văn ---------- */
export const tachCau = (s) => (boNgoac(String(s)).match(/[^。！？!?\n]+[。！？!?]*[」』）)]*/g) || []).map((x) => x.trim()).filter((x) => /[ぁ-んァ-ヶ一-龯]/.test(x));
const BO = new Set('する ある いる なる できる こと もの ため よう そう とき ところ ほう わけ はず つもり まま 事 物 為 様 時 方 所 居る 有る 成る 為る ない 無い くる 来る いう 言う いく 行く れる られる せる しれる よる ちゃう じゃう みる くださる いただく いかが'.split(' '));
const HAN = /[一-龯々]/, CHI_HAN = /^[一-龯々]+$/, KATA = /^[ァ-ヶー]+$/;
// Đuôi chỉ nơi chốn, thời điểm, cách gọi: không ghép vào từ (会社側 → 会社)
const DUOI_BO = new Set([...'側内中時後前間上下毎別等氏君様達達外頃家分目付宛発着系']);
// Chữ Hán trong một mảnh kèm cách đọc: 見合わせ + みあわせ → [見合:みあ]わせ
export function gan(s, r) {
  if (!HAN.test(s) || !r || r === s) return s;
  let a = 0, b = 0; const h = hira(s);
  while (a < s.length && !HAN.test(s[a]) && h[a] === r[a]) a++;
  while (b < s.length - a && !HAN.test(s[s.length - 1 - b]) && h[s.length - 1 - b] === r[r.length - 1 - b]) b++;
  const g = r.slice(a, r.length - b);
  return g ? `${s.slice(0, a)}[${s.slice(a, s.length - b)}:${g}]${s.slice(s.length - b)}` : s;
}
// toks: kết quả kuromoji của một câu. co(w): từ điển có từ này. tim(w, cách đọc thấy trong câu, nguyên dạng?) trả mục từ.
export function nhatTu(toks, co, tim) {
  const m = [], manh = []; let i = 0;
  const doc = (t) => hira(t.reading && t.reading !== '*' ? t.reading : t.surface_form), goc = (t) => (t.basic_form && t.basic_form !== '*' ? t.basic_form : t.surface_form);
  const vt = []; let p = 0; toks.forEach((t) => { vt.push(p); p += t.surface_form.length; manh.push(gan(t.surface_form, doc(t))); });
  const danh = (t) => (t.pos === '名詞' && !['数', '代名詞'].includes(t.pos_detail_1)) || t.pos === '接頭詞';
  const la = (t, l) => t && t.pos === '名詞' && l.includes(t.pos_detail_1), sf = (t) => t?.surface_form || '';
  const don = (t) => (la(t, ['一般', 'サ変接続', '形容動詞語幹', '接尾']) || (la(t, ['副詞可能']) && '朝昼夕夜春夏秋冬'.includes(sf(t)))) && sf(t).length === 1 && CHI_HAN.test(sf(t)), rieng = (t) => la(t, ['固有名詞']) && CHI_HAN.test(sf(t));
  // Từ mới không có trong từ điển hay bị cắt vụn: ghép lại. Trả {n, w, r, y}, hoặc {n, bo} khi là mảnh tên riêng
  const ghep = (j) => {
    const t = toks[j], k = (n, w) => { const g = toks.slice(j, j + n); return { n, w: w || g.map(sf).join(''), r: g.map(doc).join(''), y: 1 }; };
    if (la(t, ['一般', 'サ変接続', '固有名詞', '接尾', '形容動詞語幹']) && KATA.test(sf(t))) { let n = 1; while (toks[j + n]?.pos === '名詞' && KATA.test(sf(toks[j + n]))) n++; if (don(toks[j + n]) && !DUOI_BO.has(sf(toks[j + n])) && !don(toks[j + n + 1])) n++; return n > 1 ? k(n) : null; } // コス|パ, バツ|イチ
    if (t.pos === '動詞' && t.conjugated_form?.startsWith('連用形') && HAN.test(sf(t)) && la(toks[j + 1], ['一般', 'サ変接続', '接尾']) && don(toks[j + 1]) && !DUOI_BO.has(sf(toks[j + 1])) && !'出人店今者'.includes(sf(toks[j + 1]))) return k(2); // 推し|活
    if (don(t) || rieng(t)) {
      let n = 1; const so = toks[j - 1]?.pos_detail_1 === '数'; while (don(toks[j + n]) || (sf(toks[j + n]).length === 1 && rieng(toks[j + n]))) n++;
      if (!so && sf(t).length === 1 && n > 1 && n < 4 && !(rieng(t) && rieng(toks[j + 1])) && !rieng(toks[j - 1]) && !rieng(toks[j + n])) { while (n > 1 && DUOI_BO.has(sf(toks[j + n - 1]))) n--; if (n > 1) return k(n); } // 婚|活, 陸|幕|長
      else if (n > 1 || (don(t) && (rieng(toks[j - 1]) || rieng(toks[j + 1])))) return { n, bo: 1 };
      if (don(t) && so) return { n: 1, bo: 1 };
      if (don(t) && la(toks[j + 1], ['一般', 'サ変接続']) && KATA.test(sf(toks[j + 1])) && sf(toks[j + 1]).length > 1) return k(2); // 闇|バイト
    }
    if (la(t, ['一般', 'サ変接続', '形容動詞語幹']) && CHI_HAN.test(sf(t)) && sf(t).length > 1) { let n = 1; while (la(toks[j + n], ['接尾']) && CHI_HAN.test(sf(toks[j + n])) && !DUOI_BO.has(sf(toks[j + n]))) n++; if (n === 1 && don(toks[j + 1]) && !DUOI_BO.has(sf(toks[j + 1])) && !(toks[j + 2]?.pos === '名詞' && CHI_HAN.test(sf(toks[j + 2])))) n++; if (n > 1) return k(n); } // 感染|者|数
    return null;
  };
  while (i < toks.length) {
    let hit = null;
    for (let n = Math.min(5, toks.length - i); n > 1 && !hit; n--) {
      const g = toks.slice(i, i + n), cuoi = g[n - 1], dau = g.slice(0, -1).map((t) => t.surface_form).join('');
      if ((g.every(danh) || (n === 2 && g[0].pos === '動詞' && g[0].conjugated_form?.startsWith('連用形') && danh(cuoi) && HAN.test(dau))) && co(dau + cuoi.surface_form)) hit = { n, w: dau + cuoi.surface_form, r: g.map(doc).join(''), y: 1 };
      else if (['動詞', '形容詞'].includes(cuoi.pos) && !BO.has(goc(cuoi)) && g[0].pos !== '助詞' && g[0].pos !== '助動詞' && g[0].pos !== '記号' && HAN.test(dau + goc(cuoi)) && co(dau + goc(cuoi))) hit = { n, w: dau + goc(cuoi), r: g.map(doc).join(''), y: goc(cuoi) === cuoi.surface_form };
    }
    if (!hit) { const g = ghep(i); if (g?.bo) { i += g.n; continue; } hit = g; if (g) for (let q = i; q < i + g.n; q++) manh[q] = toks[q].surface_form; }
    if (!hit) {
      const t = toks[i], w = goc(t), l = t.pos_detail_1;
      const ok = ((t.pos === '名詞' && !['数', '代名詞', '非自立', '接尾', '特殊'].includes(l) && (l !== '固有名詞' || co(w, true))) || (['動詞', '形容詞'].includes(t.pos) && l === '自立') || ['副詞', '連体詞', '接続詞'].includes(t.pos))
        && !BO.has(w) && (HAN.test(w) || (/^[ぁ-んァ-ヶー]+$/.test(w) && w.length > 1)) && !(t.pos === '連体詞' && !HAN.test(w)) && !(t.pos === '接続詞' && w.length < 3) && !(/^[ぁ-ん]{1,2}$/.test(w) && !co(w, true));
      if (ok) hit = { n: 1, w, r: doc(t), y: w === t.surface_form };
    }
    if (hit) { const cu = i; i += hit.n; m.push({ i: vt[cu], n: (vt[i] ?? p) - vt[cu], x: tim(hit.w, hit.r, !!hit.y) }); } else i++;
  }
  return { c: manh.join(''), m, manh };
}
// Câu có furigana, gồm cả từ ghép mà AI vừa cho cách đọc
export const ruCau = (d) => d.m.reduce((s, t) => (t.x.moi && t.x.r && !s.includes('[' + t.x.w) ? s.replace(t.x.w, gan(t.x.w, t.x.r)) : s), d.ru);
// Gộp từ trùng, nhớ từ nằm ở câu nào
export function gopTu(ds) {
  const co = new Map();
  ds.forEach((d, k) => d.m.forEach((t) => { const y = co.get(t.x.k); if (!y) co.set(t.x.k, { x: t.x, k: [k] }); else { if (d.muc && !ds[y.k[0]].muc) y.x = t.x; if (!y.k.includes(k)) y.k.push(k); } }));
  return [...co.values()];
}
