import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  // Builds containing development fixtures must never be crawled.
  const fixtureBuild = process.env.SITE_FIXTURES === '1';
  const body = fixtureBuild
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
