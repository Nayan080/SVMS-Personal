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
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) throw new Error('Shared lead rate limiter is not configured');

  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(['EVAL', rateLimitScript, 1, `seguevisit:leads:v1:${ip ?? 'unknown'}`, WINDOW_SECONDS, MAX_REQUESTS]),
    redirect: 'error',
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error('Shared lead rate limiter unavailable');
  const { result } = await response.json();
  if (!Number.isInteger(result) || result < 0 || result > WINDOW_SECONDS) {
    throw new Error('Invalid shared lead rate limiter response');
  }
  return result;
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
