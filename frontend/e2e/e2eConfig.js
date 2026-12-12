export const E2E_DB_NAME = 'incubyte_events_e2e';
export const E2E_MONGO_URI = `mongodb://127.0.0.1:27017/${E2E_DB_NAME}?replicaSet=rs0`;

export const E2E_BACKEND_PORT = 5001;
export const E2E_FRONTEND_PORT = 5174;
export const E2E_API_BASE_URL = `http://localhost:${E2E_BACKEND_PORT}/api`;
export const E2E_FRONTEND_URL = `http://localhost:${E2E_FRONTEND_PORT}`;

// Dedicated E2E-only credentials and secret (never reused from development .env)
export const E2E_JWT_SECRET = 'e2e-test-only-jwt-secret-key-at-least-32-chars';
export const E2E_ADMIN = {
  name: 'E2E Platform Admin',
  email: 'e2e.admin@incubyte.test',
  password: 'E2eAdminPassword123!',
};

/**
 * Returns a future datetime-local string (YYYY-MM-DDTHH:mm) in Asia/Kolkata.
 */
export function futureISTDateTimeLocal(daysAhead = 7) {
  const target = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const istMs = target.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 16);
}
