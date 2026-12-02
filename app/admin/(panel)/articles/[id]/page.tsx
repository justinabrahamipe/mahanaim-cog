import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getArticleForEdit, imageUrl } from '@/lib/magazine';
import ArticleForm from '@/views/Admin/ArticleForm';

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const article = await getArticleForEdit(Number((await params).id) || 0);
  if (!article) notFound();
  return (
    <ArticleForm
      defaultAuthor={user.name}
      article={{
        id: article.id,
        title: article.title,
        author: article.author,
        body: article.body,
        published: article.published,
        imageUrl: imageUrl(article.imageId),
      }}
    />
  );
}
