import type { Metadata } from 'next';

// The admin area isn't linked from the site and stays out of search results.
export const metadata: Metadata = {
  title: 'Magazine admin | Mahanaim',
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
