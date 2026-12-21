# SegueVisit media delivery

The site defaults to bundled media in public/. In remote mode, the media manifest resolves the same assets under an HTTPS CloudFront base. Next.js optimizes homepage photos and preserves their responsive sizes, preload and lazy loading behavior. The optimizer allows only the configured protocol, host, port and images/ subtree, with no query string or redirects. Social previews use the original image URL.

The browser streams the walkthrough directly. The video uses native controls, metadata preload and anonymous CORS for remote playback and captions. Bundled assets remain available during migration. Failed homepage images, the poster, the video and the caption track can fall back to their bundled counterparts. Video fallback reloads the player, so a viewer may need to resume playback or seek again. Social cards depend on the crawler reaching the published URL. Admin previews, PDF guides, and inline branding continue to use their existing sources.

## Configuration

| Variable | Used by | Value |
| --- | --- | --- |
| NEXT_PUBLIC_MEDIA_PROVIDER | Next.js build | local (default) or remote |
| NEXT_PUBLIC_MEDIA_BASE_URL | Next.js build | HTTPS CloudFront origin with an optional path, such as https://media.example.test/releases/v1 |
| AWS_REGION | Upload CLI | Bucket region |
| AWS_S3_BUCKET | Upload CLI | Existing general-purpose bucket name |
| AWS_S3_MEDIA_PREFIX | Upload CLI | Optional object prefix, such as releases/v1 |
| AWS_PROFILE | AWS CLI, optional | Existing AWS CLI profile if the environment does not supply role credentials |

Changing either NEXT_PUBLIC_MEDIA variable requires rebuilding the application. The Next.js server and browser need no AWS credentials. Export the migration variables in the uploader shell or supply them via the approved job environment. Use an IAM role or AWS CLI profile with temporary credentials, including SSO where available.

With an empty CloudFront origin path and a public base ending in /releases/v1, the S3 key for the hero is releases/v1/images/hero-reception.jpg. The video and captions live under releases/v1/video/. Configure the viewer path and origin path together so every viewer URL resolves to exactly one object with the intended prefix.

## Media inventory

Proposed keys are relative to AWS_S3_MEDIA_PREFIX. Eligibility identifies files the uploader can accept. Asset approval and upload are pending.

| Current source | Usage | Proposed key | MIME type | Status |
| --- | --- | --- | --- | --- |
| public/images/hero-reception.jpg | Homepage reception preview, walkthrough poster, Open Graph, admin seed | images/hero-reception.jpg | image/jpeg | Eligible, bundled fallback |
| public/images/kiosk-hardware.jpg | Homepage hardware kit, admin seed | images/kiosk-hardware.jpg | image/jpeg | Eligible, bundled fallback |
| public/images/campus-atrium.jpg | Illustrative CBTC case study, admin seed | images/campus-atrium.jpg | image/jpeg | Eligible after review. Confirm the approved case study visual before rollout. |
| public/video/seguevisit-walkthrough.mp4 | Homepage player, seeded admin preview | video/seguevisit-walkthrough.mp4 | video/mp4 | Eligible after walkthrough approval, bundled fallback |
| public/video/seguevisit-walkthrough.en.vtt | Homepage English captions | video/seguevisit-walkthrough.en.vtt | text/vtt; charset=utf-8 | Eligible after caption approval, bundled fallback |
| public/images/seguev-logo.svg | Admin library brand reference | — | image/svg+xml | Local |
| public/images/seguev-light.svg and seguev-dark.svg | Admin library theme variants | — | image/svg+xml | Local |
| src/components/Logo.tsx and src/app/icon.svg | Inline site brand and framework-served favicon | — | SVG / image/svg+xml | Inline / app route |
| public/guides/web-portal-user-guide.pdf and tablet-reception-app-guide.pdf | FAQ and admin downloads, legacy Wix PDF redirect targets | — | application/pdf | Local, excluded from migration |
| LogoLoop, animation components, GlowCursor and Particles | Inline icon ticker, procedural canvas and WebGL effects | — | Inline SVG / generated pixels | No media objects |
| public/images/visitor-badge-front.svg and visitor-badge-back.svg | Homepage Three.js lanyard textures and admin lanyard editor | — | image/svg+xml | Local. Admin-provided artwork stays outside the migration allowlist. |
| CSS, kiosk simulator and product walkthrough UI | CSS gradients, inline icons and rendered HTML | — | Generated UI | No separate background images, screenshots or thumbnails |
| Admin browser storage | User-entered URLs and local preview data | — | User supplied | Outside migration allowlist |
| Wix / external CDNs | Legacy Wix paths redirect to local PDF guides. Current image and video references have no Wix or third-party CDN source. Next.js handles the Inter font separately. | — | — | Outside migration allowlist |

## Migration

Run from the repository root. A recent AWS CLI v2 is needed only for upload. It must support s3api put-object --if-none-match. The script makes one conditional PutObject per approved file. It applies public, max-age=86400 to the current descriptive keys. Use a new release prefix for replacements. Use a longer immutable TTL only for keys guaranteed to identify a fixed version.

```sh
pnpm media:dry-run
pnpm media:dry-run --approve images/hero-reception.jpg
pnpm media:upload --approve images/hero-reception.jpg
```

Repeat --approve for every explicitly approved key. A dry run lists all eligible files if given no keys. Review the planned sources, prefix and target account before executing an upload. The conditional write prevents replacement even with concurrent writers. Existing objects are reported as skipped, so verify their contents and metadata during rollout. For a concurrent-write conflict, rerun the same command. Other upload errors produce a nonzero exit status. Source files and S3 objects are never deleted by the uploader. [AWS CLI conditional PutObject](https://docs.aws.amazon.com/cli/latest/reference/s3api/put-object.html)

## DevOps handover

Application development owns the manifest, URL wiring, bundled fallback, migration tooling and tests. DevOps owns asset upload execution after owner approval, AWS configuration, identities, deployment and cutover verification.

1. Use a private general-purpose S3 bucket with Block Public Access and bucket-owner-enforced ownership. Configure the regional S3 REST origin with CloudFront OAC set to always sign. Grant CloudFront s3:GetObject for the media prefix scoped to the intended distribution. If using SSE-KMS, configure key permissions for the distribution and uploader as appropriate. [CloudFront OAC](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
2. Grant the migration identity s3:PutObject on the approved destination objects or prefix. Add any KMS permissions required by bucket encryption. Use a separate read-authorized verification identity if required. The script needs neither bucket listing nor delete access.
3. Serve public marketing assets over HTTPS with viewer GET and HEAD. Support OPTIONS where a preflight applies. Use correct Content-Type, avoid attachment disposition, and allow byte-range responses for MP4. Verify GET with Range: bytes=0-1023 returns 206 with Content-Range and the expected payload. [CloudFront range requests](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RangeGETs.html)
4. Set CloudFront CORS response headers for the application origins on video and VTT responses, including partial responses. Allow GET and HEAD and Range where requested in a preflight. If S3 emits origin-dependent CORS headers, forward the relevant headers and vary the cache by Origin. Future canvas or WebGL assets fetched cross-origin need anonymous CORS on the asset and the matching crossorigin setting in application code. Current WebGL visuals generate their textures internally. [CloudFront response header policies](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/understanding-response-headers-policies.html)
5. Upload the approved release, verify the public URLs, then build staging with remote mode and the release base URL. Keep approved local fallback copies in the deployment. Promote a build with the correct production base and existing production indexing configuration after staging checks.

### Post-deployment verification

- Verify the original CloudFront URLs, optimized Next.js image requests, and social preview image. Confirm alt text, image dimensions, mobile and desktop layouts and both site themes.
- Confirm MP4 play, pause, seek and captions in the supported browsers. Check MIME types, cache headers, CORS and byte-range responses from CloudFront.
- Confirm the S3 origin is private and each viewer URL maps to the expected prefix. Check for blocked mixed content or CSP warnings.
- Simulate CDN failure in staging. Verify bundled image, poster, video and caption fallback. Recheck homepage entrance, kiosk simulator, demo forms and Ask SegueAI.

### Rollback

Redeploy the last local-mode build, or set NEXT_PUBLIC_MEDIA_PROVIDER=local and rebuild. Bundled media paths remain available. Keep the previous CloudFront release prefix for a remote-mode rollback. Release rollback does not require S3 object deletion.

### Credential-free browser verification

Run pnpm build and pnpm test:e2e for local mode. For remote fixtures, export NEXT_PUBLIC_MEDIA_PROVIDER=remote and NEXT_PUBLIC_MEDIA_BASE_URL=https://media.example.test/release, then run pnpm build and pnpm test:e2e tests/browser/media.spec.mjs. Browser routes serve test media using the local bundled files. Successful remote image responses are mocked at the Next.js optimizer URL. Actual CloudFront-to-optimizer delivery is verified after infrastructure is available.

### Existing lint finding

At the pre-integration commit 13481fa, ESLint reports react-hooks/set-state-in-effect at src/components/admin/Store.tsx:14 because the admin store calls setState synchronously in an effect while loading browser storage. The merged upstream commit de05c47 defers that update and resolves the error.
