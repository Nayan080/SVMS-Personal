// These files are eligible for migration. The uploader also requires explicit
// approval of each object key on the command line.
export const mediaAssets = /** @type {const} */ ({
  hero: { key: 'images/hero-reception.jpg', type: 'image/jpeg' },
  hardware: { key: 'images/kiosk-hardware.jpg', type: 'image/jpeg' },
  campus: { key: 'images/campus-atrium.jpg', type: 'image/jpeg' },
  walkthrough: { key: 'video/seguevisit-walkthrough.mp4', type: 'video/mp4' },
  walkthroughCaptions: { key: 'video/seguevisit-walkthrough.en.vtt', type: 'text/vtt; charset=utf-8' },
});
