import 'server-only';
import { after } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { db } from './db';
import type { YouTubeVideo, YouTubePlaylistItemResponse } from '@/types/youtube';

// Videos from the church's YouTube channels are copied into the youtube_videos
// table. Pages read that table (one quick query) instead of calling YouTube, and
// each visit refreshes the copy in the background after the page has been sent.
// Uploads happen about weekly, so the next visitor after an upload sees it.

export type Channel = 'main' | 'youth';

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const HANDLES: Record<Channel, string | undefined> = {
  main: process.env.YOUTUBE_CHANNEL_HANDLE, // Messages page
  youth: process.env.YOUTH_YOUTUBE_CHANNEL_HANDLE, // Youth reels
};
const syncKey = (channel: Channel) => `youtube_synced_at:${channel}`;

// Skips a refresh if one ran this recently, so a burst of visits (or someone
// pressing refresh) doesn't start several identical YouTube syncs at once.
const MIN_GAP_MS = 60 * 1000;

function parseISO8601Duration(duration: string): number {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

async function youtube(path: string, params: Record<string, string>) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('key', YOUTUBE_API_KEY!);
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`YouTube ${path} API error: ${res.status}`);
  return res.json();
}

type PlaylistItem = YouTubePlaylistItemResponse['items'][number];

async function uploadsPlaylistId(handle: string): Promise<string> {
  const channel = await youtube('channels', { part: 'contentDetails', forHandle: handle });
  const playlistId = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!playlistId) throw new Error(`YouTube channel not found: ${handle}`);
  return playlistId;
}

function playlistPage(playlistId: string, pageToken?: string): Promise<YouTubePlaylistItemResponse> {
  return youtube('playlistItems', {
    part: 'snippet',
    playlistId,
    maxResults: '50',
    ...(pageToken ? { pageToken } : {}),
  });
}

/**
 * A fingerprint of the channel built from the first page of uploads: the total
 * count plus the newest 50 video ids and titles. It changes when a video is
 * uploaded, deleted or made private, or a recent title is edited, which is
 * all a weekly-upload channel needs to notice.
 */
function fingerprint(firstPage: YouTubePlaylistItemResponse): string {
  const recent = firstPage.items.map((item) => `${item.snippet.resourceId.videoId}|${item.snippet.title}`).join(',');
  return `${firstPage.pageInfo.totalResults}:${recent}`;
}

async function fetchAllVideos(playlistId: string, firstPage: YouTubePlaylistItemResponse): Promise<YouTubeVideo[]> {
  const items: PlaylistItem[] = [...firstPage.items];
  let pageToken = firstPage.nextPageToken;
  while (pageToken) {
    const page = await playlistPage(playlistId, pageToken);
    items.push(...page.items);
    pageToken = page.nextPageToken;
  }

  // Durations and tags (to tell Shorts apart) come 50 videos per request; fetch them in parallel.
  const ids = items.map((item) => item.snippet.resourceId.videoId);
  const batches = [];
  for (let i = 0; i < ids.length; i += 50) batches.push(ids.slice(i, i + 50));
  const details = new Map<string, { duration: number; tags: string[] }>();
  for (const batch of await Promise.all(batches.map((b) => youtube('videos', { part: 'contentDetails,snippet', id: b.join(',') })))) {
    for (const video of batch.items) {
      details.set(video.id, {
        duration: parseISO8601Duration(video.contentDetails.duration),
        tags: video.snippet?.tags || [],
      });
    }
  }

  return items
    .filter((item) => item.snippet.title !== 'Private video' && item.snippet.title !== 'Deleted video')
    .map((item) => {
      const videoId = item.snippet.resourceId.videoId;
      const { duration = 0, tags = [] } = details.get(videoId) ?? {};
      const text = `${item.snippet.title} ${item.snippet.description}`.toLowerCase();
      // YouTube Shorts: up to 60 seconds, or explicitly tagged as shorts.
      const isShort = duration <= 60 || tags.some((t) => t.toLowerCase().includes('shorts')) || text.includes('#shorts');
      return {
        id: videoId,
        videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnailUrl:
          item.snippet.thumbnails.high?.url ||
          item.snippet.thumbnails.medium?.url ||
          item.snippet.thumbnails.default?.url ||
          '',
        publishedAt: item.snippet.publishedAt,
        duration,
        isShort,
      };
    });
}

/**
 * Brings the stored copy of a channel up to date. First makes a cheap check
 * (two small YouTube requests); only if the channel has changed does it fetch
 * every video and replace the copy. `force` skips the check.
 * Returns how many videos are stored.
 */
export async function syncChannel(channel: Channel, { force = false } = {}): Promise<number> {
  const handle = HANDLES[channel];
  if (!YOUTUBE_API_KEY || !handle) throw new Error(`YouTube API key or ${channel} channel handle not configured`);
  const sql = db();
  const key = syncKey(channel);

  const playlistId = await uploadsPlaylistId(handle);
  const firstPage = await playlistPage(playlistId);
  const print = fingerprint(firstPage);

  if (!force) {
    const stored = await sql`SELECT value FROM app_meta WHERE key = ${key}`;
    if (stored[0]?.value === print) {
      await sql`UPDATE app_meta SET updated_at = now() WHERE key = ${key}`;
      const [{ count }] = await sql`SELECT count(*)::int AS count FROM youtube_videos WHERE channel = ${channel}`;
      return count;
    }
  }

  const videos = await fetchAllVideos(playlistId, firstPage);
  const rows = JSON.stringify(
    videos.map((v) => ({
      video_id: v.videoId,
      title: v.title,
      description: v.description,
      thumbnail_url: v.thumbnailUrl,
      published_at: v.publishedAt,
      duration: v.duration,
      is_short: v.isShort,
    }))
  );

  // One transaction, and all videos in a single INSERT: readers never see a
  // half-updated list. The advisory lock makes two syncs of the same channel
  // (two visitors at once) take turns instead of interleaving their writes.
  await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`,
    sql`DELETE FROM youtube_videos WHERE channel = ${channel}`,
    sql`
      INSERT INTO youtube_videos (channel, video_id, title, description, thumbnail_url, published_at, duration, is_short)
      SELECT ${channel}, video_id, title, description, thumbnail_url, published_at, duration, is_short
      FROM jsonb_to_recordset(${rows}::jsonb) AS v(
        video_id TEXT, title TEXT, description TEXT, thumbnail_url TEXT,
        published_at TIMESTAMPTZ, duration INTEGER, is_short BOOLEAN)
      ON CONFLICT (channel, video_id) DO NOTHING`,
    sql`
      INSERT INTO app_meta (key, value, updated_at) VALUES (${key}, ${print}, now())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
  ]);
  return videos.length;
}

export async function getStoredVideos(channel: Channel): Promise<{ videos: YouTubeVideo[]; syncedAt: Date | null }> {
  const sql = db();
  const [rows, meta] = await Promise.all([
    sql`SELECT video_id, title, description, thumbnail_url, published_at, duration, is_short
        FROM youtube_videos WHERE channel = ${channel} ORDER BY published_at DESC`,
    sql`SELECT updated_at FROM app_meta WHERE key = ${syncKey(channel)}`,
  ]);
  return {
    videos: rows.map((r) => ({
      id: r.video_id,
      videoId: r.video_id,
      title: r.title,
      description: r.description,
      thumbnailUrl: r.thumbnail_url,
      publishedAt: new Date(r.published_at).toISOString(),
      duration: r.duration,
      isShort: r.is_short,
    })),
    syncedAt: meta[0] ? new Date(meta[0].updated_at) : null,
  };
}

/**
 * For pages: returns the stored videos straight away and schedules a background
 * refresh from YouTube. Only the very first visit (nothing stored yet) waits on YouTube.
 */
export async function loadChannelForPage(channel: Channel): Promise<YouTubeVideo[]> {
  try {
    const { videos, syncedAt } = await getStoredVideos(channel);
    if (!syncedAt) {
      await syncChannel(channel);
      return (await getStoredVideos(channel)).videos;
    }
    if (Date.now() - syncedAt.getTime() > MIN_GAP_MS) {
      after(() => syncChannel(channel).catch((error) => console.error(`YouTube ${channel} sync failed:`, error)));
    }
    return videos;
  } catch (error) {
    unstable_rethrow(error); // let Next's own control-flow errors through
    console.error(`YouTube ${channel} videos unavailable:`, error);
    return [];
  }
}
