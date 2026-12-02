'use client';
import { useActionState, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { login, type FormState } from '@/actions/admin';
import { wineGlowBg } from '@/theme/tokens';

export default function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  // Controlled so a wrong password doesn't clear the email too.
  const [email, setEmail] = useState('');

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: wineGlowBg, p: 2 }}>
      <Paper component="form" action={action} sx={{ width: '100%', maxWidth: 400, p: { xs: 3, sm: 4 }, borderRadius: 3 }}>
        <Box component="img" src="/mahanaim-emblem.png" alt="Mahanaim" sx={{ height: 56, display: 'block', mx: 'auto', mb: 2 }} />
        <Typography variant="h5" component="h1" sx={{ textAlign: 'center', mb: 0.5 }}>
          Youth Magazine
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 3 }}>
          Sign in to add and edit articles.
        </Typography>
        {state.error && <Alert severity="error" sx={{ mb: 2 }}>{state.error}</Alert>}
        <TextField name="email" type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required fullWidth autoFocus sx={{ mb: 2 }} />
        <TextField name="password" type="password" label="Password" autoComplete="current-password" required fullWidth sx={{ mb: 3 }} />
        <Button type="submit" variant="contained" fullWidth size="large" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </Paper>
    </Box>
  );
}
