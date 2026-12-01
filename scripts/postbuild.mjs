// Runs after `ng build`. GitHub Pages has no SPA fallback, so every client-side
// route needs its own HTML file to answer 200 instead of 404. Also writes the
// sitemap and robots.txt from the same route list.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://astridpolart.com';
const dist = process.argv[2] ?? 'dist';

const routing = readFileSync('src/app/app-routing.module.ts', 'utf8');
const routes = [...routing.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1]).filter((p) => p !== '**');
if (!routes.length) throw new Error('No routes found in app-routing.module.ts');

const index = join(dist, 'index.html');
copyFileSync(index, join(dist, '404.html'));
// `about.html` is served by GitHub Pages at `/about`, without a redirect.
for (const route of routes) copyFileSync(index, join(dist, `${route}.html`));

// `/` shows the landing page, so `/landing` is left out to avoid a duplicate.
const urls = ['', ...routes.filter((r) => r !== 'landing')].map((r) => `${SITE}/${r}`);
writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${u}</loc></url>\n`).join('') +
    `</urlset>\n`
);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`postbuild: ${routes.length} route pages, sitemap with ${urls.length} URLs, robots.txt`);
