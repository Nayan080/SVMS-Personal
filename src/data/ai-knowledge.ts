import { SITE } from './site.ts';
import { FAQS } from './faq.ts';
import { STAFF_STEPS, VISITOR_STEPS, VERTICALS } from './content.ts';
import { chatLinks } from '../lib/ai/contract.ts';

const faqIds = new Set([
  'att-1', 'att-2', 'att-4', 'att-5', 'tab-1', 'tab-2',
  'stf-1', 'stf-5', 'adm-1', 'adm-7', 'sup-3', 'sup-6',
]);

export const productKnowledge = {
  overview: SITE.description,
  reception: 'The Android reception app handles visitor entry and checkout and staff attendance. The web portal provides role-based dashboards, hosted visits and administration.',
  visitor: VISITOR_STEPS.map(({ title, desc }) => ({ title, desc })),
  attendance: STAFF_STEPS.map(({ title, desc }) => ({ title, desc })),
  industries: VERTICALS.map(({ title }) => title),
  hardware: 'The published workflow uses a camera-equipped Android tablet or phone at reception and documents the Brother QL-810W for badge printing. Confirm site requirements and hardware charges with the team.',
  commercial: 'The pricing page presents attendance, visitor management and combined options and describes a software-only trial. Current labels, eligibility, duration, billing terms and charges require confirmation by the team. Direct visitors to Pricing or Book a demo.',
  demo: 'Use the existing Book a demo page to contact the team for a tailored walkthrough. The assistant cannot send an enquiry.',
  guides: 'The FAQ guides section links to the Web Portal and Reception App guides.',
  contact: { email: SITE.email, phones: SITE.phones.map(({ label, region }) => ({ label, region })) },
  questions: FAQS.filter(({ id }) => faqIds.has(id)).map(({ q, a }) => ({ q, a })),
  links: chatLinks,
};
