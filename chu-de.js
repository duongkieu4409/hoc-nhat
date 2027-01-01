// Bài theo chủ đề: lời nhờ AI viết và phần lọc lại. Web (khoá Gemini riêng) và máy chủ dùng chung.
import { goc, gan, moc } from './hoc.js';
const KANA = /^[ぁ-んァ-ヶー]+$/, HAN = /[一-龯々]/, NHAT = /[ぁ-んァ-ヶ一-龯々]/;

export const hoiBai = (ten) => `Bạn là người Việt giỏi tiếng Nhật, đang nói chuyện trực tiếp, giải thích một chủ đề cho người Nhật nghe. Chủ đề: ${JSON.stringify(ten)}. Nếu chủ đề không nói rõ nước nào thì nói về Việt Nam, chỗ nào hợp thì so với Nhật.
Viết một bài tiếng Nhật liền mạch gồm đúng 16 câu:
- Chỉ một người giải thích từ đầu đến cuối. Không hỏi đáp, không hội thoại, không gọi người nghe.
- Văn です/ます. Mỗi mục đúng một câu, dài 30 đến 60 chữ, kết thúc bằng 。
- Chỉ dùng từ người Nhật nói miệng hằng ngày (kaiwa), chọn từ hơi khó, N3 đến N1, mà vẫn hay nói: 恒例, 欠かせない, 伸び放題, 片付ける, ばらばら, ずれる, 顔を合わせる. Tránh từ văn viết như 慣習, 近年, かつて, 営む, 重んじる, 〜に応じて; thay bằng 習慣, 最近, 昔, する, 大事にする, 〜によって.
- Từ văn viết nào không thay được thì ghi vào "vv": "w" là từ đó dạng từ điển, "noi" là cách nói hằng ngày, mỗi cụm chữ Hán viết kèm cách đọc dạng [漢字:かんじ]. Không có thì để mảng rỗng.
- Mở đầu nói chủ đề là gì, rồi đi vào chi tiết cụ thể, lý do, khác nhau giữa các vùng hay xưa và nay, kết bằng ý nghĩa ngày nay.
- Chỉ viết điều biết chắc. Không bịa số liệu, năm, tên người.
- Tên riêng tiếng Việt viết bằng katakana trong 「」. Không ghi cách đọc trong ngoặc.
Mẫu giọng văn: 普段は離れて暮らしている親戚も集まるので、久しぶりに顔を合わせるいい機会にもなっています。 = Họ hàng ngày thường ở xa cũng về, nên đây còn là dịp để lâu lâu gặp nhau.
"v": bản dịch tiếng Việt tự nhiên, đủ ý. "mt": tóm tắt bài bằng tiếng Việt, dưới 12 từ.
"tu": 20 từ hoặc cụm khó nhất có trong bài: "w" dạng từ điển, "r" cách đọc hiragana của cả cụm, "m" nghĩa tiếng Việt ngắn hợp với bài.
Chỉ trả JSON: {"mt":"","cau":[{"c":"câu tiếng Nhật","v":"bản dịch"}],"tu":[{"w":"","r":"","m":""}],"vv":[{"w":"","noi":""}]}`;
export const hoiSoatBai = (cau) => `あなたは厳しい日本語の校閲者です。ベトナム人が書いた次の説明文を一文ずつ審査してください。
これは話し言葉の説明です。直す条件: 文法の間違い、会話で使わない硬い書き言葉、不自然な語の組み合わせ、意味が通らない、明らかな事実の誤り、ベトナム語訳が文の意味と合わない。
${cau.map((x, i) => `${i + 1}. ${x.c} ＝ ${x.v}`).join('\n')}
直す必要がある文だけ、直した一文(です・ます)とベトナム語訳を返す。問題がなければ空の配列。
JSONだけ返す: {"sua":[{"i":1,"c":"直した文","v":"bản dịch tiếng Việt"}]}`;
export const hoiDoc = (ru) => `次の文の漢字には [漢字:読み] の形で読みが付いています。文脈に合わない読みと、「?」になっている読みだけを直してください。例: 日本 は にほん、家系図 は かけいず、親同士 の 親 は おや。
${ru.map((x, i) => `${i + 1}. ${x}`).join('\n')}
"w" は文にある漢字の部分をそのまま、"r" はその部分だけのひらがな。「?」は全部答える。正しい読みは書かない。
JSONだけ返す: {"sua":[{"i":1,"w":"漢字","r":"かな"}]}`;

const cau1 = (x) => ({ c: String(x?.c || '').replace(/[（(][ぁ-んァ-ヶー・\s]+[）)]/g, '').replace(/[[\]\s]/g, '').slice(0, 160), v: String(x?.v || '').trim().slice(0, 400) });
const cauDuoc = (x) => /[ぁ-ん]/.test(x.c) && /。$/.test(x.c) && x.v && !NHAT.test(x.v);
export function locBai(d) {
  const co = new Set(), cau = (Array.isArray(d?.cau) ? d.cau : []).map(cau1).filter((x) => cauDuoc(x) && !co.has(x.c) && co.add(x.c)).slice(0, 24);
  if (cau.length < 12) throw new Error('AI viết chưa đủ câu');
  const tu = (Array.isArray(d.tu) ? d.tu : []).map((x) => ({ w: String(x?.w || '').trim().slice(0, 30), r: String(x?.r || '').replace(/[\s・〜～]/g, ''), m: String(x?.m || '').trim().slice(0, 120) })).filter((x) => NHAT.test(x.w) && KANA.test(x.r) && x.m && !NHAT.test(x.m));
  return { mt: String(d.mt || '').trim().slice(0, 90), cau, tu, vv: Object.fromEntries((Array.isArray(d.vv) ? d.vv : []).map((x) => [String(x?.w || '').trim().slice(0, 30), String(x?.noi || '').trim().slice(0, 40)]).filter(([w, n]) => NHAT.test(w) && NHAT.test(n) && w !== n)) };
}
export function suaBai(b, d) {
  (Array.isArray(d?.sua) ? d.sua : []).forEach((x) => { const y = cau1(x), i = +x?.i - 1; if (b.cau[i] && cauDuoc(y)) b.cau[i] = y; });
  return b;
}
// Từ, cụm soạn riêng cho bài: chỉ giữ thứ có thật trong câu. Trả [từ, đọc, nghĩa, câu số]
export const cumBai = (tu, cau) => { const co = new Set(); return tu.map((x) => [x.w, x.r, x.m, cau.findIndex((c) => c.includes(goc(x.w.replace(/^[〜～]/, ''))))]).filter((x) => x[3] >= 0 && !co.has(x[0]) && co.add(x[0])); };
// Chữ Hán chưa có cách đọc thì đánh dấu ? để hỏi; hỏi xong còn ? thì bỏ dấu
export const danhDau = (ru) => ru.replace(/\[[^\]]+\]|[一-龯々]+/g, (x) => (x[0] === '[' ? x : `[${x}:?]`));
export const boDau = (ru) => ru.replace(/\[([^:\]]+):\?\]/g, '$1');
// Thay cách đọc của w trong chuỗi có cách đọc, chỉ khi w khớp trọn các mảnh
export function suaRu(ru, w, r) {
  if (!HAN.test(w) || !/^[ぁ-んー]+$/.test(r)) return ru;
  const m = ru.match(/\[[^\]]+\]|[^[]/g) || [], g = m.map((x) => moc(x)); let h = '';
  for (let i = 0; i < m.length;) { let s = '', j = i; while (j < m.length && s.length < w.length) s += g[j++]; if (s === w) { h += gan(w, r); i = j; } else h += m[i++]; }
  return h;
}
