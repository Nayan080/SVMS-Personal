# SVMS Amplify Gen 3 staging

This repo contains the Gen 3 Next.js build configuration, the Admin Panel schema migration, and a server-only workspace adapter. Deployment and AWS provisioning are owned by DevOps. Use a protected staging environment on its Amplify URL and leave production and DNS untouched.

## DevOps setup

1. Create or connect the Gen 3 app to a dedicated staging environment and Git ref. Restrict all staging deployments to the approved tester group before sharing the URL. Leave production auto-deploy and custom-domain mapping disabled. Use the committed build configuration, Node 24, and pnpm from the repository's package manager declaration. Confirm the build applies the SQL migration to the staging backend branch.
2. Set `SITE_INDEXING=disabled`, `NEXT_PUBLIC_SITE_URL` to the staging origin, `SVMS_ADMIN_STORAGE=amplify`, and `SVMS_ADMIN_ORIGIN` to that exact HTTPS origin with no trailing slash. Amplify supplies `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`. Its scoped runtime IAM role signs the workspace Data API requests.
3. Create invite-only backend users with `aws amplifygen3 backend user create --env staging --email <work-email> --email-verified`. The CLI prompts for the password. List the users in that backend branch and set the comma-separated user IDs in `SVMS_ADMIN_EDITOR_IDS` and `SVMS_ADMIN_PUBLISHER_IDS`. Share temporary credentials through the approved credential channel. The staging access gate and application CMS accounts are separate checks.
4. Configure the existing CloudFront media provider, ZeptoMail test sender and recipient, optional CRM sandbox, staging Upstash credentials, and Turnstile staging keys using `.env.example`. Verify which incoming IP header the hosting ingress overwrites before setting `LEADS_TRUSTED_IP_HEADER`. Keep provider credentials in Amplify secrets. Use the existing migration uploader for S3 assets. The CMS accepts their HTTPS URLs and site-relative assets.
5. Configure database backup retention with DevOps and confirm the restore procedure for the chosen environment. Keep production and staging data isolated.

[AWS Next.js setup](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html) · [Access control](https://docs.aws.amazon.com/amplify/latest/userguide/access-control.html) · [Backend users](https://docs.aws.amazon.com/amplify/latest/userguide/backend-users.html) · [Runtime secrets](https://docs.aws.amazon.com/amplify/latest/userguide/environment-secrets.html)

## Workspace behavior and verification

- Verify both admin URLs require a CMS account. Confirm a signed-in user without an allowlisted ID cannot load the workspace. Confirm the unauthenticated workspace endpoint returns no data.
- Verify an editor can save a draft and see it from a second authorized session. Confirm a concurrent stale save is rejected and can be reconciled after reloading. The first authorized read seeds the shared workspace from checked-in content. Existing browser drafts are excluded.
- Verify editor publish/restore requests are rejected server-side. Verify a publisher can save a publication and restore its previous snapshot from the Page Builder. Publications are authenticated workspace previews. Public marketing routes continue to read their existing data.
- Verify URL-based asset previews and drafts after a database restart. Drafts store asset references and metadata. S3 uploads continue through the existing media workflow.
- Smoke-test both lead forms with valid and invalid bot checks, repeated submissions, rate limiting, and downstream failures. Check the test mailbox and verify video playback, captions, and bundled fallback.
- Verify the staging response sends noindex. Rehearse application rollback and database recovery using staging-compatible backups before approving production rollout.

Browser workspace mode remains available with `pnpm dev`. Both Admin Panel aliases and the shared workspace API are closed by default on production builds.
