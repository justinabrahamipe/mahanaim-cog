'use client';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import ArticleBody from '@/views/Magazine/Components/ArticleBody';

// Each example is drawn by the same code that draws the website, so the
// "Looks like" column always matches what readers will see.
const RULES: { what: string; type: string; note?: string }[] = [
  { what: 'Bold', type: 'God is *good*', note: 'Or select the words and press B.' },
  { what: 'Italic', type: 'Read _John 3:16_', note: 'Or select the words and press I.' },
  { what: 'Strikethrough', type: 'Plans ~changed~', note: 'Or select the words and press S.' },
  { what: 'Bold and italic', type: '*_Amen_*' },
  { what: 'New paragraph', type: 'First paragraph.\nSecond paragraph.', note: 'Just press Enter.' },
  { what: 'Bullet points', type: '- Worship\n- Word\n- Fellowship', note: 'Start the line with a dash and a space.' },
  { what: 'Quote', type: '> Be still, and know that I am God.', note: 'Start the line with > and a space.' },
  { what: 'Link', type: 'Visit https://mahanaimcog.org', note: 'Paste the full address; it becomes clickable.' },
];

const cellSx = { p: 1.5, borderTop: 1, borderColor: 'divider', minWidth: 0 } as const;

export default function FormattingGuide({ defaultExpanded = false }: { defaultExpanded?: boolean }) {
  return (
    <Accordion
      defaultExpanded={defaultExpanded}
      disableGutters
      variant="outlined"
      sx={{ mt: 1.5, borderRadius: 2, '&::before': { display: 'none' }, overflow: 'hidden' }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <HelpOutlineIcon fontSize="small" color="action" />
          <Typography sx={{ fontWeight: 600 }}>Formatting guide</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            · works like WhatsApp
          </Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '180px 1fr 1fr' } }}>
          {['', 'You type', 'Looks like'].map((heading) => (
            <Typography
              key={heading || 'what'}
              variant="caption"
              color="text.secondary"
              sx={{ p: 1.5, pb: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', display: { xs: 'none', sm: 'block' } }}
            >
              {heading}
            </Typography>
          ))}
          {RULES.map((rule) => (
            <Box key={rule.what} sx={{ display: 'contents' }}>
              <Box sx={cellSx}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {rule.what}
                </Typography>
                {rule.note && (
                  <Typography variant="caption" color="text.secondary">
                    {rule.note}
                  </Typography>
                )}
              </Box>
              <Box sx={{ ...cellSx, borderTop: { xs: 0, sm: 1 }, borderColor: 'divider' }}>
                <Box
                  component="pre"
                  sx={{ m: 0, p: 1, borderRadius: 1, backgroundColor: 'action.hover', fontFamily: 'monospace', fontSize: '0.85rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                >
                  {rule.type}
                </Box>
              </Box>
              <Box sx={{ ...cellSx, borderTop: { xs: 0, sm: 1 }, borderColor: 'divider', '& p:last-child, & ul:last-child, & blockquote:last-child': { mb: 0 } }}>
                <ArticleBody text={rule.type} />
              </Box>
            </Box>
          ))}
        </Box>

        <Box sx={{ mt: 2, p: 1.5, borderRadius: 1.5, backgroundColor: 'action.hover', display: 'grid', gap: 1 }}>
          <Typography variant="body2">
            <strong>Pictures in the article:</strong> put the cursor where the picture should go and press{' '}
            <em>Insert picture</em>. A line like <code>[image:12]</code> appears; don’t change the number. To add a caption,
            type it inside the brackets: <code>[image:12 Youth camp 2026]</code>. Delete the line to remove the picture.
          </Typography>
          <Typography variant="body2">
            <strong>If formatting doesn’t show:</strong> make sure there’s no space just inside the symbols.{' '}
            <code>*good*</code> works, <code>* good *</code> doesn’t. Use <em>Preview</em> to check before saving.
          </Typography>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
}
