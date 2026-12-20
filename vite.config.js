import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    watch: {
      ignored: ['**/blender/**']
    }
  },
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200
  }
});
