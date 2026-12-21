'use client';

import { useEffect, useState } from 'react';
import { mediaSource } from '@/lib/media';

const video = mediaSource('walkthrough');
const poster = mediaSource('hero');
const captions = mediaSource('walkthroughCaptions');

export function WalkthroughVideo() {
  const [localVideo, setLocalVideo] = useState(false);
  const [localPoster, setLocalPoster] = useState(false);
  const [localCaptions, setLocalCaptions] = useState(false);
  const videoUrl = localVideo ? video.local : video.src;
  const captionsUrl = localVideo || localCaptions ? captions.local : captions.src;

  useEffect(() => {
    if (poster.src === poster.local) return;
    // Native video elements do not expose a poster-specific error event.
    const image = new window.Image();
    image.onerror = () => setLocalPoster(true);
    image.src = poster.src;
    return () => { image.onerror = null; };
  }, []);

  return (
    <video
      key={videoUrl}
      ref={element => {
        // Metadata loading can fail before React hydrates the player.
        if (element?.error && videoUrl !== video.local) setLocalVideo(true);
      }}
      src={videoUrl}
      controls
      preload="metadata"
      crossOrigin={videoUrl === video.local ? undefined : 'anonymous'}
      poster={localVideo || localPoster ? poster.local : poster.src}
      onError={videoUrl === video.local ? undefined : () => setLocalVideo(true)}
      title="SegueVisit product walkthrough video"
      className="w-full rounded-2xl border bg-black aspect-video"
      style={{ borderColor: 'rgba(219,226,239,0.2)' }}
    >
      <track
        key={captionsUrl}
        kind="captions"
        src={captionsUrl}
        srcLang="en"
        label="English"
        onError={captionsUrl === captions.local ? undefined : () => setLocalCaptions(true)}
      />
      Your browser does not support embedded MP4 playback.
    </video>
  );
}
