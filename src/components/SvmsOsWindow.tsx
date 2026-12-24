'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import {
  Activity,
  Award,
  BellRing,
  Briefcase,
  CalendarCheck,
  Clock,
  FileSpreadsheet,
  IdCard,
  Layers,
  Lock,
  Printer,
  QrCode,
  ShieldCheck,
  Tablet,
  Users,
} from 'lucide-react';
import './SvmsOsWindow.css';

type ModuleId = 'core' | 'hrms' | 'vms' | 'sms';

type ModuleTile = {
  title: string;
  desc: string;
  icon: typeof IdCard;
};

type ModuleConfig = {
  id: ModuleId;
  group: 'Core' | 'SVMS Sub-Suites';
  label: string;
  breadcrumb: string;
  tag: string;
  title: string;
  subtitle: string;
  accent: string;
  layout: 'grid-2' | 'grid-3';
  tiles: ModuleTile[];
  footerLeft: string;
  footerRight: string;
};

const MODULES: readonly ModuleConfig[] = [
  {
    id: 'core',
    group: 'Core',
    label: 'Overview',
    breadcrumb: 'Overview',
    tag: 'SVMS Core Platform',
    title: 'Unified Workplace Operating System',
    subtitle: 'One multi-tenant workspace connecting front-desk reception, attendance, and employee lifecycle.',
    accent: '#fc6a02',
    layout: 'grid-2',
    tiles: [
      { title: 'VMS Lobby Reception', desc: 'Tablet check-in, host approval, QR passes, and thermal badge printing.', icon: Tablet },
      { title: 'SMS Staff Attendance', desc: 'QR & Employee ID punch-ins, break tracking, and live muster statuses.', icon: Clock },
      { title: 'HRMS People Ops', desc: 'Employee profiles, onboarding/exits, assets, leave, and 360° reviews.', icon: Users },
      { title: 'Security & RBAC', desc: '5-tier role access, 6-digit email OTP, shift schedules, and audit logs.', icon: ShieldCheck },
    ],
    footerLeft: 'HRMS, VMS & SMS share SVMS RBAC, Org Directory & Calendar',
    footerRight: 'API v2.0',
  },
  {
    id: 'hrms',
    group: 'SVMS Sub-Suites',
    label: 'HRMS',
    breadcrumb: 'HRMS',
    tag: 'HRMS Sub-Suite',
    title: 'People Operations & Lifecycle',
    subtitle: 'Built on the shared staff directory for approvals, company assets, and talent cycles.',
    accent: '#10b981',
    layout: 'grid-2',
    tiles: [
      { title: 'Onboarding & Exits', desc: 'Structured new-joiner onboarding and offboarding exit workflows.', icon: Layers },
      { title: 'Leave & Shift Locks', desc: 'Leave and shift-change approvals with holidays and payroll locks.', icon: CalendarCheck },
      { title: 'QR Company Assets', desc: 'Assign, track, and audit organization equipment via QR codes.', icon: QrCode },
      { title: 'Careers & 360° Performance', desc: 'Recruitment pipeline, KRAs, 360° feedback cycles, and PIPs.', icon: Award },
    ],
    footerLeft: 'Inherits SVMS Staff Roles & Shifts',
    footerRight: 'Synced Directly → HRMS & Payroll',
  },
  {
    id: 'vms',
    group: 'SVMS Sub-Suites',
    label: 'VMS',
    breadcrumb: 'VMS',
    tag: 'VMS Sub-Suite',
    title: 'Front-Desk Visitor Flow',
    subtitle: 'Self-service reception check-ins from arrival to host approval and contactless exit.',
    accent: '#fc6a02',
    layout: 'grid-3',
    tiles: [
      { title: 'Tablet Kiosk Check-In', desc: 'Photo capture, visit reason, and 4-digit Settings/Logout kiosk lock.', icon: Tablet },
      { title: 'Host Approval Console', desc: 'Instant email & in-app alerts with Accept/Reject notes up to 500 chars.', icon: BellRing },
      { title: 'QR Passes & Badges', desc: 'Brother QL-810W printing over Wi-Fi and quick QR checkout.', icon: Printer },
    ],
    footerLeft: 'Backed by System Accounts & 4-Digit Kiosk Lock',
    footerRight: 'All Visits Audit Log',
  },
  {
    id: 'sms',
    group: 'SVMS Sub-Suites',
    label: 'SMS',
    breadcrumb: 'SMS',
    tag: 'SMS Sub-Suite',
    title: 'Staff Attendance & Muster',
    subtitle: 'Real-time employee time tracking across reception tablets and remote workflows.',
    accent: '#38bdf8',
    layout: 'grid-2',
    tiles: [
      { title: 'QR & Employee ID Punch-In', desc: 'Downloadable QR scan or ID login with 180-day trusted devices.', icon: Lock },
      { title: 'Breaks & Late Punch-Outs', desc: 'Timestamped Break Start/End logs and late punch-out requests.', icon: Briefcase },
      { title: 'Live Staff Muster Roll', desc: 'Instant Working, On Break, Left, and Not Logged In Yet views.', icon: Activity },
      { title: 'Bulk Import & Excel Exports', desc: 'CSV/XLS onboarding templates and filterable attendance exports.', icon: FileSpreadsheet },
    ],
    footerLeft: 'Linked to Department, Team & Reporting Manager Directories',
    footerRight: 'Excel Ready',
  },
] as const;

const CORE_MODULES = MODULES.filter((m) => m.group === 'Core');
const SUB_SUITES = MODULES.filter((m) => m.group === 'SVMS Sub-Suites');

export function SvmsOsWindow() {
  const [activeId, setActiveId] = useState<ModuleId>('hrms');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = MODULES.find((m) => m.id === activeId) ?? MODULES[1];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? MODULES.length - 1
          : event.key === 'ArrowDown' || event.key === 'ArrowRight'
            ? (index + 1) % MODULES.length
            : (index - 1 + MODULES.length) % MODULES.length;
    setActiveId(MODULES[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  function renderTab(item: ModuleConfig) {
    const index = MODULES.findIndex((m) => m.id === item.id);
    const selected = item.id === activeId;
    return (
      <button
        key={item.id}
        ref={(node) => { tabRefs.current[index] = node; }}
        id={`svms-tab-${item.id}`}
        type="button"
        role="tab"
        aria-selected={selected}
        aria-controls={`svms-panel-${item.id}`}
        tabIndex={selected ? 0 : -1}
        className="svms-tab"
        style={{ '--tab-accent': item.accent } as CSSProperties}
        onClick={() => setActiveId(item.id)}
        onKeyDown={(event) => handleKeyDown(event, index)}
      >
        <span className="svms-tab-dot" aria-hidden="true" />
        <span>{item.label}</span>
      </button>
    );
  }

  return (
    <div className="svms-window" aria-label="Interactive SVMS OS product preview">
      <div className="svms-chrome">
        <div className="svms-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="svms-breadcrumb" aria-live="polite">
          <span className="svms-breadcrumb-brand">SVMS</span>
          <span aria-hidden="true">/</span>
          <span>{active.breadcrumb}</span>
        </div>
        <span className="svms-live-pill">
          <span className="svms-live-dot" aria-hidden="true" />
          Live Suite
        </span>
      </div>

      <div className="svms-body">
        <aside className="svms-rail">
          <div className="svms-brand">
            <span className="svms-mark" aria-hidden="true">SV</span>
            <div className="min-w-0">
              <div className="svms-brand-title">SVMS OS</div>
              <div className="svms-brand-sub">Workspace v2.0</div>
            </div>
          </div>

          <div className="svms-tablist" role="tablist" aria-label="SVMS built-in modules">
            <div>
              <div className="svms-group-label">Core</div>
              <div className="svms-group-items">{CORE_MODULES.map(renderTab)}</div>
            </div>
            <div>
              <div className="svms-group-label">SVMS Sub-Suites</div>
              <div className="svms-group-items">{SUB_SUITES.map(renderTab)}</div>
            </div>
          </div>
        </aside>

        <div
          id={`svms-panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`svms-tab-${active.id}`}
          className="svms-canvas"
        >
          <div>
            <span className="svms-panel-tag" style={{ color: active.accent }}>
              {active.tag}
            </span>
            <h2 className="svms-panel-title">{active.title}</h2>
            <p className="svms-panel-sub">{active.subtitle}</p>
          </div>

          <div className={active.layout === 'grid-3' ? 'svms-grid-3' : 'svms-grid-2'}>
            {active.tiles.map(({ title, desc, icon: Icon }) => (
              <div
                key={title}
                className="svms-tile"
                style={{ '--tile-accent': active.accent } as CSSProperties}
              >
                <span className="svms-tile-icon" aria-hidden="true">
                  <Icon size={14} strokeWidth={2.2} />
                </span>
                <div className="svms-tile-title">{title}</div>
                <div className="svms-tile-desc">{desc}</div>
              </div>
            ))}
          </div>

          <div className="svms-footer">
            <span>{active.footerLeft}</span>
            <span className="svms-footer-badge">{active.footerRight}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
