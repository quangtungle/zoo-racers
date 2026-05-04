import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/zoo-racers/' : '/',
  server: {
    host: true,
    port: 5173
  },
  build: {
    target: 'es2020'
  }
}));
