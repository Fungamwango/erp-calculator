import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Bumara ERP - PAYE Tax Calculator',
  description: 'Calculate your income tax, NAPSA, and NHIMA contributions with our easy-to-use calculator. Updated for 2025 tax rates.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}