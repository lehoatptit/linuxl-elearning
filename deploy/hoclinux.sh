#!/usr/bin/env bash
# Lệnh quản lý website. Script cài tạo sẵn lệnh tắt: sudo hoclinux
set -euo pipefail

REPO="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/.." && pwd -P)"
APP="$(dirname "$REPO")"

. "$REPO/deploy/api.sh"
. "$REPO/deploy/may-ao.sh"

huong_dan() {
  cat <<H
Cách dùng: sudo hoclinux <lệnh>

  status            Xem website, bản đang chạy, dung lượng
  logs [loại]       Theo dõi log: access (mặc định), error, api hoặc deploy
  update            Lấy mã mới từ GitHub, build và đưa lên
  releases          Liệt kê các bản đang giữ
  rollback [bản]    Quay lại bản liền trước, hoặc bản được chỉ định
  restart           Nạp lại Nginx và config/app.env
  backup            Sao lưu database vào thư mục backup, giữ 14 bản
  reset-password <email>   Đặt mật khẩu tạm cho một tài khoản

Thư mục ứng dụng: $APP
H
}

[[ $# -gt 0 ]] || { huong_dan; exit 0; }
[[ $EUID -eq 0 ]] || { echo "Hãy chạy bằng sudo."; exit 1; }

dang_chay() { basename "$(readlink -f "$APP/current")"; }
cac_ban() { find "$APP/releases" -mindepth 1 -maxdepth 1 -type d -exec test -d '{}/web' ';' -printf '%f\n' | sort -r; }
can_tai_khoan() { co_tai_khoan || { echo "Chưa bật tài khoản. Hãy chạy lại deploy/install.sh với DB_CONTAINER."; exit 1; }; }

case "$1" in
  status)
    mien="$(awk '$1 == "server_name" { sub(/;/, "", $2); print $2; exit }' "$APP/config/nginx.conf")"
    if grep -q 'listen 443' "$APP/config/nginx.conf"; then url="https://$mien/"; cong=443; else url="http://$mien/"; cong=80; fi
    ma="$(curl -s -m 10 --noproxy "$mien" --resolve "$mien:$cong:127.0.0.1" -o /dev/null -w '%{http_code}' "$url" || true)"
    echo "Website:      $url trả về $ma"
    echo "Bản đang chạy: $(dang_chay)"
    echo "Dung lượng:   $(du -sh "$APP" | cut -f1), riêng logs $(du -sh "$APP/logs" | cut -f1)"
    if [[ -f $APP/may-ao/$MAY_BAN/may.bin.zst ]]; then echo "Máy lab:      đã có bản $MAY_BAN"; else echo "Máy lab:      chưa tải. Chạy: sudo hoclinux update"; fi
    chung_chi="/etc/letsencrypt/live/$mien/fullchain.pem"
    if [[ -f $chung_chi ]]; then echo "HTTPS đến:    $(date -d "$(openssl x509 -enddate -noout -in "$chung_chi" | cut -d= -f2)" '+%F')"; fi
    if co_tai_khoan; then
      api="$(curl -s -m 10 --noproxy "$mien" --resolve "$mien:$cong:127.0.0.1" -o /dev/null -w '%{http_code}' "${url}api/health" || true)"
      if [[ $api == 200 ]]; then echo "Tài khoản:    đang chạy"; else echo "Tài khoản:    lỗi $api. Xem: sudo hoclinux logs api"; fi
      if [[ -n $(doc_env GOOGLE_CLIENT_ID) && -n $(doc_env GOOGLE_CLIENT_SECRET) ]]; then echo "Google:       đã bật"; else echo "Google:       chưa bật, thiếu GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET"; fi
      [[ $api == 200 ]] || exit 1
    else
      echo "Tài khoản:    chưa bật"
    fi
    [[ $ma == 200 ]] || { echo "Website chưa ổn. Xem: sudo hoclinux logs error"; exit 1; }
    ;;
  logs)
    loai="${2:-access}"
    case "$loai" in access | error | api | deploy) ;; *) echo "Loại log: access, error, api hoặc deploy"; exit 1 ;; esac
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
    if co_tai_khoan; then api_chay "$dich" || { api_chay "$nay" || true; echo "Chưa quay lại được, giữ nguyên bản $nay."; exit 1; }; fi
    ln -sfn "$APP/releases/$dich" "$APP/current.moi"
    mv -T "$APP/current.moi" "$APP/current"
    echo "$(date '+%F %T') chuyển từ bản $nay về bản $dich" | tee -a "$APP/logs/deploy.log"
    ;;
  restart)
    nginx -t
    if systemctl is-active --quiet nginx 2>/dev/null; then systemctl reload nginx; else nginx -s reload; fi
    if co_tai_khoan; then api_chay "$(dang_chay)"; fi
    echo "Đã nạp lại."
    ;;
  backup)
    can_tai_khoan
    install -d -m 700 "$APP/backup"
    tep="$APP/backup/hoclinux-$(date +%Y%m%d-%H%M%S).dump"
    umask 077
    docker exec "$(doc_env DB_CONTAINER)" sh -c 'exec pg_dump -Fc -U "${POSTGRES_USER:-postgres}" hoclinux' > "$tep.tam" || { rm -f "$tep.tam"; echo "Sao lưu thất bại."; exit 1; }
    mv "$tep.tam" "$tep"
    find "$APP/backup" -name 'hoclinux-*.dump' -printf '%p\n' | sort -r | tail -n +15 | while read -r t; do rm -f -- "$t"; done
    echo "Đã sao lưu: $tep"
    ;;
  reset-password)
    can_tai_khoan
    [[ -n ${2:-} ]] || { echo "Cách dùng: sudo hoclinux reset-password email"; exit 1; }
    docker exec hoclinux-api node /srv/server/dat-lai-mat-khau.js "$2"
    ;;
  *) huong_dan; exit 1 ;;
esac
