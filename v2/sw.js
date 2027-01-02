const CACHE = "pebc2026-v2-topics-501";
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./version.json",
  "./v2_topics.json",
  "./v2_phase0.json",
  "./v2_q_phase0.json",
  "./v2_phase1.json",
  "./v2_q_phase1.json",
  "./v2_phase2.json",
  "./v2_q_phase2.json",
  "./v2_phase3.json",
  "./v2_q_phase3.json",
  "./v2_phase4.json",
  "./v2_q_phase4.json",
  "./v2_phase5.json",
  "./v2_q_phase5.json",
  "./v2_phase6.json",
  "./v2_q_phase6.json",
  "./v2_phase7.json",
  "./v2_q_phase7.json",
  "./v2_phase8.json",
  "./v2_q_phase8.json",
  "./v2_phase9.json",
  "./v2_q_phase9.json",
  "./v2_phase10.json",
  "./v2_q_phase10.json",
  "./v2_phase11.json",
  "./v2_q_phase11.json",
  "./v2_phase12.json",
  "./v2_q_phase12.json",
  "./v2_cross.json",
  "./v2_abbrevs.json",
  "./v2_families.json",
  "./v2_labs.json",
  "./v2_lab_quiz.json",
  "./v2_cheatsheet.json",
  "./v2_pillars.json",
  "./v2_mocks.json",
  "./v2_mock90.json",
  "./v2_traps.json",
  "./v2_study_lab.json",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(
        PRECACHE.map((url) =>
          fetch(new Request(url, { cache: "reload" }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("pebc2026-v2-") && k !== CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first with no-store for HTML & JSON updates inside /v2/ (bypasses GitHub Pages 10-min HTTP cache!)
  if (url.pathname.includes("/v2/") && (url.pathname.endsWith(".html") || url.pathname.endsWith(".json") || url.pathname.endsWith("/v2/"))) {
    event.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // Cache-first for static icons & other same-origin read-only assets
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req))
  );
});
