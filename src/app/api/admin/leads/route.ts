import { adminAccess, adminConfig } from '@/lib/admin/access';
import { makeAdminLeadHandler } from '@/lib/admin/lead-handler';
import { createLead, listLeads, updateLead } from '@/lib/admin/leads-db';

const handler = makeAdminLeadHandler({
  config: adminConfig, access: adminAccess, list: listLeads, create: createLead, update: updateLead,
});

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
