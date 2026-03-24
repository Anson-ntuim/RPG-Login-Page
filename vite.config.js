import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 若部署在子路徑（如 GitHub Pages），取消註解並修改：
  // base: '/your-subpath/'
});

