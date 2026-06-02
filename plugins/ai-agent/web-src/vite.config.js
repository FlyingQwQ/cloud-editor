import { defineConfig } from 'vite';
import vue2 from '@vitejs/plugin-vue2';
import { copyFileSync } from 'fs';
import { resolve } from 'path';

/**
 * Vite config for building the AI Agent plugin frontend.
 *
 * Output format: IIFE (self-contained bundle)
 * Vue is external (provided by host app via window.Vue)
 * marked and highlight.js are bundled into the plugin (they're small enough)
 *
 * The bundle assigns exports to __pluginExports which PluginModuleLoader reads.
 */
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
      name: 'AiAgentPlugin',
      formats: ['iife'],
      fileName: () => 'index.js'
    },
    outDir: '../web',
    emptyOutDir: true,
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue'
        }
      }
    }
  }
});