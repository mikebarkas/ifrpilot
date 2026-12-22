// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://ifrpilot.net',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
  // Dev and preview servers inside DDEV, reached at https://ifrpilot.ddev.site:4321
  server: {
    host: true,
    port: 4321,
    allowedHosts: ['.ddev.site'],
  },
});
