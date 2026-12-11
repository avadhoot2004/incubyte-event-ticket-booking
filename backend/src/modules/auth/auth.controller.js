import { registerUser, loginUser } from './auth.service.js';
import { sendSuccess } from '../../utils/response.js';

export async function register(req, res, next) {
  try {
    const result = await registerUser(req.validatedBody);
    return sendSuccess(res, 201, 'User registered successfully', result);
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.validatedBody);
    return sendSuccess(res, 200, 'Login successful', result);
  } catch (err) {
    return next(err);
  }
}
