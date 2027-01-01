# Học Linux

Website học Linux bằng tiếng Việt: lộ trình 95 bài theo khung LPIC-1 (bản 5.0) và LPIC-2 (bản 4.5), viết bằng React và Vite.

| Trang | Địa chỉ | Mã nguồn |
|---|---|---|
| Trang chủ | `/` | `src/pages/TrangChu.jsx` |
| Lộ trình | `/lo-trinh/` | `src/pages/LoTrinh.jsx` |
| Phòng lab | `/phong-lab/` | `src/pages/PhongLab.jsx` |

Nội dung 95 bài nằm trong `src/data/lo-trinh.json`.

## Hiện trạng

- Lab "Website báo lỗi 403" dùng terminal mô phỏng chạy trong trình duyệt. Chưa có sandbox thật trên server.
- Các bài khác mới có đề cương, đề lab và tiêu chí chấm.
- Chưa có tài khoản. Tiến độ học lưu trong trình duyệt của từng người.

## Triển khai lên Ubuntu 22.04 hoặc 24.04

1. Ở nơi quản lý tên miền, tạo bản ghi `A` cho `linux.tramsacgan.com` trỏ về IP của server.
2. Trên server:

```bash
sudo apt update && sudo apt install -y git
git clone https://github.com/lehoatptit/linuxl-elearning.git
cd linuxl-elearning
sudo DOMAIN=linux.tramsacgan.com EMAIL=email-cua-ban@example.com bash deploy/install.sh
```

`EMAIL` dùng để đăng ký chứng chỉ Let's Encrypt. Khi chạy với `EMAIL`, bạn đồng ý điều khoản của Let's Encrypt. Bỏ trống thì website chạy bằng HTTP.

Script cài Nginx và Certbot, tải Node.js 22 vào `/opt/linux-elearning`, build website rồi bật HTTPS. Nếu tường lửa UFW đang bật, script mở cổng 80 và 443. Nếu cổng 80 hoặc 443 đang có chương trình khác Nginx dùng, script dừng lại trước khi cài.

### Cập nhật

```bash
sudo bash deploy/update.sh
```

### Quay lại bản trước

Server giữ 5 bản gần nhất trong `/var/www/linux-elearning/releases`.

```bash
ls /var/www/linux-elearning/releases
sudo ln -sfn /var/www/linux-elearning/releases/TEN_BAN /var/www/linux-elearning/current
```

### Server đã có website khác

Nếu Nginx cài trực tiếp trên server đang giữ cổng 80 và 443, `install.sh` chỉ thêm một website mới.

Nếu cổng 80 và 443 thuộc về Docker, Traefik hoặc Nginx Proxy Manager, hãy chạy website bằng Docker:

```bash
docker compose up -d --build
```

Website mở ở `127.0.0.1:8088`. Đổi cổng bằng `PORT=8090 docker compose up -d`. Sau đó trỏ `linux.tramsacgan.com` vào cổng này trong proxy có sẵn. Nếu proxy chạy trong container thì nó không thấy `127.0.0.1` của server: hãy nối service `web` vào cùng mạng Docker với proxy và trỏ tới `web:80`.

## Phát triển

Cần Node.js 22.12 trở lên.

```bash
npm ci
npm run dev      # chạy thử trên máy
npm test         # kiểm tra dữ liệu lộ trình
npm run build    # tạo thư mục dist/
```

Website không liên kết với Linux Professional Institute.
