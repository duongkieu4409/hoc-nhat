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
  return { v: 1, cd: moi(a.cd, b.cd), sao: so(a.sao, b.sao, Math.abs), xoa: so(a.xoa, b.xoa, Math.abs), kq: so(a.kq, b.kq, (x) => x[1]), toi: so(a.toi, b.toi, (x) => x.t), cau: so(a.cau, b.cau, (x) => x.t), pp, diem: [...d.values()].sort((x, y) => x.t - y.t).slice(-60) };
}

/* ---------- Tách từ trong đoạn văn ---------- */
export const tachCau = (s) => (String(s).match(/[^。！？!?\n]+[。！？!?]*[」』）)]*/g) || []).map((x) => x.trim()).filter((x) => /[ぁ-んァ-ヶ一-龯]/.test(x));
const BO = new Set('する ある いる なる できる こと もの ため よう そう とき ところ ほう わけ はず つもり まま 事 物 為 様 時 方 所 居る 有る 成る 為る ない 無い くる 来る いう 言う いく 行く れる られる せる'.split(' '));
const HAN = /[一-龯々]/;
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
  const m = []; let c = '', i = 0;
  const doc = (t) => hira(t.reading && t.reading !== '*' ? t.reading : t.surface_form), goc = (t) => (t.basic_form && t.basic_form !== '*' ? t.basic_form : t.surface_form);
  const vt = []; let p = 0; toks.forEach((t) => { vt.push(p); p += t.surface_form.length; c += gan(t.surface_form, doc(t)); });
  const danh = (t) => (t.pos === '名詞' && !['数', '代名詞'].includes(t.pos_detail_1)) || t.pos === '接頭詞';
  while (i < toks.length) {
    let hit = null;
    for (let n = Math.min(5, toks.length - i); n > 1 && !hit; n--) {
      const g = toks.slice(i, i + n), cuoi = g[n - 1], dau = g.slice(0, -1).map((t) => t.surface_form).join('');
      if (g.every(danh) && co(dau + cuoi.surface_form)) hit = { n, w: dau + cuoi.surface_form, r: g.map(doc).join(''), y: 1 };
      else if (['動詞', '形容詞'].includes(cuoi.pos) && !BO.has(goc(cuoi)) && g[0].pos !== '助詞' && g[0].pos !== '助動詞' && g[0].pos !== '記号' && HAN.test(dau) && co(dau + goc(cuoi))) hit = { n, w: dau + goc(cuoi), r: g.map(doc).join(''), y: goc(cuoi) === cuoi.surface_form };
    }
    if (!hit) {
      const t = toks[i], w = goc(t), l = t.pos_detail_1;
      const ok = ((t.pos === '名詞' && !['数', '代名詞', '非自立', '接尾', '特殊'].includes(l) && (l !== '固有名詞' || co(w, true))) || (['動詞', '形容詞'].includes(t.pos) && l === '自立') || ['副詞', '連体詞', '接続詞'].includes(t.pos))
        && !BO.has(w) && (HAN.test(w) || (/^[ぁ-んァ-ヶー]+$/.test(w) && w.length > 1)) && !(t.pos === '連体詞' && !HAN.test(w)) && !(t.pos === '接続詞' && w.length < 3);
      if (ok) hit = { n: 1, w, r: doc(t), y: w === t.surface_form };
    }
    if (hit) { const cu = i; i += hit.n; m.push({ i: vt[cu], n: (vt[i] ?? p) - vt[cu], x: tim(hit.w, hit.r, !!hit.y) }); } else i++;
  }
  return { c, m };
}
// Gộp từ trùng, nhớ từ nằm ở câu nào
export function gopTu(ds) {
  const co = new Map();
  ds.forEach((d, k) => d.m.forEach((t) => { const y = co.get(t.x.k); if (!y) co.set(t.x.k, { x: t.x, k: [k] }); else if (!y.k.includes(k)) y.k.push(k); }));
  return [...co.values()];
}
