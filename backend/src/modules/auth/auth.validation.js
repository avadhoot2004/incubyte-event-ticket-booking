import { z } from 'zod';

const required = (message) => ({
  error: (issue) => (issue.input === undefined ? message : undefined),
});

export const registerSchema = z.object({
  name: z
    .string(required('Name is required'))
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email: z
    .string(required('Email is required'))
    .trim()
    .email('Invalid email format')
    .transform((v) => v.toLowerCase()),
  password: z
    .string(required('Password is required'))
    .min(8, 'Password must be at least 8 characters'),
});

export const loginSchema = z.object({
  email: z
    .string(required('Email is required'))
    .trim()
    .email('Invalid email format')
    .transform((v) => v.toLowerCase()),
  password: z
    .string(required('Password is required'))
    .min(1, 'Password is required'),
});
