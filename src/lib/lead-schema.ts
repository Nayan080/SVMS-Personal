import { z } from 'zod';

export const leadFields = z.object({
  fullName: z.string()
    .transform(value => value.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, ''))
    .pipe(z.string().max(120).refine(value => value.replace(/[\u200B-\u200D\uFEFF]/g, '').trim().length >= 2, 'Enter your full name.')),
  workEmail: z.string().trim().max(180).pipe(z.email('Enter a valid work email.')),
  phone: z.string().trim().max(40).optional(),
  companyName: z.string().trim().max(160).optional(),
  totalOffices: z.number().int().min(1).max(10000).optional(),
  address: z.string().trim().max(300).optional(),
  message: z.string().trim().max(2000).optional(),
});

export const leadRequest = leadFields.extend({
  sourcePage: z.enum(['/', '/demo']),
  requestId: z.string().uuid(),
});
