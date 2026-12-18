# Phase 1 stabilization report

## Baseline

The audit identified an unsupported Next.js major, no lockfile or automated tests, false enquiry success, permissive preview indexing defaults, and FAQ and simulator state defects. The prior clone had no installed dependencies. No pre-migration build result was available. The first upgrade lint run surfaced the existing header’s synchronous theme state update under the new React hooks rules. The header now reads theme state from the document through a React external store.

## Dependency changes

| Dependency | Before | After |
| --- | --- | --- |
| Next.js and ESLint preset | 14.2.25 | 16.5.3 |
| React and React DOM | 18.3.1 | 19.3.1 |
| ESLint | 8.57.1 | 10.17.0 |
| Node, React, and React DOM types | 20.17.10, 18.3.12, 18.3.1 | 24.19.5, 19.3.4, 19.3.0 |
| PostCSS | 8.4.49 | 8.5.23 |
| Zod | 3.23.8 | 4.6.6 |

Next.js 16 is Active LTS and includes the December 2026 security fixes. The framework upgrade required asynchronous App Router search params, new JSX/compiler settings, and migration to the ESLint CLI and flat config. Tailwind CSS 3.4.17, Lucide 0.460.0, Autoprefixer 10.4.20, and TypeScript 5.6.3 were retained.

The first audit on the framework upgrade found two high-severity dependency entries covering [PostCSS](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) and [Zod](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). Selecting patched versions cleared both. [Next.js support policy](https://nextjs.org/support-policy), [Next.js security release](https://nextjs.org/blog/december-2026-security-release), [React releases](https://github.com/react/react/releases/tag/v19.3.1), [Node 24 security release](https://nodejs.org/en/blog/release/v24.24.0)

## Changes

- Enquiries require a positive acknowledgement with the matching reference. Shared field validation, request size and type restrictions, and retry protection apply to the mock delivery path. Missing delivery returns HTTP 503.
- Local and preview indexing default to disabled. Social metadata uses the page URL. Existing legacy redirect destinations were retained pending Wix verification.
- FAQ bulk controls now act on the visible subset. Simulator transitions enforce valid prior states, staff histories are isolated per identity, and late punch-out requests preserve attendance status pending review. Reset restores both modes. The badge preview uses a native modal dialog.

## Verification

Verified on Node.js 24.13.0 and npm 11.11.0. Clean npm installation from the lockfile and dependency audit succeeded. Lint, TypeScript checks, and the production build were exercised. The test suite covers the lead handler and loopback mock, FAQ filtered actions, simulator state, and indexing policy. See [pending approvals](PENDING_APPROVALS.md) for launch gates.
