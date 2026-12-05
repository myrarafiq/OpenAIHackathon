import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Manifest-declared content scripts are classic scripts, so bundle separately
// as one IIFE with no imports or remote development runtime.
export default defineConfig(({ mode }) => ({
  publicDir: false,
  // Vite library builds preserve process.env by default. React must never
  // expect Node globals in the browser when Builder B's UI is integrated.
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: mode === 'adapter-validation' ? 'dist-validation' : mode === 'chrome-demo' ? 'dist-demo' : 'dist',
    target: 'chrome120',
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL('./src/adapter/content.ts', import.meta.url)),
      name: 'SproutContent',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
}));
