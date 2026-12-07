import './globals.css';

export const metadata = {
  title: 'Instagram Clone — Full-Stack Next.js + Neon',
  description: 'Full-stack Instagram clone deployed on Vercel with Neon PostgreSQL',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
