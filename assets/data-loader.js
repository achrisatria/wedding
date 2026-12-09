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

  async function loadInvitationData() {
    const localConfig = window.INVITATION && typeof window.INVITATION === 'object'
      ? window.INVITATION : {};

    if (!window.supabase?.createClient ||
        !localConfig.supabaseUrl || !localConfig.supabaseAnonKey ||
        !localConfig.invitationId) {
      throw new Error('Konfigurasi Supabase belum lengkap.');
    }

    const client = window.getInvitationSupabaseClient();
    const { data, error } = await client
      .from('invitation_settings')
      .select('data')
      .eq('invitation_id', localConfig.invitationId)
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data?.data || typeof data.data !== 'object' || Array.isArray(data.data)) {
      throw new Error('Data undangan tidak ditemukan di Supabase.');
    }

    // Data personal dari Supabase menjadi sumber utama; config lokal hanya untuk
    // kredensial koneksi dan nilai default non-personal yang belum disimpan.
    window.INVITATION = { ...localConfig, ...data.data };

    await loadScript('assets/script.js');
    await loadScript('assets/guestbook.js');
  }

  loadInvitationData().catch((error) => showLoadError(error?.message || String(error)));
})();
