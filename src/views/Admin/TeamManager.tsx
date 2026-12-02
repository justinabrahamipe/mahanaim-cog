'use client';
import { useActionState, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { addTeamMember, removeTeamMember, resetTeamPassword, type FormState } from '@/actions/admin';

export interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'editor';
}

function ResetPassword({ id }: { id: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(resetTeamPassword, {});
  if (!open) {
    return (
      <Button size="small" onClick={() => setOpen(true)}>
        Set password
      </Button>
    );
  }
  return (
    <Box component="form" action={action} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
      <input type="hidden" name="id" value={id} />
      <TextField name="password" size="small" label="New password" autoComplete="new-password" required />
      <Button type="submit" size="small" variant="outlined" disabled={pending}>
        Save
      </Button>
      {state.error && <Typography variant="caption" color="error">{state.error}</Typography>}
      {state.message && <Typography variant="caption" color="success.main">{state.message}</Typography>}
    </Box>
  );
}

export default function TeamManager({ members, myId }: { members: TeamMember[]; myId: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addTeamMember, {});

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        Team
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Everyone here can sign in at <strong>/admin/login</strong> and add or edit magazine articles. Admins can also manage this list.
      </Typography>

      <Box sx={{ display: 'grid', gap: 1.5, mb: 5 }}>
        {members.map((member) => (
          <Paper key={member.id} variant="outlined" sx={{ p: 2, borderRadius: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ mr: 'auto' }}>
              <Typography sx={{ fontWeight: 600 }}>
                {member.name} {member.id === myId && <Typography component="span" color="text.secondary">(you)</Typography>}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {member.email}
              </Typography>
            </Box>
            <Chip size="small" label={member.role === 'admin' ? 'Admin' : 'Editor'} variant="outlined" />
            {member.id !== myId && (
              <>
                <ResetPassword id={member.id} />
                <form
                  action={removeTeamMember}
                  onSubmit={(event) => {
                    if (!window.confirm(`Remove ${member.name}? They won’t be able to sign in any more.`)) event.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={member.id} />
                  <Button type="submit" size="small" color="error">
                    Remove
                  </Button>
                </form>
              </>
            )}
          </Paper>
        ))}
      </Box>

      <Paper component="form" action={action} variant="outlined" sx={{ p: 3, borderRadius: 3, maxWidth: 560, display: 'grid', gap: 2 }}>
        <Typography sx={{ fontWeight: 600 }}>Add someone</Typography>
        {state.error && <Alert severity="error">{state.error}</Alert>}
        {state.message && <Alert severity="success">{state.message}</Alert>}
        <TextField name="name" label="Name" required />
        <TextField name="email" type="email" label="Email" required />
        <TextField
          name="password"
          label="Starting password"
          helperText="Share it with them privately; they can change it under My account."
          autoComplete="new-password"
          required
        />
        <TextField name="role" select label="Role" defaultValue="editor">
          <MenuItem value="editor">Editor: writes and edits articles</MenuItem>
          <MenuItem value="admin">Admin: also manages the team</MenuItem>
        </TextField>
        <Button type="submit" variant="contained" disabled={pending}>
          {pending ? 'Adding…' : 'Add to team'}
        </Button>
      </Paper>
    </>
  );
}
