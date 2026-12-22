import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import { validateAdminStorage } from '../src/lib/admin-schema.ts';
import { leadFields } from '../src/lib/lead-schema.ts';

test('stored workspace JSON with arbitrary field types can be read without throwing', () => {
  const fields = ['leads', 'assets', 'sections', 'plans', 'testimonials', 'faqs', 'hero'];
  fc.assert(fc.property(fc.constantFrom(...fields), fc.jsonValue(), (field, value) => {
    assert.doesNotThrow(() => validateAdminStorage(JSON.stringify({ [field]: value })));
  }), { seed: 20261222, numRuns: 200 });
});

test('office counts accept only whole numbers within the supported range', () => {
  fc.assert(fc.property(fc.oneof(fc.integer({ min: -100, max: 10100 }), fc.double({ min: -100, max: 10100 })), count => {
    const result = leadFields.safeParse({ fullName: 'Jordan Example', workEmail: 'jordan@example.test', totalOffices: count });
    assert.equal(result.success, Number.isInteger(count) && count >= 1 && count <= 10000);
  }), { seed: 20261222, numRuns: 200 });
});
