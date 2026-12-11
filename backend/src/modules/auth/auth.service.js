import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from './user.model.js';
import env, { assertJwtSecret } from '../../config/env.js';
import { AuthError, ConflictError } from '../../utils/AppError.js';

const BCRYPT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    assertJwtSecret(),
    { expiresIn: env.jwtExpiresIn }
  );
}

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ConflictError('Email is already registered', 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  // Decision #2: public registration can only create standard users ('user')
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'user',
  });

  const token = signToken(user);
  return { token, user: toPublicUser(user) };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AuthError('Invalid email or password');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new AuthError('Invalid email or password');
  }

  const token = signToken(user);
  return { token, user: toPublicUser(user) };
}
