# Học Nhật Mỗi Ngày

Web học từ vựng, câu N2 và N1: https://duongkieu4409.github.io/hoc-nhat/

- `index.html`, `app.js`, `hoc.js`, `web.css`: web, không cần bước đóng gói.
- `du-lieu/`: từ N2, N1 kèm câu và trọng âm.
- `tach/`: bộ tách từ tiếng Nhật chạy ngay trên trình duyệt.
- `am/n`, `am/k`: giọng nữ, giọng nam. GitHub tự tạo file còn thiếu khi `du-lieu/tu.json` đổi (`.github/workflows/tao-am.yml`).
- `may-chu/`: máy chủ Cloudflare (dịch nghĩa, đọc bài báo, tin của đài Nhật, nghe video, sổ học). Đăng lại bằng `npx wrangler deploy` trong thư mục này.
- `kiem-tra.mjs`: kiểm tra phần tính toán, chạy `node --test kiem-tra.mjs`.

## Nguồn

- Danh sách N2, N1: [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) (MIT), dựa trên tanos.co.uk.
- Trọng âm: [Kanjium](https://github.com/mifunetoshiro/kanjium) của Uros O. (CC BY-SA 4.0). `du-lieu/trong-am.txt` là bản rút gọn, cùng giấy phép.
- Tách từ: [kuromoji.js](https://github.com/takuyaa/kuromoji.js) (Apache 2.0), từ điển IPADIC.
