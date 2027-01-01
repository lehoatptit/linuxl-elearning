#!/usr/bin/env bash
# Build lại website và đưa bản mới lên. Chạy: sudo bash deploy/update.sh
# Thêm --khong-pull để build đúng mã đang có, không lấy bản mới từ GitHub.
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "Hãy chạy bằng sudo."; exit 1; }

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB=/var/www/linux-elearning
NODE_DIR=/opt/linux-elearning/node
CHU="$(stat -c %U "$REPO")"
lam() { runuser -u "$CHU" -- env PATH="$NODE_DIR/bin:$PATH" "$@"; }

[[ -x $NODE_DIR/bin/node ]] || { echo "Chưa có Node.js. Hãy chạy deploy/install.sh trước."; exit 1; }
cd "$REPO"

if [[ ${1:-} != --khong-pull ]]; then
  lam git pull --ff-only
fi

lam npm ci --no-audit --no-fund
lam npm run build

BAN="$WEB/releases/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$WEB/releases"
cp -r dist "$BAN"
chown -R root:root "$BAN"
chmod -R u=rwX,go=rX "$BAN"
# Đổi liên kết trong một bước để khách không gặp trang dở dang.
ln -s "$BAN" "$WEB/current.moi"
mv -T "$WEB/current.moi" "$WEB/current"

# Giữ 5 bản gần nhất để quay lại khi cần.
find "$WEB/releases" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r | tail -n +6 |
  while read -r cu; do rm -rf -- "${WEB:?}/releases/$cu"; done

echo "Đã đưa lên bản $(basename "$BAN")."
