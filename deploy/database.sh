#!/usr/bin/env bash
# Tạo database và user riêng trong container PostgreSQL có sẵn, không đụng tới database khác.
#   sudo DB_CONTAINER=ten-container bash deploy/database.sh
# Không ghi DB_CONTAINER thì script tự tìm, nếu server chỉ có một container PostgreSQL đang chạy.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
APP="$(dirname "$REPO")"
. "$REPO/deploy/api.sh"
loi() { echo "LỖI: $*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || loi "Hãy chạy bằng sudo."
if co_tai_khoan; then echo "Đã có kết nối database trong $ENV_FILE."; exit 0; fi
docker compose version >/dev/null 2>&1 || loi "Cần Docker có lệnh 'docker compose'."

C="${DB_CONTAINER:-}"
if [[ -z $C ]]; then
  C="$(docker ps --format '{{.Names}} {{.Image}}' | awk '$2 ~ /(^|\/)postgres(:|@|$)/ { print $1 }')"
  [[ -n $C ]] || loi "Không thấy container PostgreSQL nào đang chạy. Hãy ghi rõ DB_CONTAINER=tên-container."
  [[ $C != *$'\n'* ]] || loi "Có nhiều container PostgreSQL. Hãy ghi rõ DB_CONTAINER, chọn một trong: ${C//$'\n'/, }"
fi
[[ $(docker inspect -f '{{.State.Running}}' "$C" 2>/dev/null) == true ]] || loi "Container $C không chạy."
MANG="$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{println $k}}{{end}}' "$C" | grep -vE '^(bridge|host|none|)$' | head -n 1 || true)"
[[ -n $MANG ]] || loi "Container $C chưa nằm trong mạng Docker riêng nào. Tạo và nối: docker network create db && docker network connect db $C"

sql() { docker exec -i "$C" sh -c 'exec psql -X -q -t -A -v ON_ERROR_STOP=1 -U "${POSTGRES_USER:-postgres}" -d postgres'; }
co="$(sql <<< "SELECT 'user' FROM pg_roles WHERE rolname = 'hoclinux' UNION ALL SELECT 'database' FROM pg_database WHERE datname = 'hoclinux';")" ||
  loi "Không vào được PostgreSQL trong container $C."
[[ -z $co ]] || loi "PostgreSQL trong $C đã có ${co//$'\n'/ và } tên hoclinux, nên script không đụng vào. Nếu đó là bản cài trước, hãy khôi phục file $ENV_FILE."

MK="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"
sql <<< "CREATE ROLE hoclinux LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '$MK';"
if ! sql <<< "CREATE DATABASE hoclinux OWNER hoclinux;"; then
  sql <<< "DROP ROLE hoclinux;" || true
  loi "Không tạo được database."
fi
sql <<< "REVOKE ALL ON DATABASE hoclinux FROM PUBLIC;"

mkdir -p "$APP/config"
ghi_env DB_CONTAINER "$C"
ghi_env DB_NETWORK "$MANG"
for k in GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET CONTACT_EMAIL; do [[ -n $(doc_env "$k") ]] || ghi_env "$k" ""; done
ghi_env DATABASE_URL "postgres://hoclinux:$MK@$C:5432/hoclinux"
echo "Đã tạo database hoclinux và user hoclinux trong container $C. Mật khẩu nằm trong $ENV_FILE."
