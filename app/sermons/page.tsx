import { generatePageMetadata } from '@/lib/seo';
import { loadChannelForPage } from '@/lib/youtube';
import SermonsView from '@/views/Sermons/Sermons';

export const metadata = generatePageMetadata('sermons');

// Rendered on every visit from the database copy; YouTube is checked in the
// background afterwards (see src/lib/youtube.ts), so nobody waits on it.
export const dynamic = 'force-dynamic';

export default async function SermonsPage() {
  const videos = await loadChannelForPage('main');
  return <SermonsView videos={videos} />;
}
