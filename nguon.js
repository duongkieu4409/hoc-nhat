// Nói chuyện với bên ngoài: máy chủ, Gemini (nếu người học dán khoá riêng), TikTok, file video, giọng đọc
import { khoa, moc, hira, tachCau, nhatTu, docDan, gan } from './hoc.js';
import { hoiBai, hoiSoatBai, hoiDoc, locBai, suaBai } from './chu-de.js';
// Mở web ở localhost thì dùng máy chủ thử (npx wrangler dev trong may-chu/), không đụng dữ liệu thật
export const MC = globalThis.location?.hostname === 'localhost' ? 'http://localhost:8787' : 'https://hoc-nhat.duongkieu4409.workers.dev';
const GEM = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];

export async function goi(duong, tuy) {
  let r; try { r = await fetch(MC + duong, { signal: AbortSignal.timeout(60000), ...tuy }); } catch { throw new Error('Không có mạng hoặc máy chủ đang bận, thử lại sau'); }
  const d = await r.json().catch(() => ({ loi: 'Máy chủ trả lời lạ (mã ' + r.status + ')' }));
  if (!r.ok || d.loi) throw new Error(d.loi || 'Lỗi ' + r.status);
  return d;
}
// Email và mật khẩu chỉ ở trên máy này. Máy chủ nhận mã băm của email và khoá rút từ mật khẩu.
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''), chuB = (t) => new TextEncoder().encode(t);
export async function khoaTK(email, mk) {
  email = 'hoc-nhat:' + email.trim().toLowerCase();
  const k = await crypto.subtle.importKey('raw', chuB(mk.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const [e, p] = await Promise.all([crypto.subtle.digest('SHA-256', chuB(email)), crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: chuB(email), iterations: 400000 }, k, 256)]);
  return { e: hex(e), p: hex(p) };
}
export const taiKhoan = (b) => goi('/tk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
export const khoaGem = () => localStorage.getItem('hn-gemini') || '';
async function gemini(parts) {
  let loi = '';
  for (const m of GEM) {
    let r; try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': khoaGem() }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } }) }); }
    catch { throw new Error('Không nối được tới Gemini'); }
    if (r.status === 400 || r.status === 403) { const e = await r.json().catch(() => ({})); if (/API key/i.test(e.error?.message || '') || r.status === 403) throw new Error('Khoá Gemini chưa đúng, xem lại ở Cài đặt'); loi = 'Gemini không đọc được nội dung này'; continue; }
    if (!r.ok) { loi = r.status === 429 ? 'Khoá Gemini đã hết lượt hôm nay' : 'Gemini đang bận, thử lại sau'; continue; }
    try { return JSON.parse((await r.json()).candidates[0].content.parts.map((p) => p.text || '').join('')); } catch { loi = 'Gemini trả lời lạ, thử lại'; }
  }
  throw new Error(loi);
}

/* ---------- Dịch nghĩa, nhớ lại trên máy ---------- */
export const NGHIA = JSON.parse(localStorage.getItem('hn-nghia') || '{"t":{},"c":{}}'); NGHIA.r ??= {};
const luuNghia = () => { try { localStorage.setItem('hn-nghia', JSON.stringify(NGHIA)); } catch { NGHIA.t = {}; NGHIA.c = {}; NGHIA.r = {}; localStorage.removeItem('hn-nghia'); } };
const dangDich = new Set();
// tu: [{w, c}], cau: [chuỗi]. Gọi xong(lỗi?) sau mỗi lượt
export async function dich(tu, cau, xong) {
  tu = tu.filter((x) => (!NGHIA.t[x.w] || (x.d && !NGHIA.r[x.w])) && !dangDich.has('t' + x.w)); cau = [...new Set(cau)].filter((x) => !NGHIA.c[x] && !dangDich.has('c' + x));
  tu.forEach((x) => dangDich.add('t' + x.w)); cau.forEach((x) => dangDich.add('c' + x));
  const lo = []; for (let i = 0; i * 18 < tu.length || i * 6 < cau.length; i++) lo.push([tu.slice(i * 18, i * 18 + 18), cau.slice(i * 6, i * 6 + 6)]);
  let loi = ''; const lam = async () => {
    for (let g; (g = lo.shift());) {
      try {
        const b = { tu: g[0].map((x) => ({ w: x.w, c: x.c, ...(x.d && { d: 1 }) })), cau: g[1] };
        const d = khoaGem()
          ? await gemini([{ text: `Người học là người Việt trình độ N2. "tu": viết nghĩa tiếng Việt ngắn, tự nhiên cho từng từ (1 đến 3 nghĩa, cách nhau dấu phẩy, nghĩa hợp với câu c đứng trước); từ có d thì thêm r là cách đọc hiragana đúng của cả từ. "cau": dịch từng câu sang tiếng Việt tự nhiên, đủ ý. Trả JSON {"tu":[{"w":"","m":"","r":""}],"cau":[""]} đúng thứ tự, đủ số lượng.\n${JSON.stringify(b)}` }])
          : await goi('/nghia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
        const n = new Map((d.tu || []).map((x) => [x.w, x]));
        g[0].forEach((x) => { const y = n.get(x.w), r = hira(String(y?.r || '')).trim(); if (y?.m) NGHIA.t[x.w] = String(y.m); if (x.d && /^[ぁ-んー]+$/.test(r)) NGHIA.r[x.w] = r; });
        g[1].forEach((x, i) => { if (d.cau?.[i]) NGHIA.c[x] = String(d.cau[i]); });
        luuNghia();
      } catch (e) { loi = e.message; lo.length = 0; }
      finally { g[0].forEach((x) => dangDich.delete('t' + x.w)); g[1].forEach((x) => dangDich.delete('c' + x)); document.dispatchEvent(new Event('hn-nghia')); }
      xong(loi);
    }
  };
  await Promise.all([lam(), lam(), lam()]);
}

// Viết bài theo chủ đề: có khoá Gemini thì viết ngay trên máy này, không thì nhờ máy chủ
const guiJ = (d, b) => goi(d, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(180000) });
export async function vietBai(ten) {
  if (khoaGem()) { const b = locBai(await gemini([{ text: hoiBai(ten) }])); return suaBai(b, await gemini([{ text: hoiSoatBai(b.cau) }]).catch(() => null)); }
  try { return await guiJ('/chude', { ten }); }
  catch (e) { if (!/Không có đường này/.test(e.message)) throw e; const l = new Error('Máy chủ chưa mở phần viết bài. Bạn dán khoá Gemini miễn phí vào Cài đặt là viết được ngay.'); l.khoa = 1; throw l; }
}
// Chữ trong ảnh, mỗi từ hoặc câu một dòng. Có khoá Gemini thì Gemini đọc, hỏng thì đọc ngay trên máy
export async function docAnh(f) {
  if (khoaGem()) try {
    const b = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
    const d = await gemini([{ inline_data: { mime_type: f.type, data: b } }, { text: 'Chép đúng chữ trong ảnh để người Việt học tiếng Nhật. Trả JSON {"dong":["..."]}. Từ vựng có giải nghĩa: một dòng "từ（cách đọc）: nghĩa". Câu tiếng Nhật: một dòng riêng, bản dịch tiếng Việt nếu ảnh có thì ở dòng ngay sau. Bỏ giờ, pin, nút bấm, tên ứng dụng, câu bị cắt cụt. Không tự thêm chữ không có trong ảnh.' }]);
    if (d.dong?.length) return d.dong.join('\n');
  } catch { /* đọc trên máy */ }
  return (await import('./docanh.js')).docAnh(f);
}
// Soát cách đọc chữ Hán theo câu. Trả [{i, w, r}]
export async function soatDoc(ru) { const d = khoaGem() ? await gemini([{ text: hoiDoc(ru) }]) : await guiJ('/docchu', { ru }); return (Array.isArray(d.sua) ? d.sua : []).map((x) => ({ i: +x.i, w: String(x.w || ''), r: hira(String(x.r || '')).trim() })); }

// 5 câu giao tiếp hằng ngày có dùng từ; nhớ trên máy 1000 từ gần nhất
let VD; try { VD = new Map(JSON.parse(localStorage.getItem('hn-vidu') || '[]')); } catch { VD = new Map(); }
const dangVD = new Map();
export const coVD = (w, r, m) => VD.has([w, r, m].join('|'));
// nen: viết sẵn khi người học chưa bấm, máy chủ cho ít lượt hơn
export function viDu(w, r, m, nen) {
  const k = [w, r, m].join('|'); if (VD.has(k)) return Promise.resolve(VD.get(k)); if (dangVD.has(k)) return nen ? dangVD.get(k) : dangVD.get(k).catch(() => viDu(w, r, m));
  const p = goi('/vidu', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ w, r, m, ...(nen && { nen: 1 }) }) }).then((d) => {
    if (!d.tam) { VD.set(k, d.cau); while (VD.size > 1000) VD.delete(VD.keys().next().value); try { localStorage.setItem('hn-vidu', JSON.stringify([...VD])); } catch { /* máy hết chỗ nhớ thì lần sau tải lại */ } }
    return d.cau;
  }).finally(() => dangVD.delete(k));
  dangVD.set(k, p); return p;
}

/* ---------- Tra cách đọc, trọng âm và tách từ ---------- */
let amP = null, tkP = null;
export const AM = { w: new Map(), r: new Map(), co: false };
export const taiAm = () => (amP ??= fetch('du-lieu/trong-am.txt').then((r) => { if (!r.ok) throw 0; return r.text(); }).then((t) => {
  for (const l of t.split('\n')) { const [w, r0, a] = l.split('\t'), r = r0 || w, x = [w, r, +a]; AM.w.has(w) ? AM.w.get(w).push(x) : AM.w.set(w, [x]); const h = hira(r); AM.r.has(h) ? AM.r.get(h).push(x) : AM.r.set(h, [x]); }
  AM.co = true;
}).catch(() => { amP = null; throw new Error('Chưa tải được từ điển, kiểm tra mạng rồi thử lại'); }));
export const taiTach = () => (tkP ??= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'tach/kuromoji.js'; s.onerror = no;
  s.onload = () => window.kuromoji.builder({ dicPath: 'tach/dict' }).build((e, t) => (e ? no(e) : ok(t))); document.head.append(s);
}).catch(() => { tkP = null; throw new Error('Chưa tải được bộ tách từ, kiểm tra mạng rồi thử lại'); }));

/* ---------- Lấy chữ từ link và file ---------- */
export const NGUON = [[/^https?:\/\/([\w-]+\.)*tiktok\.com\//, 'TikTok', 'tt'], [/^https?:\/\/(([\w-]+\.)*youtube\.com|youtu\.be)\//, 'YouTube', 'yt'], [/^https?:\/\/(([\w-]+\.)*facebook\.com|fb\.watch)\//, 'Facebook', 'fb'], [/^https?:\/\/([\w-]+\.)*instagram\.com\//, 'Instagram', 'ig'], [/^https?:\/\/[^\s/]+\.[^\s]+/, 'Bài báo', 'bao']];
export const nguonCua = (u) => { const n = NGUON.find((x) => x[0].test(u.trim())); return n ? { ten: n[1], k: n[2] } : null; };
export const idYt = (u) => (u.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/) || [])[1] || '';
// Rút tiếng thành các khúc WAV 16 kHz một kênh, mỗi khúc 90 giây, để máy chủ miễn phí nhận được cả video dài
const KHUC = 90;
async function rutTieng(blob) {
  const AC = window.AudioContext || window.webkitAudioContext, c = new AC();
  let a; try { a = await c.decodeAudioData(await blob.arrayBuffer()); } catch { throw new Error('Trình duyệt không đọc được tiếng của file này'); } finally { c.close(); }
  const giay = Math.min(a.duration, 720), o = new OfflineAudioContext(1, Math.ceil(giay * 16000), 16000), s = o.createBufferSource();
  s.buffer = a; s.connect(o.destination); s.start(); const d = (await o.startRendering()).getChannelData(0), r = [];
  for (let i = 0; i < d.length; i += KHUC * 16000) r.push(wav(d.subarray(i, i + KHUC * 16000)));
  return r;
}
function wav(d) {
  const v = new DataView(new ArrayBuffer(44 + d.length * 2)), chu = (i, t) => [...t].forEach((x, k) => v.setUint8(i + k, x.charCodeAt(0)));
  chu(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); chu(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); chu(36, 'data'); v.setUint32(40, d.length * 2, true);
  for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}
const b64 = (b) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(b); });
async function nghe(file) {
  const k = await rutTieng(file), r = [];
  for (let i = 0; i < k.length; i++) { const d = await goi('/nghe', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: await b64(k[i]) }); r.push(...d.doan.map((x) => ({ s: x.s + i * KHUC, t: x.t }))); }
  if (!r.length) throw new Error('Không nghe thấy lời nói trong video này');
  return r;
}
export async function tuFile(f) {
  if (f.size > 400e6) throw new Error('File quá nặng, chọn file dưới 400 MB');
  return { ten: f.name.replace(/\.\w+$/, ''), nguon: 'File của bạn', k: 'file', video: URL.createObjectURL(f), doan: await nghe(f) };
}
export async function tuLink(u) {
  u = u.trim(); const n = nguonCua(u); if (!n) throw new Error('Link chưa đúng. Link cần bắt đầu bằng https://');
  const g = { nguon: n.ten, k: n.k, link: u };
  if (n.k === 'bao') { const b = await goi('/bai?u=' + encodeURIComponent(u)); return { ...g, ten: b.ten || 'Bài báo', chu: b.chu }; }
  if (n.k === 'tt') {
    const d = await fetch('https://www.tikwm.com/api/?url=' + encodeURIComponent(u), { signal: AbortSignal.timeout(20000) }).then((r) => r.json()).catch(() => null);
    if (!d?.data?.play) throw new Error('Chưa tải được video TikTok này. Bạn lưu video về máy rồi bấm Chọn file nhé.');
    const f = await fetch(d.data.play, { signal: AbortSignal.timeout(60000) }).then((r) => { if (!r.ok) throw 0; return r.blob(); }).catch(() => { throw new Error('Chưa tải được video TikTok này. Bạn lưu video về máy rồi bấm Chọn file nhé.'); });
    return { ...g, ten: d.data.title || 'Video TikTok', video: URL.createObjectURL(f), doan: await nghe(f) };
  }
  if (n.k === 'yt') {
    if (!idYt(u)) throw new Error('Link YouTube chưa đúng');
    if (!khoaGem()) { const e = new Error('YouTube chỉ cho Gemini của Google đọc video. Bạn dán khoá Gemini miễn phí vào Cài đặt một lần là dùng được.'); e.khoa = 1; throw e; }
    const d = await gemini([{ file_data: { file_uri: 'https://www.youtube.com/watch?v=' + idYt(u) } }, { text: 'Chép lại nguyên văn lời nói tiếng Nhật trong video, chia theo từng câu. Trả JSON {"ten":"tên video","doan":[{"s":giây bắt đầu (số),"t":"câu tiếng Nhật"}]}. Không dịch, không thêm chữ.' }]);
    if (!d.doan?.length) throw new Error('Không nghe thấy tiếng Nhật trong video này');
    return { ...g, ten: d.ten || 'Video YouTube', yt: idYt(u), doan: d.doan.map((x) => ({ s: +x.s || 0, t: String(x.t || '') })) };
  }
  throw new Error(`${n.ten} không cho web khác đọc video. Bạn lưu video về máy rồi bấm Chọn file nhé.`);
}
// Chữ hoặc các đoạn có giờ → câu đã tách từ
// Chữ người học dán: mục từ có sẵn cách đọc, nghĩa thì giữ nguyên; câu ví dụ của mục chỉ gắn vào mục đó
function phanTichDan(tk, chu, co, tim, tao) {
  const muc = (w, r, m) => { const x = tao(w, r, m); return { c: w, ru: x.r ? gan(w, x.r) : w, muc: 1, m: [{ i: 0, n: w.length, x }] }; };
  const ds = docDan(chu).slice(0, 200).map((d) => {
    if (d.w) return muc(d.w, d.r, d.m);
    const r = nhatTu(tk.tokenize(d.c), co, tim); if (d.cv) NGHIA.c[d.c] = d.cv;
    return r.m.length === 1 && r.m[0].n === d.c.length && r.m[0].x.w === d.c ? muc(d.c, '', d.cv) : { c: d.c, ru: r.c, m: r.m };
  });
  luuNghia(); const co2 = new Set(ds.filter((d) => d.muc).map((d) => d.m[0].x.k));
  ds.forEach((d) => { const m = d.muc ? [] : d.m.filter((t) => co2.has(t.x.k)); if (m.length) d.m = m; });
  return ds;
}
export async function phanTich(b, co, tim, tao) {
  const [tk] = await Promise.all([taiTach(), taiAm()]);
  if (tao) return phanTichDan(tk, b.chu, co, tim, tao);
  const cau = b.doan ? b.doan.flatMap((d) => tachCau(d.t).map((c) => ({ c, s: d.s }))) : tachCau(b.chu).map((c) => ({ c }));
  return cau.slice(0, 120).map(({ c, s }) => { const r = nhatTu(tk.tokenize(c), co, tim); return { c, ru: r.c, s, m: r.m }; });
}

/* ---------- Giọng đọc ---------- */
let au = null, xongDoc = null;
export function dungDoc() { au?.pause(); try { speechSynthesis.cancel(); } catch { /* máy không có giọng */ } const f = xongDoc; xongDoc = null; f?.(); }
// file: khoá file tiếng có sẵn, không có thì dùng giọng Nhật của máy
export function docTo(chu, file, giong, cham, xong) {
  dungDoc(); xongDoc = xong; const het = () => { if (xongDoc === xong) { xongDoc = null; xong(); } };
  const may = () => {
    if (!window.speechSynthesis) return het();
    const u = new SpeechSynthesisUtterance(moc(chu)), v = speechSynthesis.getVoices().filter((x) => /^ja/i.test(x.lang));
    u.lang = 'ja-JP'; u.rate = cham ? 0.7 : 0.95; u.voice = v.find((x) => (giong === 'k' ? /otoya|hattori|keita|ichiro|男/i : /o-ren|kyoko|nanami|haruka|google|女/i).test(x.name)) || v[0] || null;
    u.onend = u.onerror = het; speechSynthesis.speak(u);
  };
  if (!file) return may();
  au ??= new Audio(); au.onended = het; au.onerror = () => { if (xongDoc === xong) may(); };
  au.src = `am/${giong}/${khoa(file)}.mp3`; au.preservesPitch = true; au.playbackRate = au.defaultPlaybackRate = cham ? 0.75 : 1;
  au.play().catch((e) => { if (e.name === 'NotAllowedError') het(); });
}
