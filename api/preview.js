// Server-rendered Open Graph response for social crawlers.
// Vercel routes social bots here while regular visitors receive index.html.
const PREVIEW_FILE = '/assets/og-preview-fachri-ella.jpg?v=fachri-ella-preview-20261210-3';

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

module.exports = async (req, res) => {
  const origin = `https://${req.headers.host}`;
  const requestUrl = new URL(req.url, origin);
  const guest = requestUrl.searchParams.get('to') || '';
  const canonicalUrl = `${origin}/${guest ? `?to=${encodeURIComponent(guest)}` : ''}`;
  const destination = canonicalUrl;
  const image = `${origin}${PREVIEW_FILE}`;
  const title = 'Fachri Muhammad & Syahrifah — Wedding Announcement';
  const description = 'Informasi pernikahan Fachri Muhammad & Syahrifah.';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vary', 'User-Agent');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.statusCode = 200;
  res.end(`<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:secure_url" content="${esc(image)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="843">
<meta property="og:image:alt" content="Pengumuman pernikahan Fachri dan Ella">
<meta property="og:url" content="${esc(canonicalUrl)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(destination)}">
</head><body><p>Membuka undangan… <a href="${esc(destination)}">Klik di sini jika tidak berpindah otomatis.</a></p>
<script>window.location.replace(${JSON.stringify(destination)});</script>
</body></html>`);
};
