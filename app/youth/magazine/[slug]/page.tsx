import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { features } from '@/config/features';
import { siteMetadata } from '@/config/seo';
import { getPublishedArticle, idFromSlug } from '@/lib/magazine';
import MagazineArticleView from '@/views/Magazine/MagazineArticle';

export const revalidate = 3600;

// No pages are built ahead of time; each article is rendered on its first visit
// and then served from cache until an edit refreshes it.
export async function generateStaticParams() {
  return [];
}

const loadArticle = cache(async (slug: string) => {
  const id = idFromSlug(slug);
  return id ? getPublishedArticle(id) : null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  if (!features.magazine) return {};
  const article = await loadArticle((await params).slug);
  if (!article) return {};
  return {
    title: `${article.title || 'Article'} | Mahanaim Youth Magazine`,
    description: article.excerpt || siteMetadata.description,
    openGraph: article.coverImage ? { images: [article.coverImage] } : undefined,
  };
}

export default async function MagazineArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!features.magazine) notFound();
  const { slug } = await params;
  const article = await loadArticle(slug);
  if (!article) notFound();
  // Old links keep working after a title change: send them to the current slug.
  if (article.slug !== slug) permanentRedirect(`/youth/magazine/${article.slug}`);
  return <MagazineArticleView article={article} />;
}
