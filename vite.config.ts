import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the built app also works when served from any path
// (GitHub Pages, Vercel, or a plain static host).
export default defineConfig({
  plugins: [react()],
  base: './',
});
