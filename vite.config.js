import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import lab from './scripts/vite-lab.js';

const trang = (p) => resolve(import.meta.dirname, p);

const CSP = readFileSync(trang('deploy/nginx-chung.conf'), 'utf8').match(
  /Content-Security-Policy "([^"]+)"/,
)[1];

export default defineConfig({
  plugins: [react(), lab()],
  appType: 'mpa',
  // Máy chủ tài khoản chạy riêng: npm run server
  server: { proxy: { '/api': 'http://127.0.0.1:8189' } },
  preview: {
    proxy: { '/api': 'http://127.0.0.1:8189' },
    headers: { 'Content-Security-Policy': CSP }, // giống Nginx trên server
  },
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
