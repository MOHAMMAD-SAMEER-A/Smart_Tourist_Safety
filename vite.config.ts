/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('leaflet')) return 'vendor-map';
          if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor') || id.includes('@reduxjs')) {
            return 'vendor-charts';
          }
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('qrcode')) return 'vendor-qr';
          if (id.includes('zod')) return 'vendor-zod';
          return 'vendor-react';
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    clearMocks: true,
  },
});
