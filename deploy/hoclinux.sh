#!/usr/bin/env bash
# Lệnh quản lý website. Script cài tạo sẵn lệnh tắt: sudo hoclinux
set -euo pipefail

REPO="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/.." && pwd -P)"
APP="$(dirname "$REPO")"

huong_dan() {
  cat <<H
Cách dùng: sudo hoclinux <lệnh>

  status            Xem website, bản đang chạy, dung lượng
  logs [loại]       Theo dõi log: access (mặc định), error hoặc deploy
  update            Lấy mã mới từ GitHub, build và đưa lên
  releases          Liệt kê các bản đang giữ
  rollback [bản]    Quay lại bản liền trước, hoặc bản được chỉ định
  restart           Kiểm tra cấu hình rồi nạp lại Nginx

Thư mục ứng dụng: $APP
H
}

[[ $# -gt 0 ]] || { huong_dan; exit 0; }
[[ $EUID -eq 0 ]] || { echo "Hãy chạy bằng sudo."; exit 1; }

dang_chay() { basename "$(readlink -f "$APP/current")"; }
cac_ban() { find "$APP/releases" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r; }

case "$1" in
  status)
    mien="$(awk '$1 == "server_name" { sub(/;/, "", $2); print $2; exit }' "$APP/config/nginx.conf")"
    if grep -q 'listen 443' "$APP/config/nginx.conf"; then url="https://$mien/"; cong=443; else url="http://$mien/"; cong=80; fi
    ma="$(curl -s -m 10 --noproxy "$mien" --resolve "$mien:$cong:127.0.0.1" -o /dev/null -w '%{http_code}' "$url" || true)"
    echo "Website:      $url trả về $ma"
    echo "Bản đang chạy: $(dang_chay)"
    echo "Dung lượng:   $(du -sh "$APP" | cut -f1), riêng logs $(du -sh "$APP/logs" | cut -f1)"
    chung_chi="/etc/letsencrypt/live/$mien/fullchain.pem"
    if [[ -f $chung_chi ]]; then echo "HTTPS đến:    $(date -d "$(openssl x509 -enddate -noout -in "$chung_chi" | cut -d= -f2)" '+%F')"; fi
    [[ $ma == 200 ]] || { echo "Website chưa ổn. Xem: sudo hoclinux logs error"; exit 1; }
    ;;
  logs)
    loai="${2:-access}"
    case "$loai" in access | error | deploy) ;; *) echo "Loại log: access, error hoặc deploy"; exit 1 ;; esac
    echo "$APP/logs/$loai.log (Ctrl+C để thoát)"
    exec tail -n 50 -F "$APP/logs/$loai.log"
    ;;
  update) exec bash "$REPO/deploy/update.sh" ;;
  releases)
    nay="$(dang_chay)"
    cac_ban | while read -r b; do if [[ $b == "$nay" ]]; then echo "$b  đang chạy"; else echo "$b"; fi; done
    ;;
  rollback)
    nay="$(dang_chay)"
    dich="${2:-$(cac_ban | awk -v n="$nay" '$0 < n { print; exit }')}"
    [[ -n $dich ]] || { echo "Không còn bản nào cũ hơn $nay."; exit 1; }
    [[ $dich =~ ^[0-9]{8}-[0-9]{6}$ && -d $APP/releases/$dich ]] || { echo "Không có bản '$dich'. Xem: sudo hoclinux releases"; exit 1; }
    ln -sfn "$APP/releases/$dich" "$APP/current.moi"
    mv -T "$APP/current.moi" "$APP/current"
    echo "$(date '+%F %T') chuyển từ bản $nay về bản $dich" | tee -a "$APP/logs/deploy.log"
    ;;
  restart)
    nginx -t
    if systemctl is-active --quiet nginx 2>/dev/null; then systemctl reload nginx; else nginx -s reload; fi
    echo "Đã nạp lại Nginx."
    ;;
  *) huong_dan; exit 1 ;;
esac
