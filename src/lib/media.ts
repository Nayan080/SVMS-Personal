import { mediaAssets } from './media-assets.mjs';
import { getMediaConfig, resolveMediaUrl } from './media-config.mjs';

type MediaAsset = keyof typeof mediaAssets;

const config = getMediaConfig(process.env.NEXT_PUBLIC_MEDIA_PROVIDER, process.env.NEXT_PUBLIC_MEDIA_BASE_URL);

export function mediaSource(asset: MediaAsset) {
  const { key } = mediaAssets[asset];
  return {
    src: resolveMediaUrl(key, config),
    local: resolveMediaUrl(key, { base: null }),
  };
}
