import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';
import {
  E2E_ADMIN,
  E2E_API_BASE_URL,
  E2E_BACKEND_PORT,
  E2E_FRONTEND_PORT,
  E2E_FRONTEND_URL,
  E2E_JWT_SECRET,
  E2E_MONGO_URI,
} from './e2e/e2eConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, '../backend');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  use: {
    baseURL: E2E_FRONTEND_URL,
    trace: 'on-first-retry',
  },
  globalSetup: './e2e/globalSetup.js',
  webServer: [
    {
      command: 'node src/server.js',
      cwd: backendDir,
      url: `${E2E_API_BASE_URL}/health`,
      reuseExistingServer: false,
      timeout: 30000,
      env: {
        ...process.env,
        PORT: String(E2E_BACKEND_PORT),
        NODE_ENV: 'development',
        MONGODB_URI: E2E_MONGO_URI,
        JWT_SECRET: E2E_JWT_SECRET,
        JWT_EXPIRES_IN: '1d',
        CORS_ORIGIN: E2E_FRONTEND_URL,
        ADMIN_NAME: E2E_ADMIN.name,
        ADMIN_EMAIL: E2E_ADMIN.email,
        ADMIN_PASSWORD: E2E_ADMIN.password,
      },
    },
    {
      command: `npx vite --port ${E2E_FRONTEND_PORT} --strictPort`,
      cwd: __dirname,
      url: E2E_FRONTEND_URL,
      reuseExistingServer: false,
      timeout: 30000,
      env: {
        ...process.env,
        VITE_API_BASE_URL: E2E_API_BASE_URL,
      },
    },
  ],
});
