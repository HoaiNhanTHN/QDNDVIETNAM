import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/pages/Homepage/')) {
            return 'public-pages';
          }

          if (id.includes('/src/pages/Portal/')) {
            return 'portal-pages';
          }

          if (id.includes('/src/layouts/') || id.includes('/src/components/Sidebar/') || id.includes('/src/components/Header/')) {
            return 'admin-shell';
          }

          if (!id.includes('node_modules')) return undefined;

          if (
            id.includes('/react/')
            || id.includes('/react-dom/')
            || id.includes('/react-router-dom/')
            || id.includes('/scheduler/')
          ) {
            return 'react-vendor';
          }

          if (id.includes('/pdfmake/build/vfs_fonts')) {
            return 'pdf-fonts-vendor';
          }

          if (id.includes('/jspdf/') || id.includes('/pdfmake/')) {
            return 'pdf-vendor';
          }

          if (id.includes('/framer-motion/')) {
            return 'motion-vendor';
          }

          if (id.includes('/qrcode/')) {
            return 'qr-vendor';
          }

          if (id.includes('/lucide-react/')) {
            return 'ui-vendor';
          }

          return undefined;
        }
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/realtime': {
        target: 'ws://localhost:5000',
        ws: true,
        changeOrigin: true
      }
    }
  }
});
