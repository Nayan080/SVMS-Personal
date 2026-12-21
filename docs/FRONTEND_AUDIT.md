# SVMS frontend audit inventory

The app uses Next.js App Router, Inter, Tailwind tokens, and theme variables in `src/app/globals.css`. RootLayout renders public chrome around the route. Both Admin URLs switch to the browser workspace shell. The build renders the marketing content on the server and hydrates interactive components. Public data comes from `src/data`; editor records and theme preferences use separate browser storage keys. LeadForm posts to `/api/leads`; LeadChallenge integrates Turnstile. useAIChat reads status and streams responses from `/api/ai/chat`.

| Route or surface | Components and interactions |
| --- | --- |
| `/` | HomepageEntrance and IntroSequence dialog; AnimatedPage and AnimatedContent; hero, reception console, movable VisitorBadgeLanyard and Lanyard; LogoLoop; KioskSimulator visitor and late punch-out forms, staff flows, badge dialog; WorkflowTabs; VerticalsSection; capability and commercial sections; walkthrough video; LeadForm and LeadChallenge. |
| `/demo` | Demo information and second LeadForm with plan prefill. |
| `/pricing` | PricingSection cards, comparison table and plan links into Demo. |
| `/faq` | FaqExplorer search, category filter and accordions; guide and download links. |
| `/privacy-policy`, `/terms-and-conditions` | Legal articles and contact links. |
| Unknown route | NotFound and return-home link. |
| `/admin`, `/segueit-admin-org` | AdminShell and AdminStore; desktop sidebar and mobile drawer; Overview/Leads dashboard, filters, charts and CSV, Add Lead and Lead Details dialogs; Builder canvas, inspector, add-section dialog, preview and undo; HeroEditor; LanyardEditor; Media upload, edit, delete and copy dialogs; pricing editor; testimonial and FAQ creation dialog; SEO and notification preferences. |
| Public shared UI | SiteChrome, Header mobile navigation, theme toggle, Footer, Logo, AskSegueAI launcher and ChatPanel dialog/composer, ChatMarkdown, MotionController, SiteParticles/Particles, SiteGlowCursor/GlowCursor, entrance preference hook. |
| Machine routes | `/api/leads`, `/api/ai/chat`, `/icon.svg`, `/robots.txt`, `/sitemap.xml`, static media and legacy redirects in `next.config.mjs`. |

## Confirmed defects at the audit baseline

| Category | Baseline file and line | Defect |
| --- | --- | --- |
| UI states | `src/components/LeadChallenge.tsx:46` | Missing site key left the button disabled with no explanation near the verification area. |
| Forms | `src/components/LeadForm.tsx:85` | Native validation was disabled and client validation only checked presence. Server field errors were not associated with fields and did not move focus. |
| Integration | `src/components/LeadForm.tsx:49` | A render-state guard could lag rapid submits; fetch was unbounded and assumed a JSON response. |
| Integration | `src/components/admin/Store.tsx:26` | Mutations derived from render state, allowing async callbacks to save against a stale workspace. Update returned no result to callers. |
| UI states | `src/components/admin/Leads.tsx:17`, `src/components/admin/Content.tsx:69`, `src/components/admin/Content.tsx:88`, `src/components/admin/Content.tsx:127` | Dialogs closed even if storage rejected the change. |
| Accessibility | `src/components/admin/Store.tsx:40`, `src/components/admin/UI.tsx:16` | Toasts outside a modal are inert while it is open; users may miss a save failure. |
| Integration | `src/components/admin/Builder.tsx:23`, `src/components/admin/Builder.tsx:47`, `src/components/admin/Builder.tsx:52` | Undo and preview state advanced even when the underlying write failed. |
| Integration | `src/components/admin/Content.tsx:77` | A delayed file read could overwrite the URL after a new selection or dialog change. |
| Responsive/design | `src/app/admin/workspace.css:22` | Dialogs lacked explicit internal scrolling and bounded toast sizing for short mobile screens. |
| Accessibility | `src/components/SiteChrome.tsx:16`, `src/components/AnimatedPage.jsx:11` | Public routes lacked a keyboard bypass for repeated navigation. |
| UI states | `src/components/admin/Content.tsx:118`, `src/components/admin/Content.tsx:121` | Empty testimonial and FAQ lists offered no status text. |
| UI states | `src/app/layout.tsx:42` and the missing `src/app/error.tsx` | Route render errors had no branded recovery action. |
| Integration | `src/components/ai-chat/useAIChat.ts:117` | Malformed stream events could leak parsing errors or append invalid text to a response. |
| Approval | `src/app/privacy-policy/page.tsx:29`, `src/app/terms-and-conditions/page.tsx:29` | Visible approval markers require approved legal content. The audit may not invent or silently remove legal decisions. |

The CMS is a local workspace. Authentication, server publishing and CRM delivery require separate backend and operations decisions. Simulator data and mock test fixtures intentionally exercise demo paths and do not represent live records.
