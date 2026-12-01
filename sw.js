/* افغان‌بازار — Service Worker (نسخه 54)
   - صفحه اصلی و app.js: اول شبکه، اگر آفلاین بود از حافظه
   - بقیه فایل‌های ثابت همین سایت: کش + به‌روزرسانی پس‌زمینه
   - هیچ درخواستی به Supabase یا CDN کش نمی‌شود
   - پشتیبانی از اعلان پوش */
const VERSION = 'v64';
const CACHE = 'ab-shell-' + VERSION;
const ASSETS = [
  './',
  './index.html',
  './app.js',
  './emoji-icons.js',
  './billboards.js',               /* بیلبورد تبلیغاتی */
  './medical.js',                  /* دسته‌های طبابت و صحت */
  './manifest.json',
  './icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ab-shell-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   /* CDN و Supabase کش نمی‌شوند */
  if (url.pathname.startsWith('/tiles/') || url.pathname.startsWith('/api/')) return;     /* تایل‌های نقشه: کش را مرورگر/Cloudflare مدیریت می‌کند */

  /* ناوبری + app.js: اول شبکه (نسخه جدید همیشه می‌رسد) */
  if (req.mode === 'navigate' || url.pathname.endsWith('/app.js')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          /* فقط صفحهٔ اصلی در کش shell ذخیره شود؛ مثلاً /ad/<id> نباید index.html کش‌شده را بازنویسی کند */
          const isHome = url.pathname === '/' || url.pathname === '/index.html';
          if (res && res.ok && (req.mode !== 'navigate' || isHome)) {
            const copy = res.clone();
            const key = req.mode === 'navigate' ? './index.html' : req;
            caches.open(CACHE).then((c) => c.put(key, copy));
          }
          return res;
        })
        .catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req))
    );
    return;
  }

  /* بقیهٔ فایل‌های ثابت سایت: کش + به‌روزرسانی پس‌زمینه */
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
        .catch(() => hit);
      return hit || net;
    })
  );
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'افغان‌بازار', {
    body: d.body || '',
    icon: './icon-maskable-512.png',
    badge: './icon-maskable-512.png',
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let target = './';
  try {
    const u = new URL((e.notification.data && e.notification.data.url) || './', self.location.origin);
    if (u.origin === self.location.origin) target = u.href;
  } catch (_) {}
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ('focus' in c) { if (c.navigate) c.navigate(target); return c.focus(); } }
      return clients.openWindow(target);
    })
  );
});
