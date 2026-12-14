import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'WebCode Video Editor',
    short_name: 'WebCode Vídeo',
    description: 'Editor de vídeo com IA da WebCodeFF',
    lang: 'pt-BR',
    start_url: '/',
    display: 'standalone',
    background_color: '#0e0f12',
    theme_color: '#0e0f12',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
