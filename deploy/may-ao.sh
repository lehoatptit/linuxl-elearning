# Máy lab chạy trong trình duyệt người học. Server chỉ phục vụ file tĩnh, khoảng 390 MB.
# Các phần của máy nằm ở nhánh may-ao của repo. Mã nguồn chỉ theo nhánh main nên git pull không tải chúng.
MAY_BAN=1
MAY_COMMIT=1a746e9f3ea00336da175ddd9ebf68fcbd7f92ef
MAY_URL="${MAY_URL:-https://raw.githubusercontent.com/lehoatptit/linuxl-elearning/$MAY_COMMIT}"

tai_may_ao() {
  local dich="$APP/may-ao/$MAY_BAN" tam="$APP/cache/may-ao-$MAY_BAN" f
  [[ ! -f $dich/may.bin.zst ]] || return 0
  if (($(df -Pk "$APP" | awk 'NR == 2 { print $4 }') < 1200000)); then
    echo "Ổ đĩa cần còn trống ít nhất 1,2 GB để tải máy lab."
    return 1
  fi
  echo "Tải máy lab, khoảng 390 MB, chỉ tải một lần cho mỗi bản"
  mkdir -p "$tam" "$APP/may-ao"
  curl -fsSL --retry 5 "$MAY_URL/SHA256SUMS" -o "$tam/SHA256SUMS"
  while read -r _ f; do
    [[ $f =~ ^may-ao\.tar\.[0-9]{2}$ ]] || { echo "Danh sách file của máy lab không hợp lệ."; return 1; }
    (cd "$tam" && grep " $f\$" SHA256SUMS | sha256sum -c --status - 2>/dev/null) && continue
    echo "  $f"
    curl -fsSL --retry 5 "$MAY_URL/$f" -o "$tam/$f"
  done < "$tam/SHA256SUMS"
  (cd "$tam" && sha256sum -c --quiet SHA256SUMS)
  mkdir -p "$dich.moi"
  cat "$tam"/may-ao.tar.[0-9][0-9] | tar -xf - -C "$dich.moi" --no-same-owner
  chmod -R u=rwX,go=rX "$dich.moi"
  mv -T "$dich.moi" "$dich"
  rm -f -- "$tam"/may-ao.tar.[0-9][0-9] "$tam/SHA256SUMS"
  echo "Đã có máy lab bản $MAY_BAN"
}

# Cập nhật phần cấu hình Nginx dùng chung. Trả về 1 nếu không có gì đổi. Cấu hình lỗi thì giữ bản cũ.
nginx_chung() {
  local map=/etc/nginx/conf.d/linux-elearning-map.conf chung=/etc/nginx/snippets/linux-elearning.conf tam
  tam="$(mktemp -d)"
  sed "s#__APP__#$APP#g" "$REPO/deploy/nginx-chung.conf" > "$tam/chung"
  cp "$REPO/deploy/nginx-map.conf" "$tam/map"
  if cmp -s "$tam/chung" "$chung" && cmp -s "$tam/map" "$map"; then return 1; fi
  mkdir -p /etc/nginx/snippets
  [[ ! -f $chung ]] || cp "$chung" "$tam/chung.cu"
  [[ ! -f $map ]] || cp "$map" "$tam/map.cu"
  install -m 644 "$tam/map" "$map"
  install -m 644 "$tam/chung" "$chung"
  if [[ -f $tam/chung.cu ]] && ! nginx -t -q; then
    install -m 644 "$tam/map.cu" "$map"
    install -m 644 "$tam/chung.cu" "$chung"
    echo "Cấu hình Nginx mới bị lỗi, đã giữ bản cũ."
    return 1
  fi
  echo "Đã cập nhật cấu hình Nginx"
}
