// Máy chủ của web Học Tiếng Nhật (Cloudflare Worker, gói miễn phí).
// /vidu   5 câu giao tiếp hằng ngày có dùng một từ
// /nghia  dịch nghĩa từ và câu      /bai   đọc chữ của một bài báo
// /kenh   tin mới của các đài Nhật  /nghe  chép lời một file video, âm thanh
// /tk     tài khoản: tạo, đăng nhập, đổi mật khẩu
// /so/<mã> sổ học (dấu sao, từ đã xoá, từ của tôi) để dùng chung nhiều máy
import { goc, dangBat } from '../hoc.js';
const WEB = ['https://duongkieu4409.github.io', 'http://localhost:8788'];
const AI_NGAY = 300;   // số lượt AI tối đa một ngày, để không vượt phần miễn phí
const NEN = 200;       // viết sẵn câu ví dụ chỉ dùng tới mức này, phần còn lại để dành cho lúc người học bấm
const SO_MOI_NGAY = 20; // số sổ mới tối đa một ngày
const UA = 'Mozilla/5.0 (compatible; hoc-nhat/1.0)';
const DICH = ['@cf/aisingapore/gemma-sea-lion-v4-27b-it', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'];

const dau = (o) => ({ 'access-control-allow-origin': WEB.includes(o) ? o : WEB[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,PUT', vary: 'origin' });
const tra = (d, o, st = 200) => new Response(JSON.stringify(d), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', ...dau(o) } });
class Loi extends Error { constructor(m, st = 400) { super(m); this.st = st; } }

async function dem(env, ten, toiDa, loi) {
  const k = `dem:${ten}:${new Date().toISOString().slice(0, 10)}`;
  const n = +(await env.SO.get(k)) || 0;
  if (n >= toiDa) throw new Loi(loi, 429);
  await env.SO.put(k, String(n + 1), { expirationTtl: 172800 }).catch(() => {}); // KV chỉ cho ghi một khoá mỗi giây một lần
}

/* ---------- Dịch nghĩa ---------- */
export function layJson(s) {
  s = String(s || ''); const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('khong co JSON');
  return JSON.parse(s.slice(a, b + 1));
}
async function nghia(env, b) {
  const tu = (Array.isArray(b.tu) ? b.tu : []).slice(0, 25).map((x) => ({ w: String(x.w || '').slice(0, 30), c: String(x.c || '').slice(0, 160), d: !!x.d })).filter((x) => x.w);
  const cau = (Array.isArray(b.cau) ? b.cau : []).slice(0, 12).map((x) => String(x).slice(0, 300));
  if (!tu.length && !cau.length) return { tu: [], cau: [] };
  await dem(env, 'ai', AI_NGAY, 'Hôm nay đã dùng hết lượt AI, mai dùng tiếp');
  const hoi = `Người học là người Việt, trình độ N2. Làm 2 việc với dữ liệu dưới đây.
1. "tu": với mỗi từ, viết nghĩa tiếng Việt ngắn gọn, tự nhiên (1 đến 3 nghĩa, cách nhau dấu phẩy), nghĩa hợp với câu chứa từ đứng trước. Không giải thích, không thêm tiếng Anh. Từ nào có "d":1 thì thêm "r": cách đọc hiragana đúng của cả từ đó.
2. "cau": dịch mỗi câu sang tiếng Việt tự nhiên, đủ ý.
Giữ đúng thứ tự và đủ số lượng: ${tu.length} từ, ${cau.length} câu.
Chỉ trả JSON: {"tu":[{"w":"từ gốc","m":"nghĩa","r":"chỉ khi có d"}],"cau":["bản dịch"]}

${JSON.stringify({ tu: tu.map((x) => ({ w: x.w, ...(x.c && { cau: x.c }), ...(x.d && { d: 1 }) })), cau })}`;
  let loi = '';
  for (const m of DICH) {
    try {
      const r = await env.AI.run(m, { messages: [{ role: 'user', content: hoi }], max_tokens: 3000, temperature: 0.1 });
      const d = layJson(r.response ?? r.choices?.[0]?.message?.content);
      const n = new Map((d.tu || []).map((x) => [x.w, x]));
      return { tu: tu.map((x, i) => ({ w: x.w, m: String(n.get(x.w)?.m || '').slice(0, 120), ...(x.d && { r: String(n.get(x.w)?.r || '').slice(0, 40) }) })), cau: cau.map((_, i) => String(d.cau?.[i] || '').slice(0, 600)) };
    } catch (e) { loi = e.message; }
  }
  console.log('nghia', loi);
  throw new Loi('AI chưa trả lời được, thử lại sau ít phút', 502);
}

/* ---------- 5 câu ví dụ ---------- */
export const hoiViDu = (w, r, m) => `Bạn là người Nhật bản xứ dạy tiếng Nhật cho người Việt. Viết 8 câu ví dụ có dùng từ 「${w}」${r && r !== w ? `（đọc là ${r}）` : ''}${m ? `, nghĩa: ${m}` : ''}.
- Đây là câu người Nhật thật sự nói với nhau hằng ngày: với bạn bè, gia đình, đồng nghiệp, ở cửa hàng, khi nhắn tin. Không dùng văn viết, văn báo chí, câu kiểu sách giáo khoa.
- 8 câu ở 8 tình huống khác nhau. 5 câu nói thân mật (thể thường), 3 câu lịch sự vừa phải (です, ます) với đồng nghiệp hoặc nhân viên cửa hàng, không dùng kính ngữ nặng. Có câu hỏi, có câu trả lời hoặc cảm thán.
- Câu ngắn như lời nói miệng: mỗi câu 8 đến 25 chữ Nhật, không quá 25 chữ. Đúng ngữ pháp, từ đi kèm tự nhiên. Từ 「${w}」 phải có trong câu và viết đúng chữ như vậy, được chia động từ, tính từ.
${r || m ? `- Mọi câu chỉ dùng 「${w}」 theo đúng cách đọc${r ? ` ${r}` : ''} và nghĩa đã cho. Chữ này có cách đọc hay nghĩa khác thì không được dùng.\n` : ''}- "v": bản dịch tiếng Việt tự nhiên như người Việt nói, đúng ý câu.
Chỉ trả JSON: {"cau":[{"c":"câu tiếng Nhật","v":"bản dịch"}]}`;
const hoiSoat = (w, r, m, ds) => `あなたは日本語の校閲者です。「${w}」${r && r !== w ? `（読み: ${r}）` : ''}${m ? `（ベトナム語の意味: ${m}）` : ''}を使った例文を、日本人の日常会話として審査してください。
×にする条件: 文法の間違い、意味が通らない、語の組み合わせや活用が不自然、日本人が実際には言わない、「${w}」が上の読みや意味と違う使い方、ベトナム語訳が文の意味と合わない。
${ds.map((x, i) => `${i + 1}. ${x.c} ＝ ${x.v}`).join('\n')}
JSONだけ返す: {"kq":[{"i":1,"ok":true,"ly":"短い理由"}]}`;
// Bỏ dấu ngoặc bao cả câu và ghi chú trong ngoặc mà AI hay thêm
const donCau = (s) => { s = String(s || '').trim().replace(/['",、\s]+$/, '').replace(/^["'“]+|["”]+$/g, '').trim(); if (/^「/.test(s) && (!s.includes('」') || s.indexOf('」') === s.length - 1)) s = s.replace(/^「|」$/g, ''); return s.trim(); };
// 3 câu thân mật, 2 câu lịch sự; thiếu loại nào thì lấy loại kia
export function chon5(ds) { const ls = ds.filter((x) => /(です|ます|ました|ません|ましょう|でした|ください)/.test(x.c)), tm = ds.filter((x) => !ls.includes(x)), n = Math.min(ls.length, Math.max(2, 5 - tm.length)); return [...tm.slice(0, 5 - n), ...ls.slice(0, n)]; }
export function locViDu(d, w) {
  const co = new Set(), g = goc(w);
  return (Array.isArray(d?.cau) ? d.cau : []).map((x) => ({ c: donCau(x?.c).replaceAll(`「${w}」`, w).replace(/[（(][ぁ-んー]+[）)]/g, '').slice(0, 60), v: donCau(donCau(x?.v).replace(/\s*\([^)]*\)\s*$/, '')).slice(0, 200) }))
    .filter((x) => x.c.includes(g) && /[ぁ-ん]/.test(x.c) && x.v && !/[ぁ-ん]/.test(x.v) && !co.has(x.c) && co.add(x.c));
}
const khoaVD = async (w, r, m) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([w, r, m].join('|'))))].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
const gonVD = (b) => [String(b.w || '').trim().slice(0, 30), String(b.r || '').trim().slice(0, 40), String(b.m || '').trim().slice(0, 120)];
async function viDu(env, b) {
  const [w, r, m] = gonVD(b);
  if (!/[ぁ-んァ-ヶ一-龯々]/.test(w)) throw new Loi('Chưa có từ để viết câu');
  const k = 'vd:' + (await khoaVD(w, r, m));
  const cu = await env.SO.get(k, 'json'); if (cu) return { cau: cu };
  const hoi = async (md, p, t) => { await dem(env, 'ai', b.nen ? NEN : AI_NGAY, 'Hôm nay đã dùng hết lượt AI, mai xem câu ví dụ tiếp'); const x = await env.AI.run(md, { messages: [{ role: 'user', content: p }], max_tokens: 1800, temperature: t }); return layJson(x.response ?? x.choices?.[0]?.message?.content); };
  // Viết 8 câu, cho AI soát như người Nhật, giữ 5 câu đạt. Thiếu thì viết thêm một lượt.
  let dat = [], chua = [], het = null;
  for (const md of [DICH[0], DICH[0], DICH[1]]) {
    try {
      const co = new Set([...dat, ...chua].map((x) => x.c)), moi = locViDu(await hoi(md, hoiViDu(w, r, m), dat.length ? 0.7 : 0.3), w).filter((x) => !co.has(x.c)); if (!moi.length) continue;
      let ok; try { ok = new Set(((await hoi(DICH[0], hoiSoat(w, r, m, moi), 0)).kq || []).filter((x) => x.ok === true).map((x) => +x.i)); } catch (e) { if (e instanceof Loi) throw e; chua.push(...moi); continue; }
      dat.push(...moi.filter((_, i) => ok.has(i + 1))); if (dat.length >= 5) break;
    } catch (e) { if (e instanceof Loi) { het = e; break; } console.log('vidu', md, e.message); }
  }
  dat = chon5(dat);
  if (dat.length === 5) { await env.SO.put(k, JSON.stringify(dat), { expirationTtl: 31536000 }); return { cau: dat }; }
  if (!dat.length && !chua.length) throw het || new Loi('AI chưa viết được câu ví dụ, thử lại sau ít phút', 502);
  return { cau: [...dat, ...chua].slice(0, 5), tam: 1 }; // chưa đủ 5 câu đã soát thì không lưu lại
}

// Hàng viết sẵn nằm gọn trong một khoá: {mã sổ: lúc thêm từ, 0 là đã xong}. Không dùng lệnh liệt kê của KV vì gói miễn phí cho rất ít lượt.
const docHen = async (env) => (await env.SO.get('hen', 'json')) || {};
const ghiHen = async (env, ma, luc) => { const h = await docHen(env); h[ma] = luc; await env.SO.put('hen', JSON.stringify(h)).catch(() => {}); };
// Viết sẵn cho từ trong các sổ vừa thêm từ, chạy 5 phút một lần kể cả khi web đã đóng. Từ mới thêm viết trước.
export async function vietSan(env, viet = viDu, luc = Date.now()) {
  if ((+(await env.SO.get(`dem:ai:${new Date(luc).toISOString().slice(0, 10)}`)) || 0) >= NEN) return 0;
  let lam = 0;
  for (const [ma, t] of Object.entries(await docHen(env))) {
    if (!t || luc - t < 120000) continue; // web còn đang mở và tự viết
    const s = await env.SO.get('so:' + ma, 'json');
    const tu = Object.entries(s?.toi || {}).filter(([k, x]) => x.w && x.m && !dangBat(s.xoa || {}, 't:' + k)).sort((a, b) => b[1].t - a[1].t).slice(0, 400);
    for (const [, x] of tu) {
      const h = await khoaVD(...gonVD(x)); if ((await env.SO.get('vd:' + h)) || (await env.SO.get('bo:' + h))) continue;
      if (lam >= 10) return lam;
      lam++;
      try { if ((await viet(env, { w: x.w, r: x.r, m: x.m, nen: 1 })).tam) throw new Error('chưa đủ 5 câu'); }
      catch (e) { if (e.st === 429) return lam; await env.SO.put('bo:' + h, '1', { expirationTtl: 604800 }); } // từ khó viết thì để lúc bấm mới viết, khỏi tốn lượt lặp lại
    }
    if ((await docHen(env))[ma] === t) await ghiHen(env, ma, 0);
  }
  return lam;
}

/* ---------- Bài báo ---------- */
export function linkSach(u) {
  let x; try { x = new URL(u); } catch { throw new Loi('Link chưa đúng'); }
  if (!/^https?:$/.test(x.protocol) || x.port || x.username || !x.hostname.includes('.') || /^[\d.]+$|:|\.(local|internal|localhost)$/i.test(x.hostname)) throw new Loi('Link chưa đúng');
  return x;
}
const KT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', apos: "'" };
const giai = (s) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (a, k) => (k[0] === '#' ? String.fromCodePoint(/x/i.test(k[1]) ? parseInt(k.slice(2), 16) : +k.slice(1)) : KT[k] ?? a));
const chuThuong = (h) => giai(h.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t　]+/g, ' ').trim();
const BO = /無断転載|著作権|Copyright|JavaScript|Cookie|利用規約|会員登録|続きを読む/i;
export function rutBai(h) {
  const ten = giai((h.match(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/i) || h.match(/<title[^>]*>([^<]*)/i) || [, ''])[1]).split(/\s*[|｜]\s*/)[0].trim();
  const anh = (h.match(/<meta[^>]+property="og:image"[^>]+content="([^"]*)"/i) || [, ''])[1];
  h = h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|svg|nav|footer|aside|figure|header|form)\b[\s\S]*?<\/\1>/gi, '');
  // Lấy từ chỗ bắt đầu thân bài nếu trang có đánh dấu, để tránh chữ của bài khác
  const d = h.search(/<(div|section|article)[^>]*(class|id|itemprop)="[^"]*(article[-_]?body|articleBody|entry-content|post-content|news[-_]?text|body-text|articleDetail-content)/i);
  if (d > 0) h = h.slice(d);
  const cat = h.search(/<\/article>/i); if (cat > 40) h = h.slice(0, cat);
  const cauOk = (x) => /[ぁ-ん]/.test(x) && x.length > 8 && !BO.test(x);
  let p = [...h.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((x) => chuThuong(x[1])).filter(cauOk);
  if (p.join('').length < 80) p = chuThuong(h.replace(/<\/(div|li|h\d|section|p)>/gi, '\n')).split('\n').map((x) => x.trim()).filter((x) => cauOk(x) && /[。！？]/.test(x));
  return { ten, anh: /^https:/.test(anh) ? anh : '', chu: [...new Set(p)].join('\n').slice(0, 6000) };
}
async function taiChu(u, giay = 1800) {
  const r = await fetch(u, { headers: { 'user-agent': UA, 'accept-language': 'ja' }, cf: { cacheTtl: giay, cacheEverything: true }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Loi(`Trang báo không cho đọc (mã ${r.status})`, 502);
  if (!/html|xml/.test(r.headers.get('content-type') || '')) throw new Loi('Link này không phải bài viết');
  return (await r.text()).slice(0, 3e6);
}
async function bai(u) {
  const x = linkSach(u); let h = await taiChu(x.href);
  const t = h.match(/href="([^"]+)"[^>]*>\s*続きを読む/);
  if (t) { const y = new URL(giai(t[1]), x); if (y.hostname === x.hostname) h = await taiChu(y.href).catch(() => h); }
  const b = rutBai(h);
  if (b.chu.length < 30) throw new Loi('Không đọc được chữ trong bài này. Bài có thể cần đăng nhập hoặc trả phí. Bạn chép chữ rồi dán vào Đoạn văn nhé.', 422);
  return { ...b, link: x.href };
}

/* ---------- Kênh truyền hình Nhật ---------- */
export const docTin = (h, goc, re) => {
  const co = new Map();
  for (const m of h.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    if (!re.test(m[1])) continue;
    const link = new URL(giai(m[1]), goc); link.search = '';
    const td = (m[2].match(/<h\d[^>]*>([\s\S]*?)<\/h\d>/i) || [])[1];
    const ten = chuThuong(td || m[2].replace(/<(time|span|small)\b[\s\S]*?<\/\1>/gi, '')).split('\n').map((x) => x.trim()).sort((a, b) => b.length - a.length)[0] || '';
    const cu = co.get(link.href);
    if (ten.length > 9 && /[ぁ-ん]/.test(ten) && !/ライブ|LIVE/i.test(ten) && (!cu || ten.length > cu.ten.length)) co.set(link.href, { ten: ten.slice(0, 90), link: link.href, gio: (m[2].match(/datetime="([^"]+)"/) || [])[1] || '' });
  }
  return [...co.values()].slice(0, 12);
};
const YT = (user) => async () => {
  const h = await taiChu('https://www.youtube.com/feeds/videos.xml?user=' + user, 900);
  return [...h.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const g = (t) => giai((e.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [, ''])[1]);
    const chu = g('media:description').split('\n').map((x) => x.replace(/^[　 ]+/, '')).filter((x) => /[ぁ-ん].*。/.test(x) && !/https?:|チャンネル登録|^[（(「]/.test(x)).join('\n');
    return { ten: g('title').replace(/\s*[(（]\d{4}年[\s\S]*$/, '').slice(0, 90), link: 'https://www.youtube.com/watch?v=' + g('yt:videoId'), yt: g('yt:videoId'), gio: g('published'), chu: chu.slice(0, 4000) };
  }).filter((x) => x.chu.length > 40 && !/ライブ|LIVE/i.test(x.ten)).slice(0, 12);
};
const HTML = (u, re) => async () => docTin(await taiChu(u, 900), u, re);
const KENH = {
  ann: YT('ANNnewsCH'),
  tbs: HTML('https://newsdig.tbs.co.jp/list/latest', /^(https:\/\/newsdig\.tbs\.co\.jp)?\/articles\/-\/\d+/),
  fnn: HTML('https://www.fnn.jp/', /^(https:\/\/www\.fnn\.jp)?\/articles\/-\/\d+/),
  ntv: HTML('https://news.ntv.co.jp/', /^(https:\/\/news\.ntv\.co\.jp)?\/category\/[a-z]+\/[0-9a-f]{20,}/),
};
async function kenh(ds) {
  const k = [...new Set(ds.split(','))].filter((x) => Object.hasOwn(KENH, x));
  const r = await Promise.allSettled(k.map((x) => KENH[x]()));
  return Object.fromEntries(k.map((x, i) => [x, r[i].status === 'fulfilled' ? r[i].value : []]));
}

/* ---------- Nghe video ---------- */
async function nghe(env, req) {
  // Web gửi sẵn dạng base64 vì gói miễn phí chỉ cho máy chủ rất ít thời gian tính
  const s = await req.text();
  if (s.length < 1000) throw new Loi('File trống');
  if (s.length > 6e6) throw new Loi('Đoạn tiếng quá dài', 413);
  await dem(env, 'ai', AI_NGAY, 'Hôm nay đã dùng hết lượt AI, mai dùng tiếp');
  let r; try { r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: s, language: 'ja', vad_filter: true }); }
  catch (e) { console.log('nghe', e.message); throw new Loi('Không nghe được file này', 502); }
  return { doan: (r.segments || []).map((x) => ({ s: Math.round(x.start * 10) / 10, t: x.text.trim() })).filter((x) => x.t) };
}

/* ---------- Sổ học ---------- */
async function so(env, ma, req) {
  if (!/^[a-z2-9]{20}$/.test(ma)) throw new Loi('Mã sổ chưa đúng');
  const k = 'so:' + ma, cu = await env.SO.get(k);
  if (req.method === 'GET') { if (!cu) throw new Loi('Không có sổ với mã này', 404); if (!(ma in (await docHen(env)))) await ghiHen(env, ma, Date.now()); return JSON.parse(cu); }
  const t = await req.text();
  if (t.length > 2e6) throw new Loi('Sổ quá lớn', 413);
  const d = JSON.parse(t); if (!d || d.v !== 1) throw new Loi('Sổ chưa đúng dạng');
  if (!cu) await dem(env, 'so', SO_MOI_NGAY, 'Hôm nay đã tạo quá nhiều sổ mới');
  if (cu !== t) {
    await env.SO.put(k, t);
    if (JSON.stringify(d.toi) !== JSON.stringify(cu ? JSON.parse(cu).toi : {})) await ghiHen(env, ma, Date.now());
  }
  return { ok: true };
}

/* ---------- Tài khoản ---------- */
// Web gửi lên e = mã băm của email, p = khoá rút từ mật khẩu (PBKDF2 làm ở trình duyệt). Máy chủ không bao giờ thấy email và mật khẩu thật.
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const bam = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const maMoi = () => { const c = 'abcdefghijkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(20))].map((x) => c[x % 32]).join(''); };
const giong = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const SAI = 10; // số lần sai mật khẩu tối đa trong 15 phút
export async function taiKhoan(env, b) {
  const H64 = /^[0-9a-f]{64}$/, k = 'tk:' + b.e;
  if (!H64.test(b.e || '') || !H64.test(b.p || '')) throw new Loi('Email hoặc mật khẩu chưa đúng dạng');
  const cu = JSON.parse((await env.SO.get(k)) || 'null');
  const ghi = async (p, ma) => { const s = hex(crypto.getRandomValues(new Uint8Array(16))); await env.SO.put(k, JSON.stringify({ s, h: await bam(s + p), ma })); };
  if (b.v === 'tao') {
    if (cu) throw new Loi('Email này đã có tài khoản, bạn chọn Đăng nhập nhé', 409);
    await dem(env, 'tk', SO_MOI_NGAY, 'Hôm nay đã tạo quá nhiều tài khoản, mai thử lại');
    const ma = /^[a-z2-9]{20}$/.test(b.ma || '') && (await env.SO.get('so:' + b.ma)) ? b.ma : maMoi();
    await ghi(b.p, ma); return { ma };
  }
  const ks = 'sai:' + b.e, n = +(await env.SO.get(ks)) || 0;
  if (n >= SAI) throw new Loi('Sai mật khẩu quá nhiều lần, chờ 15 phút rồi thử lại', 429);
  if (!cu || !giong(cu.h, await bam(cu.s + b.p))) { await env.SO.put(ks, String(n + 1), { expirationTtl: 900 }); throw new Loi('Email hoặc mật khẩu chưa đúng. Nếu chưa có tài khoản, bạn chọn Tạo tài khoản.', 401); }
  if (b.v === 'doi') { if (!H64.test(b.moi || '')) throw new Loi('Mật khẩu mới chưa đúng dạng'); await ghi(b.moi, cu.ma); }
  return { ma: cu.ma };
}

export default {
  async scheduled(_, env) { console.log('viết sẵn', await vietSan(env)); },
  async fetch(req, env) {
    const o = req.headers.get('origin') || '', p = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: dau(o) });
    if (!WEB.includes(o)) return tra({ loi: 'Chỉ dùng từ web Học Tiếng Nhật' }, o, 403);
    try {
      if (p.pathname === '/nghia' && req.method === 'POST') return tra(await nghia(env, await req.json()), o);
      if (p.pathname === '/vidu' && req.method === 'POST') return tra(await viDu(env, await req.json()), o);
      if (p.pathname === '/bai') return tra(await bai(p.searchParams.get('u') || ''), o);
      if (p.pathname === '/kenh') return tra(await kenh(p.searchParams.get('k') || ''), o);
      if (p.pathname === '/nghe' && req.method === 'POST') return tra(await nghe(env, req), o);
      if (p.pathname === '/tk' && req.method === 'POST') return tra(await taiKhoan(env, await req.json()), o);
      if (p.pathname.startsWith('/so/')) return tra(await so(env, p.pathname.slice(4), req), o);
      return tra({ loi: 'Không có đường này' }, o, 404);
    } catch (e) {
      if (!(e instanceof Loi)) console.log(e.stack);
      return tra({ loi: e instanceof Loi ? e.message : 'Máy chủ gặp lỗi, thử lại sau' }, o, e.st || 500);
    }
  },
};
