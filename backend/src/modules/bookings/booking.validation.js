import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ required_error: 'tickets is required' })
    .int('tickets must be a whole number')
    .min(1, 'tickets must be at least 1'),
});
