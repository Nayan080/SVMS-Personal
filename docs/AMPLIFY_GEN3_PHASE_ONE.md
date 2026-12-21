# Amplify Gen 3 staging — Admin Phase 1

Use a protected Amplify environment on its assigned URL. The committed Gen 3 adapter builds the existing Next.js app. DevOps owns AWS provisioning, the environment access gate, and runtime secrets. Leave custom domains and production auto-deploy disconnected.

## Environment settings

| Service | Settings |
| --- | --- |
| Site | `NEXT_PUBLIC_SITE_URL` (exact staging HTTPS origin), `SITE_INDEXING=disabled`, `ENABLE_ADMIN_PANEL=true` only after verifying the environment-wide access gate. Leave the admin flag off on public production. |
| S3 and CloudFront | `NEXT_PUBLIC_MEDIA_PROVIDER=remote`, `NEXT_PUBLIC_MEDIA_BASE_URL` (approved HTTPS release prefix). The existing uploader uses `AWS_REGION`, `AWS_S3_BUCKET`, optional `AWS_S3_MEDIA_PREFIX`, and optionally `AWS_PROFILE` in the upload job. Review screenshot contents before approving any upload. |
| Turnstile and Redis | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. Allow the staging hostname in Turnstile. Use separate staging Redis. Set `LEADS_TRUSTED_IP_HEADER` only after verifying that the ingress overwrites that header. |
| CRM | Optional when ZeptoMail is enabled. Use the sandbox `CRM_WEBHOOK_URL` and optional `CRM_WEBHOOK_TOKEN`. |
| ZeptoMail | `LEAD_EMAIL_ENABLED=true`, `ZEPTOMAIL_API_URL`, `ZEPTOMAIL_SEND_MAIL_TOKEN`, `LEAD_EMAIL_FROM`, `LEAD_EMAIL_FROM_NAME`, `LEAD_EMAIL_OWNER_TO` (separate test inbox), and `LEAD_EMAIL_CUSTOMER_REPLY_TO`. Start with `LEAD_CUSTOMER_CONFIRMATION_ENABLED=false`, then enable for a controlled test. |
| Ask SegueAI | Leave `AI_CHAT_ENABLED=false` unless testing chat. For a controlled test set `AI_CHAT_ENABLED=true`, `AI_PRODUCTION_APPROVED=true`, `ANTHROPIC_API_KEY`, and optionally `ANTHROPIC_MODEL`. The AI tuning variables and `AI_TRUST_INGRESS` are documented in `.env.example`. |

Keep provider credentials in Amplify secrets. The browser workspace on `/admin` is device-local. Use synthetic lead data and verify the entire environment requires sign-in before enabling it. The CMS flag does not authenticate users.

## Lead delivery

A new request returns 201 when CRM or ZeptoMail owner notification accepts it. ZeptoMail customer confirmation runs only after either primary destination accepts and does not determine success. Acceptance by ZeptoMail means queued delivery. An accepted replay returns 200. Conflicting or pending references return 409. If neither destination confirms receipt, the route returns 502 and reserves the reference as uncertain to avoid an automatic duplicate. Missing configuration or unavailable protection returns 503. Invalid input or rejected Turnstile returns 400, and rate limiting returns 429 with Retry-After. Logs contain the submission reference and provider status without names, email addresses, or request bodies.

Phase 2 covers application authentication and authorization, PostgreSQL persistence for CMS and approved lead records, presigned S3 uploads, and cache revalidation hooks for published content.
