#!/usr/bin/env bash
# Cài website lên Ubuntu 22.04 hoặc 24.04. Toàn bộ ứng dụng nằm trong /app/linux-elearning.
#   sudo DOMAIN=linux.tramsacgan.com EMAIL=ban@example.com bash deploy/install.sh
# Tài khoản người học cần PostgreSQL chạy bằng Docker. Server có nhiều container PostgreSQL thì thêm DB_CONTAINER=tên.
# Chạy lại nhiều lần được. Script không đụng tới các website khác trong Nginx.
set -euo pipefail

DOMAIN="${DOMAIN:-linux.tramsacgan.com}"
EMAIL="${EMAIL:-}"
APP="${APP_DIR:-/app/linux-elearning}"
GIT_URL="${GIT_URL:-https://github.com/lehoatptit/linuxl-elearning.git}"
CHU=hoclinux
DB_CONTAINER="${DB_CONTAINER:-}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
CU=/var/www/linux-elearning

loi() { echo "LỖI: $*" >&2; exit 1; }
buoc() { echo; echo "== $*"; }

[[ $EUID -eq 0 ]] || loi "Hãy chạy bằng sudo."
[[ $DOMAIN =~ ^[a-zA-Z0-9.-]+$ ]] || loi "Tên miền không hợp lệ: $DOMAIN"
[[ $APP =~ ^/[a-zA-Z0-9._-]+(/[a-zA-Z0-9._-]+)+$ && $APP != *..* ]] || loi "APP_DIR phải là một thư mục riêng, ví dụ /app/linux-elearning."
. /etc/os-release
[[ $ID == ubuntu && ( $VERSION_ID == 22.04 || $VERSION_ID == 24.04 ) ]] || loi "Script này viết cho Ubuntu 22.04 và 24.04, máy này là $PRETTY_NAME."

buoc "Kiểm tra cổng 80 và 443"
command -v ss >/dev/null || { apt-get update -qq; apt-get install -y -qq iproute2 >/dev/null; }
for cong in 80 443; do
  dang_dung="$(ss -Hltnp "sport = :$cong" || true)"
  if [[ -n $dang_dung && $dang_dung != *'"nginx"'* ]] || { [[ -n $dang_dung ]] && ! command -v nginx >/dev/null; }; then
    echo "$dang_dung"
    loi "Cổng $cong đang được chương trình khác dùng nên chưa cài gì. Xem mục \"Server đã có proxy khác\" trong README.md."
  fi
done

buoc "Cài Nginx, Certbot và logrotate"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nginx certbot curl ca-certificates xz-utils git logrotate >/dev/null

trung="$(grep -RlE "server_name[^;]*[[:space:]]${DOMAIN//./\\.}[[:space:];]" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | grep -v linux-elearning || true)"
[[ -z $trung ]] || loi "$DOMAIN đã được khai báo ở: $trung"

buoc "Chuẩn bị $APP"
mkdir -p "$APP"/{releases,config,acme,cache}
install -d -m 750 -o root -g adm "$APP/logs"
id "$CHU" &>/dev/null || useradd --system --user-group --no-create-home --home-dir "$APP/cache" --shell /usr/sbin/nologin "$CHU"
chown "$CHU:$CHU" "$APP/cache"
if [[ $REPO != "$APP/source" && ! -e $APP/source ]]; then
  git clone -q "$GIT_URL" "$APP/source"
fi
[[ -f $APP/source/deploy/update.sh ]] || loi "$APP/source không phải mã nguồn của website này."
# Mã nguồn thuộc một tài khoản không đăng nhập được, để npm không chạy bằng quyền root.
chown -R "$CHU:$CHU" "$APP/source"
if [[ $REPO != "$APP/source" ]]; then
  echo "Chuyển sang chạy từ $APP/source"
  exec env DOMAIN="$DOMAIN" EMAIL="$EMAIL" APP_DIR="$APP" DB_CONTAINER="$DB_CONTAINER" bash "$APP/source/deploy/install.sh"
fi
ln -sfn "$APP/source/deploy/hoclinux.sh" /usr/local/bin/hoclinux

. "$REPO/deploy/api.sh"

if [[ ! -x $APP/node/bin/node ]]; then
  buoc "Tải Node.js 22 vào $APP/node, không ảnh hưởng Node có sẵn"
  case "$(uname -m)" in x86_64) kt=x64 ;; aarch64) kt=arm64 ;; *) loi "Chưa hỗ trợ CPU $(uname -m)" ;; esac
  tam="$(mktemp -d)"
  goc=https://nodejs.org/dist/latest-v22.x
  curl -fsSL "$goc/SHASUMS256.txt" -o "$tam/SHASUMS256.txt"
  tep="$(awk '{print $2}' "$tam/SHASUMS256.txt" | grep -E "^node-v[0-9.]+-linux-$kt\.tar\.xz$")"
  curl -fsSL "$goc/$tep" -o "$tam/$tep"
  (cd "$tam" && grep " $tep\$" SHASUMS256.txt | sha256sum -c --quiet -)
  mkdir -p "$APP/node"
  tar -xJf "$tam/$tep" -C "$APP/node" --strip-components=1 --no-same-owner
  rm -rf "$tam"
fi

CERT="/etc/letsencrypt/live/$DOMAIN/fullchain.pem"
buoc "Chuẩn bị database"
if co_tai_khoan || [[ -n $DB_CONTAINER ]] ||
  { command -v docker >/dev/null && docker ps --format '{{.Image}}' | grep -qE '(^|/)postgres(:|@|$)'; }; then
  DB_CONTAINER="$DB_CONTAINER" bash "$REPO/deploy/database.sh"
  if [[ -f $CERT ]]; then ghi_env PUBLIC_URL "https://$DOMAIN"; else ghi_env PUBLIC_URL "http://$DOMAIN"; fi
else
  echo "Không thấy container PostgreSQL nên chưa bật đăng nhập. Người học vẫn học được, tiến độ lưu trong trình duyệt."
fi

buoc "Build website"
bash "$APP/source/deploy/update.sh" --khong-pull

buoc "Cấu hình Nginx cho $DOMAIN"
mkdir -p /etc/nginx/snippets
install -m 644 "$REPO/deploy/nginx-map.conf" /etc/nginx/conf.d/linux-elearning-map.conf
install -m 644 "$REPO/deploy/nginx-chung.conf" /etc/nginx/snippets/linux-elearning.conf
SITE="$APP/config/nginx.conf"
ap_dung() {
  sed "s#__DOMAIN__#$DOMAIN#g; s#__APP__#$APP#g" "$REPO/deploy/$1" > "$SITE"
  # Server tắt IPv6 thì bỏ các dòng listen [::], nếu không Nginx sẽ không khởi động.
  [[ -s /proc/net/if_inet6 ]] || sed -i '/listen \[::\]/d' "$SITE"
  ln -sfn "$SITE" /etc/nginx/sites-enabled/linux-elearning.conf
  nginx -t -q
  if systemctl is-active --quiet nginx 2>/dev/null; then systemctl reload nginx; elif [[ -s /run/nginx.pid ]]; then nginx -s reload; else service nginx start; fi
}
GIA_HAN="/etc/letsencrypt/renewal/$DOMAIN.conf"
if [[ -f $CERT ]]; then
  # Chứng chỉ xin từ bản cài cũ: chỉ cho Certbot thư mục xác thực mới để gia hạn được.
  [[ ! -f $GIA_HAN ]] || sed -i "s#$CU/acme#$APP/acme#g" "$GIA_HAN"
  ap_dung nginx-https.conf
else
  ap_dung nginx-http.conf
fi
sed "s#__APP__#$APP#g" "$REPO/deploy/logrotate.conf" > /etc/logrotate.d/linux-elearning
chmod 644 /etc/logrotate.d/linux-elearning

if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then
  buoc "Mở cổng 80 và 443 trên tường lửa"
  ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
fi

if [[ ! -f $CERT ]]; then
  buoc "Xin chứng chỉ HTTPS"
  if [[ -z $EMAIL ]]; then
    echo "Chưa có EMAIL nên website mới chạy bằng HTTP. Chạy lại với EMAIL=... để bật HTTPS."
  elif certbot certonly --webroot -w "$APP/acme" -d "$DOMAIN" -m "$EMAIL" --agree-tos --non-interactive --deploy-hook "systemctl reload nginx"; then
    ap_dung nginx-https.conf
    if co_tai_khoan; then
      ghi_env PUBLIC_URL "https://$DOMAIN"
      api_chay "$(basename "$(readlink -f "$APP/current")")"
    fi
  else
    echo "Chưa xin được chứng chỉ. Hãy kiểm tra bản ghi DNS của $DOMAIN đã trỏ về server này, rồi chạy lại script."
  fi
fi

buoc "Kiểm tra"
if [[ -f $CERT ]]; then url="https://$DOMAIN/"; cong=443; else url="http://$DOMAIN/"; cong=80; fi
sleep 1
curl -fsS --noproxy "$DOMAIN" --resolve "$DOMAIN:$cong:127.0.0.1" -o /dev/null "$url" ||
  loi "Nginx chưa trả về trang chủ. Xem $APP/logs/error.log, và kiểm tra Nginx có quyền đi vào $APP không."
if co_tai_khoan; then
  curl -fsS --noproxy "$DOMAIN" --resolve "$DOMAIN:$cong:127.0.0.1" -o /dev/null "${url}api/health" || loi "Máy chủ tài khoản chưa trả lời. Xem: sudo hoclinux logs api"
  [[ -n $(doc_env GOOGLE_CLIENT_ID) ]] || echo "Chưa bật đăng nhập Google. Cách bật nằm trong README.md."
fi
echo "Xong. Website chạy tại $url"
echo "Ứng dụng nằm ở $APP. Gõ 'sudo hoclinux' để xem các lệnh quản lý."
if [[ -d $CU || -d /opt/linux-elearning ]]; then
  echo "Bản cài cũ không còn dùng. Kiểm tra website xong thì có thể xóa: $CU, /opt/linux-elearning, /etc/nginx/sites-available/linux-elearning.conf"
fi
