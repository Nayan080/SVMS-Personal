import { z } from 'zod';
import { leadFields } from '../lead-schema.ts';
import { regions, statuses } from '../../types/admin.ts';

const region = z.enum(regions);
const status = z.enum(statuses);
const notes = z.string().trim().max(4000);

export const createLeadInput = z.strictObject({
  name: leadFields.shape.fullName,
  email: leadFields.shape.workEmail,
  company: z.string().trim().max(160).default(''),
  phone: z.string().trim().max(40).default(''),
  message: z.string().trim().max(2000).default(''),
  source: z.string().trim().min(1).max(120).default('Manual'),
  region: region.default('Unassigned'),
  status: status.default('New'),
  notes: notes.default(''),
});

export const patchLeadInput = z.strictObject({
  id: z.uuid(),
  status: status.optional(),
  region: region.optional(),
  notes: notes.optional(),
}).refine(({ status, region, notes }) => status !== undefined || region !== undefined || notes !== undefined);

export const leadFilters = z.strictObject({
  status: status.optional(),
  region: region.optional(),
  search: z.string().trim().max(120).optional(),
});

export type LeadCreate = z.infer<typeof createLeadInput>;
export type LeadPatch = z.infer<typeof patchLeadInput>;
export type LeadFilters = z.infer<typeof leadFilters>;
