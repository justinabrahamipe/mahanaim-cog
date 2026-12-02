import { notFound } from 'next/navigation';
import { generatePageMetadata } from '@/lib/seo';
import { features } from '@/config/features';
import { listPublishedArticles } from '@/lib/magazine';
import MagazineView from '@/views/Magazine/Magazine';

export const metadata = generatePageMetadata('magazine');

// Re-rendered whenever an article is saved (see src/actions/admin.ts); this is a fallback.
export const revalidate = 3600;

export default async function MagazinePage() {
  if (!features.magazine) notFound();
  const articles = await listPublishedArticles();
  return <MagazineView articles={articles} />;
}
