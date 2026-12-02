'use client';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import Link from 'next/link';
import { deleteArticle, setPublished } from '@/actions/admin';
import { accent, ink } from '@/theme/tokens';

export interface ListedArticle {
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

export default function ArticleList({ articles, magazineLive }: { articles: ListedArticle[]; magazineLive: boolean }) {
  return (
    <Box component="section" sx={{ mb: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1" sx={{ mr: 'auto' }}>
          Articles
        </Typography>
        <Button component={Link} href="/admin/articles/new" variant="contained" startIcon={<AddIcon />}>
          New article
        </Button>
      </Box>

      {!magazineLive && (
        <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 2, backgroundColor: 'action.hover' }}>
          <Typography variant="body2">
            The magazine isn’t on the public site yet. You can add articles now; they’ll appear once it’s switched on.
          </Typography>
        </Paper>
      )}

      {articles.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
          <MenuBookIcon sx={{ fontSize: 48, color: 'text.secondary', opacity: 0.5, mb: 1 }} />
          <Typography color="text.secondary">No articles yet. Add the first one.</Typography>
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gap: 1.5 }}>
          {articles.map((article) => (
            <Paper
              key={article.id}
              variant="outlined"
              sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 2, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
            >
              {article.imageId ? (
                <Box
                  component="img"
                  src={`/api/magazine/image/${article.imageId}`}
                  alt=""
                  sx={{ width: 88, height: 66, objectFit: 'cover', borderRadius: 1.5, flexShrink: 0 }}
                />
              ) : (
                <Box sx={{ width: 88, height: 66, borderRadius: 1.5, flexShrink: 0, backgroundColor: ink, display: 'grid', placeItems: 'center' }}>
                  <MenuBookIcon sx={{ color: accent }} />
                </Box>
              )}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
                  <Typography sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {article.title || (article.body ? article.body.slice(0, 60) : 'Image post')}
                  </Typography>
                  <Chip
                    size="small"
                    label={article.published ? 'Published' : 'Draft'}
                    color={article.published ? 'success' : 'default'}
                    variant={article.published ? 'filled' : 'outlined'}
                  />
                </Box>
                <Typography variant="caption" color="text.secondary">
                  {[
                    article.author && `By ${article.author}`,
                    new Date(article.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
                    article.createdByName && `added by ${article.createdByName}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0, alignItems: 'center' }}>
                {article.published && magazineLive && (
                  <Button size="small" href={`/youth/magazine/${article.slug}`} target="_blank" startIcon={<OpenInNewIcon />}>
                    View
                  </Button>
                )}
                <form action={setPublished}>
                  <input type="hidden" name="id" value={article.id} />
                  <input type="hidden" name="published" value={String(!article.published)} />
                  <Button size="small" type="submit">
                    {article.published ? 'Unpublish' : 'Publish'}
                  </Button>
                </form>
                <Button size="small" component={Link} href={`/admin/articles/${article.id}`} startIcon={<EditIcon />}>
                  Edit
                </Button>
                <form
                  action={deleteArticle}
                  onSubmit={(event) => {
                    if (!window.confirm('Delete this article? This can’t be undone.')) event.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={article.id} />
                  <Button size="small" type="submit" color="error" aria-label="Delete">
                    <DeleteOutlineIcon fontSize="small" />
                  </Button>
                </form>
              </Box>
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  );
}
