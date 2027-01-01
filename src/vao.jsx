import { mount } from './mount.jsx';
import { VaoTaiKhoan } from './pages/TaiKhoan.jsx';

mount(() => <VaoTaiKhoan dangKy={location.pathname.startsWith('/dang-ky')} />);
