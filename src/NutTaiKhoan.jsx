import { useEffect, useState } from 'react';
import { layToi } from './api.js';

export default function NutTaiKhoan() {
  const [user, setUser] = useState(null);
  useEffect(() => {
    layToi().then(
      (d) => setUser(d.user),
      () => {},
    );
  }, []);
  return (
    <a href={user ? '/tai-khoan/' : '/dang-nhap/'} className="nut-tk" title={user ? user.email : undefined}>
      <span>{user ? user.name : 'Đăng nhập'}</span>
    </a>
  );
}
