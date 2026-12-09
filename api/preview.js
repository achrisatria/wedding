// Vercel Serverless Function: WhatsApp / Open Graph preview.
// Share links through /api/preview?to=Nama%20Tamu so crawlers receive
// server-rendered metadata from Supabase (they do not execute page JS).
const SUPABASE_URL = 'https://ajuedbojptgutfefszwt.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_PUXuM73tX_AQ7dWg3ay6sw_2V3RqZWu';
const INVITATION_ID = 'fachri-syahrifah-2026';

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

module.exports = async (req, res) => {
  try {
    const endpoint = new URL(`${SUPABASE_URL}/rest/v1/invitation_settings`);
    endpoint.searchParams.set('select', 'data,updated_at');
    endpoint.searchParams.set('invitation_id', `eq.${INVITATION_ID}`);
    endpoint.searchParams.set('limit', '1');

    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
    if (!response.ok) throw new Error(`Supabase returned ${response.status}`);
    const rows = await response.json();
    const record = Array.isArray(rows) ? rows[0] : null;
    const data = record?.data && typeof record.data === 'object' ? record.data : {};

    const groom = data.groomFullName || data.groomName || 'Pengantin Pria';
    const bride = data.brideFullName || data.brideName || 'Pengantin Wanita';
    const title = `${groom} & ${bride} — Wedding Announcement`;
    const description = data.pageDescription ||
      `Dengan penuh rasa syukur, kami mengundang Anda untuk turut mendoakan pernikahan ${groom} dan ${bride}.`;

    let image = typeof data.ogImage === 'string' ? data.ogImage.trim() : '';
    try {
      const parsed = new URL(image);
      if (!['http:', 'https:'].includes(parsed.protocol)) image = '';
    } catch (_) {
      image = '';
    }
    if (!image) image = `${new URL(req.url, `https://${req.headers.host}`).origin}/assets/og-preview-fachri-ella.jpg`;
    // Change the image URL whenever the admin saves new invitation data.
    // This helps WhatsApp avoid reusing a previously cached preview image.
    try {
      const imageUrl = new URL(image);
      if (record?.updated_at) imageUrl.searchParams.set('v', String(record.updated_at));
      image = imageUrl.toString();
    } catch (_) {
      // Keep the safe fallback URL if the configured image URL is malformed.
    }

    const origin = new URL(req.url, `https://${req.headers.host}`).origin;
    const requestUrl = new URL(req.url, `https://${req.headers.host}`);
    const guest = requestUrl.searchParams.get('to') || '';
    const destination = `${origin}/${guest ? `?to=${encodeURIComponent(guest)}` : ''}`;
    // Canonical URL remains the ordinary invitation link, not /api/preview.
    const canonicalUrl = `${origin}/${guest ? `?to=${encodeURIComponent(guest)}` : ''}`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    res.setHeader('CDN-Cache-Control', 'no-store');
    res.setHeader('Vary', 'User-Agent');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Invitation-Preview', 'dynamic-supabase');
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
${Number(data.ogImageWidth)>0?`<meta property="og:image:width" content="${Math.round(Number(data.ogImageWidth))}">`:''}
${Number(data.ogImageHeight)>0?`<meta property="og:image:height" content="${Math.round(Number(data.ogImageHeight))}">`:''}
<meta property="og:image:alt" content="Foto undangan ${esc(groom)} dan ${esc(bride)}">
<meta property="og:url" content="${esc(canonicalUrl)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(destination)}">
</head><body><p>Membuka undangan… <a href="${esc(destination)}">Klik di sini jika tidak berpindah otomatis.</a></p>
<script>window.location.replace(${JSON.stringify(destination)});</script>
</body></html>`);
  } catch (error) {
    console.error('Gagal membuat preview undangan:', error);
    res.status(503).setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Preview undangan belum tersedia. Silakan coba lagi.');
  }
};
