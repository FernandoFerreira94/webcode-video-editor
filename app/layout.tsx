import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'WebCode Video Editor',
  description: 'Editor de vídeo com IA da WebCodeFF',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
