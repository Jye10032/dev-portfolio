// @ts-check
import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import siteConfig from './src/data/site-config';

// https://astro.build/config
export default defineConfig({
  site: siteConfig.website,
  trailingSlash: 'always',
  output: 'static',
  vite: {
    plugins: [tailwindcss()]
  },
  integrations: [
    mdx(), sitemap(),
    {
      name: 'worker-api-dev',
      hooks: {
        'astro:config:setup': ({ command, injectRoute }) => {
          if (command === 'dev') {
            injectRoute({ pattern: '/api/visitors', entrypoint: './worker/dev-api.ts' });
            injectRoute({ pattern: '/api/annotations', entrypoint: './worker/dev-annotations.ts' });
          }
        }
      }
    }
  ]
});
