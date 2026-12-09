/* Data undangan wajib dibaca dari Supabase sebelum konten personal dirender. */
(() => {
  'use strict';

  const loadScript = (src) => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Script tidak dapat dimuat: ${src}`));
    document.body.appendChild(script);
  });

  // Satu client dipakai bersama oleh pemuat data dan buku tamu.
  window.getInvitationSupabaseClient = function () {
    const cfg = window.INVITATION || {};
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey ||
        !window.supabase?.createClient) return null;
    if (!window.__invitationSupabaseClient) {
      window.__invitationSupabaseClient = window.supabase.createClient(
        cfg.supabaseUrl,
        cfg.supabaseAnonKey,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false
          }
        }
      );
    }
    return window.__invitationSupabaseClient;
  };

  function showLoadError(message) {
    console.error('Undangan gagal dimuat dari Supabase:', message);
    const opening = document.getElementById('opening');
    const errorPanel = document.getElementById('openingLoadError');
    if (opening) {
      opening.classList.remove('is-loading', 'data-ready');
      opening.classList.add('load-failed');
      opening.setAttribute('aria-busy', 'false');
    }
    if (errorPanel) errorPanel.hidden = false;
    const retry = document.getElementById('retryInvitationLoad');
    if (retry && !retry.dataset.bound) {
      retry.dataset.bound = 'true';
      retry.addEventListener('click', () => window.location.reload());
    }
  }

  async function fetchInvitationData(localConfig) {
    const endpoint = new URL(
      `${String(localConfig.supabaseUrl).replace(/\/$/, '')}/rest/v1/invitation_settings`
    );
    endpoint.searchParams.set('select', 'data');
    endpoint.searchParams.set('invitation_id', `eq.${localConfig.invitationId}`);
    endpoint.searchParams.set('limit', '1');

    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        apikey: localConfig.supabaseAnonKey,
        Authorization: `Bearer ${localConfig.supabaseAnonKey}`,
        Accept: 'application/json'
      },
      cache: 'no-store',
      priority: 'high'
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Supabase HTTP ${response.status}${detail ? `: ${detail.slice(0, 180)}` : ''}`);
    }
    const rows = await response.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row?.data || typeof row.data !== 'object' || Array.isArray(row.data)) {
      throw new Error('Data undangan tidak ditemukan di Supabase.');
    }
    return row.data;
  }

  async function loadInvitationData() {
    const localConfig = window.INVITATION && typeof window.INVITATION === 'object'
      ? window.INVITATION : {};

    if (!localConfig.supabaseUrl || !localConfig.supabaseAnonKey ||
        !localConfig.invitationId) {
      throw new Error('Konfigurasi Supabase belum lengkap.');
    }

    // Ambil data langsung melalui REST Supabase, sambil mengunduh SDK
    // untuk fitur buku tamu. Halaman utama tidak perlu menunggu SDK.
    const sdkPromise = loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2') 
      .then(() => true)
      .catch((error) => {
        console.error('SDK Supabase untuk buku tamu gagal dimuat:', error);
        return false;
      });
    const invitationDataPromise = fetchInvitationData(localConfig);

    const invitationData = await invitationDataPromise;
    window.INVITATION = { ...localConfig, ...invitationData };

    // Mulai unduh foto utama dan galeri seketika setelah URL dari Supabase
    // diketahui, paralel dengan pemuatan script tampilan.
    const photoUrls = [
      invitationData.couplePhoto,
      invitationData.bridePhoto,
      invitationData.groomPhoto,
      ...(Array.isArray(invitationData.galleryImages) ? invitationData.galleryImages.slice(0, 3) : [])
    ].filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url.trim()));

    window.__invitationPhotoPreloads = photoUrls.map((url, index) => {
      const image = new Image();
      image.decoding = 'async';
      image.fetchPriority = (index === 0 || index >= 3) ? 'high' : 'low';
      image.loading = 'eager';
      image.src = url.trim();
      return image;
    });

    // Konten undangan bisa dirender segera setelah data utama tersedia.
    await loadScript('assets/script.js');

    // Fitur RSVP/buku tamu tetap memakai SDK resmi setelah selesai dimuat.
    if (await sdkPromise) await loadScript('assets/guestbook.js');
  }

  loadInvitationData().catch((error) => showLoadError(error?.message || String(error)));
})();
