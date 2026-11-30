import { defineConfig } from 'vite';

// WhatsApp, Instagram and others only show a link preview when the image has
// a full address. Vercel provides the site's domain at build time.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  build: { chunkSizeWarningLimit: 700 }, // three.js, loaded on demand
  plugins: [
    {
      name: 'absolute-share-image',
      transformIndexHtml: (html) => (host ? html.replace('content="/img/og.jpg"', `content="https://${host}/img/og.jpg"`) : html),
    },
  ],
});
