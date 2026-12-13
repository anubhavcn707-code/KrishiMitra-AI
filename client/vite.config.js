import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RUNTIME_PORT_FILE = path.resolve(__dirname, '../.dev-server-port');

function getBackendTarget() {
  try {
    if (fs.existsSync(RUNTIME_PORT_FILE)) {
      const port = fs.readFileSync(RUNTIME_PORT_FILE, 'utf8').trim();
      if (/^\d+$/.test(port)) {
        return `http://localhost:${port}`;
      }
    }
  } catch {
    // ignore
  }
  return 'http://localhost:5000';
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        router: () => getBackendTarget(),
      },
    },
  },
});
