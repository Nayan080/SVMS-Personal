# Ask SegueAI setup

Run `npm ci`, then `npm run dev` and open http://localhost:3000. The launcher
and welcome message are available with the default disabled configuration.

## Configuration

Use gitignored `.env.local` for development or your runtime secret store.
Restart the server after configuration changes.

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_CHAT_ENABLED` | `false` | Explicitly enable the provider |
| `ANTHROPIC_API_KEY` | empty | Server-side key |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` | Model ID |
| `AI_MAX_MESSAGE_LENGTH` | `2000` | Characters per message |
| `AI_MAX_HISTORY_MESSAGES` | `12` | Messages per request, including latest user turn |
| `AI_MAX_BODY_BYTES` | `32768` | Maximum UTF-8 JSON request bytes |
| `AI_MAX_OUTPUT_TOKENS` | `768` | Maximum tokens generated per request |
| `AI_RATE_LIMIT_MAX` | `10` | Requests per client per window |
| `AI_GLOBAL_RATE_LIMIT_MAX` | `60` | Requests per process per window |
| `AI_RATE_LIMIT_WINDOW_SECONDS` | `60` | Fixed window duration |
| `AI_MAX_CONCURRENT` | `4` | In-flight requests per process |
| `AI_MAX_CLIENT_CONCURRENT` | `1` | In-flight requests per client |
| `AI_REQUEST_TIMEOUT_MS` | `30000` | Deadline including upload and provider stream |
| `AI_TRUST_INGRESS` | `false` | Accept the dedicated ingress client IP |
| `AI_PRODUCTION_APPROVED` | `false` | Record external production controls approval |
| `NEXT_PUBLIC_SITE_URL` | existing site setting | Explicit public HTTPS origin for production browser requests |

Haiku 5.5 is the default for fast product guidance. Check official model
availability and pricing before activation. Maximum output tokens, bounded
context and request quotas help control spend. Actual charges depend on model
and volume. [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview)

## Mock tests

Run `npm test` for route and website regression tests. Route tests inject
an async mock only through a server test factory. No environment switch turns
the runtime into a mock. Browser tests use `npx playwright install chromium`
and `npm run test:browser`. They intercept the AI route with synthetic stream
frames. Keep AI disabled while running both suites. A real Claude request can
incur cost and requires explicit authorization.

## Production activation

- Approve provider terms, data processing agreement, model-specific retention,
  any applicable residency, and the public privacy disclosure before enabling.
  The provider receives the submitted question and bounded recent conversation
  history. Confirm retention and training settings for the actual workspace
  and model. [Anthropic API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- Approve and deploy shared ingress request and concurrency limits across
  replicas, bot protection, origin isolation and upload deadlines. Strip incoming
  `X-Seguevisit-Client-IP` and overwrite it with a validated client IP. Verify
  that upstream and CDN buffering are disabled for streamed chat responses.
- Approve a dedicated provider workspace with spending limits, alerting and
  restricted keys. Establish quota and budget ownership and operational monitoring
  that excludes prompts and secrets. [Anthropic spend limits](https://platform.claude.com/docs/en/manage-claude/spend-limits)
- After approval, set `AI_TRUST_INGRESS=true`, `AI_PRODUCTION_APPROVED=true`,
  the public origin, the key and `AI_CHAT_ENABLED=true`. The approval flag is
  an operator attestation. The application cannot verify external policy or
  spend settings. Test the real provider only with authorized synthetic requests.
