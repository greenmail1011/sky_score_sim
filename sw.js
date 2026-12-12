/* 富志科技｜計分板離線快取（Service Worker）
   有網路時：網頁、程式一律抓最新版（3 秒內沒回應就改用快取），並順便更新快取。
   斷網時：直接用快取，計分板、觀眾計分板、首頁照樣能開、能重新整理。
   音效、圖片、Firebase 程式庫：先用快取（快），背景再更新。
   ※ 改版時把 CACHE 名稱的版本號改掉，舊快取會自動清除。 */
const CACHE = 'simtest-v2026.12.08.14';
const CORE = [
  './', 'index.html', '計分板.html', '觀眾計分板.html', 'version.js', 'tucda_logo.png',
  'sounds/start.mp3', 'sounds/whistle.mp3', 'sounds/end.mp3', 'sounds/t10.mp3', 'sounds/t30.mp3', 'sounds/land.mp3', 'sounds/c5.mp3', 'sounds/c4.mp3', 'sounds/c3.mp3', 'sounds/c2.mp3', 'sounds/c1.mp3'
];
const CDN = [
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-database-compat.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(u => c.add(new Request(u, {cache:'reload'})).catch(()=>{})));
    await Promise.all(CDN.map(u => fetch(u, {mode:'no-cors'}).then(r => c.put(u, r)).catch(()=>{})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('simtest-')) await caches.delete(k);
    await self.clients.claim();
  })());
});

const isAsset = u => /\.(mp3|png|jpg|jpeg|svg|webp|ico)$/i.test(u.pathname) || u.hostname !== self.location.hostname;

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  /* Firebase 即時資料庫的連線、Google 登入等動態請求不攔 */
  if (/firebaseio\.com|firebasedatabase\.app|googleapis\.com|accounts\.google/.test(u.hostname)) return;
  if (u.hostname !== self.location.hostname && !CDN.some(x => req.url.startsWith(x))) return;

  if (isAsset(u)) {  /* 快取優先，背景更新 */
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req, {ignoreSearch:true});
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || new Response('', {status:504});
    })());
    return;
  }
  /* 網頁與程式：網路優先（3 秒逾時），失敗用快取；網址後面的 ?game=… 參數不影響比對 */
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej('timeout'), 3000))]);
      if (r && r.ok) c.put(new Request(u.origin + u.pathname), r.clone());
      return r;
    } catch (err) {
      const hit = await c.match(new Request(u.origin + u.pathname)) || await c.match(req, {ignoreSearch:true})
               || (req.mode === 'navigate' ? await c.match('index.html') : null);
      return hit || new Response('離線中，且這個頁面還沒有快取。請在有網路時先開過一次。', {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
