import type { Asset, LanyardSettings } from '@/types/admin';

export const adminStorageKey = 'seguevisit-marketing-cms-v1';
export const adminStorageEvent = 'seguevisit:cms-saved';
export const defaultLanyard: LanyardSettings = {
  visible: true,
  strapColor: '#142340',
  frontAssetId: '',
  backAssetId: '',
  frontTitle: '',
  frontCopy: '',
  backTitle: '',
  backCopy: '',
};

function escapeText(text: string) {
  return text.replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char] ?? char);
}

export function lanyardFace(settings: LanyardSettings, assets: Asset[], side: 'front' | 'back') {
  const asset = assets.find(item => item.id === settings[side === 'front' ? 'frontAssetId' : 'backAssetId'] &&
    (item.category === 'Images' || item.category === 'Logos'));
  const url = asset?.url ?? '';
  if (asset && (/^\/(?![/\\])/.test(url) || /^https:\/\/[^\s]+$/i.test(url) ||
    /^data:image\/(png|jpeg|webp|gif|avif);base64,[a-z0-9+/=]+$/i.test(url))) {
    return { url, alt: asset.alt || asset.name };
  }

  const title = settings[side === 'front' ? 'frontTitle' : 'backTitle'].trim();
  const copy = settings[side === 'front' ? 'frontCopy' : 'backCopy'].trim();
  if (!title && !copy) return {
    url: '/images/visitor-badge-' + side + '.svg',
    alt: side === 'front' ? 'S Projects. Are you ready? Coming soon.' : 'S Projects. Plan, track, deliver.',
  };

  const color = /^#[0-9a-f]{6}$/i.test(settings.strapColor) ? settings.strapColor : defaultLanyard.strapColor;
  const lines = copy.slice(0, 120).match(/.{1,30}(?:\s|$)|.{1,30}/g) ?? [];
  const text = lines.slice(0, 5).map((line, index) =>
    '<text x="225" y="' + (141 + index * 27) + '">' + escapeText(line.trim()) + '</text>').join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="450" height="320" viewBox="0 0 450 320">' +
    '<rect width="450" height="320" fill="#fff"/><rect y="307" width="450" height="13" fill="' + color + '"/>' +
    '<g text-anchor="middle" font-family="Arial,sans-serif" font-size="23" fill="#142340">' +
    '<text x="225" y="91" font-size="30" font-weight="bold">' + escapeText(title.slice(0, 28)) +
    '</text>' + text + '</g></svg>';
  return { url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), alt: [title, copy].filter(Boolean).join('. ') };
}
