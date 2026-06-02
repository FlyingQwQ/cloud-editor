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
      entry: 'index.js',
      name: 'VueCompletionPlugin',
      formats: ['iife'],
      fileName: function() { return 'index.js'; }
    },
    outDir: '../web',
    emptyOutDir: true,
    minify: false,
    rollupOptions: {
      output: {
        globals: {}
      }
    }
  },
  plugins: [copyManifestPlugin()]
});
