import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    // Arena previews are accessed through a generated preview hostname.
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
  },
});
