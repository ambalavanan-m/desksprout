import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  base: './',
  root: path.resolve(__dirname, 'src/renderer'),
  plugins: [react(), tailwindcss()],
  build: {
    outDir: path.resolve(__dirname, 'dist/renderer'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        pet: path.resolve(__dirname, 'src/renderer/pet/index.html'),
        settings: path.resolve(__dirname, 'src/renderer/settings/index.html'),
        island: path.resolve(__dirname, 'src/renderer/island/index.html'),
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
