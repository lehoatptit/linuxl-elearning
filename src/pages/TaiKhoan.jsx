import { useEffect, useState } from 'react';
import hall from '../assets/phong-may-chu.webp';
import hallNho from '../assets/phong-may-chu-nho.webp';
import { dongBo, goi, layToi, quenMay } from '../api.js';
import '../styles/tai-khoan.css';

const LOI_GOOGLE = {
  google: 'Chưa đăng nhập được bằng Google. Hãy thử lại.',
  'het-han': 'Lượt đăng nhập đã hết hạn. Hãy bấm lại nút Google.',
  huy: 'Bạn đã hủy đăng nhập bằng Google.',
  'trung-email': 'Email này đã có tài khoản. Hãy đăng nhập bằng mật khẩu.',
};
const TRANG = ['/', '/lo-trinh/', '/phong-lab/', '/tai-khoan/'];
const thamSo = new URLSearchParams(location.search);
const NEXT = TRANG.includes(thamSo.get('next')) ? thamSo.get('next') : '/lo-trinh/';

function Khung({ tieuDe, children }) {
  return (
    <div className="tk">
      <div className="tk-anh">
        <img
          src={hall}
          srcSet={`${hallNho} 1000w, ${hall} 1920w`}
          sizes="(max-width: 900px) 100vw, 55vw"
          alt=""
        />
      </div>
      <main className="tk-chinh">
        <a href="/" className="tk-logo">
          <svg width="30" height="30" viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" rx="6" fill="#eef3fa" />
            <path d="M7 9l5 5-5 5M14 19h7" fill="none" stroke="#05080d" strokeWidth="2.4" />
          </svg>
          Học Linux
        </a>
        <div className="tk-noi-dung">
          <h1>{tieuDe}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

function O({ nhan, goiY, ...p }) {
  return (
    <label className="tk-o">
      <span>{nhan}</span>
      <input required {...p} />
      {goiY && <small>{goiY}</small>}
    </label>
  );
}

const ThongBao = ({ loi, xong }) =>
  loi ? (
    <p className="tk-loi" role="alert">
      {loi}
    </p>
  ) : xong ? (
    <p className="tk-xong" role="status">
      {xong}
    </p>
  ) : null;

// Gom phần gửi form: khóa nút khi đang gửi, hiện lỗi hoặc thông báo.
function useGui(viec) {
  const [tt, setTt] = useState({});
  const gui = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setTt({ dang: true });
    try {
      setTt({ xong: await viec(Object.fromEntries(new FormData(form)), form) });
    } catch (x) {
      setTt({ loi: x.message });
    }
  };
  return [tt, gui];
}

export function VaoTaiKhoan({ dangKy }) {
  const [google, setGoogle] = useState(false);
  const [tt, gui] = useGui(async (d) => {
    await goi('POST', dangKy ? '/auth/register' : '/auth/login', d);
    location.assign(NEXT);
  });
  useEffect(() => {
    layToi().then(
      (d) => (d.user ? location.replace(NEXT) : setGoogle(d.google)),
      () => {},
    );
  }, []);
  const kem = NEXT === '/lo-trinh/' ? '' : '?next=' + encodeURIComponent(NEXT);
  return (
    <Khung tieuDe={dangKy ? 'Tạo tài khoản' : 'Đăng nhập'}>
      {google && (
        <>
          <a className="tk-google" href={'/api/auth/google?next=' + encodeURIComponent(NEXT)}>
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            Tiếp tục với Google
          </a>
          <div className="tk-hoac">hoặc dùng email</div>
        </>
      )}
      <form onSubmit={gui}>
        <ThongBao loi={tt.loi || (!tt.dang && LOI_GOOGLE[thamSo.get('loi')])} />
        {dangKy && <O nhan="Tên của bạn" name="name" autoComplete="name" maxLength={80} />}
        <O nhan="Email" name="email" type="email" autoComplete="email" />
        <O
          nhan="Mật khẩu"
          name="password"
          type="password"
          autoComplete={dangKy ? 'new-password' : 'current-password'}
          minLength={dangKy ? 10 : undefined}
          maxLength={200}
          goiY={dangKy ? 'Ít nhất 10 ký tự.' : undefined}
        />
        <button className="tk-nut" disabled={tt.dang}>
          {tt.dang ? 'Đang gửi...' : dangKy ? 'Tạo tài khoản' : 'Đăng nhập'}
        </button>
      </form>
      <p className="tk-phu">
        {dangKy ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
        <a href={(dangKy ? '/dang-nhap/' : '/dang-ky/') + kem}>{dangKy ? 'Đăng nhập' : 'Tạo tài khoản'}</a>
      </p>
      {dangKy && (
        <p className="tk-phu">
          Khi tạo tài khoản, bạn đồng ý với <a href="/dieu-khoan/">điều khoản sử dụng</a> và{' '}
          <a href="/quyen-rieng-tu/">chính sách quyền riêng tư</a>.
        </p>
      )}
    </Khung>
  );
}

function DoiMatKhau({ user }) {
  const [co, setCo] = useState(user.hasPassword);
  const [tt, gui] = useGui(async (d, form) => {
    await goi('PUT', '/account/password', d);
    form.reset();
    setCo(true);
    return 'Đã lưu mật khẩu mới. Các thiết bị khác cần đăng nhập lại.';
  });
  return (
    <form onSubmit={gui}>
      <h2>{co ? 'Đổi mật khẩu' : 'Đặt mật khẩu'}</h2>
      <input type="hidden" autoComplete="username" value={user.email} readOnly />
      {co && (
        <O
          nhan="Mật khẩu hiện tại"
          name="current"
          type="password"
          autoComplete="current-password"
          maxLength={200}
        />
      )}
      <O
        nhan="Mật khẩu mới"
        name="next"
        type="password"
        autoComplete="new-password"
        minLength={10}
        maxLength={200}
        goiY="Ít nhất 10 ký tự."
      />
      <ThongBao {...tt} />
      <button className="tk-nut phu" disabled={tt.dang}>
        Lưu mật khẩu
      </button>
    </form>
  );
}

function XoaTaiKhoan({ user }) {
  const [tt, gui] = useGui(async (d) => {
    await goi('DELETE', '/account', d);
    quenMay();
    location.assign('/');
  });
  return (
    <details>
      <summary>Xóa tài khoản</summary>
      <form onSubmit={gui}>
        <p>Tài khoản và tiến độ học sẽ bị xóa hẳn, không lấy lại được.</p>
        <O nhan={`Nhập ${user.email} để xác nhận`} name="email" type="email" autoComplete="off" />
        <ThongBao {...tt} />
        <button className="tk-nut nguy" disabled={tt.dang}>
          Xóa tài khoản
        </button>
      </form>
    </details>
  );
}

export function TaiKhoan() {
  const [user, setUser] = useState(null);
  const [soBai, setSoBai] = useState(null);
  const [loi, setLoi] = useState('');
  useEffect(() => {
    layToi()
      .then((d) => {
        if (!d.user) return location.replace('/dang-nhap/?next=/tai-khoan/');
        setUser(d.user);
        return dongBo().then((p) => setSoBai(p.done.length));
      })
      .catch((e) => setLoi(e.message));
  }, []);
  const ra = async () => {
    try {
      await goi('POST', '/auth/logout');
      quenMay();
      location.assign('/');
    } catch (e) {
      setLoi(e.message);
    }
  };
  return (
    <Khung tieuDe={user ? user.name : 'Tài khoản'}>
      <ThongBao loi={loi} />
      {user && (
        <>
          <dl className="tk-tt">
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Đăng nhập bằng</dt>
              <dd>
                {[user.hasGoogle && 'Google', user.hasPassword && 'Mật khẩu'].filter(Boolean).join(', ')}
              </dd>
            </div>
            <div>
              <dt>Bài đã học</dt>
              <dd>{soBai === null ? '...' : `${soBai}/95`}</dd>
            </div>
          </dl>
          <div className="tk-hang">
            <a className="tk-nut" href="/lo-trinh/">
              Học tiếp
            </a>
            <button className="tk-nut phu" onClick={ra}>
              Đăng xuất
            </button>
          </div>
          <DoiMatKhau user={user} />
          <XoaTaiKhoan user={user} />
        </>
      )}
    </Khung>
  );
}
