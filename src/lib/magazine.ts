import 'server-only';
import { db } from './db';
import type { MagazineArticle } from '@/types';
import { inlineImageIds, stripFormatting } from './formatText';

interface ArticleRow {
  id: number;
  title: string;
  author: string;
  body: string;
  image_id: number | null;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

// The slug starts with the article id, so links keep working if a title changes.
export function articleSlug(id: number, title: string): string {
  const words = slugify(title);
  return words ? `${id}-${words}` : String(id);
}

export function idFromSlug(slug: string): number | null {
  const match = /^(\d+)(?:-|$)/.exec(slug);
  return match ? Number(match[1]) : null;
}

export function imageUrl(imageId: number | null): string {
  return imageId ? `/api/magazine/image/${imageId}` : '';
}

function excerptOf(content: string, length = 180): string {
  const flat = stripFormatting(content).replace(/\s+/g, ' ').trim();
  return flat.length > length ? `${flat.slice(0, length).trim()}…` : flat;
}

function toArticle(row: ArticleRow): MagazineArticle {
  return {
    id: row.id,
    slug: articleSlug(row.id, row.title),
    title: row.title,
    author: row.author,
    date: new Date(row.created_at).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    // No main picture? Use the first picture placed in the text for the card.
    coverImage: imageUrl(row.image_id ?? inlineImageIds(row.body)[0] ?? null),
    mainImage: imageUrl(row.image_id),
    excerpt: excerptOf(row.body),
    content: row.body,
  };
}

export async function listPublishedArticles(): Promise<MagazineArticle[]> {
  const rows = await db()`
    SELECT id, title, author, body, image_id, published, created_at, updated_at
    FROM magazine_articles WHERE published ORDER BY created_at DESC`;
  return (rows as ArticleRow[]).map(toArticle);
}

export async function getPublishedArticle(id: number): Promise<MagazineArticle | null> {
  const rows = await db()`
    SELECT id, title, author, body, image_id, published, created_at, updated_at
    FROM magazine_articles WHERE id = ${id} AND published`;
  return rows[0] ? toArticle(rows[0] as ArticleRow) : null;
}

// ---- Admin side

export interface AdminArticle {
  id: number;
  slug: string;
  title: string;
  author: string;
  body: string;
  imageId: number | null;
  published: boolean;
  createdAt: string;
  createdByName: string | null;
}

export async function listAllArticles(): Promise<AdminArticle[]> {
  const rows = await db()`
    SELECT a.id, a.title, a.author, a.body, a.image_id, a.published, a.created_at, u.name AS created_by_name
    FROM magazine_articles a LEFT JOIN admin_users u ON u.id = a.created_by
    ORDER BY a.created_at DESC`;
  return rows.map((r) => ({
    id: r.id,
    slug: articleSlug(r.id, r.title),
    title: r.title,
    author: r.author,
    body: r.body,
    imageId: r.image_id,
    published: r.published,
    createdAt: new Date(r.created_at).toISOString(),
    createdByName: r.created_by_name,
  }));
}

export async function getArticleForEdit(id: number): Promise<AdminArticle | null> {
  const rows = await db()`
    SELECT id, title, author, body, image_id, published, created_at FROM magazine_articles WHERE id = ${id}`;
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id,
    slug: articleSlug(r.id, r.title),
    title: r.title,
    author: r.author,
    body: r.body,
    imageId: r.image_id,
    published: r.published,
    createdAt: new Date(r.created_at).toISOString(),
    createdByName: null,
  };
}

/** Stores an image and returns its id. Bytes travel as base64 so the HTTP driver handles them reliably. */
export async function saveImage(bytes: Buffer, mimeType: string): Promise<number> {
  const rows = await db()`
    INSERT INTO magazine_images (mime_type, data)
    VALUES (${mimeType}, decode(${bytes.toString('base64')}, 'base64'))
    RETURNING id`;
  return rows[0].id as number;
}

export async function deleteImage(id: number): Promise<void> {
  await db()`DELETE FROM magazine_images WHERE id = ${id}`;
}

/**
 * Deletes pictures no article uses any more (as its main picture or placed in
 * its text). Pictures less than a day old are kept: they may belong to an
 * article someone is still writing and hasn't saved yet.
 */
export async function removeUnusedImages(): Promise<void> {
  await db()`
    DELETE FROM magazine_images i
    WHERE i.created_at < now() - interval '1 day'
      AND NOT EXISTS (
        SELECT 1 FROM magazine_articles a
        WHERE a.image_id = i.id OR a.body ~ ('\\[image:' || i.id || '([^0-9]|$)')
      )`;
}

export async function getImage(
  id: number
): Promise<{ mimeType: string; bytes: Buffer; isPublic: boolean } | null> {
  const rows = await db()`
    SELECT i.mime_type, encode(i.data, 'base64') AS data,
      EXISTS (
        SELECT 1 FROM magazine_articles a
        WHERE a.published AND (a.image_id = i.id OR a.body ~ ('\\[image:' || i.id || '([^0-9]|$)'))
      ) AS is_public
    FROM magazine_images i WHERE i.id = ${id}`;
  const r = rows[0];
  return r
    ? { mimeType: r.mime_type, bytes: Buffer.from(r.data, 'base64'), isPublic: r.is_public }
    : null;
}
