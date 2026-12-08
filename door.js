// Tür: Service Worker anmelden, Schlüssel fragen, Programm holen, dann ./app/ öffnen.
(async function () {
  const $ = id => document.getElementById(id);
  const err = t => { $('err').textContent = t || ''; };
  if ('serviceWorker' in navigator) { try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; } catch (e) { err('Service worker: ' + e.message); } }
  await new Promise(r => { const s = document.createElement('script'); s.src = 'channel.js'; s.onload = r; document.head.appendChild(s); });
  const open = () => location.replace('app/index.html');
  async function run() {
    $('ask').hidden = true; $('load').hidden = false; err('');
    const r = await AN.check(p => { $('prog').style.width = Math.round(p * 100) + '%'; $('msg').textContent = 'Loading … ' + Math.round(p * 100) + ' %'; });
    if (r === 'new' || r === 'same' || r === 'off') return open();
    if (r === 'nokey') { localStorage.removeItem('an_key'); $('load').hidden = true; $('ask').hidden = false; err(AN.cur() ? 'Key not valid any more.' : 'This key does not work. Check it and try again.'); return; }
    if (AN.cur()) return open();                       // offline, aber Programm schon da
    $('load').hidden = true; $('ask').hidden = false; err('No internet. Try again when online.');
  }
  $('go').onclick = () => { const k = $('key').value.trim(); if (!k) return; AN.setKey(k); run(); };
  $('key').addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
  { const m = location.hash.match(/[#&]k=([\w-]+)/); if (m) { AN.setKey(m[1]); history.replaceState(null, '', location.pathname); } } // Einladungslink …/#k=KEY
  if (AN.cur() && await caches.has(localStorage.getItem('an_cache') || '-')) return open(); // schon installiert -> sofort öffnen (Update prüft die App selbst)
  if (AN.key()) run(); else $('ask').hidden = false;
})();
