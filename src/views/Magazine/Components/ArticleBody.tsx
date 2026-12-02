'use client';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { parseBlocks, renderInline } from '@/lib/formatText';
import { accent } from '@/theme/tokens';

/** An article body with WhatsApp-style formatting (see src/lib/formatText.tsx). */
export default function ArticleBody({ text }: { text: string }) {
  return (
    <Box
      sx={{
        // The site's base CSS (Tailwind) strips link underlines and list bullets; put them back.
        '& a': { color: 'inherit', textDecoration: 'underline', textDecorationThickness: '1px', textUnderlineOffset: '3px', wordBreak: 'break-word' },
        '& a:hover': { textDecorationThickness: '2px' },
        '& ul': { listStyle: 'disc' },
        '& strong': { fontWeight: 700 },
      }}
    >
      {parseBlocks(text).map((block, i) => {
        if (block.kind === 'image') {
          return (
            <Box component="figure" key={i} sx={{ m: 0, my: 3 }}>
              <Box
                component="img"
                src={`/api/magazine/image/${block.id}`}
                alt={block.caption}
                loading="lazy"
                sx={{ display: 'block', width: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 2 }}
              />
              {block.caption && (
                <Typography component="figcaption" variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
                  {renderInline(block.caption, `${i}-c`)}
                </Typography>
              )}
            </Box>
          );
        }
        if (block.kind === 'list') {
          return (
            <Box component="ul" key={i} sx={{ pl: 3, mt: 0, mb: 2 }}>
              {block.items.map((item, j) => (
                <Typography component="li" key={j} variant="body1" sx={{ lineHeight: 1.8, mb: 0.5 }}>
                  {renderInline(item, `${i}-${j}`)}
                </Typography>
              ))}
            </Box>
          );
        }
        if (block.kind === 'quote') {
          return (
            <Box
              component="blockquote"
              key={i}
              sx={{ m: 0, mb: 2, pl: 2.5, py: 0.5, borderLeft: 3, borderColor: accent, fontStyle: 'italic', color: 'text.secondary' }}
            >
              {block.lines.map((line, j) => (
                <Typography key={j} variant="body1" sx={{ lineHeight: 1.8 }}>
                  {renderInline(line, `${i}-${j}`)}
                </Typography>
              ))}
            </Box>
          );
        }
        return (
          <Typography key={i} variant="body1" sx={{ mb: 2, lineHeight: 1.8 }}>
            {renderInline(block.text, String(i))}
          </Typography>
        );
      })}
    </Box>
  );
}
