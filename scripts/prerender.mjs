import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const ssrDir = path.join(rootDir, 'dist-ssr');
const sitemapPath = path.join(rootDir, 'public', 'sitemap.xml');

function getRoutesFromSitemap() {
  const xml = fs.readFileSync(sitemapPath, 'utf-8');
  const matches = [...xml.matchAll(/<loc>https?:\/\/[^<]+<\/loc>/g)];
  const routes = new Set();
  for (const m of matches) {
    const urlStr = m[0].replace(/<\/?loc>/g, '').trim();
    const u = new URL(urlStr);
    routes.add(u.pathname.replace(/\/$/, '') || '/');
  }
  return [...routes];
}

function injectRouteHead(template, helmet) {
  let out = template;
  if (helmet.title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, helmet.title);
  }
  if (helmet.meta) {
    out = out
      .replace(/<meta\s+name="(?:title|description|robots|keywords)"[^>]*>\s*/gi, '')
      .replace(/<meta\s+property="(?:og|twitter|article):[^"]*"[^>]*>\s*/gi, '');
    out = out.replace('</head>', `    ${helmet.meta}\n  </head>`);
  }
  if (helmet.link) {
    out = out.replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '');
    out = out.replace('</head>', `    ${helmet.link}\n  </head>`);
  }
  if (helmet.script) {
    out = out.replace('</head>', `    ${helmet.script}\n  </head>`);
  }
  return out;
}

async function run() {
  const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
  const ssrEntry = pathToFileURL(path.join(ssrDir, 'entry-server.js')).href;
  const { render } = await import(ssrEntry);

  const routes = getRoutesFromSitemap();
  console.log(`Prerendering ${routes.length} routes...`);

  let ok = 0;
  let failed = 0;

  for (const route of routes) {
    try {
      const { html, helmet } = await render(route);
      let pageHtml = injectRouteHead(template, helmet);
      pageHtml = pageHtml.replace(
        /<div id="root">[\s\S]*?<\/div>\s*<script type="module"/i,
        `<div id="root">${html}</div>\n    <script type="module"`
      );

      const outPath =
        route === '/'
          ? path.join(distDir, 'index.html')
          : path.join(distDir, route.slice(1), 'index.html');

      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, pageHtml, 'utf-8');
      ok++;
    } catch (err) {
      failed++;
      console.warn(`Prerender skipped for ${route}: ${err?.message || err}`);
    }
  }

  fs.rmSync(ssrDir, { recursive: true, force: true });
  console.log(`Prerender complete: ${ok} succeeded, ${failed} skipped.`);
}

run().catch((err) => {
  console.error('Prerender fatal error:', err);
  process.exit(1);
});
