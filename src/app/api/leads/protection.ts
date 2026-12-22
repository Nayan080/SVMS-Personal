import { isIP } from 'node:net';

const WINDOW_SECONDS = 600;
const MAX_REQUESTS = 10;

// Redis runs the counter and its expiration atomically across all app instances.
const rateLimitScript = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
if count <= tonumber(ARGV[2]) then
  return 0
end
return math.max(1, math.ceil(redis.call('PTTL', KEYS[1]) / 1000))
`;

export function leadClientIp(headers: Headers): string | undefined {
  const header = process.env.LEADS_TRUSTED_IP_HEADER?.trim();
  const address = header ? headers.get(header)?.trim() : undefined;
  if (!address || !isIP(address)) return undefined;
  return isIP(address) === 6 ? new URL(`http://[${address}]`).hostname : address;
}

export async function leadRetryAfter(ip?: string): Promise<number> {
  const result = await redisCommand(['EVAL', rateLimitScript, 1, `seguevisit:leads:v1:${ip ?? 'unknown'}`, WINDOW_SECONDS, MAX_REQUESTS]);
  if (typeof result !== 'number' || !Number.isInteger(result) || result < 0 || result > WINDOW_SECONDS) {
    throw new Error('Invalid shared lead rate limiter response');
  }
  return result;
}

function assertAllowedEndpoint(raw: string, name: string): URL {
  const url = new URL(raw);
  const allowHttp = process.env.NODE_ENV !== 'production';
  if (url.protocol !== 'https:' && !(allowHttp && url.protocol === 'http:')) {
    throw new Error(`${name} must use https:// in production`);
  }
  return url;
}

async function redisCommand(command: (string | number)[]): Promise<unknown> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) throw new Error('Shared lead rate limiter is not configured');
  assertAllowedEndpoint(url, 'UPSTASH_REDIS_REST_URL');

  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    redirect: 'error',
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error('Shared lead rate limiter unavailable');
  const { result } = await response.json();
  return result;
}

const claimScript = `
local fingerprint = redis.call('HGET', KEYS[1], 'fingerprint')
if fingerprint then
  if fingerprint ~= ARGV[1] then return 'conflict' end
  return redis.call('HGET', KEYS[1], 'state')
end
redis.call('HSET', KEYS[1], 'fingerprint', ARGV[1], 'state', 'pending')
redis.call('EXPIRE', KEYS[1], ARGV[2])
return 'claimed'
`;

const finishScript = `
if redis.call('HGET', KEYS[1], 'fingerprint') ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'state', ARGV[2])
return 1
`;

const submissionKey = (id: string) => `seguevisit:lead-submission:v1:${id}`;

export async function claimLead(id: string, fingerprint: string) {
  const state = await redisCommand(['EVAL', claimScript, 1, submissionKey(id), fingerprint, 86400]);
  if (state === 'claimed' || state === 'pending' || state === 'accepted' || state === 'uncertain' || state === 'conflict') {
    return state;
  }
  throw new Error('Invalid lead submission state');
}

export async function finishLead(id: string, fingerprint: string, state: 'accepted' | 'uncertain') {
  const result = await redisCommand(['EVAL', finishScript, 1, submissionKey(id), fingerprint, state]);
  if (result !== 1) throw new Error('Could not record lead delivery state');
}

export async function releaseLead(id: string, fingerprint: string) {
  const release = `
if redis.call('HGET', KEYS[1], 'fingerprint') == ARGV[1] and redis.call('HGET', KEYS[1], 'state') == 'pending' then
  return redis.call('DEL', KEYS[1])
end
return 0
`;
  await redisCommand(['EVAL', release, 1, submissionKey(id), fingerprint]);
}

export async function verifyLeadChallenge(secret: string, token: string): Promise<boolean> {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Turnstile unavailable');
  const result = await response.json();
  if (typeof result?.success !== 'boolean' || result['error-codes']?.includes('internal-error')) {
    throw new Error('Turnstile verification unavailable');
  }
  return result.success;
}
