# SegueVisit Web (Next.js App Router)

Rebuild of the **SegueVisit** marketing and lead-generation site (`https://www.seguevisit.com/`) on **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS**, enhanced with an interactive browser-side dual-mode **Kiosk & Staff Attendance Simulator** and fixes for verified defects from the original Wix Studio site.

> **Scope note:** `www.seguevisit.com` is the marketing and lead-generation site. The live SVMS web portal and backend are not linked publicly, so no portal login URL, customer counts, uptime claims, or unverified numeric subscription prices are fabricated.

## Product and company references

Use the official [SegueVisit site](https://www.seguevisit.com/) for product names, features, workflows, and public plan information. Use the official [SegueIT site](https://www.segueit.com/) for company information and product attribution. Keep changes consistent with those sources and record explicit product decisions that supersede them. Flag billing, hardware, and other commercial terms for confirmation when the published information is incomplete or conflicts with the user guide.

## UI Reference

Styled after **SegueIT** (`https://segueit.com/`): `Inter` typography, steel-blue (`#3f72af`) and deep-navy (`#112d4e` / `#0a1b30`) palette over alabaster (`#f9f7f7`) and ice-blue (`#dbe2ef`) surfaces, floating pill glass navbar with a Light/Dark theme toggle, dark-navy reception console card, and verified CBTC College testimonial published on `segueit.com`.

## Animation Reference

Motion choreography is adapted from **SegueIT Projects** (`https://projects.segueit.com/`) while keeping `segueit.com`'s steel-blue/deep-navy/cyan color system and `Inter` typography unchanged:

- **Three wandering ambient glow orbs** (`glow-wander-a/b/c`, 23s / 29s / 37s with staggered negative delays) in the hero and bottom CTA card.
- **Spinning conic-gradient CTA** (`.cta-glow` via CSS `@property --cta-border-angle`, 4.5s border sweep, glossy top rim, 6s gradient flow, breathing blurred halo, and spring hover/press) on the hero demo button and featured Combined plan CTA.
- **Circular View Transitions theme toggle** in `Header.tsx` (`document.startViewTransition`, 550ms radial clip-path wipe expanding from the clicked toggle button, with instant fallback).
- **Split-word hero rise & gradient blur-in** (`.split-word` masked word stagger + `.hero-gradient-text` blur-in with soft `.gradient-text__glow` layer and accessible `aria-label`).
- **Animated `signal-track` & receiving pulse** connecting `Tablet Kiosk` → `Host Portal` inside the hero console and kiosk simulator header (5s traveling comet with hover/focus acceleration and `mcp-task` glow flash).
- **Scroll reveals, scroll-aware header & pointer tilt** managed by `src/components/MotionController.tsx` (zero external runtime dependencies: `IntersectionObserver`, passive scroll listener for `#site-header[data-scrolled="true"]`, `requestAnimationFrame` 3D tilt on `.tilt-console`, and delegated cursor-tracked radial sheen on `.specular-card`).
- **Reduced motion:** Full `@media (prefers-reduced-motion: reduce)` and `[data-motion="reduce"]` overrides disable loops, transforms, and transition delays.

## Quick Start

Requires Node.js 22.13+ on the 22.x line or Node.js 24+, and pnpm 11.25.0.

```bash
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` before deployment. Run `pnpm exec playwright install chromium` once, then `pnpm test:e2e` to check the build in Chromium.

Staging and previews send `noindex, nofollow` and serve an empty sitemap by default. Keep staging access restricted. For the approved production build, set `SITE_INDEXING=enabled` with `NEXT_PUBLIC_SITE_URL=https://www.seguevisit.com`. Draft legal pages carry their own `noindex` and stay out of the sitemap until approved.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Home: Hero, interactive dual-mode Kiosk Simulator, 6-step Visitor / 4-step Staff workflow tabs, hardware section, 8 features, walkthrough video, 7 benefits, filterable industries, CBTC College case study, and demo form |
| `/pricing` | Four Wix plan names, free trial, quote-based paid plans, billing and hardware confirmation notice, and plan comparison matrix |
| `/demo` | Dedicated demo booking page supporting `?plan=` pre-fill, 4-step onboarding overview, and India/Australia contact info |
| `/faq` | Searchable 34-item FAQ with full `FAQPage` JSON-LD, `#guides` PDF downloads, numbered `01`/`02`/`03` role docs, and RBAC matrix |
| `/privacy-policy` | Draft Privacy Policy with confirmation and legal approval notes |
| `/terms-and-conditions` | Draft Terms & Conditions with confirmation and legal approval notes |
| `/api/leads` | `POST` endpoint with Zod validation, a server-validated honeypot, shared Redis rate limiting, and delivery acknowledgment from ZeptoMail or CRM |

Permanent `308` redirects in `next.config.mjs` preserve `/home`, `/blank`, and both legacy Wix PDF URLs.

## Fixes Applied vs. Original Wix Studio Site

- Enforced a single semantic `<h1>` per page and removed dead/hidden placeholder sections.
- Fixed `/pricing` metadata (removed `pricingU.` typo) and removed the expired April 2026 promotion and stray Like button.
- Fixed `LeadForm` required validation (`fullName` and `workEmail`) and corrected CRM payload mappings (`FIRST_NAME`, `EMAIL`, `PHONE`, `COMPANY`, `ADDRESS` plus `totalOffices` and `message`).
- Fixed the `/faq` "View User Guides" anchor to scroll to `#guides`, corrected duplicate/truncated FAQ answers across all 34 items, emitted complete `FAQPage` JSON-LD, and numbered role cards `01`/`02`/`03`.
- Corrected copy for **Improved Compliance** and **System Accounts**, and aligned host alert copy to **email and in-app alerts** (supported by the official visitor workflow and Web Portal guide).
- Unified Header and Footer across all routes with clickable `tel:` links for all three numbers (India & Australia) and the clean LinkedIn company URL.
- Added `/privacy-policy` and `/terms-and-conditions` templates, `sitemap.ts`, `robots.ts`, and security headers (HSTS, CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Items to Update Before Production Launch

1. **Billing and hardware:** Confirm available billing periods and currencies by market, tax treatment, and whether hardware is mandatory, including the setup fee, what it covers, and how it is charged. Keep paid plans quote-based and align the pricing page with the Terms before publishing confirmed details.
2. **Legal approvals:** Resolve the marked entity, rights-holder, effective date, privacy contact, provider, retention, and contractual details in the Privacy Policy, Terms & Conditions, and footer. Remove the review notes after the required approvals.
3. **CBTC photography (`public/images/campus-atrium.jpg`):** Replace the illustrative campus reception image with approved CBTC College photography and update its caption in `src/app/page.tsx`.
4. **Host alert channels:** Marketing copy describes email and in-app host alerts. Confirm additional channels with the product team before updating the copy.

**Lead form deployment.** Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` on the server and configure ZeptoMail or a CRM webhook for delivery. Development uses in-memory protection when both Redis settings are absent. Point all instances of the deployment at the same Redis database. The limit is 10 requests in a 10-minute window across both forms. For per-IP limits, set `LEADS_TRUSTED_IP_HEADER` to the single-IP header your trusted proxy overwrites on every request and prevent direct access that bypasses that proxy. Requests without a usable trusted IP share a fallback bucket. Use separate Redis databases for production and staging.

**CRM demo request notification.** Configure the existing inbound webhook workflow to record the request and queue an internal email to `info@segueit.com` with subject **New SegueVisit demo request**. Map these webhook fields into the notification:

| Email field | Webhook field |
| --- | --- |
| Visitor name | `crmContact.FIRST_NAME` |
| Organization | `crmContact.COMPANY` |
| Work email | `crmContact.EMAIL` |
| Request details | `customFields.message`, `customFields.totalOffices`, `crmContact.PHONE`, `crmContact.ADDRESS` |
| Request reference | `id`, `submittedAt`, `sourcePage` |

Use the CRM's verified sender and keep the notification recipient fixed. Return a successful HTTP response only after the CRM accepts the lead and queues its notification. Before rollout, submit a request from each public form in staging and confirm the CRM receives both and the inbox gets the expected notifications.

The live forms send JSON up to 16 KiB and reuse a submission UUID when retrying the same details on the current form. Shared Redis reserves that UUID for 24 hours. The CRM receives it in both the payload `id` and the `Idempotency-Key` header. Configure CRM deduplication on that identifier. When the CRM outcome is uncertain, reconcile by that ID before manually resending.

## Media delivery

Media uses bundled assets by default. See [the S3 and CloudFront handover](docs/S3_INTEGRATION.md) for the inventory, remote mode, migration dry-run and deployment checks.
