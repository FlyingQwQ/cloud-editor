import { defineConfig } from 'vite';
import vue2 from '@vitejs/plugin-vue2';
import { copyFileSync } from 'fs';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    vue2(),
    {
      name: 'copy-manifest',
      writeBundle() {
        const src = resolve(__dirname, 'manifest.json');
        const dest = resolve(__dirname, '../web/manifest.json');
        copyFileSync(src, dest);
      }
    }
  ],
  build: {
    lib: {
      entry: 'index.js',
      name: 'GitDiffPlugin',
      formats: ['iife'],
      fileName: () => 'index.js'
    },
    outDir: '../web',
    emptyOutDir: true,
    rollupOptions: {
      external: ['vue', 'vuex'],
      output: {
        globals: {
          vue: 'Vue',
          vuex: 'Vuex'
        }
      }
    }
  }
});