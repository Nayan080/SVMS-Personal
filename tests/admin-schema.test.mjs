import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAdminStorage } from '../src/lib/admin-schema.ts';

test('corrupt workspace data falls back without discarding unrelated valid fields', () => {
  for (const input of [null, 'null', '[]', '{broken', 'false']) assert.deepEqual(validateAdminStorage(input), {});
  assert.deepEqual(validateAdminStorage(JSON.stringify({ assets: {}, lanyard: null, faqs: [] })), { faqs: [] });
  assert.deepEqual(validateAdminStorage(JSON.stringify({ assets: [null], lanyard: { visible: 'false' } })), {});
});

test('legacy pricing and contact values migrate to the shared field names', () => {
  const plan = { id: 'trial', name: 'Trial', price: 'Free for 7 days', tagline: 'Preview', features: [], featured: false, visible: true };
  const seo = { title: '', description: '', india: 'info@example.test', australia: 'info@example.test', pixel: '', ga: '', emailAlert: false, autoReply: false, whatsapp: false };
  const saved = validateAdminStorage(JSON.stringify({ plans: [plan], seo }));
  assert.equal(saved.plans[0].priceLabel, plan.price);
  assert.equal(saved.plans[0].desc, plan.tagline);
  assert.equal(saved.seo.email, seo.india);
});
