// if 教：讓網站可以「加入主畫面」。不做離線快取，永遠拿最新版本。
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
