export type Currency = 'INR' | 'USD';

export interface PricingPlan {
  id: 'trial' | 'staff' | 'vms' | 'combined';
  name: string;
  badge: string;
  featured: boolean;
  desc: string;
  priceNote: string;
  /**
   * Populate numeric monthly/annual values once approved internally.
   * When null, the UI renders "Get in touch" rather than a fake figure.
   */
  amount: Record<Currency, { annual: number | null }>;
  features: string[];
}

export const PLANS: PricingPlan[] = [
  {
    id: 'trial',
    name: 'Free 7-Day Trial',
    badge: 'For Small Offices',
    featured: false,
    desc: 'Explore core visitor and staff attendance workflows before committing.',
    priceNote: 'No payment required to start',
    amount: { INR: { annual: null }, USD: { annual: null } },
    features: [
      'No hardware devices included',
      'Limited to software access only',
      'No payment required to start',
      'One-time hardware setup fee applies when upgrading to a paid plan',
    ],
  },
  {
    id: 'staff',
    name: 'Staff Attendance Plan',
    badge: 'Attendance Only',
    featured: false,
    desc: 'Built for organizations that want to digitally manage daily staff attendance.',
    priceNote: 'Monthly or annual · excl. taxes',
    amount: { INR: { annual: null }, USD: { annual: null } },
    features: [
      'QR-based & credential punch-in/punch-out',
      'Real-time attendance status (4 states)',
      'Break tracking & logging',
      'Attendance timeline & history',
      'Printable & downloadable attendance reports',
    ],
  },
  {
    id: 'vms',
    name: 'VMS Plan',
    badge: 'Visitors Only',
    featured: false,
    desc: 'Designed for offices focused on secure, seamless visitor movement.',
    priceNote: 'Monthly or annual · excl. taxes',
    amount: { INR: { annual: null }, USD: { annual: null } },
    features: [
      'Digital visitor check-in & QR checkout',
      'Bulk visitor reason & department upload',
      'Real-time dashboard analytics & charts',
      'Visitor timeline, photos & records',
      'Department-wise visit logs & Excel export',
    ],
  },
  {
    id: 'combined',
    name: 'Combined Plan (Staff + VMS)',
    badge: 'Complete Suite',
    featured: true,
    desc: 'Everything a growing organization needs to manage staff and visitors in one platform.',
    priceNote: 'Monthly or annual · excl. taxes',
    amount: { INR: { annual: null }, USD: { annual: null } },
    features: [
      'Includes everything in Staff & VMS plans',
      'Multi-department & team support',
      'Unified visitor & staff attendance history',
      'Bulk uploads for staff and departments',
      'Centralized role & account management',
    ],
  },
];

export const PLAN_MATRIX = [
  { label: 'Software Access', vals: ['7 days', 'Included', 'Included', 'Included'] },
  { label: 'QR & Credential Attendance', vals: ['Trial', 'Yes', '—', 'Yes'] },
  { label: 'Break Tracking & Late Punch-Out', vals: ['Trial', 'Yes', '—', 'Yes'] },
  { label: 'Visitor Check-In, Photo & QR Pass', vals: ['Trial', '—', 'Yes', 'Yes'] },
  { label: 'Host Accept / Reject & Alerts', vals: ['Trial', '—', 'Yes', 'Yes'] },
  { label: 'Dashboard KPIs & Charts', vals: ['Trial', 'Attendance', 'Visitor', 'Unified'] },
  { label: 'Excel Report Exports', vals: ['Trial', 'Yes', 'Yes', 'Yes'] },
  { label: 'Bulk CSV/XLS Uploads', vals: ['Trial', 'Yes', 'Yes', 'Yes'] },
  { label: 'Hardware Kit Setup Fee', vals: ['Not included', 'Required', 'Required', 'Required'] },
] as const;

export function formatPlanPrice(plan: PricingPlan, currency: Currency): string {
  const val = plan.amount[currency].annual;
  if (val === null) return 'Get in touch';
  return currency === 'INR'
    ? `₹${val.toLocaleString('en-IN')}`
    : `$${val.toLocaleString('en-US')}`;
}
