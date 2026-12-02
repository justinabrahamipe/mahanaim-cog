'use client';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/actions/admin';
import { creamText, gold, onWineMuted, wineGlowBg } from '@/theme/tokens';

interface ShellUser {
  name: string;
  role: 'admin' | 'editor';
}

export default function AdminShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const links = [
    { href: '/admin', label: 'Articles' },
    ...(user.role === 'admin' ? [{ href: '/admin/team', label: 'Team' }] : []),
    { href: '/admin/account', label: 'My account' },
  ];
  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' || pathname.startsWith('/admin/articles') : pathname.startsWith(href);

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: 'background.default' }}>
      <Box component="header" sx={{ background: wineGlowBg, color: creamText }}>
        <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1.5, flexWrap: 'wrap' }}>
          <Box component={Link} href="/admin" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: 'inherit', textDecoration: 'none', mr: 'auto' }}>
            <Box component="img" src="/mahanaim-emblem.png" alt="" sx={{ height: 34, width: 'auto' }} />
            <Box>
              <Typography sx={{ fontWeight: 600, lineHeight: 1.1 }}>Youth Magazine</Typography>
              <Typography variant="caption" sx={{ color: onWineMuted }}>
                Signed in as {user.name}
              </Typography>
            </Box>
          </Box>
          <Box component="nav" sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {links.map((link) => (
              <Button
                key={link.href}
                component={Link}
                href={link.href}
                size="small"
                sx={{
                  color: isActive(link.href) ? gold : creamText,
                  fontWeight: isActive(link.href) ? 700 : 500,
                }}
              >
                {link.label}
              </Button>
            ))}
            <form action={logout}>
              <Button type="submit" size="small" sx={{ color: onWineMuted }}>
                Log out
              </Button>
            </form>
          </Box>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        {children}
      </Container>
    </Box>
  );
}
