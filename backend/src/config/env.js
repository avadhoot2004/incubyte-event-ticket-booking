import dotenv from 'dotenv';

dotenv.config();

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/incubyte_events?replicaSet=rs0',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-jwt-secret-key' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  adminName: process.env.ADMIN_NAME || '',
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
};

export function assertJwtSecret() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  if (env.nodeEnv !== 'test' && env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters outside test environments');
  }
  return env.jwtSecret;
}

export default env;
