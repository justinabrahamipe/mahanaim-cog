'use client';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import Button from '@mui/material/Button';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Link from 'next/link';
import Page from '@/components/Page/Page';
import PageBanner from '@/components/Page/Components/PageBanner';
import PageTitle from '@/components/Page/Components/PageTitle';
import ArticleBody from './Components/ArticleBody';
import type { MagazineArticle as MagazineArticleType } from '@/types';

export default function MagazineArticle({ article }: { article: MagazineArticleType }) {
  return (
    <Page>
      <PageBanner>
        <PageTitle title={article.title || 'Mahanaim Youth'} subtitle="Mahanaim Youth Magazine" />
      </PageBanner>

      <Box sx={{ py: 6, backgroundColor: 'background.default' }}>
        <Container maxWidth="md">
          <Button component={Link} href="/youth/magazine" startIcon={<ArrowBackIcon />} sx={{ mb: 3 }}>
            Back to Magazine
          </Button>

          {article.mainImage && (
            // Shown uncropped: posts may be posters or artwork, not just photos.
            <Box
              component="img"
              src={article.mainImage}
              alt={article.title}
              sx={{ display: 'block', width: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 2, mb: 3 }}
            />
          )}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>
            {[article.author, article.date].filter(Boolean).join(' · ')}
          </Typography>
          <ArticleBody text={article.content} />
        </Container>
      </Box>
    </Page>
  );
}
