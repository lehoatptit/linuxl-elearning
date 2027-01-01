import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const trang = (p) => resolve(import.meta.dirname, p);

export default defineConfig({
  plugins: [react()],
  appType: 'mpa',
  // Máy chủ tài khoản chạy riêng: npm run server
  server: { proxy: { '/api': 'http://127.0.0.1:8189' } },
  preview: { proxy: { '/api': 'http://127.0.0.1:8189' } },
  build: {
    rollupOptions: {
      input: {
        trangChu: trang('index.html'),
        loTrinh: trang('lo-trinh/index.html'),
        phongLab: trang('phong-lab/index.html'),
        dangNhap: trang('dang-nhap/index.html'),
        dangKy: trang('dang-ky/index.html'),
        taiKhoan: trang('tai-khoan/index.html'),
        quyenRiengTu: trang('quyen-rieng-tu/index.html'),
        dieuKhoan: trang('dieu-khoan/index.html'),
        loi404: trang('404.html'),
      },
    },
  },
});
