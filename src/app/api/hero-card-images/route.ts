import { adminConfig } from '@/lib/admin/config';
import { adminContent } from '@/lib/admin/content';
import { loadPublishedWorkspace } from '@/lib/admin/database';
import { resolveHeroCardImages } from '@/lib/hero-card-images';

export async function GET() {
  if (!adminConfig()) return Response.json({});

  try {
    const published = adminContent.safeParse(await loadPublishedWorkspace());
    const images = published.success ? resolveHeroCardImages(published.data) : {};
    return Response.json(images, { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60' } });
  } catch {
    return Response.json({}, { headers: { 'Cache-Control': 'no-store' } });
  }
}
