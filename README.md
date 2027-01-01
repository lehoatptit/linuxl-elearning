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
sudo mkdir -p /app/linux-elearning
sudo git clone https://github.com/lehoatptit/linuxl-elearning.git /app/linux-elearning/source
sudo DOMAIN=linux.tramsacgan.com EMAIL=email-cua-ban@example.com bash /app/linux-elearning/source/deploy/install.sh
```

`EMAIL` dùng để đăng ký chứng chỉ Let's Encrypt. Khi chạy với `EMAIL`, bạn đồng ý điều khoản của Let's Encrypt. Bỏ trống thì website chạy bằng HTTP.

Nếu tường lửa UFW đang bật, script mở cổng 80 và 443. Nếu cổng 80 hoặc 443 đang có chương trình khác Nginx dùng, script dừng lại trước khi cài.

### Thư mục ứng dụng

```
/app/linux-elearning/
├── source/     mã nguồn, lấy từ GitHub
├── current     liên kết tới bản đang chạy
├── releases/   5 bản build gần nhất
├── logs/       access.log, error.log, deploy.log
├── config/     nginx.conf của website
├── node/       Node.js dùng riêng cho việc build
├── acme/       file xác thực khi gia hạn HTTPS
└── cache/      bộ nhớ đệm của npm
```

Vài file buộc phải nằm ngoài thư mục này vì hệ điều hành đọc ở chỗ cố định: liên kết và phần cấu hình chung trong `/etc/nginx`, lịch xoay log ở `/etc/logrotate.d/linux-elearning`, chứng chỉ ở `/etc/letsencrypt`, và lệnh tắt `/usr/local/bin/hoclinux`.

Logs được xoay mỗi ngày, nén lại và giữ 30 lần gần nhất.

### Vận hành

```bash
sudo hoclinux status          # website, bản đang chạy, dung lượng, hạn HTTPS
sudo hoclinux logs            # theo dõi lượt truy cập
sudo hoclinux logs error      # theo dõi lỗi
sudo hoclinux logs deploy     # lịch sử cập nhật
sudo hoclinux update          # lấy mã mới, build và đưa lên
sudo hoclinux releases        # các bản đang giữ
sudo hoclinux rollback        # quay lại bản liền trước
sudo hoclinux restart         # nạp lại Nginx
```

Đừng sửa trực tiếp `config/nginx.conf`, vì lần chạy `install.sh` sau sẽ ghi đè. Hãy sửa các file trong `deploy/` rồi đẩy lên GitHub.

### Server đã có website khác

Nếu Nginx cài trực tiếp trên server đang giữ cổng 80 và 443, `install.sh` chỉ thêm một website mới.

Nếu cổng 80 và 443 thuộc về Docker, Traefik hoặc Nginx Proxy Manager, hãy chạy website bằng Docker:

```bash
cd /app/linux-elearning/source
sudo docker compose up -d --build
sed 's#__APP__#/app/linux-elearning#g' deploy/logrotate.conf | sudo tee /etc/logrotate.d/linux-elearning
```

Logs vẫn nằm trong `/app/linux-elearning/logs`. Lệnh `hoclinux` chỉ dùng cho cách cài bằng `install.sh`.

Website mở ở `127.0.0.1:8188`. Đổi cổng bằng `PORT=8190 docker compose up -d`. Sau đó trỏ `linux.tramsacgan.com` vào cổng này trong proxy có sẵn. Nếu proxy chạy trong container thì nó không thấy `127.0.0.1` của server: hãy nối service `web` vào cùng mạng Docker với proxy và trỏ tới `web:80`.

## Phát triển

Cần Node.js 22.12 trở lên.

```bash
npm ci
npm run dev      # chạy thử trên máy
npm test         # kiểm tra dữ liệu lộ trình
npm run build    # tạo thư mục dist/
```

Website không liên kết với Linux Professional Institute.
