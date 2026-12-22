import { getMediaConfig, mediaImagePatterns } from './src/lib/media-config.mjs';
import { getIndexingConfig } from './src/lib/indexing.mjs';

/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development';
const turnstileSource = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ? ' https://challenges.cloudflare.com' : '';

const { indexable } = getIndexingConfig();

const media = getMediaConfig(process.env.NEXT_PUBLIC_MEDIA_PROVIDER, process.env.NEXT_PUBLIC_MEDIA_BASE_URL);
const mediaSourcePolicy = "media-src 'self'" + (media.base ? ' ' + media.base.origin : '');

const securityHeaders = [
  ...(!indexable ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${turnstileSource}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      mediaSourcePolicy,
      `connect-src 'self'${turnstileSource}`,
      `frame-src 'self'${turnstileSource}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
];

const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: mediaImagePatterns(media),
    maximumRedirects: 0,
  },
  async redirects() {
    return [
      {
        source: '/home',
        destination: '/',
        permanent: true,
      },
      {
        source: '/blank',
        destination: '/faq#guides',
        permanent: true,
      },
      {
        source: '/_files/ugd/477d1f_c4ee1e13360440c5ab0d2e5bf3707fd6.pdf',
        destination: '/guides/web-portal-user-guide.pdf',
        permanent: true,
      },
      {
        source: '/_files/ugd/477d1f_91c1ee25d94441b68bd36c28c872fbb4.pdf',
        destination: '/guides/tablet-reception-app-guide.pdf',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      ...['/admin/:path*', '/segueit-admin-org/:path*', '/api/admin/:path*'].map(source => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      })),
      ...['/admin/:path*'].map(source => ({
        source,
        headers: securityHeaders.map(header =>
          header.key === 'Content-Security-Policy'
            ? { ...header, value: header.value.replace(mediaSourcePolicy, "media-src 'self' https:") }
            : header
        ),
      })),
    ];
  },
};

export default nextConfig;
