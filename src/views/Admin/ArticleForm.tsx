'use client';
import { useActionState, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import StrikethroughSIcon from '@mui/icons-material/StrikethroughS';
import ArticleBody from '@/views/Magazine/Components/ArticleBody';
import FormattingGuide from './FormattingGuide';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Link from 'next/link';
import { saveArticle, uploadInlineImage, type FormState } from '@/actions/admin';

export interface EditableArticle {
  id: number;
  title: string;
  author: string;
  body: string;
  published: boolean;
  imageUrl: string;
}

const MAX_EDGE = 1800;

/**
 * Shrinks a photo in the browser before upload: phone photos are often 5–10 MB,
 * which is slow on mobile data and too big for the server. Returns WebP where the
 * browser can make it, otherwise JPEG.
 */
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff'; // transparent PNGs get a white background, not black
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await encode('image/webp');
  // Some browsers (older Safari) silently return PNG when asked for WebP.
  if (webp && webp.type === 'image/webp') return webp;
  const jpeg = await encode('image/jpeg');
  if (!jpeg) throw new Error('Could not read this image');
  return jpeg;
}

export default function ArticleForm({ article, defaultAuthor }: { article?: EditableArticle; defaultAuthor: string }) {
  // Controlled fields: React resets uncontrolled forms after every submit, which
  // would wipe someone's writing if the server sends back an error.
  const [title, setTitle] = useState(article?.title ?? '');
  const [author, setAuthor] = useState(article?.author ?? defaultAuthor);
  const [body, setBody] = useState(article?.body ?? '');
  const [published, setPublished] = useState(article?.published ?? true);
  const [image, setImage] = useState<Blob | null>(null);
  const [preview, setPreview] = useState(article?.imageUrl ?? '');
  const [removed, setRemoved] = useState(false);
  const [imageError, setImageError] = useState('');
  const [processing, setProcessing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const bodyInput = useRef<HTMLTextAreaElement>(null);
  const [showPreview, setShowPreview] = useState(false);
  // Where to put the cursor after a toolbar change. Applied once React has
  // updated the textarea, which otherwise moves the cursor to the end.
  const pendingSelection = useRef<[number, number] | null>(null);
  useLayoutEffect(() => {
    const el = bodyInput.current;
    const range = pendingSelection.current;
    if (!el || !range) return;
    pendingSelection.current = null;
    el.focus();
    el.setSelectionRange(range[0], range[1]);
  }, [body]);
  const inlineInput = useRef<HTMLInputElement>(null);
  const inlineCursor = useRef(0);
  const [inlineUploading, setInlineUploading] = useState(false);
  const [inlineError, setInlineError] = useState('');

  function chooseInlinePicture() {
    // Remember where the cursor was; the file dialog takes focus away.
    inlineCursor.current = bodyInput.current?.selectionStart ?? body.length;
    inlineInput.current?.click();
  }

  /** Uploads a picture and places it on its own line where the cursor was. */
  async function insertInlinePicture(file: File | undefined) {
    if (!file) return;
    setInlineError('');
    setInlineUploading(true);
    try {
      const shrunk = await shrinkImage(file);
      const form = new FormData();
      form.set('image', shrunk, shrunk.type === 'image/webp' ? 'image.webp' : 'image.jpg');
      const result = await uploadInlineImage(form);
      if (!result.id) throw new Error(result.error);
      const tag = `[image:${result.id}]`;
      // Built from the latest text, in case they kept typing during the upload.
      setBody((current) => {
        const at = Math.min(inlineCursor.current, current.length);
        const before = current.slice(0, at);
        const after = current.slice(at);
        const lead = before && !before.endsWith('\n') ? '\n' : '';
        const trail = after.startsWith('\n') ? '' : '\n';
        const caretAt = before.length + lead.length + tag.length - 1; // just before "]", ready for a caption
        pendingSelection.current = [caretAt, caretAt];
        return before + lead + tag + trail + after;
      });
    } catch (error) {
      setInlineError(error instanceof Error && error.message ? error.message : 'That picture couldn’t be added. Try a JPG or PNG.');
    } finally {
      setInlineUploading(false);
      if (inlineInput.current) inlineInput.current.value = '';
    }
  }

  /** Wraps the selected text in a WhatsApp-style marker, e.g. *bold*, and keeps it selected. */
  function wrapSelection(marker: string) {
    const el = bodyInput.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    // Leave surrounding spaces outside the markers, or they won't be recognised.
    const selected = body.slice(start, end);
    const lead = selected.length - selected.trimStart().length;
    const trail = selected.length - selected.trimEnd().length;
    const from = start + lead;
    const to = Math.max(from, end - trail);
    pendingSelection.current = [from + marker.length, to + marker.length];
    setBody(body.slice(0, from) + marker + body.slice(from, to) + marker + body.slice(to));
  }

  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, form) => {
    if (image) form.set('image', image, image.type === 'image/webp' ? 'image.webp' : 'image.jpg');
    if (removed && !image) form.set('removeImage', '1');
    return saveArticle(prev, form);
  }, {});

  // Free the memory held by local preview URLs.
  useEffect(() => () => {
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
  }, [preview]);

  async function pickImage(file: File | undefined) {
    if (!file) return;
    setImageError('');
    setProcessing(true);
    try {
      const shrunk = await shrinkImage(file);
      setImage(shrunk);
      setPreview(URL.createObjectURL(shrunk));
      setRemoved(false);
    } catch {
      setImageError('That file couldn’t be read as an image. Try a JPG or PNG.');
    } finally {
      setProcessing(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  function removeImage() {
    setImage(null);
    setPreview('');
    setRemoved(true);
  }

  return (
    <Box component="form" action={action} sx={{ maxWidth: 820 }}>
      <Button component={Link} href="/admin" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        All articles
      </Button>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        {article ? 'Edit article' : 'New article'}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Add pictures, some writing, or both. A picture on its own is fine for posters and artwork.
      </Typography>

      {state.error && <Alert severity="error" sx={{ mb: 3 }}>{state.error}</Alert>}
      {article && <input type="hidden" name="id" value={article.id} />}

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, display: 'grid', gap: 3 }}>
        <TextField name="title" label="Title" value={title} onChange={(e) => setTitle(e.target.value)} inputProps={{ maxLength: 200 }} fullWidth />
        <TextField
          name="author"
          label="Written by"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          helperText="Change this if you’re posting for someone else."
          inputProps={{ maxLength: 120 }}
          fullWidth
        />

        <Box>
          <Typography variant="subtitle2">Main picture</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            Shown at the top of the article and on the magazine page. For more pictures, use “Insert picture” in the article below.
          </Typography>
          {preview ? (
            <Box>
              <Box
                component="img"
                src={preview}
                alt="Selected picture"
                sx={{ display: 'block', maxWidth: '100%', maxHeight: 420, borderRadius: 2, mb: 1.5, border: 1, borderColor: 'divider' }}
              />
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button variant="outlined" size="small" onClick={() => fileInput.current?.click()} disabled={processing}>
                  Change picture
                </Button>
                <Button size="small" color="error" onClick={removeImage}>
                  Remove
                </Button>
              </Box>
            </Box>
          ) : (
            <Button
              variant="outlined"
              onClick={() => fileInput.current?.click()}
              disabled={processing}
              startIcon={<AddPhotoAlternateIcon />}
              sx={{ py: 3, width: '100%', borderStyle: 'dashed' }}
            >
              {processing ? 'Preparing picture…' : 'Choose a picture'}
            </Button>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => pickImage(event.target.files?.[0])}
          />
          {imageError && <Alert severity="warning" sx={{ mt: 1.5 }}>{imageError}</Alert>}
        </Box>

        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle2" sx={{ mr: 'auto' }}>
              Article
            </Typography>
            {!showPreview && (
              <>
                <Tooltip title="Bold: select text, then press (or type *like this*)">
                  <IconButton size="small" onClick={() => wrapSelection('*')} aria-label="Bold">
                    <FormatBoldIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Italic: select text, then press (or type _like this_)">
                  <IconButton size="small" onClick={() => wrapSelection('_')} aria-label="Italic">
                    <FormatItalicIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Strikethrough: select text, then press (or type ~like this~)">
                  <IconButton size="small" onClick={() => wrapSelection('~')} aria-label="Strikethrough">
                    <StrikethroughSIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            )}
            {!showPreview && (
              <Button
                size="small"
                onClick={chooseInlinePicture}
                disabled={inlineUploading}
                startIcon={<AddPhotoAlternateIcon fontSize="small" />}
                sx={{ ml: 1 }}
              >
                {inlineUploading ? 'Adding…' : 'Insert picture'}
              </Button>
            )}
            <input
              ref={inlineInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => insertInlinePicture(event.target.files?.[0])}
            />
            <Button size="small" onClick={() => setShowPreview((v) => !v)} sx={{ ml: 1 }}>
              {showPreview ? 'Back to editing' : 'Preview'}
            </Button>
          </Box>
          {/* The textarea stays mounted (just hidden) during preview so the text is still submitted. */}
          <TextField
            name="body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            inputRef={bodyInput}
            multiline
            minRows={12}
            fullWidth
            placeholder="Write here…"
            sx={{ display: showPreview ? 'none' : undefined }}
            helperText="Works like WhatsApp: *bold*, _italic_, ~strike~. See the formatting guide below."
          />
          {inlineError && <Alert severity="warning" sx={{ mt: 1 }}>{inlineError}</Alert>}
          {showPreview && (
            <Box sx={{ minHeight: 240, p: 2.5, border: 1, borderColor: 'divider', borderRadius: 2 }}>
              {body.trim() ? (
                <ArticleBody text={body} />
              ) : (
                <Typography color="text.secondary">Nothing written yet.</Typography>
              )}
            </Box>
          )}
          {/* Open by default on new articles; tucked away when editing. */}
          <FormattingGuide defaultExpanded={!article} />
        </Box>

        <FormControlLabel
          control={<Switch name="published" checked={published} onChange={(e) => setPublished(e.target.checked)} />}
          label="Show on the website (turn off to save as a draft)"
        />
      </Paper>

      <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
        <Button type="submit" variant="contained" size="large" disabled={pending || processing}>
          {pending ? 'Saving…' : article ? 'Save changes' : 'Save article'}
        </Button>
        <Button component={Link} href="/admin" size="large">
          Cancel
        </Button>
      </Box>
    </Box>
  );
}
