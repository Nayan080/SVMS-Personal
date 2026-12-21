import test from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../src/app/api/leads/route.ts';
import { getZeptoMailConfig, isApprovedZeptoMailUrl, sendZeptoMailEmail } from '../src/lib/email/zeptomail.ts';
import { buildCustomerConfirmationEmail, buildOwnerLeadNotificationEmail, escapeHtml } from '../src/lib/email/templates.ts';

function validBody(overrides = {}) {
  return {
    fullName: 'Aarav Mehta',
    workEmail: 'aarav.mehta@example.com',
    phone: '+91-9876543210',
    companyName: 'Acme Logistics',
    totalOffices: 12,
    address: 'Bengaluru, India',
    message: 'Looking for a multi-site visitor management demo.',
    sourcePage: '/demo',
    requestId: '11111111-1111-4111-8111-111111111111',
    turnstileToken: 'turnstile-ok',
    ...overrides,
  };
}

function makeRequest(body, headers = {}) {
  return new Request('https://www.seguevisit.com/api/leads', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function createRedisMock() {
  const rateCounts = new Map();
  const submissions = new Map();

  return {
    submissions,
    async handle(command) {
      const [op, , numKeys, key, arg1, arg2] = command;
      assert.equal(op, 'EVAL');
      assert.equal(numKeys, 1);

      if (key.startsWith('seguevisit:leads:v1:')) {
        const count = (rateCounts.get(key) ?? 0) + 1;
        rateCounts.set(key, count);
        return count <= Number(arg2) ? 0 : 60;
      }

      if (key.startsWith('seguevisit:lead-submission:v1:')) {
        const existing = submissions.get(key);
        if (arg2 === 'accepted' || arg2 === 'uncertain') {
          if (!existing || existing.fingerprint !== arg1) return 0;
          existing.state = arg2;
          return 1;
        }
        if (existing) {
          if (existing.fingerprint !== arg1) return 'conflict';
          return existing.state;
        }
        submissions.set(key, { fingerprint: arg1, state: 'pending' });
        return 'claimed';
      }

      throw new Error(`Unexpected Redis key: ${key}`);
    },
  };
}

function withEnv(vars, fn) {
  const prev = {};
  for (const key of Object.keys(vars)) {
    prev[key] = process.env[key];
    if (vars[key] === undefined) delete process.env[key];
    else process.env[key] = vars[key];
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const key of Object.keys(vars)) {
        if (prev[key] === undefined) delete process.env[key];
        else process.env[key] = prev[key];
      }
    });
}

const baseEmailEnv = {
  TURNSTILE_SECRET_KEY: 'turnstile-secret',
  UPSTASH_REDIS_REST_URL: 'https://redis.example.test',
  UPSTASH_REDIS_REST_TOKEN: 'redis-token',
  CRM_WEBHOOK_URL: undefined,
  CRM_WEBHOOK_TOKEN: undefined,
  LEAD_EMAIL_ENABLED: 'true',
  ZEPTOMAIL_API_URL: 'https://api.zeptomail.in/v1.1/email',
  ZEPTOMAIL_SEND_MAIL_TOKEN: 'test-zepto-token-secret',
  LEAD_EMAIL_FROM: 'noreply@seguevisit.com',
  LEAD_EMAIL_FROM_NAME: 'SegueVisit',
  LEAD_EMAIL_OWNER_TO: 'owner@segueit.com',
  LEAD_EMAIL_CUSTOMER_REPLY_TO: 'support@segueit.com',
  LEAD_CUSTOMER_CONFIRMATION_ENABLED: 'true',
};

test('ZeptoMail config validates approved HTTPS origins and email addresses', () => {
  assert.equal(isApprovedZeptoMailUrl('https://api.zeptomail.com/v1.1/email'), true);
  assert.equal(isApprovedZeptoMailUrl('https://api.zeptomail.in/v1.1/email'), true);
  assert.equal(isApprovedZeptoMailUrl('http://api.zeptomail.com/v1.1/email'), false);
  assert.equal(isApprovedZeptoMailUrl('https://evil.example.com/v1.1/email'), false);

  const invalid = getZeptoMailConfig({ ...baseEmailEnv, ZEPTOMAIL_API_URL: 'https://evil.example.com/v1.1/email' });
  assert.equal(invalid.enabled, true);
  assert.equal(invalid.valid, false);

  const missingToken = getZeptoMailConfig({ ...baseEmailEnv, ZEPTOMAIL_SEND_MAIL_TOKEN: '' });
  assert.equal(missingToken.enabled, true);
  assert.equal(missingToken.valid, false);

  const valid = getZeptoMailConfig(baseEmailEnv);
  assert.equal(valid.enabled, true);
  assert.equal(valid.valid, true);
});

test('HTML escaping and header injection protection work on templates and service', async () => {
  const escaped = escapeHtml('<script>alert("xss")</script> & \'test\'');
  assert.equal(escaped.includes('<script>'), false);
  assert.equal(escaped.includes('&lt;script&gt;'), true);

  const owner = buildOwnerLeadNotificationEmail({
    enquiryReference: 'SV-11111111',
    submittedAt: '2026-12-21T06:00:00.000Z',
    sourcePage: '/demo',
    fullName: '<b>Eve</b>',
    workEmail: 'eve@example.com',
    message: '<img src=x onerror=alert(1)>',
  });
  assert.equal(owner.htmlBody.includes('<b>Eve</b>'), false);
  assert.equal(owner.htmlBody.includes('&lt;b&gt;Eve&lt;/b&gt;'), true);
  assert.equal(owner.htmlBody.includes('<img src=x'), false);

  const customer = buildCustomerConfirmationEmail({
    fullName: '<b>Eve</b>',
    enquiryReference: 'SV-11111111',
  });
  assert.equal(customer.htmlBody.includes('&lt;b&gt;Eve&lt;/b&gt;'), true);
  assert.equal(customer.subject, 'Thank You for Your Interest in SegueVisit!');

  const cfg = getZeptoMailConfig(baseEmailEnv);
  assert.equal(cfg.enabled && cfg.valid, true);
  if (cfg.enabled && cfg.valid) {
    const res = await sendZeptoMailEmail(cfg.config, {
      to: { address: "evil@example.com\r\nBcc: victim@example.com" },
      subject: 'Test',
      htmlBody: '<p>Hi</p>',
      textBody: 'Hi',
    });
    assert.equal(res.ok, false);
    assert.equal(res.code, 'invalid_input');
  }
});

test('email-only mode sends two separate emails with correct headers, recipients, Reply-To, and personalization', async () => {
  const redis = createRedisMock();
  const zeptoCalls = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      zeptoCalls.push({
        headers: init.headers,
        body: JSON.parse(init.body),
      });
      return Response.json({ message: 'OK', request_id: `req-${zeptoCalls.length}` });
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv(baseEmailEnv, async () => {
      const res = await POST(makeRequest(validBody()));
      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.ok, true);
      assert.equal(json.id, '11111111-1111-4111-8111-111111111111');
    });

    assert.equal(zeptoCalls.length, 2);

    // Email 1 sent first: Owner notification
    const ownerCall = zeptoCalls[0];
    assert.equal(ownerCall.headers.Authorization, 'Zoho-enczapikey test-zepto-token-secret');
    assert.equal(ownerCall.body.cc, undefined);
    assert.equal(ownerCall.body.bcc, undefined);
    assert.equal(ownerCall.body.from.address, 'noreply@seguevisit.com');
    assert.equal(ownerCall.body.to[0].email_address.address, 'owner@segueit.com');
    assert.equal(ownerCall.body.reply_to[0].address, 'aarav.mehta@example.com');
    assert.equal(ownerCall.body.subject, 'New Demo Enquiry | SegueVisit');
    assert.match(ownerCall.body.htmlbody, /Aarav Mehta/);
    assert.match(ownerCall.body.htmlbody, /Acme Logistics/);
    assert.match(ownerCall.body.htmlbody, /SV-11111111/);

    // Email 2 sent second: Customer confirmation
    const customerCall = zeptoCalls[1];
    assert.equal(customerCall.headers.Authorization, 'Zoho-enczapikey test-zepto-token-secret');
    assert.equal(customerCall.body.cc, undefined);
    assert.equal(customerCall.body.bcc, undefined);
    assert.equal(customerCall.body.from.address, 'noreply@seguevisit.com');
    assert.equal(customerCall.body.to[0].email_address.address, 'aarav.mehta@example.com');
    assert.equal(customerCall.body.reply_to[0].address, 'support@segueit.com');
    assert.equal(customerCall.body.subject, 'Thank You for Your Interest in SegueVisit!');
    assert.match(customerCall.body.htmlbody, /Hello Aarav Mehta,/);
    assert.match(customerCall.body.htmlbody, /SV-11111111/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('owner email failure returns 502 and does not send customer confirmation', async () => {
  const redis = createRedisMock();
  const zeptoCalls = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      zeptoCalls.push(JSON.parse(init.body));
      return Response.json({ error: { code: 'TM_4001', message: 'Invalid token' } }, { status: 401 });
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv(baseEmailEnv, async () => {
      const res = await POST(makeRequest(validBody()));
      assert.equal(res.status, 502);
    });
    assert.equal(zeptoCalls.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('customer confirmation failure after owner success preserves 201 and does not resend owner email', async () => {
  const redis = createRedisMock();
  let callCount = 0;
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      callCount += 1;
      if (callCount === 1) {
        return Response.json({ message: 'OK', request_id: 'owner-ok' });
      }
      return Response.json({ error: { message: 'Rejected' } }, { status: 500 });
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv(baseEmailEnv, async () => {
      const res = await POST(makeRequest(validBody()));
      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.ok, true);
    });
    assert.equal(callCount, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('duplicate submission replay returns 200 without resending emails, and changed details return 409', async () => {
  const redis = createRedisMock();
  let zeptoCalls = 0;
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      zeptoCalls += 1;
      return Response.json({ message: 'OK', request_id: `req-${zeptoCalls}` });
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv(baseEmailEnv, async () => {
      const first = await POST(makeRequest(validBody()));
      assert.equal(first.status, 201);

      const replay = await POST(makeRequest(validBody()));
      assert.equal(replay.status, 200);
      assert.equal(zeptoCalls, 2);

      const conflict = await POST(makeRequest(validBody({ fullName: 'Different Person' })));
      assert.equal(conflict.status, 409);
      assert.equal(zeptoCalls, 2);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('combined CRM + ZeptoMail mode works and missing configuration returns 503', async () => {
  const redis = createRedisMock();
  let crmCalls = 0;
  let zeptoCalls = 0;
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true });
    }
    if (target === 'https://crm.example.test/webhook') {
      crmCalls += 1;
      return Response.json({ ok: true });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      zeptoCalls += 1;
      return Response.json({ message: 'OK', request_id: `req-${zeptoCalls}` });
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv({ ...baseEmailEnv, CRM_WEBHOOK_URL: 'https://crm.example.test/webhook' }, async () => {
      const res = await POST(makeRequest(validBody()));
      assert.equal(res.status, 201);
    });
    assert.equal(crmCalls, 1);
    assert.equal(zeptoCalls, 2);

    await withEnv({ ...baseEmailEnv, LEAD_EMAIL_ENABLED: 'false', CRM_WEBHOOK_URL: undefined }, async () => {
      const res = await POST(makeRequest(validBody()));
      assert.equal(res.status, 503);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('provider timeout returns 502 and does not send customer confirmation', async () => {
  const redis = createRedisMock();
  let zeptoCalls = 0;
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      zeptoCalls += 1;
      const err = new Error('The operation was aborted due to timeout');
      err.name = 'TimeoutError';
      throw err;
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv(baseEmailEnv, async () => {
      const res = await POST(makeRequest(validBody()));
      assert.equal(res.status, 502);
    });
    assert.equal(zeptoCalls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('concurrent duplicate requests only deliver once and reject second in-flight request with 409', async () => {
  const redis = createRedisMock();
  let zeptoCalls = 0;
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      zeptoCalls += 1;
      await new Promise((r) => setTimeout(r, 25));
      return Response.json({ message: 'OK', request_id: `req-${zeptoCalls}` });
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv(baseEmailEnv, async () => {
      const [first, second] = await Promise.all([
        POST(makeRequest(validBody())),
        POST(makeRequest(validBody())),
      ]);
      const statuses = [first.status, second.status].sort((a, b) => a - b);
      assert.deepEqual(statuses, [201, 409]);
    });
    assert.equal(zeptoCalls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Turnstile rejection returns 400 and rate limiting returns 429 with Retry-After in email-only mode', async () => {
  const redis = createRedisMock();
  let zeptoCalls = 0;
  let turnstileSuccess = false;
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    const target = String(url);
    if (target === 'https://redis.example.test') {
      return Response.json({ result: await redis.handle(JSON.parse(init.body)) });
    }
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: turnstileSuccess });
    }
    if (target === 'https://api.zeptomail.in/v1.1/email') {
      zeptoCalls += 1;
      return Response.json({ message: 'OK', request_id: `req-${zeptoCalls}` });
    }
    throw new Error(`Unexpected fetch: ${target}`);
  };

  try {
    await withEnv(baseEmailEnv, async () => {
      const failedTurnstile = await POST(makeRequest(validBody()));
      assert.equal(failedTurnstile.status, 400);
      assert.equal(zeptoCalls, 0);

      turnstileSuccess = true;
      for (let i = 0; i < 9; i += 1) {
        const res = await POST(makeRequest(validBody({
          requestId: `11111111-1111-4111-8111-11111111111${i}`,
        })));
        assert.equal(res.status, 201);
      }

      const rateLimited = await POST(makeRequest(validBody({
        requestId: '22222222-2222-4222-8222-222222222222',
      })));
      assert.equal(rateLimited.status, 429);
      assert.equal(rateLimited.headers.get('Retry-After'), '60');
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
