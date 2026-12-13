import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({
      error: (issue) => (issue.input === undefined ? 'tickets is required' : undefined),
    })
    .int('tickets must be a whole number')
    .min(1, 'tickets must be at least 1'),
});
