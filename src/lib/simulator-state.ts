export type VisitStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Completed';
export type StaffStatus = 'Not Logged In Yet' | 'Working' | 'On Break' | 'Left';
export type StaffAction = 'Punch In' | 'Break Start' | 'Break End' | 'Punch Out';

export interface StaffEvent {
  id: string;
  label: string;
  time: string;
  note?: string;
}

export interface StaffSession {
  status: StaffStatus;
  timeline: StaffEvent[];
  lateRequestPending: boolean;
}

const transitions: Record<StaffStatus, Partial<Record<StaffAction, StaffStatus>>> = {
  'Not Logged In Yet': { 'Punch In': 'Working' },
  Working: { 'Break Start': 'On Break', 'Punch Out': 'Left' },
  'On Break': { 'Break End': 'Working', 'Punch Out': 'Left' },
  Left: { 'Punch In': 'Working' },
};

export function initialSimulatorRecords() {
  return { visits: [], staffSessions: new Map<string, StaffSession>() };
}

export function getStaffSession(sessions: ReadonlyMap<string, StaffSession>, id: string) {
  return sessions.get(id) ?? { status: 'Not Logged In Yet', timeline: [], lateRequestPending: false } satisfies StaffSession;
}

export function canTransitionVisit(from: VisitStatus, to: VisitStatus) {
  return (from === 'Pending' && (to === 'Accepted' || to === 'Rejected')) ||
    (from === 'Accepted' && to === 'Completed');
}

export function canRecordStaffAction(session: StaffSession, action: StaffAction) {
  return transitions[session.status][action] !== undefined;
}

export function applyStaffAction(session: StaffSession, action: StaffAction, event: StaffEvent): StaffSession {
  const status = transitions[session.status][action];
  if (!status) return session;
  return {
    status,
    timeline: [event, ...session.timeline],
    lateRequestPending: action === 'Punch In' ? false : session.lateRequestPending,
  };
}

export function addLateRequest(session: StaffSession, time: string, reason: string, event: StaffEvent): StaffSession {
  const note = reason.trim();
  if (session.status !== 'Working' || session.lateRequestPending ||
      !/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(time) || note.length < 4 || note.length > 500) {
    return session;
  }
  return {
    ...session,
    lateRequestPending: true,
    timeline: [{ ...event, label: `Late Punch-Out (${time}) · Pending review`, note }, ...session.timeline],
  };
}
