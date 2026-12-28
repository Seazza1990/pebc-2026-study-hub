const CACHE = 'pebc2026-pwa-v62';
const ASSETS = [
  './', './index.html', './labs_combos.html', './deep_explorer.html',
  './big_pillars.html', './cheat_sheet.html', './recent_2025_audit.html', './drive_audit_status.html', './studybook_audit.html', './phase0_2026_updates.html', './phase1_cvs_updates.html', './phase2_end_updates.html', './phase3a_cns_updates.html', './phase3b_cns_updates.html', './phase4_id_updates.html', './phase5a_minor_updates.html', './phase5b_minor_updates.html', './phase6_resp_updates.html', './phase7_gi_updates.html', './phase8_womens_updates.html', './phase9_renal_updates.html', './phase10_peds_geri_vax_updates.html', './phase11_onc_heme_rheum_updates.html', './phase12a_nc01_law.html', './phase12a_nc02_cdsa.html', './phase12a_nc03_napra.html', './phase12a_nc04_compounding.html', './phase12a_nc05_calculations.html', './phase12a_nc06_ethics.html', './phase12a_nc07_ebm.html', './phase12a_nc08_communication.html', './phase12b_nc09_safety.html', './phase12b_nc10_pk_tdm.html', './phase12b_nc11_pharmaceutics.html', './phase12b_nc12_mgmt.html', './phase12b_nc13_policy.html', './phase12b_nc14_pv.html', './phase12b_nc15_edi.html', './phase12b_nc16_cannabis.html', './phase13_fin_hub.html', './phase13_fin_data.json', './pebc_tts.js', './chapter_cases.html', './mock_exam.html', './master_app.html',
  './manifest.json', './version.json',
  './icon-180.png', './icon-192.png', './icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  // Network-first for HTML/JSON so updates appear automatically when online, offline cache otherwise
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
  );
});
