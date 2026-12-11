import { apiClient } from './apiClient.js';

export function register({ name, email, password }) {
  return apiClient.post('/auth/register', { name, email, password });
}

export function login({ email, password }) {
  return apiClient.post('/auth/login', { email, password });
}
