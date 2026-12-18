export const VISIT_REASONS = [
  'Client Meeting',
  'Vendor Delivery',
  'Interview',
  'Audit & Compliance',
  'Maintenance & Support',
  'Campus Inquiry',
] as const;

export const DEMO_HOSTS = [
  'Operations Desk (Admin)',
  'People & HR (Staff)',
  'Engineering Lead (Staff)',
  'Facility Manager (Admin)',
  'Admissions Office (Staff)',
] as const;

export const VISITOR_STEPS = [
  { num: '01', title: 'Visitor Arrival', desc: 'Entry begins as the visitor reaches your reception desk or security gate.', icon: 'door-open' as const },
  { num: '02', title: 'Tablet Check-In', desc: 'Visitor enters name, email, organisation, reason of visit, and host, then captures a photo.', icon: 'tablet' as const },
  { num: '03', title: 'Host Notified', desc: 'An instant alert reaches the host via email and in-app notification to accept or reject with an optional note.', icon: 'bell-ring' as const },
  { num: '04', title: 'Badge & Meeting', desc: 'Once accepted, the visitor receives a unique QR pass and can print a photo badge via Brother QL-810W.', icon: 'badge-check' as const },
  { num: '05', title: 'QR or Manual Checkout', desc: 'On departure, visitors scan their QR code or enter their details to review and confirm checkout.', icon: 'qr-code' as const },
  { num: '06', title: 'Visit Recorded', desc: 'Exit time is logged automatically, a completion email is sent, and records stay searchable for exports.', icon: 'file-check-2' as const },
];

export const STAFF_STEPS = [
  { num: '01', title: 'Select Staff Mode', desc: 'Employees tap Staff Member on the reception Android tablet or phone.', icon: 'user-check' as const },
  { num: '02', title: 'QR or Credentials', desc: 'Scan their assigned downloadable QR code or enter their Employee ID or registered email.', icon: 'scan-line' as const },
  { num: '03', title: 'Punch In & Breaks', desc: 'Record Punch In, Break Start, Break End, and Punch Out across the workday with timestamps.', icon: 'clock' as const },
  { num: '04', title: 'Live Status & Timeline', desc: 'Statuses update immediately (Working, On Break, Left, Not Logged In Yet) and support Excel exports.', icon: 'activity' as const },
];

export const KEY_FEATURES = [
  {
    title: 'Smart Visual Dashboard',
    desc: 'Track Department List, Employee List, Visitor Record, and Daily Visitor Record counts with Last Day, Week, Month, Year, and All Time filters.',
    accent: 'brand' as const,
    icon: 'layout-dashboard' as const,
  },
  {
    title: 'Digital Passes & Badges',
    desc: 'Auto-generated QR visitor passes paired with instant thermal badge printing on Brother QL-810W printers over local Wi-Fi.',
    accent: 'trust' as const,
    icon: 'id-card' as const,
  },
  {
    title: 'Host Notifications',
    desc: 'Instant email and in-app alerts with Accept/Reject workflows and optional host notes up to 500 characters.',
    accent: 'brand' as const,
    icon: 'bell' as const,
  },
  {
    title: 'QR-Based Check-Out',
    desc: 'Fast contactless exit via QR scan or manual details lookup. Exit timestamps lock automatically in All Visits.',
    accent: 'trust' as const,
    icon: 'qr-code' as const,
  },
  {
    title: 'Department & Team Control',
    desc: 'Create unique departments (2 to 50 chars), manage Teams and reporting managers, sort by staff count, and bulk upload via CSV/XLS.',
    accent: 'brand' as const,
    icon: 'building-2' as const,
  },
  {
    title: 'Visit Purpose Management',
    desc: 'Maintain a standardized list of reasons of visit with case-insensitive unique validation (2 to 50 chars) and CSV bulk import.',
    accent: 'trust' as const,
    icon: 'list-checks' as const,
  },
  {
    title: 'System Accounts (Device Login)',
    desc: 'Dedicated reception credentials capped by your account limit—one login per device, 4-digit secret code for Settings/Logout, and remote Logout All.',
    accent: 'brand' as const,
    icon: 'shield-check' as const,
  },
  {
    title: 'Organisation Profile Control',
    desc: 'Super Admin manages company name, SVG/PNG logo, time zone, working hours, PIN address, and kiosk Settings Code in one place.',
    accent: 'trust' as const,
    icon: 'settings-2' as const,
  },
];

export const BENEFITS = [
  { title: 'Unified Staff & Visitor Ops', desc: 'Manage both staff attendance and visitor activity in one cloud system with real-time Punch In/Out and Check-In/Out tracking.', icon: 'layers' as const },
  { title: 'Enhanced Security', desc: 'Capture visitor photos, host approvals, and visit purposes—protected by 6-digit email OTP (2FA) and 180-day trusted devices.', icon: 'lock' as const },
  { title: 'Reduced Front-Desk Workload', desc: 'Replace paper registers and repetitive manual entry with self-service tablet check-ins and QR-enabled quick checkout.', icon: 'sparkles' as const },
  { title: 'Better Resource Allocation', desc: 'Dashboard bar and pie charts highlight top employees, departments, visit reasons, and frequent visitors.', icon: 'pie-chart' as const },
  { title: 'Improved Compliance', desc: 'Structured digital records maintain clean audit trails for internal and external verification, exportable to Excel.', icon: 'clipboard-check' as const },
  { title: 'Increased Professionalism', desc: 'Welcome clients, auditors, and guests with a fast, modern reception experience from arrival to printed badge.', icon: 'award' as const },
  { title: 'Time & Cost Efficiency', desc: 'Bulk upload templates for staff, departments, and visit reasons eliminate hours of manual onboarding effort.', icon: 'zap' as const },
];

export const VERTICALS = [
  {
    id: 'corporates',
    group: 'corporates',
    label: 'Corporates',
    title: 'Corporate Offices & Tech Parks',
    points: ['Track vendor, client, and auditor visits', 'Identify active departments and peak workloads', 'Unified host approvals across teams'],
  },
  {
    id: 'factories',
    group: 'factories',
    label: 'Factories',
    title: 'Factories & Manufacturing Units',
    points: ['Contractor check-in and photo verification', 'Digital safety compliance logs and Excel exports', 'Dedicated gate kiosk system accounts'],
  },
  {
    id: 'schools',
    group: 'schools',
    label: 'Education',
    title: 'Schools & Universities',
    points: ['Guardian, parent, and campus guest monitoring', 'Structured access logging for campus receptions', 'Deployment at CBTC College, Australia'],
  },
  {
    id: 'hospitals',
    group: 'hospitals',
    label: 'Hospitals',
    title: 'Hospitals & Healthcare',
    points: ['Patient visitor regulation and entry logs', 'Staff duty and shift attendance tracking', 'Custom working hours per staff member'],
  },
  {
    id: 'communities',
    group: 'communities',
    label: 'Communities',
    title: 'Government & Gated Communities',
    points: ['Visitor, delivery, and service provider logs', 'Security gate log digitization without paper', 'Role-based control across multiple gates'],
  },
] as const;

export const RBAC_ROWS = [
  { cap: 'Global settings & assign Super Admin', root: 'Yes', sa: 'No', adm: 'No', stf: 'No', sys: 'No' },
  { cap: 'Edit Organisation Profile & Settings Code', root: 'Yes', sa: 'Yes', adm: 'No', stf: 'No', sys: 'No' },
  { cap: 'Assign / change user roles', root: 'Yes', sa: 'Yes', adm: 'No', stf: 'No', sys: 'No' },
  { cap: 'Create / delete Teams & reporting lines', root: '—', sa: 'Yes', adm: 'No', stf: 'No', sys: 'No' },
  { cap: 'Manage Staff, Departments & Visit Reasons', root: 'Yes', sa: 'Yes', adm: 'Yes*', stf: 'No', sys: 'No' },
  { cap: 'Manage System Accounts & Logout All', root: '—', sa: 'Yes', adm: 'No', stf: 'No', sys: 'No' },
  { cap: 'Export All Visits (Excel) & End Visits', root: '—', sa: 'Yes', adm: 'Yes', stf: 'No', sys: 'Checkout' },
  { cap: 'Accept / Reject Pending Visits (500 chars)', root: '—', sa: 'Yes', adm: 'Yes', stf: 'Own', sys: 'No' },
  { cap: 'Operate Reception Kiosk App', root: 'No', sa: 'No', adm: 'No', stf: 'QR / ID', sys: 'Yes (1/dev)' },
] as const;
