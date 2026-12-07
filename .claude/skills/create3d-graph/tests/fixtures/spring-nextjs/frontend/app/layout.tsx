import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Shop',
  description: 'Orders and customers',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Home</Link> | <Link href="/orders">Orders</Link> |{' '}
          <Link href="/customers">Customers</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
