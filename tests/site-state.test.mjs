import assert from 'node:assert/strict';
import test from 'node:test';
import { areVisibleAnswersOpen, toggleVisibleAnswers } from '../src/lib/faq-state.ts';
import { getIndexingConfig } from '../src/lib/indexing.mjs';
import {
  addLateRequest, applyStaffAction, canTransitionVisit, getStaffSession, initialSimulatorRecords,
} from '../src/lib/simulator-state.ts';

const origin = 'https://www.seguevisit.com';

test('FAQ bulk action uses visible ids and preserves the rest', () => {
  const opened = new Set(['other', 'also-other']);
  assert.equal(areVisibleAnswersOpen(opened, ['visible']), false);
  const expanded = toggleVisibleAnswers(opened, ['visible']);
  assert.deepEqual(expanded, new Set(['other', 'also-other', 'visible']));
  assert.equal(areVisibleAnswersOpen(expanded, ['visible']), true);
  assert.deepEqual(toggleVisibleAnswers(expanded, ['visible']), opened);
  assert.equal(areVisibleAnswersOpen(expanded, []), false);
});

test('visitor transitions require approval before checkout and preserve terminal status', () => {
  assert.ok(canTransitionVisit('Pending', 'Accepted'));
  assert.ok(canTransitionVisit('Pending', 'Rejected'));
  assert.ok(canTransitionVisit('Accepted', 'Completed'));
  assert.equal(canTransitionVisit('Pending', 'Completed'), false);
  assert.equal(canTransitionVisit('Rejected', 'Accepted'), false);
  assert.equal(canTransitionVisit('Completed', 'Completed'), false);
});

test('staff transitions keep histories independent and disallow duplicate punch-out', () => {
  const { staffSessions } = initialSimulatorRecords();
  const event = (label) => ({ id: label, label, time: '12:00' });
  let session = getStaffSession(staffSessions, 'a');
  assert.equal(applyStaffAction(session, 'Punch Out', event('out')), session);
  session = applyStaffAction(session, 'Punch In', event('in'));
  session = applyStaffAction(session, 'Break Start', event('break'));
  assert.equal(session.status, 'On Break');
  session = applyStaffAction(session, 'Break End', event('resume'));
  session = applyStaffAction(session, 'Punch Out', event('out'));
  assert.equal(session.status, 'Left');
  assert.equal(applyStaffAction(session, 'Punch Out', event('out-again')), session);
  staffSessions.set('a', session);
  assert.equal(getStaffSession(staffSessions, 'b').timeline.length, 0);
  assert.equal(getStaffSession(staffSessions, 'a').timeline.length, 4);
});

test('late request validates inputs, records once and leaves attendance working', () => {
  const event = { id: 'request', label: '', time: '18:45' };
  const working = { status: 'Working', timeline: [], lateRequestPending: false };
  assert.equal(addLateRequest(working, '', 'Synthetic reason', event), working);
  assert.equal(addLateRequest(working, '18:30', '  x ', event), working);
  const pending = addLateRequest(working, '18:30', 'Synthetic reason', event);
  assert.equal(pending.status, 'Working');
  assert.match(pending.timeline[0].label, /Pending review/);
  assert.equal(addLateRequest(pending, '18:31', 'Another request', event), pending);
});

test('simulator reset starts with fresh visits and identity sessions', () => {
  const active = initialSimulatorRecords();
  active.visits.push({ id: 'sample-visit' });
  active.staffSessions.set('sample', { status: 'Working', timeline: [], lateRequestPending: false });
  const reset = initialSimulatorRecords();
  assert.equal(reset.visits.length, 0);
  assert.equal(reset.staffSessions.size, 0);
});

test('indexing is opt-in and excludes development, previews and noncanonical origins', () => {
  const approved = { NODE_ENV: 'production', NEXT_PUBLIC_SITE_URL: origin, SITE_INDEXING: 'enabled' };
  assert.equal(getIndexingConfig({}).indexable, false);
  assert.equal(getIndexingConfig({ ...approved, NODE_ENV: 'development' }).indexable, false);
  assert.equal(getIndexingConfig({ ...approved, VERCEL_ENV: 'preview' }).indexable, false);
  assert.equal(getIndexingConfig({ ...approved, NEXT_PUBLIC_SITE_URL: 'https://preview.example.test' }).indexable, false);
  assert.equal(getIndexingConfig(approved).indexable, true);
  assert.throws(() => getIndexingConfig({ NEXT_PUBLIC_SITE_URL: 'https://example.test/path' }));
  assert.throws(() => getIndexingConfig({ NEXT_PUBLIC_SITE_URL: 'https://user:pass@example.test' }));
});
