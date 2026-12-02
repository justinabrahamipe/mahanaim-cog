'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import {
  endSession,
  hashPassword,
  requireAdmin,
  requireUser,
  startSession,
  verifyPassword,
} from '@/lib/auth';
import { deleteImage, getArticleForEdit, removeUnusedImages, saveImage } from '@/lib/magazine';
import { syncChannel } from '@/lib/youtube';

export interface FormState {
  error?: string;
  message?: string;
}

const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024; // under the 4 MB upload limit in next.config.ts
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();

function refreshMagazine() {
  revalidatePath('/youth/magazine');
  revalidatePath('/youth/magazine/[slug]', 'page');
}

// ---- Sign in / out

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const email = text(form, 'email').toLowerCase();
  const password = String(form.get('password') ?? '');
  const rows = await db()`SELECT id, password_hash FROM admin_users WHERE email = ${email}`;
  const user = rows[0];
  const ok = user ? await verifyPassword(password, user.password_hash) : false;
  if (!ok) {
    // A short pause makes guessing passwords slower.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: 'That email and password don’t match an account.' };
  }
  await startSession(user.id);
  redirect('/admin');
}

export async function logout(): Promise<void> {
  await endSession();
  redirect('/admin/login');
}

// ---- Articles

export async function saveArticle(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = Number(form.get('id')) || null;
  const title = text(form, 'title').slice(0, 200);
  const author = text(form, 'author').slice(0, 120);
  const body = text(form, 'body').slice(0, 50_000);
  const published = form.get('published') === 'on';
  const removeImage = form.get('removeImage') === '1';
  const file = form.get('image');
  const newImage = file instanceof File && file.size > 0 ? file : null;

  const existing = id ? await getArticleForEdit(id) : null;
  if (id && !existing) return { error: 'This article no longer exists.' };

  if (newImage) {
    if (!IMAGE_TYPES.has(newImage.type)) return { error: 'Please use a JPG, PNG or WebP image.' };
    if (newImage.size > MAX_IMAGE_BYTES) return { error: 'That image is too large (3.5 MB maximum).' };
  }

  const keepsOldImage = Boolean(existing?.imageId) && !removeImage && !newImage;
  if (!body && !newImage && !keepsOldImage) {
    return { error: 'Add some writing, an image, or both.' };
  }

  const imageId = newImage
    ? await saveImage(Buffer.from(await newImage.arrayBuffer()), newImage.type)
    : keepsOldImage
      ? existing!.imageId
      : null;

  if (existing) {
    await db()`
      UPDATE magazine_articles
      SET title = ${title}, author = ${author}, body = ${body}, image_id = ${imageId},
          published = ${published}, updated_at = now()
      WHERE id = ${existing.id}`;
    if (existing.imageId && existing.imageId !== imageId) await deleteImage(existing.imageId);
  } else {
    await db()`
      INSERT INTO magazine_articles (title, author, body, image_id, published, created_by)
      VALUES (${title}, ${author}, ${body}, ${imageId}, ${published}, ${user.id})`;
  }

  await removeUnusedImages();
  refreshMagazine();
  redirect('/admin');
}

export async function deleteArticle(form: FormData): Promise<void> {
  await requireUser();
  const id = Number(form.get('id'));
  const existing = id ? await getArticleForEdit(id) : null;
  if (!existing) return;
  await db()`DELETE FROM magazine_articles WHERE id = ${id}`;
  if (existing.imageId) await deleteImage(existing.imageId);
  await removeUnusedImages();
  refreshMagazine();
  revalidatePath('/admin');
}

/**
 * Stores a picture to be placed inside an article's text and returns its id;
 * the editor then writes "[image:<id>]" where the cursor is. Pictures that end
 * up unused are cleared away by removeUnusedImages().
 */
export async function uploadInlineImage(form: FormData): Promise<{ id?: number; error?: string }> {
  await requireUser();
  const file = form.get('image');
  if (!(file instanceof File) || file.size === 0) return { error: 'No picture was received.' };
  if (!IMAGE_TYPES.has(file.type)) return { error: 'Please use a JPG, PNG or WebP image.' };
  if (file.size > MAX_IMAGE_BYTES) return { error: 'That image is too large (3.5 MB maximum).' };
  return { id: await saveImage(Buffer.from(await file.arrayBuffer()), file.type) };
}

export async function setPublished(form: FormData): Promise<void> {
  await requireUser();
  const id = Number(form.get('id'));
  const published = form.get('published') === 'true';
  await db()`UPDATE magazine_articles SET published = ${published}, updated_at = now() WHERE id = ${id}`;
  refreshMagazine();
  revalidatePath('/admin');
}

// ---- Accounts

export async function changeOwnPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(form.get('current') ?? '');
  const next = String(form.get('next') ?? '');
  const rows = await db()`SELECT password_hash FROM admin_users WHERE id = ${user.id}`;
  if (!rows[0] || !(await verifyPassword(current, rows[0].password_hash))) {
    return { error: 'Your current password is not right.' };
  }
  if (next.length < 8) return { error: 'The new password needs at least 8 characters.' };
  await db()`UPDATE admin_users SET password_hash = ${await hashPassword(next)} WHERE id = ${user.id}`;
  return { message: 'Password changed.' };
}

export async function addTeamMember(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = text(form, 'name');
  const email = text(form, 'email').toLowerCase();
  const password = String(form.get('password') ?? '');
  const role = form.get('role') === 'admin' ? 'admin' : 'editor';
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: 'Enter a name and a valid email.' };
  if (password.length < 8) return { error: 'The password needs at least 8 characters.' };
  const taken = await db()`SELECT 1 FROM admin_users WHERE email = ${email}`;
  if (taken.length) return { error: 'Someone with that email already has an account.' };
  await db()`
    INSERT INTO admin_users (email, name, password_hash, role)
    VALUES (${email}, ${name}, ${await hashPassword(password)}, ${role})`;
  revalidatePath('/admin/team');
  return { message: `${name} can now sign in at /admin/login.` };
}

export async function resetTeamPassword(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get('id'));
  const password = String(form.get('password') ?? '');
  if (password.length < 8) return { error: 'The password needs at least 8 characters.' };
  await db()`UPDATE admin_users SET password_hash = ${await hashPassword(password)} WHERE id = ${id}`;
  return { message: 'Password updated.' };
}

export async function removeTeamMember(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = Number(form.get('id'));
  if (id === admin.id) return; // Can't remove yourself and get locked out.
  await db()`DELETE FROM admin_users WHERE id = ${id}`;
  revalidatePath('/admin/team');
}

// ---- YouTube copies (Messages page and youth reels)

export async function refreshYouTube(): Promise<FormState> {
  await requireUser();
  const results = await Promise.allSettled([syncChannel('main', { force: true }), syncChannel('youth', { force: true })]);
  revalidatePath('/admin');
  const [main, youth] = results;
  const parts = [
    main.status === 'fulfilled' ? `${main.value} videos for Messages` : 'Messages failed',
    youth.status === 'fulfilled' ? `${youth.value} for youth reels` : 'youth reels failed',
  ];
  for (const r of results) if (r.status === 'rejected') console.error('Manual YouTube sync failed:', r.reason);
  const failed = results.some((r) => r.status === 'rejected');
  return failed
    ? { error: `Updated ${parts.join(', ')}. Check the YouTube settings or try again in a minute.` }
    : { message: `Updated: ${parts.join(', ')}.` };
}
