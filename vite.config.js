import { defineConfig } from 'vite';

export default defineConfig(() => ({
  base: process.env.GITHUB_ACTIONS ? '/zoo-racers/' : '/',
  server: {
    host: true,
    port: 5173
  },
  build: {
    target: 'es2020'
  }
}));
