# SegueVisit — ZeptoMail Dual Email Integration

## 1. Dual Email Delivery Architecture

When a visitor submits the **Book a Demo** form (`/` or `/demo`), `POST /api/leads` executes the following sequence:

1. **Request & Content Validation**: Verifies `application/json`, body size (`<= 16 KiB`), and Zod schema (`leadRequest` + `turnstileToken`).
2. **Rate Limiting & Bot Protection**: Checks Upstash Redis rate limiting (`leadRetryAfter`) and Cloudflare Turnstile (`verifyLeadChallenge`).
3. **Idempotency Claim**: Claims the submission in Upstash Redis (`claimLead(requestId, fingerprint)`), rejecting conflicting payloads (`409`) and replaying already-accepted submissions (`200`) without resending.
4. **Primary Delivery**:
   - If `CRM_WEBHOOK_URL` is configured, sends the CRM webhook.
   - If `LEAD_EMAIL_ENABLED=true`, sends **Email 2 (Owner Lead Notification)** via ZeptoMail REST API.
   - At least one primary channel (CRM or Owner Email) must accept the lead (`primaryAccepted`).
5. **Customer Confirmation**:
   - Only if `primaryAccepted` is `true` and `LEAD_CUSTOMER_CONFIRMATION_ENABLED` is not `'false'`, sends **Email 1 (Customer Confirmation)** via ZeptoMail REST API.
   - Sent as a separate API call (never CC/BCC).
6. **Finalization**: Records `'accepted'` or `'uncertain'` in Redis (`finishLead`).

## 2. ZeptoMail Account & Verified Sender Requirements

- A ZeptoMail account with a verified sending domain (SPF, DKIM, and CNAME records configured in DNS).
- A verified sender email address matching `LEAD_EMAIL_FROM` (e.g., `noreply@seguevisit.com`).
- A **Send Mail Token** (`ZEPTOMAIL_SEND_MAIL_TOKEN`) with permission to send via the Mail Agent.
- The regional ZeptoMail REST API endpoint (`ZEPTOMAIL_API_URL`), e.g. `https://api.zeptomail.in/v1.1/email` or `https://api.zeptomail.com/v1.1/email`.

## 3. Environment Configuration

All ZeptoMail credentials are strictly server-side (never `NEXT_PUBLIC_*`):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `LEAD_EMAIL_ENABLED` | Yes | `false` | Set to `true` to enable ZeptoMail delivery |
| `ZEPTOMAIL_API_URL` | When enabled | — | Approved ZeptoMail HTTPS endpoint (`api.zeptomail.*`) |
| `ZEPTOMAIL_SEND_MAIL_TOKEN` | When enabled | — | ZeptoMail Send Mail Token (`Zoho-enczapikey`) |
| `LEAD_EMAIL_FROM` | When enabled | — | Verified sender email address |
| `LEAD_EMAIL_FROM_NAME` | No | `SegueVisit` | Sender display name |
| `LEAD_EMAIL_OWNER_TO` | When enabled | — | SegueIT owner/sales recipient email |
| `LEAD_EMAIL_CUSTOMER_REPLY_TO` | No | `LEAD_EMAIL_OWNER_TO` | Reply-To address for customer confirmation |
| `LEAD_CUSTOMER_CONFIRMATION_ENABLED` | No | `true` | Set to `false` to disable customer confirmation |

## 4. Sender, Customer & Owner Recipient Mapping

- **Email 1 — Customer Confirmation**:
  - **From**: `LEAD_EMAIL_FROM` (`LEAD_EMAIL_FROM_NAME`)
  - **To**: Validated `workEmail` from form submission
  - **Reply-To**: `LEAD_EMAIL_CUSTOMER_REPLY_TO` (falls back to `LEAD_EMAIL_OWNER_TO`)
  - **Subject**: `Thank You for Your Interest in SegueVisit!`
- **Email 2 — Owner Lead Notification**:
  - **From**: `LEAD_EMAIL_FROM` (`LEAD_EMAIL_FROM_NAME`)
  - **To**: `LEAD_EMAIL_OWNER_TO`
  - **Reply-To**: Validated `workEmail` from form submission
  - **Subject**: `New Demo Enquiry | SegueVisit`

## 5. Email Template Previews

### Email 1 — Customer Confirmation
- **Header**: SegueVisit navy (`#0f172a`) banner with cyan (`#06b6d4`) accent border.
- **Body**: Personalized greeting (`Hello <fullName>,`), thanks for interest in SegueVisit, confirmation that the team will review requirements and contact them, and highlighted **Enquiry Reference** (`SV-XXXXXXXX`).
- **Security**: All user-provided fields are HTML-escaped; no internal CRM/processing details are exposed.

### Email 2 — Owner Lead Notification
- **Header**: SegueVisit navy (`#0f172a`) banner with `Lead Notification` badge and `New Demo Enquiry | SegueVisit`.
- **Body**: Structured table containing Enquiry Reference, Submitted At (UTC), Source Page (`/` or `/demo`), Full Name, Work Email, Phone, Company, Total Offices, Address, and Message.
- **Footer**: Direct reply hint with customer name and email.

## 6. Error Handling & Partial-Success Behaviour

- **Owner email fails (email-only mode)**: Returns `502`, records `'uncertain'` in Redis, and **does not** send customer confirmation.
- **Owner email succeeds, customer confirmation fails**: Preserves the `201` success response, logs a non-PII error (`code`, `status`), and **does not** resend the owner notification.
- **Combined CRM + Email mode**: If either CRM or Owner Email accepts the lead, `primaryAccepted` is `true` and the submission is marked `'accepted'`.
- **Provider acceptance vs. inbox delivery**: A `2xx` response from ZeptoMail indicates provider acceptance for queued delivery, not guaranteed inbox placement.

## 7. Duplicate Submission Protection

- Uses `claimLead(requestId, fingerprint)` in Upstash Redis (`24h` TTL).
- Identical replays of an already-accepted `requestId` return `200` without resending emails.
- Conflicting payloads for the same `requestId` return `409`.
- Ambiguous/timed-out requests are marked `'uncertain'` and are not automatically retried.

## 8. Mock Testing & Live Testing

- **Mocked Node tests**: `npm test` runs `tests/zeptomail-leads.test.mjs` using mocked `fetch` responses and synthetic customer data.
- **Live testing (when approved)**:
  1. Set `LEAD_EMAIL_ENABLED=true` and populate `ZEPTOMAIL_*` and `LEAD_EMAIL_*` in `.env.local`.
  2. Submit the Book a Demo form on `/demo` with a valid Turnstile token.
  3. Verify both emails arrive separately with expected `From`, `To`, `Reply-To`, and `Enquiry Reference`.

## 9. Production Configuration & Rollback

- **Enable**: Set `LEAD_EMAIL_ENABLED=true` and all required `ZEPTOMAIL_*` / `LEAD_EMAIL_*` variables in production environment.
- **Rollback**: Set `LEAD_EMAIL_ENABLED=false` (with `CRM_WEBHOOK_URL` configured if CRM-only fallback is desired) and redeploy/restart.
