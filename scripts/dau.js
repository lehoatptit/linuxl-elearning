// Đoạn đầu chung, ghép trước mọi đoạn chuẩn bị và kiểm tra.
export const DAU = `U=/home/hocvien
loi() { echo "$*"; exit 1; }
cho() { local i; for ((i = 0; i < \${2:-40}; i++)); do eval "$1" >/dev/null 2>&1 && return 0; sleep .5; done; return 1; }
vo() { setsid -w sudo -u "$1" -H bash -lic "cd; $2" < /dev/null 2> /dev/null; }
`;
