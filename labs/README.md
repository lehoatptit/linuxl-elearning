# Nội dung lab

Mỗi file `.txt` chứa nhiều lab. Một lab gồm các dòng sau:

| Dòng | Ý nghĩa |
| --- | --- |
| `=== 104.5` | Bắt đầu lab của bài 104.5 |
| `~ ...` | Tình huống |
| `? ...` | Một dòng thông tin máy |
| `# ...` | Tên một bước. Các dòng thường bên dưới là giải thích, dòng `$ ...` là lệnh |
| `> ...` | Một gợi ý |
| `! ...` | Một lỗi hay gặp |
| `=chuan-bi` | Lệnh bash dựng tình huống, chạy bằng root khi mở máy |
| `=kiem Tên yêu cầu` | Lệnh bash chấm bài, chạy bằng root. Gọi `loi "lý do"` khi chưa đạt |
| `=giai` | Lời giải, chạy được nguyên văn trong terminal của người học |

Bài không cần máy thì dùng `=hoi Câu hỏi`, các dòng `[ ] sai`, `[x] đúng`, và `> giải thích`.

Các hàm có sẵn cho phần chuẩn bị và chấm bài nằm trong `scripts/dau.js`. Lệnh `/opt/hoclinux/o-dia.sh TEN MB` cắm thêm một ổ đĩa vào máy.

Sau khi sửa:

```bash
npm run lab:dong-bo                       # cập nhật trang lộ trình
MAY=/duong/dan/may-ao npm run lab:thu -- 104.5   # dựng, chấm, chạy lời giải, chấm lại
```

`MAY` là thư mục giải nén từ nhánh `may-ao`. Trên server, đó là `/app/linux-elearning/may-ao/1`.
