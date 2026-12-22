import { getPublishedContent } from '@/lib/admin/published-content';

export async function GET() {
  const { heroImages } = await getPublishedContent();
  return Response.json(heroImages, { headers: { 'Cache-Control': 'no-store' } });
}
