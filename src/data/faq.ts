export type FaqCategoryId = 'all' | 'general' | 'attendance' | 'tablet' | 'staff' | 'admin' | 'superadmin';

export interface FaqItem {
  id: string;
  cat: Exclude<FaqCategoryId, 'all'>;
  q: string;
  a: string;
}

export const FAQ_CATEGORIES: { id: FaqCategoryId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'attendance', label: 'Staff Attendance' },
  { id: 'tablet', label: 'Tablet-Reception App' },
  { id: 'staff', label: 'Staff' },
  { id: 'admin', label: 'Admin' },
  { id: 'superadmin', label: 'Super Admin' },
];

export const FAQS: FaqItem[] = [
  // Staff Attendance (5) — Q2 corrected from original duplicate answer
  { id: 'att-1', cat: 'attendance', q: 'How can staff members mark their attendance using a QR code?', a: 'Select Staff Member on the reception tablet and scan the assigned QR code using the device camera.' },
  { id: 'att-2', cat: 'attendance', q: 'Can employees mark attendance without scanning a QR code?', a: 'Yes. Select Staff Member and enter an Employee ID or registered email manually, confirm the displayed profile details, and record the attendance action.' },
  { id: 'att-3', cat: 'attendance', q: 'What details are required to mark attendance using employee credentials?', a: 'Employees must enter their Employee ID or registered email.' },
  { id: 'att-4', cat: 'attendance', q: 'What attendance actions can an employee perform during the day?', a: 'Punch In, Punch Out, Break Start, and Break End. Employees who forget to punch out can also submit a Late Punch-Out request with an approximate time and reason.' },
  { id: 'att-5', cat: 'attendance', q: 'What do the different attendance statuses mean?', a: 'Working: employee is punched in. On Break: break is active. Left: employee has punched out for the day. Not Logged In Yet: attendance has not started.' },
  // Tablet-Reception App (4) — Q4 truncated PDF suffix removed
  { id: 'tab-1', cat: 'tablet', q: 'How do visitors check in on the tablet?', a: 'Visitors enter their details, choose a reason of visit, select their host, and take a photo before submitting.' },
  { id: 'tab-2', cat: 'tablet', q: 'How do visitors check out?', a: 'Visitors can check out by entering their name and email details or scanning their QR code for quick checkout.' },
  { id: 'tab-3', cat: 'tablet', q: 'What if the camera does not turn on during check-in?', a: 'Ensure camera permissions are enabled for the app. If the preview appears black, restart the app or close other apps currently using the camera.' },
  { id: 'tab-4', cat: 'tablet', q: 'Why is a secret code required for logout?', a: 'System accounts require a 4-digit secret code to open Settings or securely log out from the reception device, preventing unauthorized changes or logouts.' },
  // Staff (8) — Q1 typo fixed, Q5 duplicate answer corrected
  { id: 'stf-1', cat: 'staff', q: 'What can Staff users do in SegueVisit?', a: 'Staff users with portal access can view their dashboard overview, receive and respond to hosted visitors, and appear in the host list for check-ins. They cannot manage system settings or configurations.' },
  { id: 'stf-2', cat: 'staff', q: 'Can staff users edit organization details?', a: 'No. Staff have restricted access and cannot modify organization information. Only the Super Admin has access.' },
  { id: 'stf-3', cat: 'staff', q: 'Can staff add or edit other staff accounts?', a: 'No. Staff users cannot add, edit, or delete staff accounts. Only Admin and Super Admin can perform these actions.' },
  { id: 'stf-4', cat: 'staff', q: 'Can staff manage departments or visit reasons?', a: 'No. Staff cannot add or modify departments or visit reasons. These are managed by Admin and Super Admin.' },
  { id: 'stf-5', cat: 'staff', q: 'Can staff access the visitor dashboard?', a: 'When enabled by an administrator (portal access turned on), staff can sign in to view the organization dashboard overview and manage their own hosted visits under My Visits, without access to full administrative records.' },
  { id: 'stf-6', cat: 'staff', q: 'Are staff members shown as hosts during visitor check-in?', a: 'Yes. Staff appear in the searchable host list on the tablet app, allowing visitors to select them as the meeting host.' },
  { id: 'stf-7', cat: 'staff', q: 'Can staff update their account password?', a: 'Yes. Staff can use the Change Account Password feature in the portal to update their login credentials securely.' },
  { id: 'stf-8', cat: 'staff', q: 'Can staff see all visit details or end visits?', a: 'No. Staff cannot end visits or view complete organization-wide visit histories. Only Admin and Super Admin hold these permissions.' },
  // Admin (9)
  { id: 'adm-1', cat: 'admin', q: 'What can an Admin do?', a: 'Admins can add, edit, and delete staff, view dashboards and all visits, and manage departments and visit reasons. However, they cannot assign user roles or edit organization profile details.' },
  { id: 'adm-2', cat: 'admin', q: 'Can the Admin edit organization details?', a: 'No. Only the Super Admin can edit organization information such as logo, address, email, and contact details.' },
  { id: 'adm-3', cat: 'admin', q: 'Can an Admin add staff members?', a: 'Yes. Admins can add new staff, upload bulk staff lists, and edit staff details (except role assignment).' },
  { id: 'adm-4', cat: 'admin', q: 'Can Admin delete staff accounts?', a: 'Yes. Admins can delete staff members but cannot modify user roles. That permission belongs to the Super Admin.' },
  { id: 'adm-5', cat: 'admin', q: 'Can Admin manage departments?', a: 'Yes. Admins can add, view, and delete departments and bulk import department lists.' },
  { id: 'adm-6', cat: 'admin', q: 'Can Admin manage visit reasons?', a: 'Yes. Admins can add, delete, and bulk upload reasons of visit.' },
  { id: 'adm-7', cat: 'admin', q: 'Can Admin export visit reports?', a: 'Yes. Admins can download visit data for preset or custom date ranges in Excel format.' },
  { id: 'adm-8', cat: 'admin', q: 'Can Admin end ongoing visits?', a: 'Yes. Admins can open visit details and end ongoing visits manually when required.' },
  { id: 'adm-9', cat: 'admin', q: 'Can Admin change their own password?', a: 'Yes. Admins can securely update their password via the Change Account Password page.' },
  // Super Admin (8)
  { id: 'sup-1', cat: 'superadmin', q: 'What can a Super Admin do?', a: 'Super Admin has full control over the organization, including profile settings, staff, teams, departments, visit reasons, system accounts, and complete visit records. Only one Super Admin can exist per organization.' },
  { id: 'sup-2', cat: 'superadmin', q: 'Can the Super Admin edit organization details?', a: 'Yes. Super Admin can update the organization name, email, address, contact number, logo, working hours, and contact person.' },
  { id: 'sup-3', cat: 'superadmin', q: 'Can Super Admin assign or change user roles?', a: 'Yes. Super Admin can add, edit, or delete staff and assign roles (Super Admin, Admin, Staff). Admins cannot modify roles.' },
  { id: 'sup-4', cat: 'superadmin', q: 'Can the Super Admin add departments and visit reasons?', a: 'Yes. Super Admin can add, edit, and delete departments and reasons of visit, as well as bulk-upload data using CSV/Excel templates.' },
  { id: 'sup-5', cat: 'superadmin', q: 'How many system accounts can a Super Admin add?', a: 'System accounts are limited by the organization account limit. Super Admin can add or delete accounts up to that limit.' },
  { id: 'sup-6', cat: 'superadmin', q: 'What are system accounts used for?', a: 'System accounts are used strictly for tablet or mobile check-in devices. Each device uses one unique system login paired with a 4-digit secret code.' },
  { id: 'sup-7', cat: 'superadmin', q: 'Can Super Admin download visitor logs?', a: 'Yes. Super Admin can export visits for the last 24 hours, last month, last year, or a custom date range in Excel format.' },
  { id: 'sup-8', cat: 'superadmin', q: 'Can the Super Admin end an ongoing visit manually?', a: 'Yes. Super Admin can open the visit details popup and end any ongoing visit.' },
];
