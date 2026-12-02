'use client';
import { useActionState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { changeOwnPassword, type FormState } from '@/actions/admin';

export default function AccountForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeOwnPassword, {});

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        My account
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        {name} · {email}
      </Typography>
      <Paper component="form" action={action} variant="outlined" sx={{ p: 3, borderRadius: 3, maxWidth: 440, display: 'grid', gap: 2 }}>
        <Typography sx={{ fontWeight: 600 }}>Change password</Typography>
        {state.error && <Alert severity="error">{state.error}</Alert>}
        {state.message && <Alert severity="success">{state.message}</Alert>}
        <TextField name="current" type="password" label="Current password" autoComplete="current-password" required />
        <TextField name="next" type="password" label="New password" autoComplete="new-password" helperText="At least 8 characters." required />
        <Button type="submit" variant="contained" disabled={pending}>
          {pending ? 'Saving…' : 'Change password'}
        </Button>
      </Paper>
    </>
  );
}
