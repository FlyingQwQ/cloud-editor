import { defineConfig } from 'vite';
import { copyFileSync } from 'fs';
import { resolve } from 'path';

function copyManifestPlugin() {
  return {
    name: 'copy-manifest',
    closeBundle() {
      const src = resolve(__dirname, 'manifest.json');
      const dest = resolve(__dirname, '..', 'web', 'manifest.json');
      try {
        copyFileSync(src, dest);
      } catch (e) {
        // ignore if manifest doesn't exist
      }
    }
  };
}

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'index.js'),
      name: 'MarkdownPreviewPlugin',
      formats: ['iife'],
      fileName: () => 'index.js'
    },
    outDir: resolve(__dirname, '..', 'web'),
    emptyOutDir: true,
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue'
        }
      }
    }
  },
  plugins: [copyManifestPlugin()]
});