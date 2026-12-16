// Naikkan angka versi ini setiap kali index.html diubah agar pengguna mendapat pembaruan.
const V = "catatan-v1";
const RT = "catatan-fonts-v1";
const PRE = ["./", "index.html", "manifest.json", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(PRE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V && k !== RT).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const font = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (u.origin !== location.origin && !font) return;

  // Halaman utama: coba jaringan dulu supaya selalu terbaru, jika offline pakai salinan tersimpan.
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r)
        .then((res) => {
          if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put("index.html", cp)); }
          return res;
        })
        .catch(() => caches.match("index.html"))
    );
    return;
  }

  // File lain dan font: tampilkan dari simpanan, perbarui diam-diam di latar belakang.
  e.respondWith(
    caches.open(font ? RT : V).then(async (c) => {
      const hit = await c.match(r);
      const net = fetch(r)
        .then((res) => { if (res.ok || res.type === "opaque") c.put(r, res.clone()); return res; })
        .catch(() => hit);
      e.waitUntil(net.catch(() => {}));
      return hit || net;
    })
  );
});
