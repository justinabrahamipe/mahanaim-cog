import { requireUser } from '@/lib/auth';
import ArticleForm from '@/views/Admin/ArticleForm';

export default async function NewArticlePage() {
  const user = await requireUser();
  return <ArticleForm defaultAuthor={user.name} />;
}
