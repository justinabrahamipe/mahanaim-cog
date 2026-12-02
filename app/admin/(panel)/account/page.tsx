import { requireUser } from '@/lib/auth';
import AccountForm from '@/views/Admin/AccountForm';

export default async function AccountPage() {
  const user = await requireUser();
  return <AccountForm name={user.name} email={user.email} />;
}
