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
  webGuideUrl: 'https://www.seguevisit.com/_files/ugd/477d1f_c4ee1e13360440c5ab0d2e5bf3707fd6.pdf',
  appGuideUrl: 'https://www.seguevisit.com/_files/ugd/477d1f_91c1ee25d94441b68bd36c28c872fbb4.pdf',
  videoUrl: 'https://video.wixstatic.com/video/477d1f_27b0a9b9fe80469fa7ac7fbda120b87e/720p/mp4/file.mp4',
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
