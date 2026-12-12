import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { E2E_ADMIN, E2E_DB_NAME, E2E_MONGO_URI } from './e2eConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, '../../backend');

const setupScript = `
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './src/config/db.js';
import { seedAdmin } from './src/seeds/adminSeed.js';

const expectedDb = ${JSON.stringify(E2E_DB_NAME)};
const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error('MONGODB_URI is required for E2E globalSetup');
}
const uriDb = new URL(uri).pathname.replace(/^\\//, '');
if (uriDb !== expectedDb) {
  throw new Error(\`Refusing to drop non-E2E database URI "\${uriDb}"; expected "\${expectedDb}"\`);
}

await connectDB(uri);
try {
  const activeDb = mongoose.connection.db.databaseName;
  if (activeDb !== expectedDb) {
    throw new Error(\`Refusing to drop database "\${activeDb}"; expected "\${expectedDb}"\`);
  }
  await mongoose.connection.dropDatabase();
  await seedAdmin({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
} finally {
  await disconnectDB();
}
`;

export default async function globalSetup() {
  execFileSync('node', ['--input-type=module', '-e', setupScript], {
    cwd: backendDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      MONGODB_URI: E2E_MONGO_URI,
      ADMIN_NAME: E2E_ADMIN.name,
      ADMIN_EMAIL: E2E_ADMIN.email,
      ADMIN_PASSWORD: E2E_ADMIN.password,
    },
  });
}
