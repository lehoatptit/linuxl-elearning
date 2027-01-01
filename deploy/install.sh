#!/usr/bin/env bash
# Cài website lên Ubuntu 22.04 hoặc 24.04 với Nginx và HTTPS.
#   sudo DOMAIN=linux.tramsacgan.com EMAIL=ban@example.com bash deploy/install.sh
# Chạy lại nhiều lần được. Script không đụng tới các website khác trong Nginx.
set -euo pipefail

DOMAIN="${DOMAIN:-linux.tramsacgan.com}"
EMAIL="${EMAIL:-}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB=/var/www/linux-elearning
NODE_DIR=/opt/linux-elearning/node
SITE=/etc/nginx/sites-available/linux-elearning.conf

loi() { echo "LỖI: $*" >&2; exit 1; }
buoc() { echo; echo "== $*"; }

[[ $EUID -eq 0 ]] || loi "Hãy chạy bằng sudo."
[[ $DOMAIN =~ ^[a-zA-Z0-9.-]+$ ]] || loi "Tên miền không hợp lệ: $DOMAIN"
. /etc/os-release
[[ $ID == ubuntu && ( $VERSION_ID == 22.04 || $VERSION_ID == 24.04 ) ]] || loi "Script này viết cho Ubuntu 22.04 và 24.04, máy này là $PRETTY_NAME."

buoc "Kiểm tra cổng 80 và 443"
command -v ss >/dev/null || { apt-get update -qq; apt-get install -y -qq iproute2 >/dev/null; }
for cong in 80 443; do
  dang_dung="$(ss -Hltnp "sport = :$cong" || true)"
  if [[ -n $dang_dung && $dang_dung != *'"nginx"'* ]] || { [[ -n $dang_dung ]] && ! command -v nginx >/dev/null; }; then
    echo "$dang_dung"
    loi "Cổng $cong đang được chương trình khác dùng nên chưa cài gì. Xem mục \"Server đã có website khác\" trong README.md."
  fi
done

buoc "Cài Nginx và Certbot"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nginx certbot curl ca-certificates xz-utils git >/dev/null

trung="$(grep -rlE "server_name[^;]*[[:space:]]${DOMAIN//./\\.}[[:space:];]" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | grep -v linux-elearning || true)"
[[ -z $trung ]] || loi "$DOMAIN đã được khai báo ở: $trung"

if [[ ! -x $NODE_DIR/bin/node ]]; then
  buoc "Tải Node.js 22 vào $NODE_DIR, không ảnh hưởng Node có sẵn"
  case "$(uname -m)" in x86_64) kt=x64 ;; aarch64) kt=arm64 ;; *) loi "Chưa hỗ trợ CPU $(uname -m)" ;; esac
  tam="$(mktemp -d)"
  goc=https://nodejs.org/dist/latest-v22.x
  curl -fsSL "$goc/SHASUMS256.txt" -o "$tam/SHASUMS256.txt"
  tep="$(awk '{print $2}' "$tam/SHASUMS256.txt" | grep -E "^node-v[0-9.]+-linux-$kt\.tar\.xz$")"
  curl -fsSL "$goc/$tep" -o "$tam/$tep"
  (cd "$tam" && grep " $tep\$" SHASUMS256.txt | sha256sum -c --quiet -)
  mkdir -p "$NODE_DIR"
  tar -xJf "$tam/$tep" -C "$NODE_DIR" --strip-components=1
  rm -rf "$tam"
fi

buoc "Build website"
bash "$REPO/deploy/update.sh" --khong-pull

buoc "Cấu hình Nginx cho $DOMAIN"
mkdir -p "$WEB/acme" /etc/nginx/snippets
install -m 644 "$REPO/deploy/nginx-map.conf" /etc/nginx/conf.d/linux-elearning-map.conf
install -m 644 "$REPO/deploy/nginx-chung.conf" /etc/nginx/snippets/linux-elearning.conf
ap_dung() {
  sed "s/__DOMAIN__/$DOMAIN/g" "$REPO/deploy/$1" > "$SITE"
  # Server tắt IPv6 thì bỏ các dòng listen [::], nếu không Nginx sẽ không khởi động.
  [[ -s /proc/net/if_inet6 ]] || sed -i '/listen \[::\]/d' "$SITE"
  ln -sfn "$SITE" /etc/nginx/sites-enabled/linux-elearning.conf
  nginx -t -q
  if systemctl is-active --quiet nginx 2>/dev/null; then systemctl reload nginx; else service nginx start; fi
}
CERT="/etc/letsencrypt/live/$DOMAIN/fullchain.pem"
if [[ -f $CERT ]]; then ap_dung nginx-https.conf; else ap_dung nginx-http.conf; fi

if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then
  buoc "Mở cổng 80 và 443 trên tường lửa"
  ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
fi

if [[ ! -f $CERT ]]; then
  buoc "Xin chứng chỉ HTTPS"
  if [[ -z $EMAIL ]]; then
    echo "Chưa có EMAIL nên website mới chạy bằng HTTP. Chạy lại với EMAIL=... để bật HTTPS."
  elif certbot certonly --webroot -w "$WEB/acme" -d "$DOMAIN" -m "$EMAIL" --agree-tos --non-interactive --deploy-hook "systemctl reload nginx"; then
    ap_dung nginx-https.conf
  else
    echo "Chưa xin được chứng chỉ. Hãy kiểm tra bản ghi DNS của $DOMAIN đã trỏ về server này, rồi chạy lại script."
  fi
fi

buoc "Kiểm tra"
if [[ -f $CERT ]]; then url="https://$DOMAIN/"; cong=443; else url="http://$DOMAIN/"; cong=80; fi
curl -fsS --noproxy "$DOMAIN" --resolve "$DOMAIN:$cong:127.0.0.1" -o /dev/null "$url" || loi "Nginx chưa trả về trang chủ."
echo "Xong. Website chạy tại $url"
