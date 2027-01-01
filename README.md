# Học Tiếng Nhật

Sổ từ vựng và câu tiếng Nhật do người học tự nhập: https://duongkieu4409.github.io/hoc-nhat/

- `index.html`, `app.js`, `hoc.js`, `web.css`: web, không cần bước đóng gói.
- `du-lieu/`: từ điển để tra nghĩa, cách đọc, trọng âm khi gõ từ. Không có bài học soạn sẵn.
- `tach/`: bộ tách từ tiếng Nhật chạy ngay trên trình duyệt.
- `docanh.js`, `docanh/`: đọc chữ trong ảnh ngay trên trình duyệt, ảnh không gửi đi đâu (trừ khi người học đã dán khoá Gemini).
- `am/n`, `am/k`: giọng nữ, giọng nam cho các từ có trong từ điển N2, N1. Từ khác và câu dùng giọng của máy.
- `may-chu/`: máy chủ Cloudflare (tài khoản, sổ học, dịch nghĩa, đọc bài báo, tin của đài Nhật, nghe video). Chạy thử bằng `npx wrangler dev`, đăng bằng `npx wrangler deploy` trong thư mục này. Mật khẩu được băm ở trình duyệt rồi băm lần nữa ở máy chủ, không lưu bản gốc.
- `kiem-tra.mjs`: kiểm tra phần tính toán, chạy `node --test kiem-tra.mjs`.

## Nguồn

- Từ điển N2, N1: [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) (MIT), dựa trên tanos.co.uk.
- Trọng âm: [Kanjium](https://github.com/mifunetoshiro/kanjium) của Uros O. (CC BY-SA 4.0). `du-lieu/trong-am.txt` là bản rút gọn, cùng giấy phép.
- Đọc ảnh: [Tesseract.js](https://github.com/naptha/tesseract.js) và dữ liệu chữ Nhật, chữ Việt của Tesseract (Apache 2.0).
- Tách từ: [kuromoji.js](https://github.com/takuyaa/kuromoji.js) (Apache 2.0), từ điển IPADIC.
