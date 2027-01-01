// Gọi máy chủ tài khoản. Lỗi luôn có thông báo tiếng Việt để hiện thẳng lên form.
export async function goi(method, duong, body) {
  let r, d;
  try {
    r = await fetch('/api' + duong, {
      method,
      headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body || {}),
    });
    d = await r.json();
  } catch {
    throw new Error('Chưa kết nối được máy chủ tài khoản. Hãy thử lại sau ít phút.');
  }
  if (!r.ok) throw Object.assign(new Error(d.error || 'Có lỗi xảy ra.'), { ma: r.status });
  return d;
}

let toi;
export const layToi = () => (toi ??= goi('GET', '/me'));

const KHOA = 'hoclinux-lotrinh',
  CHU = 'hoclinux-chu';
export const docMay = () => {
  try {
    return JSON.parse(localStorage.getItem(KHOA) || 'null');
  } catch {
    return null;
  }
};
const ghiMay = (p) => {
  try {
    localStorage.setItem(KHOA, JSON.stringify(p));
  } catch {}
};
export function quenMay() {
  try {
    [KHOA, CHU, 'hoclinux-403'].forEach((k) => localStorage.removeItem(k));
  } catch {}
}

// Các lần lưu chạy lần lượt, và chờ đồng bộ xong, để không ghi đè tiến độ đang có trong tài khoản.
let hang = Promise.resolve();

// Đồng bộ tiến độ. Lần đầu đăng nhập trên máy này thì gộp bài đã học lúc chưa đăng nhập vào tài khoản.
// Những lần sau, tiến độ trong tài khoản là bản đúng. Trả về null nếu chưa đăng nhập.
export function dongBo(themBai = []) {
  const viec = lamDongBo(themBai);
  hang = viec.catch(() => {});
  return viec;
}
async function lamDongBo(themBai) {
  const { user } = await layToi();
  if (!user) return null;
  const { progress } = await goi('GET', '/progress');
  const may = docMay() || {};
  let chu = '';
  try {
    chu = localStorage.getItem(CHU) || '';
  } catch {}
  const laKhach = !chu,
    macDinh = { done: [], goal: 'zero', pace: 5 };
  const goc = progress || (laKhach ? { ...macDinh, ...may } : macDinh);
  const moi = { ...goc, done: [...new Set([...goc.done, ...((laKhach && may.done) || []), ...themBai])] };
  if (!progress || moi.done.length !== progress.done.length) await goi('PUT', '/progress', moi);
  ghiMay(moi);
  try {
    localStorage.setItem(CHU, String(user.id));
  } catch {}
  return moi;
}

export function luuTienDo(p) {
  ghiMay(p);
  hang = hang
    .then(async () => {
      if ((await layToi()).user) await goi('PUT', '/progress', p);
    })
    .catch(() => {});
}
