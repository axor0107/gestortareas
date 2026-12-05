import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';

const projectDirectory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: '/build/',
  root: path.join(projectDirectory, 'src', 'views'),
  publicDir: false,
  plugins: [tailwindcss()],
  build: {
    outDir: path.join(projectDirectory, 'public', 'build'),
    emptyOutDir: true
  }
});
