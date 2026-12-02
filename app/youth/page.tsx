import { notFound } from 'next/navigation';
import { generatePageMetadata } from '@/lib/seo';
import { features } from '@/config/features';
import { loadChannelForPage } from '@/lib/youtube';
import YouthView from '@/views/Youth/Youth';

export const metadata = generatePageMetadata('youth');

// Rendered on every visit from the database copy; YouTube is checked in the
// background afterwards (see src/lib/youtube.ts), so nobody waits on it.
export const dynamic = 'force-dynamic';

export default async function YouthPage() {
  if (!features.youthReels) notFound();
  const reels = (await loadChannelForPage('youth')).filter((video) => video.isShort);
  return <YouthView reels={reels} showMagazine={features.magazine} />;
}
