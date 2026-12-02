'use client';
import { useActionState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import YouTubeIcon from '@mui/icons-material/YouTube';
import { refreshYouTube, type FormState } from '@/actions/admin';

interface ChannelStatus {
  label: string;
  count: number;
  syncedAt: string | null;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export default function YouTubeCard({ channels }: { channels: ChannelStatus[] }) {
  const [state, action, pending] = useActionState<FormState>(refreshYouTube, {});

  return (
    <Paper variant="outlined" component="section" sx={{ p: 3, borderRadius: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
        <YouTubeIcon sx={{ color: '#FF0000', fontSize: 36 }} />
        <Box sx={{ mr: 'auto' }}>
          <Typography sx={{ fontWeight: 600, mb: 0.5 }}>YouTube videos</Typography>
          {channels.map((channel) => (
            <Typography key={channel.label} variant="body2" color="text.secondary">
              {channel.label}:{' '}
              {channel.syncedAt
                ? `${channel.count} saved, last checked ${when(channel.syncedAt)}`
                : 'not copied yet (happens on the first visit)'}
            </Typography>
          ))}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            The site checks YouTube by itself whenever someone opens those pages.
          </Typography>
        </Box>
        <form action={action}>
          <Button type="submit" variant="outlined" disabled={pending}>
            {pending ? 'Checking…' : 'Check now'}
          </Button>
        </form>
      </Box>
      {state.message && <Alert severity="success" sx={{ mt: 2 }}>{state.message}</Alert>}
      {state.error && <Alert severity="warning" sx={{ mt: 2 }}>{state.error}</Alert>}
    </Paper>
  );
}
