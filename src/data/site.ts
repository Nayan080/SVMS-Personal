import { mediaAssets } from '../lib/media-assets.mjs';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.seguevisit.com').replace(/\/$/, '');

export const SITE = {
  name: 'SegueVisit',
  tagline: 'Smart Staff & Visitor Management System',
  description:
    'Digitize visitor entry and staff attendance with SegueVisit. Secure tablet check-ins, QR checkout, role-based web dashboards, and printed visitor badges.',
  email: 'info@segueit.com',
  parentUrl: 'https://www.segueit.com/',
  linkedinUrl: 'https://www.linkedin.com/company/segue-it/',
  instagramUrl: 'https://www.instagram.com/segueit/',
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.segueit.svmsfrontend',
  webGuideUrl: '/guides/web-portal-user-guide.pdf',
  appGuideUrl: '/guides/tablet-reception-app-guide.pdf',
  videoUrl: '/' + mediaAssets.walkthrough.key,
  phones: [
    { label: '(+91) 9211478018', href: 'tel:+919211478018', region: 'India' },
    { label: '(+61) 02-51400001', href: 'tel:+61251400001', region: 'Australia' },
    { label: '(+61) 449 026 309', href: 'tel:+61449026309', region: 'Australia' },
  ],
  addresses: [
    {
      region: 'India Office',
      text: '22, Ground Floor, Shakti Khand-4, Indirapuram, Ghaziabad, Uttar Pradesh-201010',
    },
    {
      region: 'Australia Office',
      text: 'Gungahlin Business District, Market Place, Gungahlin ACT, 2912 Australia',
    },
  ],
} as const;
