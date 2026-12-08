import { existsSync, readdirSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

function filesAt(path: string) {
  const url = new URL(path, import.meta.url);
  return existsSync(url) ? readdirSync(url) : [];
}

export default defineConfig({
  base: './',
  define: {
    __AETHER_STUDIO_HDRI__: JSON.stringify(process.env.AETHER_ASSETS === 'full' ? filesAt('./public/assets/hdri').filter((file) => file.endsWith('.exr')) : []),
    __AETHER_BOARD_TEXTURES__: JSON.stringify(process.env.AETHER_ASSETS === 'full' ? filesAt('./public/assets/textures/board') : []),
  },
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'vendor-three';
          if (id.includes('node_modules/@react-three')) return 'vendor-r3f';
          if (id.includes('node_modules/gsap') || id.includes('node_modules/howler') || id.includes('node_modules/tone')) {
            return 'vendor-media';
          }
          if (id.includes('node_modules/lucide-react')) return 'vendor-icons';
        },
      },
    },
  },
});
