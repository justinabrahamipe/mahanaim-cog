import { requireUser } from '@/lib/auth';
import AdminShell from '@/views/Admin/AdminShell';

// Everything under /admin except the login page requires a signed-in account.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <AdminShell user={user}>{children}</AdminShell>;
}
