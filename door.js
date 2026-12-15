// Tür: Service Worker anmelden, Schlüssel fragen, Programm holen, dann ./app/ öffnen.
(async function () {
  const $ = id => document.getElementById(id);
  const err = t => { $('err').textContent = t || ''; };
  // 0.41.1: eingebauter Browser (Telegram …) oder ohne Service Worker / Cache / IndexedDB -> Programm kann nicht aufs Gerät -> Text statt weißer Seite
  if (window.DOOR_INAPP) return;
  if (!('serviceWorker' in navigator) || !window.caches || !window.indexedDB) return window.doorFail('no storage');
  try {
    await navigator.serviceWorker.register('sw.js');
    const ok = await Promise.race([navigator.serviceWorker.ready.then(() => 1), new Promise(r => setTimeout(() => r(0), 6000))]);
    if (!ok) return window.doorFail('service worker');
  } catch (e) { return window.doorFail('service worker: ' + e.message); }
  await new Promise(r => { const s = document.createElement('script'); s.src = 'channel.js'; s.onload = r; document.head.appendChild(s); });
  // Ohne steuernden Service Worker käme app/ aus dem Netz (dort liegt nur die Weiterleitung) -> einmal neu laden, sonst Text
  const open = () => {
    if (navigator.serviceWorker.controller) { sessionStorage.removeItem('an_rl'); return location.replace('app/index.html'); }
    if (!sessionStorage.getItem('an_rl')) { sessionStorage.setItem('an_rl', '1'); return location.reload(); }
    window.doorFail('service worker');
  };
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
  // 0.41: Statt „Скачать?“ EIN kurzes Fenster „Скачано на устройство“. iPad/iPhone: Symbol auf den Home-Bildschirm geht nur von Hand (Safari erlaubt das keiner Seite).
  function done() {
    const l = (navigator.language || 'ru').slice(0, 2), ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    const T = { de: ['✓ Auf das Gerät geladen', 'Symbol auf den Bildschirm: Teilen ⬆ → „Zum Home-Bildschirm“'], en: ['✓ Downloaded to this device', 'Icon on your screen: Share ⬆ → “Add to Home Screen”'] }[l] || ['✓ Скачано на устройство', 'Иконка на экран: Поделиться ⬆ → «На экран Домой»'];
    $('load').hidden = true; $('ask').hidden = true; err('');
    const d = document.createElement('div'); d.style.cssText = 'margin-top:26px;font-size:26px;font-weight:700;cursor:pointer';
    // iPad im Safari: auf DIESER Seite bleiben, damit „На экран Домой“ die Tür als Symbol speichert; Tipp aufs Fenster = öffnen. Sonst nach 1,8 s von selbst.
    const hint = ios && !standalone;
    d.innerHTML = T[0] + (hint ? `<div style="font-size:16px;font-weight:400;opacity:.75;margin-top:12px">${T[1]}</div><button style="margin-top:22px">Azubi Notes →</button>` : '');
    document.querySelector('.box').appendChild(d);
    d.onclick = open; if (!hint) setTimeout(open, 1800);
  }
  async function run() {
    $('ask').hidden = true; $('load').hidden = false; err('');
    const r = await AN.check(p => { $('prog').style.width = Math.round(p * 100) + '%'; $('msg').textContent = 'Loading … ' + Math.round(p * 100) + ' %'; });
    if (r === 'new') return done();                    // 0.41: erstes Laden -> einmal „Скачано на устройство“, dann öffnen
    if (r === 'same' || r === 'off') return open();
    if (r === 'nokey' && pw && !run.again) { run.again = 1; localStorage.removeItem('an_key'); if (await useKey(pw)) return run(); return; } // 0.73.2: Schlüssel neu aus dem Link
    if (r === 'nokey') { localStorage.removeItem('an_key'); $('load').hidden = true; $('ask').hidden = false; err(AN.cur() ? 'Key not valid any more.' : 'This key does not work. Check it and try again.'); return; }
    if (AN.cur()) return open();                       // offline, aber Programm schon da
    $('load').hidden = true; $('ask').hidden = false; err('No internet. Try again when online.');
  }
  $('go').onclick = async () => { const k = $('key').value.trim(); if (!k) return; err(''); $('go').disabled = true; const ok = await useKey(k); $('go').disabled = false; if (ok) run(); };
  $('key').addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
  // Einladungslink …/#k=PASSWORT. 0.73.2: #k bleibt in der Adresse (nicht mehr löschen): „На экран Домой“ auf iPad/iPhone speichert diese Adresse,
  // und das Symbol hat eigenen Speicher ohne Schlüssel -> ohne #k fragte es nach dem Passwort. Schlüssel schon da -> #k nicht neu prüfen (geht auch offline).
  const hk = (location.hash.match(/[#&]k=([^&]+)/) || [])[1];
  const pw = hk ? decodeURIComponent(hk).trim() : '';
  if (pw && !AN.key()) { if (!(await useKey(pw))) return; }
  // 0.41: schon auf dem Gerät -> sofort vom Gerät öffnen. Neue Versionen lädt die App selbst still nach (Glocke), nicht die Tür.
  if (AN.cur() && await caches.has(localStorage.getItem('an_cache') || '-')) return open();
  if (AN.key()) run(); else $('ask').hidden = false;
})();
