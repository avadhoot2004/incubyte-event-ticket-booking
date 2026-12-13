import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.model.js';

const required = (message) => ({
  error: (issue) => (issue.input === undefined ? message : undefined),
});

const isoDateString = z
  .string(required('dateTime is required'))
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid ISO 8601 dateTime',
  });

export const createEventSchema = z.object({
  eventCode: z
    .string(required('eventCode is required'))
    .trim()
    .min(1, 'eventCode cannot be empty')
    .transform((v) => v.toUpperCase()),
  name: z
    .string(required('name is required'))
    .trim()
    .min(1, 'name cannot be empty')
    .max(150, 'name must be at most 150 characters'),
  venue: z
    .string(required('venue is required'))
    .trim()
    .min(1, 'venue cannot be empty')
    .max(200, 'venue must be at most 200 characters'),
  category: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
    z.enum(EVENT_CATEGORIES)
  ),
  dateTime: isoDateString,
  ticketPrice: z
    .number(required('ticketPrice is required'))
    .finite()
    .min(0, 'ticketPrice must be >= 0'),
  seatsAvailable: z
    .number(required('seatsAvailable is required'))
    .int('seatsAvailable must be an integer')
    .min(1, 'seatsAvailable must be at least 1 on creation'),
});

// Decision #5 + Accepted Recommendation #3: partial update, seatsAvailable strictly excluded
export const updateEventSchema = z
  .strictObject(
    {
      eventCode: z
        .string()
        .trim()
        .min(1, 'eventCode cannot be empty')
        .transform((v) => v.toUpperCase())
        .optional(),
      name: z.string().trim().min(1).max(150).optional(),
      venue: z.string().trim().min(1).max(200).optional(),
      category: z
        .preprocess(
          (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
          z.enum(EVENT_CATEGORIES)
        )
        .optional(),
      dateTime: isoDateString.optional(),
      ticketPrice: z.number().finite().min(0).optional(),
    },
    { error: 'Invalid or disallowed field in update payload (seatsAvailable cannot be updated via PUT)' }
  )
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required',
  });

export const searchEventsSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z
      .preprocess(
        (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim().toLowerCase() : undefined),
        z.enum(EVENT_CATEGORIES).optional()
      )
      .optional(),
    startDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Invalid startDate' })
      .optional(),
    endDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Invalid endDate' })
      .optional(),
    minPrice: z.coerce.number().finite().min(0).optional(),
    maxPrice: z.coerce.number().finite().min(0).optional(),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice must be <= maxPrice' }
  )
  .refine(
    (q) =>
      q.startDate === undefined ||
      q.endDate === undefined ||
      Date.parse(q.startDate) <= Date.parse(q.endDate),
    { message: 'startDate must be <= endDate' }
  );

export const addSeatsSchema = z.object({
  seats: z
    .number(required('seats is required'))
    .int('seats must be a whole number')
    .min(1, 'seats must be at least 1'),
});
