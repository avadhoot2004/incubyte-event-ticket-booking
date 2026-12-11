import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import User from '../modules/auth/user.model.js';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';

const BCRYPT_ROUNDS = 10;

export async function seedAdmin(credentials = {}) {
  const name = credentials.name || env.adminName;
  const email = (credentials.email || env.adminEmail || '').trim().toLowerCase();
  const password = credentials.password || env.adminPassword;

  if (!name || !email || !password) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD are required to seed admin');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error(
        `Cannot seed admin: email "${email}" already belongs to a non-admin user`
      );
    }
    return { created: false, admin: existing };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const admin = await User.create({
    name,
    email,
    passwordHash,
    role: 'admin',
  });

  return { created: true, admin };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  connectDB(env.mongoUri)
    .then(() => seedAdmin())
    .then(({ created, admin }) => {
      console.log(
        created
          ? `Admin seeded: ${admin.email}`
          : `Admin already exists (skipped): ${admin.email}`
      );
      return disconnectDB();
    })
    .catch(async (err) => {
      console.error('Admin seed failed:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
