// Đọc chữ trong ảnh ngay trên máy người học: một lượt tiếng Nhật, một lượt tiếng Việt, rồi ghép theo từng dòng
const NHAT = /[ぁ-んァ-ヶ一-龯々]/, CHAC = /[ぁ-んァ-ヶ一-龯々]/g;
const sach = (s) => s.replace(/^[^\p{L}\p{N}"“(]+/u, '').trim(), tb = (a) => a.reduce((x, y) => x + y.c, 0) / (a.length || 1);
// jp, vi: [{c: độ chắc, y0, y1, w: [{t, c, x0, x1}]}]. Trả chữ, mỗi mục một dòng
export function ghepDong(jp, vi) {
  const ra = [];
  const viet = (l) => { const s = sach(l.w.map((x) => x.t).join(' ')), cu = ra.at(-1); if (!/\p{L}{2}/u.test(s) || tb(l.w) < 60) return; if (cu && /^\p{Ll}/u.test(s) && /\p{Script=Latin}/u.test(cu.s) && l.y0 - cu.y1 < (l.y1 - l.y0) * 1.5) { cu.s += ' ' + s; cu.y1 = l.y1; } else ra.push({ s, y1: l.y1 }); };
  const dung = new Set();
  for (const j of jp) {
    const v = vi.find((x) => !dung.has(x) && Math.min(x.y1, j.y1) - Math.max(x.y0, j.y0) > 0.5 * Math.min(x.y1 - x.y0, j.y1 - j.y0)); if (v) dung.add(v);
    let cuoi = j.w.findLastIndex((x) => NHAT.test(x.t) && x.c >= 40); while (j.w[cuoi + 1] && /^[)）」』。、．！？!?…]+/.test(j.w[cuoi + 1].t)) cuoi++;
    const dau = j.w.slice(0, cuoi + 1), chu = dau.map((x) => x.t).join('').replace(/^[。、・･.,*•●○■□◆→\-–—ー\s]+/, ''), han = chu.match(CHAC) || [];
    const laNhat = tb(dau.filter((x) => NHAT.test(x.t))) >= 55 && han.length >= 0.4 * chu.replace(/[\s。、()（）「」:：]/g, '').length && (han.length > 1 || (/[一-龯]/.test(chu) && !/^[一二十卜口工]$/.test(chu)));
    if (!laNhat) { if (v) viet(v); continue; }
    if (/^["“”]/.test(chu) && /(…|\.\.)$/.test(chu)) continue; // câu trích bị cắt cụt
    const x1 = dau.at(-1).x1, sau = v ? v.w.filter((x) => x.x0 >= x1 - 6) : [], ng = sach(sau.map((x) => x.t).join(' ').replace(/^[^\p{L}]+/u, ''));
    const s = chu.replace(/^N[+＋]/, '').replace(/[:：]$/, ''); ra.push({ s: /\p{L}{2}/u.test(ng) && tb(sau) >= 60 ? `${s}: ${ng}` : s, y1: j.y1 });
  }
  return ra.map((x) => x.s).join('\n');
}
// Ảnh về đen trắng, nền sáng chữ tối, cỡ vừa đủ to để đọc
async function veAnh(f) {
  const b = await createImageBitmap(f).catch(() => { throw new Error('Không mở được ảnh này, thử lưu lại thành JPG hoặc PNG'); });
  const tl = Math.min(3, Math.max(0.2, 1800 / b.width), 6000 / b.height, Math.sqrt(12e6 / (b.width * b.height))), c = document.createElement('canvas'); c.width = Math.round(b.width * tl); c.height = Math.round(b.height * tl);
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data; let tong = 0; for (let i = 0; i < a.length; i += 4) { a[i] = a[i + 1] = a[i + 2] = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; tong += a[i]; }
  if (tong / (a.length / 4) < 110) for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = 255 - a[i];
  g.putImageData(d, 0, 0); return c;
}
const may = {}, url = (p) => new URL('docanh/' + p, location.href.split('#')[0]).href;
const taiMay = (l) => (may[l] ??= import('./docanh/tesseract.esm.min.js').then((m) => (m.createWorker || m.default.createWorker)(l, 1, { workerPath: url('worker.min.js'), corePath: url('tesseract-core-simd-lstm.wasm.js'), langPath: url('').replace(/\/$/, ''), gzip: true })).catch(() => { delete may[l]; throw new Error('Chưa tải được bộ đọc ảnh, kiểm tra mạng rồi thử lại'); }));
export async function docAnh(f) {
  const c = await veAnh(f), doc = async (l) => { const w = await taiMay(l), r = await w.recognize(c, {}, { blocks: true, text: false }); return (r.data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((x) => ({ y0: x.bbox.y0, y1: x.bbox.y1, w: x.words.map((y) => ({ t: y.text, c: y.confidence, x0: y.bbox.x0, x1: y.bbox.x1 })) })); };
  const [jp, vi] = await Promise.all([doc('jpn'), doc('vie')]); return ghepDong(jp, vi);
}
