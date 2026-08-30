import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Overridden when deploying somewhere that serves from a sub-path
  // (e.g. GitHub Pages sets VITE_BASE=/chess-openings-and-others/).
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  build: { outDir: 'dist', sourcemap: false },
});
