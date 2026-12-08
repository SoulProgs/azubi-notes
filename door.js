// Tür: Service Worker anmelden, Schlüssel fragen, Programm holen, dann ./app/ öffnen.
(async function () {
  const $ = id => document.getElementById(id);
  const err = t => { $('err').textContent = t || ''; };
  if ('serviceWorker' in navigator) { try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; } catch (e) { err('Service worker: ' + e.message); } }
  await new Promise(r => { const s = document.createElement('script'); s.src = 'channel.js'; s.onload = r; document.head.appendChild(s); });
  const open = () => location.replace('app/index.html');
  // Kurzes Passwort statt langem Schlüssel: invite.json (öffentlich) = Schlüssel, mit dem Passwort verschlüsselt (PBKDF2 + AES-GCM).
  const isTok = k => /^(github_pat_|ghp_)/.test(k);
  async function unlock(pw) {
    const j = await (await fetch('invite.json?t=' + Date.now(), { cache: 'no-store' })).json();
    const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), E = new TextEncoder();
    const base = await crypto.subtle.importKey('raw', E.encode(pw.trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(j.salt), iterations: j.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(j.iv) }, k, b(j.ct)));
  }
  async function useKey(k) {
    if (isTok(k)) { AN.setKey(k); return true; }
    try { AN.setKey(await unlock(k)); return true; }
    catch (e) { $('load').hidden = true; $('ask').hidden = false; err(navigator.onLine === false ? 'No internet. Try again when online.' : 'Wrong password. Check it and try again.'); return false; }
  }
  async function run() {
    $('ask').hidden = true; $('load').hidden = false; err('');
    const r = await AN.check(p => { $('prog').style.width = Math.round(p * 100) + '%'; $('msg').textContent = 'Loading … ' + Math.round(p * 100) + ' %'; });
    if (r === 'new' || r === 'same' || r === 'off') return open();
    if (r === 'nokey') { localStorage.removeItem('an_key'); $('load').hidden = true; $('ask').hidden = false; err(AN.cur() ? 'Key not valid any more.' : 'This key does not work. Check it and try again.'); return; }
    if (AN.cur()) return open();                       // offline, aber Programm schon da
    $('load').hidden = true; $('ask').hidden = false; err('No internet. Try again when online.');
  }
  $('go').onclick = async () => { const k = $('key').value.trim(); if (!k) return; err(''); $('go').disabled = true; const ok = await useKey(k); $('go').disabled = false; if (ok) run(); };
  $('key').addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
  { const m = location.hash.match(/[#&]k=([\w-]+)/); if (m) { history.replaceState(null, '', location.pathname); if (!(await useKey(decodeURIComponent(m[1])))) return; } } // Einladungslink …/#k=KEY
  if (AN.cur() && await caches.has(localStorage.getItem('an_cache') || '-')) { // schon installiert: erst neue Version holen (sonst startet die alte), offline sofort öffnen
    if (navigator.onLine === false) return open();
    $('load').hidden = false;
    await AN.check(p => { $('prog').style.width = Math.round(p * 100) + '%'; $('msg').textContent = 'Update … ' + Math.round(p * 100) + ' %'; });
    return open();
  }
  if (AN.key()) run(); else $('ask').hidden = false;
})();
