# Ask SegueAI architecture

The root App Router layout mounts a lightweight launcher across public pages.
The launcher loads the chat dialog on demand. The dialog owns the transcript in
React memory. Closing the panel, following a Next.js Link or navigating among pages
under the same layout preserves the transcript. Refreshing or starting a new
conversation clears it. Reset aborts the previous request and invalidates its
response. Closing the panel allows the current response to finish.

The Node.js Route Handler selects the server-only Anthropic SDK adapter. A future
centralized SegueAI service can implement the same streaming provider signature
without changing the widget or HTTP contract. The provider receives bounded
conversation history plus the server-controlled system instructions and product
reference. Claude can generate text and has no tools, browsing, operational APIs
or access to visitor or employee data. The instructions require grounded answers,
language matching, honest uncertainty, published navigation links, and escalation
to the team. Client-provided text and prior turns remain untrusted. Prompt injection
and inaccurate wording remain possible with language models.

## Product reference

The curated module imports site identity and contact details from `src/data/site.ts`,
public product workflows and industry labels from `src/data/content.ts`, and a
reviewed subset of `src/data/faq.ts`. Visitors can access the public Web Portal
and Reception App guides via `/faq#guides`. Pricing and demo requests link to
the existing `/pricing` and `/demo` pages. Maintain this shortlist as content
approvals change. The pending launch approvals cover plan labels, trial terms,
prices, hardware charges, and product and customer claims. The prompt omits
unapproved terms and amounts and routes those questions to the team. No
separately approved HLR source was present on the baseline. Simulator events,
customer claims, and legal placeholders are excluded.

## HTTP contract

- `GET /api/ai/chat` reports `unavailable`, `ready`, or `online`, plus the
  client-facing history, message and body limits. Ready indicates configuration.
  Online requires a completed provider response in the last minute on that
  process. The status check has no provider traffic.
- `POST /api/ai/chat` accepts only JSON with `messages`, an array of strict
  `{ "role": "user" | "assistant", "content": "..." }` objects. Turns
  alternate, starting and ending with a user message. The automatic welcome
  bubble and unsuccessful turns are excluded from provider history.
- A successful HTTP stream uses UTF-8 NDJSON. Text frames are
  `{"text":"..."}`. The terminal frame is `{"done":true}` or
  `{"error":"<safe public message>"}`. Completion requires the done frame.
  The client retains partial output on failures and offers retry.
- Before streaming, JSON errors carry `error` and an HTTP status such as
  400 for invalid input, 403 for cross-origin browser requests, 408 for body timeout,
  413 for excess bytes, 415 for media type, 429 for quota or concurrency, and
  503 for unavailable configuration. Provider errors after the stream starts
  use a terminal error frame. All responses disable caching.

## Protection and cost

Strict Zod validation and streamed byte limits constrain input. The application
caps output tokens and provider runtime, disables provider retries and propagates
abort signals to the SDK. Raw conversations, credentials and provider exception
details are excluded from server logs. Assistant Markdown drops raw HTML and images
and allows only exact internal destinations. Same-origin browser checks are an
additional protection. Public endpoints still need bot mitigation and hard limits.

The local limiter uses bounded fixed windows and per-client and global
concurrency. It ignores general forwarding headers. Without trusted ingress,
unidentified callers share one client quota. With trusted ingress it accepts one
validated IP from `X-Seguevisit-Client-IP`. This state resets on process restart
and is independent on each instance. It cannot enforce fleet-wide limits.
Production approval requires the shared safeguards in the setup guide.
