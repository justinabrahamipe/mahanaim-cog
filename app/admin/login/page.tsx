import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import LoginForm from '@/views/Admin/LoginForm';

export default async function LoginPage() {
  if (await currentUser()) redirect('/admin');
  return <LoginForm />;
}
