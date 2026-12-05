import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    outDir: mode === 'adapter-validation' ? 'dist-validation' : 'dist',
    target: 'chrome120',
    rollupOptions: {
      input: {
        popup: fileURLToPath(new URL('./popup.html', import.meta.url)),
        background: fileURLToPath(new URL('./src/background/index.ts', import.meta.url)),
        ...(mode === 'adapter-validation' ? {
          'adapter-check': fileURLToPath(new URL('./adapter-check.html', import.meta.url)),
        } : {}),
      },
      output: { entryFileNames: '[name].js', chunkFileNames: 'assets/[name]-[hash].js' },
    },
  },
}));
