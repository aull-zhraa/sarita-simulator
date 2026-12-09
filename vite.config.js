import { defineConfig } from 'vite';

export default defineConfig({
  // Path relatif agar aset (termasuk models/environment/tongkonan.glb) termuat
  // baik dari root server maupun dari sub-folder hosting.
  base: './',
  server: {
    port: 5173,
    open: true
  },
  build: {
    target: 'esnext',
    outDir: 'dist'
  }
});
