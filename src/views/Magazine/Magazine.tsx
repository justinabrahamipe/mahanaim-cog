'use client';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import Link from 'next/link';
import Page from '@/components/Page/Page';
import PageBanner from '@/components/Page/Components/PageBanner';
import PageTitle from '@/components/Page/Components/PageTitle';
import { panelSx } from '@/theme/motif';
import { ink, accent } from '@/theme/tokens';
import type { MagazineArticle } from '@/types';

const clamp = (lines: number) => ({
  display: '-webkit-box',
  WebkitLineClamp: lines,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

export default function Magazine({ articles }: { articles: MagazineArticle[] }) {
  return (
    <Page>
      <PageBanner>
        <PageTitle title="Magazine" subtitle="Stories, reflections, and updates from Mahanaim Youth" />
      </PageBanner>

      <Box sx={{ py: { xs: 6, md: 8 }, backgroundColor: 'background.default' }}>
        <Container maxWidth="lg">
          {articles.length > 0 ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
              {articles.map((article) => (
                <Card key={article.id} sx={{ ...panelSx, display: 'flex', flexDirection: 'column', backgroundColor: 'background.paper' }}>
                  <CardActionArea
                    component={Link}
                    href={`/youth/magazine/${article.slug}`}
                    sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', height: '100%' }}
                  >
                    {article.coverImage ? (
                      <CardMedia
                        component="img"
                        image={article.coverImage}
                        alt={article.title}
                        loading="lazy"
                        sx={{ aspectRatio: '4 / 3', objectFit: 'cover' }}
                      />
                    ) : (
                      <Box sx={{ aspectRatio: '4 / 3', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: ink }}>
                        <MenuBookIcon sx={{ fontSize: 44, color: accent }} />
                      </Box>
                    )}
                    <CardContent sx={{ flex: 1 }}>
                      {article.title && (
                        <Typography variant="h6" sx={{ fontSize: '1.1rem', mb: 1, ...clamp(2) }}>
                          {article.title}
                        </Typography>
                      )}
                      {article.excerpt && (
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, ...clamp(3) }}>
                          {article.excerpt}
                        </Typography>
                      )}
                      <Typography variant="caption" color="text.secondary">
                        {[article.author, article.date].filter(Boolean).join(', ')}
                      </Typography>
                    </CardContent>
                  </CardActionArea>
                </Card>
              ))}
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <MenuBookIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
              <Typography variant="h6" color="text.secondary">
                Articles coming soon
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Check back soon for the first issue of the Mahanaim Youth Magazine.
              </Typography>
            </Box>
          )}
        </Container>
      </Box>
    </Page>
  );
}
