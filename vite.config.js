import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const trang = (p) => resolve(import.meta.dirname, p);

export default defineConfig({
  plugins: [react()],
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        trangChu: trang('index.html'),
        loTrinh: trang('lo-trinh/index.html'),
        phongLab: trang('phong-lab/index.html'),
        loi404: trang('404.html'),
      },
    },
  },
});
