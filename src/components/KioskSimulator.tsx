'use client';

import { type CSSProperties, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  LogIn,
  LogOut,
  Monitor,
  Printer,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  Sparkles,
  Tablet,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { DEMO_HOSTS, VISIT_REASONS } from '@/data/content';

import {
  addLateRequest, applyStaffAction, canRecordStaffAction, canTransitionVisit, getStaffSession,
  initialSimulatorRecords, type StaffAction, type StaffStatus, type VisitStatus,
} from '@/lib/simulator-state';

type KioskMode = 'visitor' | 'staff';
type VisitorTab = 'checkin' | 'status';

interface VisitRecord {
  id: string;
  passCode: string;
  name: string;
  email: string;
  organisation: string;
  reason: string;
  host: string;
  photoCaptured: boolean;
  status: VisitStatus;
  hostNote: string;
  checkInTime: string;
  checkOutTime?: string;
}

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function makePassCode(seq: number): string {
  const padded = String(1000 + seq).slice(-4);
  return `SV-${padded}`;
}

function QrMatrixSvg({ seed, size = 128 }: { seed: string; size?: number }) {
  const cells = 15;
  const rects: { x: number; y: number }[] = [];

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const inFinder = (r: number, c: number) =>
    (r < 5 && c < 5) || (r < 5 && c >= cells - 5) || (r >= cells - 5 && c < 5);

  const finderFilled = (r: number, c: number) => {
    const lr = r >= cells - 5 ? r - (cells - 5) : r;
    const lc = c >= cells - 5 ? c - (cells - 5) : c;
    return lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2);
  };

  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      if (inFinder(r, c)) {
        if (finderFilled(r, c)) rects.push({ x: c, y: r });
      } else {
        const bit = ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * 31 + c * 17)) & 1;
        if (bit === 1) rects.push({ x: c, y: r });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells + 2} ${cells + 2}`}
      role="img"
      aria-label={`Simulated QR pass for ${seed}`}
      className="rounded-lg bg-white border border-gray-200 p-1"
    >
      <rect x={0} y={0} width={cells + 2} height={cells + 2} fill="#FFFFFF" />
      {rects.map((pt) => (
        <rect key={`${pt.x}-${pt.y}`} x={pt.x + 1} y={pt.y + 1} width={1} height={1} fill="#0B0D12" />
      ))}
    </svg>
  );
}

const VISIT_BADGE_STYLES: Record<VisitStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Accepted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Completed: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STAFF_STATUS_STYLES: Record<StaffStatus, string> = {
  'Not Logged In Yet': 'bg-slate-100 text-slate-700 border-slate-200',
  Working: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'On Break': 'bg-amber-50 text-amber-800 border-amber-200',
  Left: 'bg-trust-50 text-trust-600 border-trust-100',
};

export function KioskSimulator() {
  const [mode, setMode] = useState<KioskMode>('visitor');
  const [visitorTab, setVisitorTab] = useState<VisitorTab>('checkin');
  const [notice, setNotice] = useState<{ tone: 'info' | 'success' | 'error'; text: string } | null>(null);

  // Visitor check-in form state (controlled so Take Photo never clears input)
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [visitorOrg, setVisitorOrg] = useState('');
  const [visitReason, setVisitReason] = useState<string>(VISIT_REASONS[0]);
  const [visitHost, setVisitHost] = useState<string>(DEMO_HOSTS[0]);
  const [photoCaptured, setPhotoCaptured] = useState(false);

  // Visitor lookup / checkout state
  const [lookupQuery, setLookupQuery] = useState('');

  // Visits & host console state (always starts empty: 0 visits)
  const [visits, setVisits] = useState<VisitRecord[]>(() => initialSimulatorRecords().visits);
  const [hostFilter, setHostFilter] = useState<'pending' | 'all'>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [badgeVisitId, setBadgeVisitId] = useState<string | null>(null);

  // Staff attendance state (always starts at Not Logged In Yet)
  const [staffIdentifier, setStaffIdentifier] = useState('');
  const [verifiedStaff, setVerifiedStaff] = useState<{ id: string; label: string } | null>(null);
  const [staffSessions, setStaffSessions] = useState(() => initialSimulatorRecords().staffSessions);
  const session = getStaffSession(staffSessions, verifiedStaff?.id ?? '');
  const { status: staffStatus, timeline: staffTimeline } = session;
  const [showLateForm, setShowLateForm] = useState(false);
  const [lateTime, setLateTime] = useState('18:30');
  const [lateReason, setLateReason] = useState('');
  const badgeDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = badgeDialog.current;
    if (!dialog || !badgeVisitId) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [badgeVisitId]);

  const counts = useMemo(() => {
    let pending = 0;
    let active = 0;
    let completed = 0;
    for (const v of visits) {
      if (v.status === 'Pending') pending += 1;
      else if (v.status === 'Accepted') active += 1;
      else if (v.status === 'Completed') completed += 1;
    }
    return { total: visits.length, pending, active, completed };
  }, [visits]);

  const filteredVisits = useMemo(() => {
    if (hostFilter === 'pending') return visits.filter((v) => v.status === 'Pending');
    return visits;
  }, [visits, hostFilter]);

  const matchedLookup = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return [];
    return visits.filter(
      (v) =>
        v.passCode.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q) ||
        v.name.toLowerCase().includes(q),
    );
  }, [visits, lookupQuery]);

  const badgeVisit = useMemo(
    () => (badgeVisitId ? visits.find((v) => v.id === badgeVisitId) ?? null : null),
    [visits, badgeVisitId],
  );

  function fillSampleVisitor() {
    setVisitorName('Sample Visitor');
    setVisitorEmail('visitor@example.com');
    setVisitorOrg('Example Organisation');
    setVisitReason(VISIT_REASONS[0]);
    setVisitHost(DEMO_HOSTS[0]);
    setPhotoCaptured(true);
    setNotice({ tone: 'info', text: 'Sample visitor inputs filled. Submit check-in to notify the host console.' });
  }

  function handleCheckIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = visitorName.trim();
    const email = visitorEmail.trim();
    const organisation = visitorOrg.trim() || 'Independent Visitor';

    if (name.length < 2 || !email.includes('@')) {
      setNotice({ tone: 'error', text: 'Enter a visitor name and valid email address before checking in.' });
      return;
    }
    if (!photoCaptured) {
      setNotice({ tone: 'error', text: 'Capture a visitor photo before submitting check-in.' });
      return;
    }

    const seq = visits.length + 1;
    const record: VisitRecord = {
      id: `visit-${Date.now()}-${seq}`,
      passCode: makePassCode(seq),
      name,
      email,
      organisation,
      reason: visitReason,
      host: visitHost,
      photoCaptured: true,
      status: 'Pending',
      hostNote: '',
      checkInTime: nowLabel(),
    };

    setVisits((prev) => [record, ...prev]);
    setVisitorName('');
    setVisitorEmail('');
    setVisitorOrg('');
    setPhotoCaptured(false);
    setLookupQuery(record.passCode);
    setNotice({
      tone: 'success',
      text: `Check-in ${record.passCode} submitted. Simulated email and in-app alert sent to ${record.host}.`,
    });
  }

  function decideVisit(id: string, status: 'Accepted' | 'Rejected') {
    if (!visits.some((visit) => visit.id === id && canTransitionVisit(visit.status, status))) return;
    const note = (noteDrafts[id] || '').trim().slice(0, 500);
    setVisits((prev) => prev.map((v) => (v.id === id && canTransitionVisit(v.status, status) ? { ...v, status, hostNote: note } : v)));
    setNotice({
      tone: status === 'Accepted' ? 'success' : 'info',
      text:
        status === 'Accepted'
          ? 'Visit accepted. QR pass is now active and ready for badge printing.'
          : 'Visit marked as rejected with your host response.',
    });
  }

  function endVisit(id: string) {
    if (!visits.some((visit) => visit.id === id && canTransitionVisit(visit.status, 'Completed'))) return;
    const checkOutTime = nowLabel();
    setVisits((prev) =>
      prev.map((v) => (v.id === id && canTransitionVisit(v.status, 'Completed') ? { ...v, status: 'Completed', checkOutTime } : v)),
    );
    setNotice({ tone: 'success', text: 'Visit checked out. Exit timestamp locked in All Visits.' });
  }

  function resetAll() {
    const initial = initialSimulatorRecords();
    setMode('visitor');
    setVisitorTab('checkin');
    setHostFilter('all');
    setVisitReason(VISIT_REASONS[0]);
    setVisitHost(DEMO_HOSTS[0]);
    setLateTime('18:30');
    setVisits(initial.visits);
    setNoteDrafts({});
    setBadgeVisitId(null);
    setLookupQuery('');
    setVisitorName('');
    setVisitorEmail('');
    setVisitorOrg('');
    setPhotoCaptured(false);
    setStaffIdentifier('');
    setVerifiedStaff(null);
    setStaffSessions(initial.staffSessions);
    setShowLateForm(false);
    setLateReason('');
    setNotice({ tone: 'info', text: 'Simulator reset to clean initial state (0 visits, Not Logged In Yet).' });
  }

  function fillSampleStaff() {
    setStaffIdentifier('EMP-1042');
    setNotice({ tone: 'info', text: 'Sample Employee ID filled. Click Verify Profile or Simulate QR Scan.' });
  }

  function verifyStaff(identifierRaw: string, viaQr = false) {
    const cleaned = identifierRaw.trim();
    if (!cleaned) {
      setNotice({ tone: 'error', text: 'Enter an Employee ID or registered email to verify attendance.' });
      return;
    }
    if (cleaned.toLowerCase() !== verifiedStaff?.id) {
      setShowLateForm(false);
      setLateTime('18:30');
      setLateReason('');
    }
    setVerifiedStaff({ id: cleaned.toLowerCase(), label: cleaned });
    setNotice({
      tone: 'success',
      text: viaQr
        ? `Assigned QR verified for ${cleaned}. Select an attendance action below.`
        : `Profile verified for ${cleaned}. Select an attendance action below.`,
    });
  }

  function recordStaffAction(action: StaffAction) {
    if (!verifiedStaff || !canRecordStaffAction(session, action)) return;
    const id = verifiedStaff.id;
    const event = { id: crypto.randomUUID(), label: action, time: nowLabel() };
    setStaffSessions((previous) => {
      const current = getStaffSession(previous, id);
      return new Map(previous).set(id, applyStaffAction(current, action, event));
    });
    setShowLateForm(false);
    setNotice({ tone: 'success', text: `${action} recorded for ${verifiedStaff.label}.` });
  }

  function submitLatePunchOut(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!verifiedStaff) return;
    const id = verifiedStaff.id;
    const event = { id: crypto.randomUUID(), label: '', time: nowLabel() };
    if (addLateRequest(session, lateTime, lateReason, event) === session) {
      setNotice({ tone: 'error', text: 'Provide a valid time and a reason between 4 and 500 characters while punched in.' });
      return;
    }
    setStaffSessions((previous) => {
      const current = getStaffSession(previous, id);
      return new Map(previous).set(id, addLateRequest(current, lateTime, lateReason, event));
    });
    setShowLateForm(false);
    setLateReason('');
    setNotice({ tone: 'success', text: 'Late punch-out request recorded for review.' });
  }

  return (
    <section id="kiosk-demo" className="py-16 sm:py-24 bg-surface-100 border-b border-gray-200/80 scroll-mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-reveal="rise" className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 mb-2">
              Interactive Reception &amp; Portal Preview
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink-950">
              Try the dual-mode kiosk workflow live
            </h2>
            <p className="mt-2 text-sm sm:text-base text-ink-600">
              Runs entirely in your browser starting from zero visits. Check in a visitor, approve from the host console, inspect the generated QR badge, or walk through the four-state staff attendance flow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-full bg-white p-1 border border-gray-200 shadow-sm">
              <button
                type="button"
                onClick={() => setMode('visitor')}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                  mode === 'visitor' ? 'bg-ink-950 text-white' : 'text-ink-600 hover:text-ink-950'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Visitor Mode
              </button>
              <button
                type="button"
                onClick={() => setMode('staff')}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                  mode === 'staff' ? 'bg-ink-950 text-white' : 'text-ink-600 hover:text-ink-950'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Staff Attendance
              </button>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink-800 hover:bg-surface-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-6 rounded-2xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 pop-in ${
              notice.tone === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : notice.tone === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-trust-50 border-trust-100 text-trust-600'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div
          data-reveal="rise"
          className="signal-surface mb-6 hidden sm:flex items-center gap-3 rounded-full bg-white border border-brand-100 px-4 py-2 text-[11px] font-semibold text-ink-600 shadow-sm"
          tabIndex={0}
        >
          <span className="inline-flex items-center gap-1.5 text-ink-800 shrink-0">
            <Tablet className="w-3.5 h-3.5 text-brand-500" /> Android Tablet Kiosk
          </span>
          <span
            className="signal-track signal-track--light"
            style={{ '--signal-duration': '5s', '--signal-repeat': 'infinite' } as CSSProperties}
            aria-hidden="true"
          />
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">
            <Monitor className="w-3 h-3" /> Live Host Console
          </span>
        </div>

        {mode === 'visitor' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Tablet Reception Kiosk */}
            <div className="lg:col-span-6 rounded-3xl bg-ink-950 p-3 shadow-xl border border-ink-800">
              <div className="rounded-[20px] bg-white overflow-hidden">
                <div className="bg-ink-900 text-white px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-brand-200 font-semibold">
                      Reception Tablet App
                    </p>
                    <p className="text-sm font-semibold">Visitor Self-Service Kiosk</p>
                  </div>
                  <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setVisitorTab('checkin')}
                      className={`min-h-10 sm:min-h-0 rounded-full px-3 py-1 font-semibold transition-colors ${
                        visitorTab === 'checkin' ? 'bg-brand-600 text-[#0a0a0c]' : 'text-gray-300 hover:text-white'
                      }`}
                    >
                      Check-In
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisitorTab('status')}
                      className={`min-h-10 sm:min-h-0 rounded-full px-3 py-1 font-semibold transition-colors ${
                        visitorTab === 'status' ? 'bg-brand-600 text-[#0a0a0c]' : 'text-gray-300 hover:text-white'
                      }`}
                    >
                      Status / Exit
                    </button>
                  </div>
                </div>

                {visitorTab === 'checkin' ? (
                  <form onSubmit={handleCheckIn} className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-ink-950">New visitor entry</h3>
                      <button
                        type="button"
                        onClick={fillSampleVisitor}
                        className="inline-flex items-center gap-1 rounded-full bg-brand-50 border border-brand-200 px-3 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 transition-colors"
                      >
                        <Sparkles className="w-3 h-3" /> Fill sample input
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="sim-v-name" className="block text-xs font-semibold text-ink-800 mb-1">
                          Full name *
                        </label>
                        <input
                          id="sim-v-name"
                          type="text"
                          value={visitorName}
                          onChange={(e) => setVisitorName(e.target.value)}
                          placeholder="Visitor full name"
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                        />
                      </div>
                      <div>
                        <label htmlFor="sim-v-email" className="block text-xs font-semibold text-ink-800 mb-1">
                          Email address *
                        </label>
                        <input
                          id="sim-v-email"
                          type="email"
                          value={visitorEmail}
                          onChange={(e) => setVisitorEmail(e.target.value)}
                          placeholder="visitor@company.com"
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="sim-v-org" className="block text-xs font-semibold text-ink-800 mb-1">
                        Organisation
                      </label>
                      <input
                        id="sim-v-org"
                        type="text"
                        value={visitorOrg}
                        onChange={(e) => setVisitorOrg(e.target.value)}
                        placeholder="Company or institution"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="sim-v-reason" className="block text-xs font-semibold text-ink-800 mb-1">
                          Reason of visit
                        </label>
                        <select
                          id="sim-v-reason"
                          value={visitReason}
                          onChange={(e) => setVisitReason(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                        >
                          {VISIT_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="sim-v-host" className="block text-xs font-semibold text-ink-800 mb-1">
                          Host to meet
                        </label>
                        <select
                          id="sim-v-host"
                          value={visitHost}
                          onChange={(e) => setVisitHost(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                        >
                          {DEMO_HOSTS.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-dashed border-gray-300 bg-surface-50 p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                            photoCaptured ? 'bg-emerald-100 text-emerald-700' : 'bg-white border border-gray-200 text-ink-600'
                          }`}
                        >
                          {photoCaptured ? <Check className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-ink-950">
                            {photoCaptured ? 'Visitor photo captured' : 'Visitor photo required'}
                          </p>
                          <p className="text-[11px] text-ink-500">
                            Simulated capture (no webcam access requested)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPhotoCaptured((v) => !v)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-800 hover:bg-surface-100 transition-colors"
                      >
                        {photoCaptured ? 'Retake' : 'Take Photo'}
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-10 sm:min-h-0 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-[#0a0a0c] hover:bg-brand-700 transition-colors shadow-sm"
                    >
                      Submit Check-In &amp; Notify Host
                    </button>
                  </form>
                ) : (
                  <div className="p-5 sm:p-6 space-y-4">
                    <h3 className="text-base font-bold text-ink-950">Check status or check out</h3>
                    <div className="relative">
                      <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={lookupQuery}
                        onChange={(e) => setLookupQuery(e.target.value)}
                        placeholder="Enter pass code (e.g. SV-1001), name, or email"
                        aria-label="Lookup visitor pass"
                        className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                      />
                    </div>

                    {visits.length === 0 ? (
                      <p className="rounded-2xl bg-surface-50 border border-gray-200 p-6 text-center text-xs text-ink-500">
                        No visits recorded yet. Switch to Check-In to create your first entry.
                      </p>
                    ) : matchedLookup.length === 0 ? (
                      <p className="rounded-2xl bg-surface-50 border border-gray-200 p-6 text-center text-xs text-ink-500">
                        Enter a matching pass code or email to inspect status or confirm checkout.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {matchedLookup.map((v) => (
                          <div key={v.id} className="rounded-2xl border border-gray-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-ink-950">{v.passCode}</span>
                                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${VISIT_BADGE_STYLES[v.status]}`}>
                                  {v.status}
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-ink-950 mt-1">{v.name}</p>
                              <p className="text-xs text-ink-500">
                                {v.reason} · {v.host}
                              </p>
                              {v.hostNote && (
                                <p className="text-xs text-ink-600 mt-1 italic">Host note: {v.hostNote}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {v.status === 'Accepted' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setBadgeVisitId(v.id)}
                                    className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-ink-800 hover:bg-surface-100"
                                  >
                                    Badge
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => endVisit(v.id)}
                                    className="rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-ink-800"
                                  >
                                    Confirm Exit
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Host & Admin Console */}
            <div className="lg:col-span-6 rounded-3xl bg-white border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-trust-600 font-semibold">
                    Web Portal View
                  </p>
                  <h3 className="text-base font-bold text-ink-950">Host Approval Console</h3>
                </div>
                <div className="inline-flex rounded-full bg-surface-100 p-0.5 border border-gray-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setHostFilter('all')}
                    className={`rounded-full px-3 py-1 font-semibold ${
                      hostFilter === 'all' ? 'bg-white text-ink-950 shadow-sm' : 'text-ink-600'
                    }`}
                  >
                    All ({counts.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHostFilter('pending')}
                    className={`rounded-full px-3 py-1 font-semibold ${
                      hostFilter === 'pending' ? 'bg-white text-ink-950 shadow-sm' : 'text-ink-600'
                    }`}
                  >
                    Pending ({counts.pending})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 divide-x divide-gray-100 border-b border-gray-100 bg-surface-50/70 text-center">
                {[
                  { label: 'Total', val: counts.total },
                  { label: 'Pending', val: counts.pending },
                  { label: 'Active', val: counts.active },
                  { label: 'Completed', val: counts.completed },
                ].map((kpi) => (
                  <div key={kpi.label} className="py-3 px-2">
                    <p className="font-display text-lg font-bold text-ink-950">{kpi.val}</p>
                    <p className="text-[11px] text-ink-500">{kpi.label}</p>
                  </div>
                ))}
              </div>

              <div className="p-5 sm:p-6 max-h-[460px] overflow-y-auto space-y-3.5">
                {filteredVisits.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-surface-50 p-10 text-center">
                    <QrCode className="w-7 h-7 text-ink-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-ink-800">
                      {counts.total === 0 ? 'Waiting for first check-in' : 'No pending approvals'}
                    </p>
                    <p className="text-xs text-ink-500 mt-1">
                      {counts.total === 0
                        ? 'Submit a visitor entry on the left kiosk to review, accept, print a QR badge, or check out.'
                        : 'Switch back to All to inspect accepted, rejected, or completed visits.'}
                    </p>
                  </div>
                ) : (
                  filteredVisits.map((v) => {
                    const draft = noteDrafts[v.id] || '';
                    return (
                      <div key={v.id} className="rounded-2xl border border-gray-200 p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-ink-950">{v.passCode}</span>
                              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${VISIT_BADGE_STYLES[v.status]}`}>
                                {v.status}
                              </span>
                              <span className="text-[11px] text-ink-500">In: {v.checkInTime}</span>
                              {v.checkOutTime && (
                                <span className="text-[11px] text-ink-500">· Out: {v.checkOutTime}</span>
                              )}
                            </div>
                            <p className="text-sm font-bold text-ink-950 mt-1">
                              {v.name} <span className="font-normal text-ink-500">· {v.organisation}</span>
                            </p>
                            <p className="text-xs text-ink-600">
                              {v.email} · {v.reason} → <span className="font-medium text-ink-800">{v.host}</span>
                            </p>
                          </div>
                        </div>

                        {v.status === 'Pending' && (
                          <div className="space-y-2.5 pt-1">
                            <div>
                              <div className="flex items-center justify-between text-[11px] text-ink-500 mb-1">
                                <label htmlFor={`note-${v.id}`}>Optional host note</label>
                                <span>{draft.length}/500</span>
                              </div>
                              <textarea
                                id={`note-${v.id}`}
                                rows={2}
                                maxLength={500}
                                value={draft}
                                onChange={(e) =>
                                  setNoteDrafts((prev) => ({ ...prev, [v.id]: e.target.value }))
                                }
                                placeholder="e.g. Please escort to Conference Room B"
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => decideVisit(v.id, 'Accepted')}
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => decideVisit(v.id, 'Rejected')}
                                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                            </div>
                          </div>
                        )}

                        {v.status !== 'Pending' && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100">
                            <p className="text-xs text-ink-600">
                              {v.hostNote ? `Note: ${v.hostNote}` : 'No host note attached.'}
                            </p>
                            {v.status === 'Accepted' && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setBadgeVisitId(v.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-ink-800 hover:bg-surface-100"
                                >
                                  <QrCode className="w-3.5 h-3.5" /> View QR Badge
                                </button>
                                <button
                                  type="button"
                                  onClick={() => endVisit(v.id)}
                                  className="rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-ink-800"
                                >
                                  End Visit
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Staff Attendance Mode */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 rounded-3xl bg-ink-950 p-3 shadow-xl border border-ink-800">
              <div className="rounded-[20px] bg-white overflow-hidden">
                <div className="bg-ink-900 text-white px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-trust-100 font-semibold">
                      Reception Tablet App
                    </p>
                    <p className="text-sm font-semibold">Staff Member Attendance</p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STAFF_STATUS_STYLES[staffStatus]}`}>
                    {staffStatus}
                  </span>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="sim-staff-id" className="text-xs font-semibold text-ink-800">
                        Employee ID or registered email
                      </label>
                      <button
                        type="button"
                        onClick={fillSampleStaff}
                        className="inline-flex items-center gap-1 rounded-full bg-trust-50 border border-trust-100 px-3 py-1 text-[11px] font-semibold text-trust-600 hover:bg-trust-100"
                      >
                        <Sparkles className="w-3 h-3" /> Fill sample ID
                      </button>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="sim-staff-id"
                        type="text"
                        value={staffIdentifier}
                        onChange={(e) => setStaffIdentifier(e.target.value)}
                        placeholder="e.g. EMP-1042 or staff@company.com"
                        className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-base sm:text-sm focus:border-trust-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                      />
                      <button
                        type="button"
                        onClick={() => verifyStaff(staffIdentifier, false)}
                        className="rounded-xl bg-ink-950 px-4 py-2 text-xs font-semibold text-white hover:bg-ink-800 whitespace-nowrap"
                      >
                        Verify Profile
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const code = staffIdentifier.trim() || 'EMP-1042';
                        setStaffIdentifier(code);
                        verifyStaff(code, true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-trust-500/50 bg-trust-50/60 py-2.5 text-xs font-semibold text-trust-600 hover:bg-trust-50"
                    >
                      <ScanLine className="w-4 h-4" /> Simulate Assigned QR Code Scan
                    </button>
                  </div>

                  <div className="border-t border-gray-100 pt-4 space-y-3">
                    <p className="text-xs font-semibold text-ink-800">
                      {verifiedStaff ? `Verified: ${verifiedStaff.label}` : 'Verify profile to unlock punch actions'}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={!verifiedStaff || !canRecordStaffAction(session, 'Punch In')}
                        onClick={() => recordStaffAction('Punch In')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                      >
                        <LogIn className="w-3.5 h-3.5" /> Punch In
                      </button>
                      <button
                        type="button"
                        disabled={!verifiedStaff || !canRecordStaffAction(session, 'Break Start')}
                        onClick={() => recordStaffAction('Break Start')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-40"
                      >
                        <Coffee className="w-3.5 h-3.5" /> Break Start
                      </button>
                      <button
                        type="button"
                        disabled={!verifiedStaff || !canRecordStaffAction(session, 'Break End')}
                        onClick={() => recordStaffAction('Break End')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-trust-500 py-2.5 text-xs font-semibold text-white hover:bg-trust-600 disabled:opacity-40"
                      >
                        <Clock className="w-3.5 h-3.5" /> Break End
                      </button>
                      <button
                        type="button"
                        disabled={!verifiedStaff || !canRecordStaffAction(session, 'Punch Out')}
                        onClick={() => recordStaffAction('Punch Out')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink-950 py-2.5 text-xs font-semibold text-white hover:bg-ink-800 disabled:opacity-40"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Punch Out
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={!verifiedStaff || staffStatus !== 'Working' || session.lateRequestPending}
                      onClick={() => setShowLateForm((v) => !v)}
                      className="text-xs font-semibold text-brand-700 hover:underline disabled:opacity-40 disabled:no-underline"
                    >
                      Forgot to punch out? Submit Late Punch-Out request
                    </button>

                    {showLateForm && verifiedStaff && (
                      <form onSubmit={submitLatePunchOut} className="rounded-2xl bg-surface-50 border border-gray-200 p-4 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label htmlFor="late-time" className="block text-[11px] font-semibold text-ink-800 mb-1">
                              Approx. time
                            </label>
                            <input
                              id="late-time"
                              type="time"
                              value={lateTime}
                              onChange={(e) => setLateTime(e.target.value)}
                              className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label htmlFor="late-reason" className="block text-[11px] font-semibold text-ink-800 mb-1">
                              Reason
                            </label>
                            <input
                              id="late-reason"
                              required
                              minLength={4}
                              maxLength={500}
                              type="text"
                              value={lateReason}
                              onChange={(e) => setLateReason(e.target.value)}
                              placeholder="e.g. Off-site client visit"
                              className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                            />
                          </div>
                        </div>
                        <button
                          type="submit"
                          className="rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-[#0a0a0c] hover:bg-brand-700"
                        >
                          Submit Late Punch-Out
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-3xl bg-white border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-trust-600 font-semibold">
                    Live Attendance Timeline
                  </p>
                  <h3 className="text-base font-bold text-ink-950">Current state &amp; log</h3>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${STAFF_STATUS_STYLES[staffStatus]}`}>
                  {staffStatus}
                </span>
              </div>

              <div className="p-5 sm:p-6">
                {staffTimeline.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-surface-50 p-10 text-center">
                    <Clock className="w-7 h-7 text-ink-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-ink-800">No attendance events yet</p>
                    <p className="text-xs text-ink-500 mt-1">
                      Verify an Employee ID or scan a QR code on the left tablet, then tap Punch In to begin the timeline.
                    </p>
                  </div>
                ) : (
                  <ol className="space-y-3">
                    {staffTimeline.map((evt) => (
                      <li key={evt.id} className="rounded-xl border border-gray-200 bg-surface-50 px-4 py-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-ink-950">{evt.label}</p>
                          {evt.note && <p className="text-xs text-ink-600 mt-0.5">{evt.note}</p>}
                        </div>
                        <span className="font-mono text-xs text-ink-500 shrink-0">{evt.time}</span>
                      </li>
                    ))}
                  </ol>
                )}

                <p className="mt-5 text-[11px] text-ink-500">
                  Reception Settings and Logout are protected in production by your organisation&apos;s 4-digit secret code.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* QR Badge Modal */}
      {badgeVisit && (
        <dialog
          ref={badgeDialog}
          onCancel={(event) => { event.preventDefault(); setBadgeVisitId(null); }}
          aria-labelledby="qr-badge-title"
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-transparent p-0 backdrop:bg-ink-950/60 backdrop:backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border border-gray-200 shadow-2xl overflow-hidden">
            <div className="bg-ink-950 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-brand-200 font-semibold">Visitor Pass</p>
                <h4 id="qr-badge-title" className="text-base font-bold">
                  SegueVisit · {badgeVisit.passCode}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setBadgeVisitId(null)}
                aria-label="Close badge preview"
                className="rounded-lg p-1 text-gray-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 text-center space-y-4">
              <div className="inline-flex justify-center">
                <QrMatrixSvg seed={`${badgeVisit.passCode}-${badgeVisit.email}`} size={136} />
              </div>
              <div>
                <p className="text-lg font-bold text-ink-950">{badgeVisit.name}</p>
                <p className="text-xs text-ink-600">{badgeVisit.organisation}</p>
              </div>
              <div className="rounded-xl bg-surface-50 border border-gray-200 p-3 text-left text-xs space-y-1 text-ink-600">
                <p><span className="font-semibold text-ink-800">Host:</span> {badgeVisit.host}</p>
                <p><span className="font-semibold text-ink-800">Reason:</span> {badgeVisit.reason}</p>
                <p><span className="font-semibold text-ink-800">Checked in:</span> {badgeVisit.checkInTime}</p>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setNotice({
                      tone: 'info',
                      text: `Simulated print job queued for ${badgeVisit.passCode} (Brother QL-810W over LAN IP).`,
                    })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-[#0a0a0c] hover:bg-brand-700"
                >
                  <Printer className="w-4 h-4" /> Print Badge
                </button>
                <button
                  type="button"
                  onClick={() => setBadgeVisitId(null)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-ink-800 hover:bg-surface-100"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}
