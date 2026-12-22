import { resolveHeroCardImages } from '../src/lib/hero-card-images.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { adminContent, publicSeo, sharedContent, workspaceMutation } from '../src/lib/admin/content.ts';

const draft = {
  assets: [{ id: 'photo', name: 'Reception', url: '/images/reception.jpg', category: 'Images', usage: 'Hero', alt: 'Reception' }],
  sections: [], plans: [], planMatrix: [], testimonials: [], faqs: [],
  hero: { promo: false, message: '', headline: '', subheadline: '', primary: '', secondary: '', video: '', guide: '' },
  seo: { title: '', description: '', email: 'info@example.test', pixel: '', ga: '', emailAlert: false, autoReply: false, whatsapp: false },
  lanyard: { visible: true, strapColor: '#142340', frontAssetId: '', backAssetId: '', frontTitle: '', frontCopy: '', backTitle: '', backCopy: '' },
};

test('shared drafts exclude browser leads and publication fields', () => {
  const content = sharedContent({ ...draft, leads: [{ email: 'example@example.test' }], publishedAt: 'yesterday' });
  assert.deepEqual(adminContent.parse(content), draft);
  assert.equal(workspaceMutation.safeParse({ action: 'save', revision: 0, content: { ...draft, leads: [] } }).success, false);
});

test('only site-relative or HTTPS media references are stored', () => {
  for (const url of ['//outside.example/photo', '/\\outside.example/photo', 'http://outside.example/photo', 'data:image/png;base64,YQ==']) {
    assert.equal(adminContent.safeParse({ ...draft, assets: [{ ...draft.assets[0], url }] }).success, false);
  }
  assert.equal(adminContent.safeParse({ ...draft, assets: [{ ...draft.assets[0], url: 'https://media.example/photo' }] }).success, true);
});

test('publishing derives the snapshot from a saved revision', () => {
  assert.equal(workspaceMutation.safeParse({ action: 'publish', revision: 0 }).success, true);
  assert.equal(workspaceMutation.safeParse({ action: 'publish', revision: 0, content: draft }).success, false);
  assert.equal(workspaceMutation.safeParse({ action: 'restore', revision: -1 }).success, false);
});

test('public Hero card images resolve only configured image assets', () => {
  const snapshot = {
    ...draft,
    assets: [...draft.assets, { id: 'guide', name: 'Guide', url: '/guide.pdf', category: 'PDF Guides', usage: '', alt: '' }],
    hero: { ...draft.hero, cardImages: { reception: 'photo', visitor: 'guide', staff: 'deleted' } },
  };
  assert.deepEqual(resolveHeroCardImages(adminContent.parse(snapshot)), {
    reception: { src: '/images/reception.jpg', alt: 'Reception' },
  });
  assert.deepEqual(resolveHeroCardImages(adminContent.parse(draft)), {});
});

test('published SEO strips tracking and notification configuration', () => {
  const seo = { ...draft.seo, title: 'Published title', pixel: 'private-setting', whatsapp: true };
  assert.deepEqual(publicSeo.parse(seo), {
    title: 'Published title', description: '', email: 'info@example.test',
  });
});
