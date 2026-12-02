import { requireUser } from '@/lib/auth';
import { listAllArticles } from '@/lib/magazine';
import { getStoredVideos } from '@/lib/youtube';
import { features } from '@/config/features';
import ArticleList from '@/views/Admin/ArticleList';
import YouTubeCard from '@/views/Admin/YouTubeCard';

export default async function AdminHome() {
  await requireUser();
  const [articles, main, youth] = await Promise.all([
    listAllArticles(),
    getStoredVideos('main'),
    getStoredVideos('youth'),
  ]);
  return (
    <>
      <ArticleList articles={articles} magazineLive={features.magazine} />
      <YouTubeCard
        channels={[
          { label: 'Messages page', count: main.videos.length, syncedAt: main.syncedAt?.toISOString() ?? null },
          {
            label: 'Youth reels',
            count: youth.videos.filter((v) => v.isShort).length,
            syncedAt: youth.syncedAt?.toISOString() ?? null,
          },
        ]}
      />
    </>
  );
}
