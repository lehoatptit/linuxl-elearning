# Học Linux

Website học Linux bằng tiếng Việt: lộ trình 95 bài theo khung LPIC-1 (bản 5.0) và LPIC-2 (bản 4.5), viết bằng React và Vite.

| Trang | Địa chỉ | Mã nguồn |
|---|---|---|
| Trang chủ | `/` | `src/pages/TrangChu.jsx` |
| Lộ trình | `/lo-trinh/` | `src/pages/LoTrinh.jsx` |
| Phòng lab | `/phong-lab/` | `src/pages/PhongLab.jsx` |
| Đăng nhập, đăng ký, tài khoản | `/dang-nhap/`, `/dang-ky/`, `/tai-khoan/` | `src/pages/TaiKhoan.jsx` |
| Quyền riêng tư, điều khoản | `/quyen-rieng-tu/`, `/dieu-khoan/` | `quyen-rieng-tu/`, `dieu-khoan/` |

Máy chủ tài khoản nằm trong `server/`, dùng Node.js và PostgreSQL.

Nội dung 95 bài nằm trong `src/data/lo-trinh.json`.

## Hiện trạng

- Cả 95 bài đều có lab: 90 lab làm trên máy Linux thật và tự động chấm, 5 bài làm bằng câu hỏi tình huống.
- Máy lab là Debian 12, chạy ngay trong trình duyệt người học bằng [v86](https://github.com/copy/v86). Server chỉ phục vụ file tĩnh, không chạy lệnh nào của người học.
- Máy lab không có Internet. Đóng trang là mất mọi thay đổi trong máy.
- Học không cần tài khoản, tiến độ lưu trong trình duyệt. Khi đăng nhập, tiến độ được lưu trong PostgreSQL và dùng được trên mọi máy.
- Website chưa gửi được email, nên chưa xác minh email và chưa có nút "Quên mật khẩu". Người quản trị đặt mật khẩu tạm bằng `hoclinux reset-password`.

## Triển khai lên Ubuntu 22.04 hoặc 24.04

1. Ở nơi quản lý tên miền, tạo bản ghi `A` cho `linux.tramsacgan.com` trỏ về IP của server.
2. Tài khoản cần một container PostgreSQL đang chạy trên server và Docker có lệnh `docker compose`. Không có thì website vẫn chạy, chỉ thiếu đăng nhập.
3. Trên server:

```bash
sudo apt update && sudo apt install -y git
sudo mkdir -p /app/linux-elearning
sudo git clone --single-branch https://github.com/lehoatptit/linuxl-elearning.git /app/linux-elearning/source
sudo DOMAIN=linux.tramsacgan.com EMAIL=email-cua-ban@example.com bash /app/linux-elearning/source/deploy/install.sh
```

`EMAIL` dùng để đăng ký chứng chỉ Let's Encrypt. Khi chạy với `EMAIL`, bạn đồng ý điều khoản của Let's Encrypt. Bỏ trống thì website chạy bằng HTTP.

Script tạo riêng database `hoclinux` và user `hoclinux`, không đụng tới database khác. Nếu server có nhiều container PostgreSQL, thêm `DB_CONTAINER=tên-container` vào trước `bash`.

Nếu tường lửa UFW đang bật, script mở cổng 80 và 443. Nếu cổng 80 hoặc 443 đang có chương trình khác Nginx dùng, script dừng lại trước khi cài.

### Thư mục ứng dụng

```
/app/linux-elearning/
├── source/     mã nguồn, lấy từ GitHub
├── current     liên kết tới bản đang chạy
├── releases/   5 bản build gần nhất
├── logs/       access.log, error.log, api.log, deploy.log
├── config/     nginx.conf, và app.env chứa mật khẩu database, khóa Google
├── backup/     bản sao lưu database
├── may-ao/    máy lab, khoảng 390 MB, trình duyệt người học tải từ đây
├── node/       Node.js dùng riêng cho việc build
├── acme/       file xác thực khi gia hạn HTTPS
└── cache/      bộ nhớ đệm của npm
```

Vài file buộc phải nằm ngoài thư mục này vì hệ điều hành đọc ở chỗ cố định: liên kết và phần cấu hình chung trong `/etc/nginx`, lịch xoay log ở `/etc/logrotate.d/linux-elearning`, chứng chỉ ở `/etc/letsencrypt`, và lệnh tắt `/usr/local/bin/hoclinux`.

Dữ liệu tài khoản nằm trong container PostgreSQL. Máy chủ tài khoản là container `hoclinux-api`, chỉ mở ở `127.0.0.1:8189`.

Logs được xoay mỗi ngày, nén lại và giữ 30 lần gần nhất.

### Bật đăng nhập Google

Làm sau khi website đã chạy bằng HTTPS.

1. Mở [Google Auth Platform](https://console.cloud.google.com/auth/overview), tạo hoặc chọn một project.
2. Ở trang [Branding](https://console.cloud.google.com/auth/branding), điền tên ứng dụng, email hỗ trợ và các địa chỉ:
   - Trang chủ: `https://linux.tramsacgan.com/`
   - Quyền riêng tư: `https://linux.tramsacgan.com/quyen-rieng-tu/`
   - Điều khoản: `https://linux.tramsacgan.com/dieu-khoan/`
   - Authorized domain: `tramsacgan.com`
3. Ở trang [Audience](https://console.cloud.google.com/auth/audience), chọn External rồi bấm Publish app.
4. Ở trang [Clients](https://console.cloud.google.com/auth/clients), tạo client loại Web application. Ô Authorized redirect URIs phải đúng từng ký tự:

   ```
   https://linux.tramsacgan.com/api/auth/google/callback
   ```

5. Trên server, chạy `sudo nano /app/linux-elearning/config/app.env`, điền `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET`. Điền thêm `CONTACT_EMAIL` để hiện email liên hệ ở trang quyền riêng tư.
6. Chạy `sudo hoclinux restart`. Nút "Tiếp tục với Google" sẽ hiện ở trang đăng nhập.

Không đưa `app.env` lên GitHub.

### Vận hành

```bash
sudo hoclinux status          # website, bản đang chạy, dung lượng, hạn HTTPS
sudo hoclinux logs            # theo dõi lượt truy cập
sudo hoclinux logs error      # theo dõi lỗi của Nginx
sudo hoclinux logs api        # theo dõi máy chủ tài khoản
sudo hoclinux logs deploy     # lịch sử cập nhật
sudo hoclinux update          # lấy mã mới, build và đưa lên
sudo hoclinux releases        # các bản đang giữ
sudo hoclinux rollback        # quay lại bản liền trước
sudo hoclinux restart         # nạp lại Nginx và app.env
sudo hoclinux backup          # sao lưu database, giữ 14 bản
sudo hoclinux reset-password ban@example.com   # đặt mật khẩu tạm
```

Sao lưu tự động lúc 3 giờ sáng mỗi ngày:

```bash
echo '0 3 * * * root /usr/local/bin/hoclinux backup >/dev/null' | sudo tee /etc/cron.d/hoclinux-backup
```

Khôi phục một bản sao lưu sẽ thay toàn bộ dữ liệu tài khoản hiện có:

```bash
sudo sh -c 'docker exec -i TEN_CONTAINER_POSTGRES sh -c "pg_restore --clean --if-exists -U \$POSTGRES_USER -d hoclinux" < /app/linux-elearning/backup/TEN_FILE.dump'
```

Đừng sửa trực tiếp `config/nginx.conf`, vì lần chạy `install.sh` sau sẽ ghi đè. Hãy sửa các file trong `deploy/` rồi đẩy lên GitHub.

### Server đã có proxy khác

Nếu Nginx cài trực tiếp trên server đang giữ cổng 80 và 443, `install.sh` chỉ thêm một website mới. Nếu hai cổng này thuộc về Docker, Traefik hoặc Nginx Proxy Manager, script sẽ dừng trước khi cài. Khi đó proxy cần phục vụ file tĩnh trong `current/web` và chuyển `/api/` tới `127.0.0.1:8189`.

## Phát triển

Cần Node.js 22.12 trở lên.

```bash
npm ci
npm run dev      # chạy thử trên máy
npm test         # kiểm tra dữ liệu lộ trình và máy chủ tài khoản
npm run build    # tạo thư mục dist/
```

Phần tài khoản khi chạy trên máy: chạy `npm ci --prefix server`, tạo file `.env` có `DATABASE_URL=...` và `PUBLIC_URL=http://localhost:5173`, rồi `npm run server`. Kiểm tra máy chủ tài khoản cần `TEST_DATABASE_URL` trỏ tới một database trống, không có thì phần đó được bỏ qua.

Website không liên kết với Linux Professional Institute.
