// Mở được khi mất mạng: phần web lấy bản mới trước, từ điển và giọng đọc giữ lại sau lần dùng đầu
const KHO = 'hoc-nhat-2', GIU = /\/(tach|am|anh|docanh)\//;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(KHO).then((c) => c.addAll(['./', 'app.js', 'hoc.js', 'nguon.js', 'canh.js', 'chu-de.js', 'docanh.js', 'web.css', 'du-lieu/tra.json', 'du-lieu/han.json', 'du-lieu/chu-de.json'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== KHO).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  const cat = (r) => { if (r.status === 200) { const b = r.clone(); caches.open(KHO).then((c) => c.put(u.href, b)); } return r; };
  // Safari xin file tiếng theo từng khúc: có sẵn trong kho thì cắt đúng khúc trả lại
  const khuc = async (r) => { const m = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || ''); if (!m) return r; const b = await r.arrayBuffer(), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type') || 'audio/mpeg', 'content-range': `bytes ${a}-${z}/${b.byteLength}`, 'content-length': String(z - a + 1), 'accept-ranges': 'bytes' } }); };
  if (GIU.test(u.pathname)) e.respondWith(caches.match(u.href).then((r) => r || fetch(u.href).then(cat)).then((r) => (r.ok ? khuc(r) : r)));
  else e.respondWith(fetch(u.href, { cache: 'no-cache' }).then(cat).catch(() => caches.match(u.href).then((r) => r || caches.match(new URL('./', location).href))));
});
