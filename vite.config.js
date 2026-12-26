import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';

function copyPwaAssets() {
  return {
    name: 'copy-pwa-assets',
    closeBundle() {
      // Static manifest.json and canonical icons live in public/ and are
      // copied directly into dist/ by Vite without asset hashing.
      const assets = ['sw.js'];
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

// Release stamp shown in the update banner + drawer footer, so "did I get the
// new build?" is answerable without guesswork (Vercel previews get their own).
const buildStamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

export default defineConfig({
  define: {
    __BUILD_STAMP__: JSON.stringify(buildStamp)
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/vitest.setup.js'],
    css: false,
    include: ['tests/**/*.test.jsx']
  },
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
          supabase: ['@supabase/supabase-js'],
          motion: ['framer-motion'],
          icons: ['lucide-react']
        }
      }
    }
  }
});
