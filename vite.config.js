import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH diisi otomatis oleh GitHub Actions ("/nama-repo/").
// Default './' membuat build tetap bekerja di subfolder mana pun.
export default defineConfig({
  base: process.env.BASE_PATH || './',
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
});
