import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Manifest-declared content scripts are classic scripts, so bundle separately
// as one IIFE with no imports or remote development runtime.
export default defineConfig({
  publicDir: false,
  build: {
    target: 'chrome120',
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL('./src/adapter/content.ts', import.meta.url)),
      name: 'SproutContent',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
});
