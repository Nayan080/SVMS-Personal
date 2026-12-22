export interface PricingPlan {
  id: 'trial' | 'staff' | 'vms' | 'combined';
  name: string;
  badge: string;
  featured: boolean;
  desc: string;
  priceLabel: string;
  visible: boolean;
  features: string[];
}

export const PLANS: PricingPlan[] = [
  {
    id: 'trial',
    name: 'Free 7-Day Trial',
    badge: 'For Small Offices',
    visible: true,
    featured: false,
    desc: 'Explore core visitor and staff attendance workflows before committing.',
    priceLabel: 'Free for 7 days',
    features: [
      'No hardware devices included',
      'Limited to software access only',
      'No payment required to start',
    ],
  },
  {
    id: 'staff',
    name: 'Staff Attendance Plan',
    badge: 'Attendance Only',
    visible: true,
    featured: false,
    desc: 'Built for organizations that want to digitally manage daily staff attendance.',
    priceLabel: 'Get in touch',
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
    visible: true,
    featured: false,
    desc: 'Designed for offices focused on secure, seamless visitor movement.',
    priceLabel: 'Get in touch',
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
    visible: true,
    featured: true,
    desc: 'Everything a growing organization needs to manage staff and visitors in one platform.',
    priceLabel: 'Get in touch',
    features: [
      'Includes everything in Staff & VMS plans',
      'Multi-department & team support',
      'Unified visitor & staff attendance history',
      'Bulk uploads for staff and departments',
      'Centralized role & account management',
    ],
  },
];

export type PlanMatrixRow = { label: string; vals: readonly [string, string, string, string] };

export const PLAN_MATRIX: PlanMatrixRow[] = [
  { label: 'Software Access', vals: ['7 days', 'Included', 'Included', 'Included'] },
  { label: 'QR & Credential Attendance', vals: ['Trial', 'Yes', '—', 'Yes'] },
  { label: 'Break Tracking & Late Punch-Out', vals: ['Trial', 'Yes', '—', 'Yes'] },
  { label: 'Visitor Check-In, Photo & QR Pass', vals: ['Trial', '—', 'Yes', 'Yes'] },
  { label: 'Host Accept / Reject & Alerts', vals: ['Trial', '—', 'Yes', 'Yes'] },
  { label: 'Dashboard KPIs & Charts', vals: ['Trial', 'Attendance', 'Visitor', 'Unified'] },
  { label: 'Excel Report Exports', vals: ['Trial', 'Yes', 'Yes', 'Yes'] },
  { label: 'Bulk CSV/XLS Uploads', vals: ['Trial', 'Yes', 'Yes', 'Yes'] },
  { label: 'Hardware Kit', vals: ['Not included', 'Pending confirmation', 'Pending confirmation', 'Pending confirmation'] },
];
