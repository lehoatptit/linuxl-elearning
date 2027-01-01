# Các hàm dùng chung cho máy chủ tài khoản. File khác gọi bằng lệnh source, cần có sẵn $APP và $REPO.
ENV_FILE="$APP/config/app.env"

doc_env() { [[ -f $ENV_FILE ]] || return 0; sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1; }

ghi_env() { # ghi_env TÊN GIÁ_TRỊ
  local tam
  tam="$(umask 077; mktemp "$ENV_FILE.XXXXXX")"
  if [[ -f $ENV_FILE ]]; then
    awk -v k="$1" -v v="$2" 'index($0, k "=") == 1 { if (!x++) print k "=" v; next } { print } END { if (!x) print k "=" v }' "$ENV_FILE" > "$tam"
  else
    echo "$1=$2" > "$tam"
  fi
  mv "$tam" "$ENV_FILE"
}

co_tai_khoan() { [[ -n $(doc_env DATABASE_URL) ]]; }

api_chay() { # api_chay BẢN, trả về lỗi nếu không lên được sau 40 giây
  local nhat_ky="$APP/logs/api.log" i
  [[ -f $nhat_ky ]] || install -m 640 -o hoclinux -g adm /dev/null "$nhat_ky"
  # env_file đổi nội dung thì Compose tự tạo lại container.
  APP="$APP" BAN="$APP/releases/$1" DB_NETWORK="$(doc_env DB_NETWORK)" API_USER="$(id -u hoclinux):$(id -g hoclinux)" \
    docker compose -f "$REPO/docker-compose.yml" up -d --remove-orphans || return 1
  for ((i = 0; i < 40; i++)); do
    if curl -fsS -m 3 --noproxy 127.0.0.1 -o /dev/null http://127.0.0.1:8189/api/health 2>/dev/null; then return 0; fi
    sleep 1
  done
  echo "Máy chủ tài khoản chưa chạy được. Log gần nhất:"
  docker logs --tail 5 hoclinux-api 2>&1 || true
  return 1
}
