# SegueVisit website

Public marketing, documentation, and interactive product simulator for SegueVisit. The repository contains one Next.js App Router application, including a lightweight enquiry Route Handler.

## Local development

Use Node.js 24 and npm 11. The compatibility baseline is Node.js 24.13.0 and npm 11.11.0. Use Node.js 24.24.0 or a newer security patch on the same LTS line for production.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open http://127.0.0.1:3000. The app defaults to non-indexable and returns HTTP 503 for enquiries until a delivery mechanism is configured. The Inter font is fetched by Next.js at build time.

| Route | Purpose |
| --- | --- |
| `/` | Product overview, simulator, walkthrough, and enquiry form |
| `/pricing` | Plans, currency display, comparison, and demo links |
| `/faq` | Searchable FAQ, user guides, and role comparison |
| `/demo` | Demo enquiry with optional `?plan=` prefill |
| `/privacy-policy`, `/terms-and-conditions` | Draft legal pages awaiting approval |
| `/api/leads` | Enquiry submission |
| `/robots.txt`, `/sitemap.xml` | Environment-dependent crawler directives and sitemap |

Unknown paths render the custom 404. The existing permanent redirects are `/home` to `/` and `/blank` to `/faq#guides`.

## Verification

```sh
npm run lint
npm run type-check
npm test
npm run build
npm run start -- --hostname 127.0.0.1
npm audit
```

To exercise the browser form, run `node tests/mock-crm.mjs` in one terminal. Copy `.env.example` to `.env.local`, enable the two commented mock settings, and start the development server in a second terminal. Use synthetic data. The mock listens on `127.0.0.1:3099`, acknowledges each accepted reference, and holds its test data in memory. Use a production-mode build with the default environment to verify the 503 state.

## Project documentation

- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Phase 1 stabilization report](docs/PHASE_1_STABILIZATION_REPORT.md)
- [Pending approvals](docs/PENDING_APPROVALS.md)

## Ask SegueAI

The public site includes an Ask SegueAI launcher. Chat remains disabled until
server-side configuration is supplied. Browser tests intercept the chat endpoint
and server tests inject a synthetic provider. See the [setup guide](docs/ASK_SEGUEAI_SETUP.md)
and [architecture](docs/ASK_SEGUEAI_ARCHITECTURE.md) for configuration, safe testing
and production requirements.
