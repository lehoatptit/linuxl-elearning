#!/usr/bin/env bash
# Build lại website và đưa bản mới lên. Nên gọi qua: sudo hoclinux update
# Thêm --khong-pull để build đúng mã đang có, không lấy bản mới từ GitHub.
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "Hãy chạy bằng sudo."; exit 1; }

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
APP="$(dirname "$REPO")"
CHU=hoclinux
. "$REPO/deploy/api.sh"
. "$REPO/deploy/may-ao.sh"
lam() { runuser -u "$CHU" -- env HOME="$APP/cache" PATH="$APP/node/bin:$PATH" "$@"; }

[[ -x $APP/node/bin/node ]] || { echo "Chưa có Node.js trong $APP/node. Hãy chạy deploy/install.sh trước."; exit 1; }
exec 9>"$APP/cache/update.lock"
flock -n 9 || { echo "Đang có một lần cập nhật khác chạy."; exit 1; }

chay() {
  set -euo pipefail
  echo "---- $(date '+%F %T') bắt đầu cập nhật"
  cd "$REPO"
  if [[ ${1:-} != --khong-pull ]]; then
    lam git config remote.origin.fetch '+refs/heads/main:refs/remotes/origin/main' # không tải nhánh may-ao
    lam git pull --ff-only
  fi
  # Nạp lại sau khi có mã mới, để dùng đúng bản máy lab và cấu hình đi kèm.
  . "$REPO/deploy/may-ao.sh"
  tai_may_ao
  lam npm ci --no-audit --no-fund
  lam npm run build
  lam npm ci --omit=dev --no-audit --no-fund --prefix server

  local ban cu=""
  ban="$APP/releases/$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$ban/src/data"
  cp -r dist "$ban/web"
  cp -r server "$ban/server"
  cp src/data/lo-trinh.json "$ban/src/data/"
  chown -R root:root "$ban"
  chmod -R u=rwX,go=rX "$ban"
  if co_tai_khoan; then
    [[ ! -d $APP/current/server ]] || cu="$(basename "$(readlink -f "$APP/current")")"
    if ! api_chay "$(basename "$ban")"; then
      rm -rf -- "$ban"
      if [[ -n $cu ]]; then echo "Quay lại bản $cu."; api_chay "$cu" || true; fi
      echo "$(date '+%F %T') cập nhật thất bại, website giữ nguyên bản cũ"
      exit 1
    fi
  fi
  # Đổi liên kết trong một bước để khách không gặp trang dở dang.
  ln -sfn "$ban" "$APP/current.moi"
  mv -T "$APP/current.moi" "$APP/current"

  # Lần cài đầu, install.sh tự cấu hình Nginx sau bước này.
  if [[ -f $APP/config/nginx.conf ]] && nginx_chung; then
    if systemctl is-active --quiet nginx 2>/dev/null; then systemctl reload nginx; else nginx -s reload; fi
  fi

  # Giữ 5 bản gần nhất để quay lại khi cần.
  find "$APP/releases" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r | tail -n +6 |
    while read -r cu; do rm -rf -- "${APP:?}/releases/$cu"; done
  echo "$(date '+%F %T') đã đưa lên bản $(basename "$ban"), mã nguồn $(lam git rev-parse --short HEAD)"
}

chay "$@" 2>&1 | tee -a "$APP/logs/deploy.log"
