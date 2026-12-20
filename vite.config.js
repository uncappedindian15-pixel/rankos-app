import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';

function copyPwaAssets() {
  return {
    name: 'copy-pwa-assets',
    closeBundle() {
      const assets = [
        'manifest.json',
        'sw.js',
        'rankos-icon.svg',
        'icon-192.png',
        'icon-512.png',
        'icon-maskable-512.png',
        'apple-touch-icon.png'
      ];
      for (const file of assets) {
        const src = path.resolve(process.cwd(), file);
        const dest = path.resolve(process.cwd(), 'dist', file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dest);
        }
      }
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    copyPwaAssets(),
    ...(process.env.ANALYZE === 'true' ? [visualizer({
      filename: 'dist/stats.html',
      template: 'treemap',
      gzipSize: true,
      brotliSize: true,
      open: false
    })] : [])
  ],
  server: {
    host: '0.0.0.0',
    allowedHosts: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          motion: ['framer-motion'],
          icons: ['lucide-react']
        }
      }
    }
  }
});
