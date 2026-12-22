# Technical architecture

## Application boundary

Next.js App Router serves the public website, metadata routes, and the enquiry API. Server pages compose reusable client components for the lead form, simulator, pricing, FAQ, and theme. Marketing data lives in `src/data`. Theme preferences use browser storage. Simulator records and staff sessions live exclusively in React memory, and reset clears both modes.

The website has no operational service dependency. If a future NestJS service is approved, retain the public Route Handler as a thin endpoint and implement a server-side adapter for the approved NestJS contract. Keep credentials server-side and avoid exposing internal service interfaces to the browser.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin. Defaults to `https://www.seguevisit.com`. Accepts HTTP(S) origins without credentials, path, query, or fragment. |
| `SITE_INDEXING` | Defaults to disabled. Use `enabled` only on a production build with the explicit canonical HTTPS origin. Vercel previews stay non-indexable. Keep this disabled for any other staging or preview host. |
| `LEAD_DELIVERY_MODE` | Optional `local-mock` in development and test. |
| `CRM_WEBHOOK_URL` | Mock destination. The test adapter accepts only HTTP on literal `127.0.0.1` with an explicit port and rejects redirects. |
| `LEAD_TRUST_INGRESS` | Defaults to false. Reserved for isolated ingress that removes any incoming `X-Seguevisit-Client-IP` and overwrites it with one validated client IP. |

Keep environment-specific settings in gitignored environment files or deployment configuration. Supply indexing settings at build time and use the same settings at runtime. Local and preview responses send `X-Robots-Tag: noindex, nofollow`, HTML emits matching metadata, and the sitemap contains no URLs. Robots allow crawling the public HTML so crawlers can see the directives. Noindex is an indexing control. Hosting access restrictions are a separate decision.

## Enquiry delivery

The form and handler use a shared Zod schema. The POST handler accepts JSON and caps actual request data at 16 KiB. The form preserves values on failure and reuses an idempotency key when retrying the same details. The handler coalesces concurrent retries per process and checks that the same key still represents the same fields. A successful response requires the mock receiver to affirm acceptance and echo the generated reference. The mock has an eight-second delivery timeout. Errors return a contact fallback. Production returns HTTP 503 while the real delivery contract is unapproved.

Process-local replay state stores fingerprints and references for ten minutes and does not survive restarts or span instances. Authorization for real CRM delivery must include the field mapping, acknowledgement, retention, and retry contract, including how the receiver handles idempotency after an ambiguous timeout.

## Request security

Forwarding headers are ignored by default. With trusted ingress explicitly enabled, the application accepts only a single syntactically valid IP from the dedicated header. Direct access to the origin must be blocked when this option is enabled. The limiter otherwise shares one bucket. The local limit is 10 requests per ten-minute window. The handler can receive a shared rate limiter that atomically accepts or rejects a rate key. Shared enforcement and ingress request deadlines remain production requirements. The lead form uses a server-validated honeypot for basic bot protection.

Shared headers include CSP, referrer policy, framing restrictions, `nosniff`, and permissions restrictions. Recheck the final host’s headers before launch. CSP currently permits inline scripts for the application bootstrap and permits the configured CloudFront media origin in remote mode.
