export default function manifest() {
  return {
    name: 'Treya',
    short_name: 'Treya',
    description: 'Hair care made for you: a free hair test and a plan for your hair.',
    start_url: '/',
    display: 'browser',
    background_color: '#FFFAEE',
    theme_color: '#FFFAEE',
    icons: [
      { src: '/icon.png', sizes: '64x64', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
