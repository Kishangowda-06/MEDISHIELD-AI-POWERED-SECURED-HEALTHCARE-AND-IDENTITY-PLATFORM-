// No medical records, credentials, API responses or authenticated pages are cached.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><meta name="viewport" content="width=device-width"><h1>MedShield is offline</h1><p>Reconnect to securely access your account.</p>',{headers:{'Content-Type':'text/html','Cache-Control':'no-store'}})));});
