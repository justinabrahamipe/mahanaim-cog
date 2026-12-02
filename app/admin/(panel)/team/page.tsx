import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import TeamManager, { type TeamMember } from '@/views/Admin/TeamManager';

export default async function TeamPage() {
  const me = await requireAdmin();
  const rows = await db()`SELECT id, name, email, role FROM admin_users ORDER BY role, name`;
  return <TeamManager members={rows as TeamMember[]} myId={me.id} />;
}
