import { z } from 'zod';

const emailSchema = z.string().trim().max(254).pipe(z.email());

const ALLOWED_ZEPTOMAIL_HOSTS = new Set([
  'api.zeptomail.com',
  'api.zeptomail.in',
  'api.zeptomail.eu',
  'api.zeptomail.com.au',
  'api.zeptomail.jp',
  'api.zeptomail.sa',
  'api.zeptomail.ca',
  'api.zeptomail.uk',
]);

export interface ZeptoMailConfig {
  enabled: boolean;
  apiUrl: string;
  sendMailToken: string;
  fromAddress: string;
  fromName: string;
  ownerTo: string;
  customerReplyTo: string;
  customerConfirmationEnabled: boolean;
}

export interface ZeptoMailAddress {
  address: string;
  name?: string;
}

export interface ZeptoMailSendInput {
  to: ZeptoMailAddress;
  replyTo?: ZeptoMailAddress;
  subject: string;
  htmlBody: string;
  textBody: string;
}

export type ZeptoMailSendResult =
  | { ok: true; requestId?: string }
  | { ok: false; code: 'timeout' | 'network' | 'rejected' | 'invalid_response' | 'invalid_input'; status?: number; message: string };

export function sanitizeHeaderText(value: string): string {
  return value.replace(/[\r\n\u0000-\u001F\u007F]+/g, ' ').trim();
}

export function hasHeaderInjection(value: string): boolean {
  return /[\r\n\u0000]/.test(value);
}

export function isApprovedZeptoMailUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:') return false;
    if (url.username || url.password) return false;
    if (!ALLOWED_ZEPTOMAIL_HOSTS.has(url.hostname.toLowerCase())) return false;
    if (!url.pathname || url.pathname === '/') return false;
    return true;
  } catch {
    return false;
  }
}

export function parseValidatedEmail(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || hasHeaderInjection(trimmed)) return null;
  const parsed = emailSchema.safeParse(trimmed);
  return parsed.success ? parsed.data : null;
}

export function getZeptoMailConfig(
  env: NodeJS.ProcessEnv = process.env,
): { enabled: false } | { enabled: true; valid: true; config: ZeptoMailConfig } | { enabled: true; valid: false; reason: string } {
  if (env.LEAD_EMAIL_ENABLED?.trim() !== 'true') {
    return { enabled: false };
  }

  const apiUrl = env.ZEPTOMAIL_API_URL?.trim() ?? '';
  if (!isApprovedZeptoMailUrl(apiUrl)) {
    return { enabled: true, valid: false, reason: 'ZEPTOMAIL_API_URL must be an approved ZeptoMail HTTPS endpoint.' };
  }

  const sendMailToken = env.ZEPTOMAIL_SEND_MAIL_TOKEN?.trim() ?? '';
  if (!sendMailToken || hasHeaderInjection(sendMailToken)) {
    return { enabled: true, valid: false, reason: 'ZEPTOMAIL_SEND_MAIL_TOKEN is missing or invalid.' };
  }

  const fromAddress = parseValidatedEmail(env.LEAD_EMAIL_FROM);
  if (!fromAddress) {
    return { enabled: true, valid: false, reason: 'LEAD_EMAIL_FROM must be a valid email address.' };
  }

  const ownerTo = parseValidatedEmail(env.LEAD_EMAIL_OWNER_TO);
  if (!ownerTo) {
    return { enabled: true, valid: false, reason: 'LEAD_EMAIL_OWNER_TO must be a valid email address.' };
  }

  const rawReplyTo = env.LEAD_EMAIL_CUSTOMER_REPLY_TO?.trim();
  const customerReplyTo = rawReplyTo ? parseValidatedEmail(rawReplyTo) : ownerTo;
  if (!customerReplyTo) {
    return { enabled: true, valid: false, reason: 'LEAD_EMAIL_CUSTOMER_REPLY_TO must be a valid email address.' };
  }

  const fromName = sanitizeHeaderText(env.LEAD_EMAIL_FROM_NAME?.trim() || 'SegueVisit') || 'SegueVisit';
  const customerConfirmationEnabled = env.LEAD_CUSTOMER_CONFIRMATION_ENABLED?.trim() !== 'false';

  return {
    enabled: true,
    valid: true,
    config: {
      enabled: true,
      apiUrl,
      sendMailToken,
      fromAddress,
      fromName,
      ownerTo,
      customerReplyTo,
      customerConfirmationEnabled,
    },
  };
}

export async function sendZeptoMailEmail(
  config: ZeptoMailConfig,
  input: ZeptoMailSendInput,
  options: { timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<ZeptoMailSendResult> {
  const timeoutMs = options.timeoutMs ?? 8000;
  const fetchImpl = options.fetchImpl ?? fetch;

  const toAddress = parseValidatedEmail(input.to.address);
  if (!toAddress) {
    return { ok: false, code: 'invalid_input', message: 'Invalid recipient email address.' };
  }

  const replyToAddress = input.replyTo ? parseValidatedEmail(input.replyTo.address) : null;
  if (input.replyTo && !replyToAddress) {
    return { ok: false, code: 'invalid_input', message: 'Invalid Reply-To email address.' };
  }

  const subject = sanitizeHeaderText(input.subject);
  if (!subject) {
    return { ok: false, code: 'invalid_input', message: 'Email subject is required.' };
  }

  const payload: Record<string, unknown> = {
    from: {
      address: config.fromAddress,
      name: config.fromName,
    },
    to: [
      {
        email_address: {
          address: toAddress,
          ...(input.to.name ? { name: sanitizeHeaderText(input.to.name) } : {}),
        },
      },
    ],
    subject,
    htmlbody: input.htmlBody,
    textbody: input.textBody,
  };

  if (replyToAddress) {
    payload.reply_to = [
      {
        address: replyToAddress,
        ...(input.replyTo?.name ? { name: sanitizeHeaderText(input.replyTo.name) } : {}),
      },
    ];
  }

  let response: Response;
  try {
    response = await fetchImpl(config.apiUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Zoho-enczapikey ${config.sendMailToken}`,
      },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return {
      ok: false,
      code: isTimeout ? 'timeout' : 'network',
      message: isTimeout ? 'ZeptoMail request timed out.' : 'ZeptoMail network request failed.',
    };
  }

  let parsedBody: unknown = null;
  try {
    parsedBody = await response.json();
  } catch {
    void response.body?.cancel().catch(() => {});
    if (!response.ok) {
      return {
        ok: false,
        code: 'rejected',
        status: response.status,
        message: `ZeptoMail rejected request with status ${response.status}.`,
      };
    }
    return {
      ok: false,
      code: 'invalid_response',
      status: response.status,
      message: 'ZeptoMail returned a non-JSON response.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      code: 'rejected',
      status: response.status,
      message: `ZeptoMail rejected request with status ${response.status}.`,
    };
  }

  if (!parsedBody || typeof parsedBody !== 'object') {
    return {
      ok: false,
      code: 'invalid_response',
      status: response.status,
      message: 'ZeptoMail returned an unexpected response payload.',
    };
  }

  const record = parsedBody as Record<string, unknown>;
  if ('error' in record && record.error) {
    return {
      ok: false,
      code: 'rejected',
      status: response.status,
      message: 'ZeptoMail returned an error payload.',
    };
  }

  const requestId = typeof record.request_id === 'string' ? record.request_id : undefined;
  return { ok: true, requestId };
}
