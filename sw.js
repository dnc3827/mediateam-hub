const CACHE_NAME = 'mediateam-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html'
];

// Cài đặt — cache các file tĩnh
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// Kích hoạt — xóa cache cũ
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch — Network first, fallback cache
// Supabase API luôn dùng network (không cache data)
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Không cache Supabase API calls
  if (url.hostname.includes('supabase.co')) {
    return;
  }

  // Không cache Google Fonts và CDN — để luôn dùng bản mới nhất
  if (
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('cdn.tailwindcss.com')
  ) {
    return;
  }

  // HTML + static files: Network first, fallback to cache
  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Cache lại bản mới nhất
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});