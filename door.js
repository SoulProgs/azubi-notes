// Tür: Service Worker anmelden, Schlüssel fragen, Programm holen, dann ./app/ öffnen.
(async function () {
  const $ = id => document.getElementById(id);
  const err = t => { $('err').textContent = t || ''; };
  // 0.41.1: eingebauter Browser (Telegram …) oder ohne Service Worker / Cache / IndexedDB -> Programm kann nicht aufs Gerät -> Text statt weißer Seite
  // 0.97: iPad/iPhone im eingebauten Browser (Telegram …) -> Fenster „Открыть в Safari“ / „Скопировать адрес“
  if (window.DOOR_INAPP) { if (window.AN_INSTALL && AN_INSTALL.info.ios) AN_INSTALL.show({ auto: true }); return; } // Text „Открой в Safari“ bleibt darunter stehen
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
    try { AN.setKey(await unlock(k)); localStorage.setItem('an_pw', k.trim()); return true; } // 0.97: Passwort merken -> Symbol bekommt es über #k
    catch (e) { $('load').hidden = true; $('ask').hidden = false; err(navigator.onLine === false ? 'No internet. Try again when online.' : 'Wrong password. Check it and try again.'); return false; }
  }
  // 0.41: Statt „Скачать?“ EIN kurzes Fenster „Скачано на устройство“.
  // 0.97: „Скачать на устройство“: danach Fenster „Значок на экран“ (install.js), dann öffnen. „Пользоваться сразу“: gleich öffnen, ohne „Скачано“.
  async function done() {
    $('load').hidden = true; $('ask').hidden = true; err('');
    if (mode() === 'live') return open();
    const l = (navigator.language || 'ru').slice(0, 2);
    const d = document.createElement('div'); d.style.cssText = 'margin-top:26px;font-size:26px;font-weight:700;cursor:pointer';
    d.textContent = { de: '✓ Auf das Gerät geladen', en: '✓ Downloaded to this device' }[l] || '✓ Скачано на устройство';
    document.querySelector('.box').appendChild(d);
    await gate(); open();
  }
  async function run() {
    $('ask').hidden = true; $('load').hidden = false; err('');
    const r = await AN.check(p => { $('prog').style.width = Math.round(p * 100) + '%'; $('msg').textContent = 'Loading … ' + Math.round(p * 100) + ' %'; });
    if (r === 'new') return done();                    // 0.41: erstes Laden -> einmal „Скачано на устройство“, dann öffnen
    if (r === 'same' || r === 'off') { if (mode() === 'keep') await gate(); return open(); }
    if (r === 'nokey' && pw && !run.again) { run.again = 1; localStorage.removeItem('an_key'); if (await useKey(pw)) return run(); return; } // 0.73.2: Schlüssel neu aus dem Link
    if (r === 'nokey') { localStorage.removeItem('an_key'); $('load').hidden = true; $('ask').hidden = false; err(AN.cur() ? 'Key not valid any more.' : 'This key does not work. Check it and try again.'); return; }
    if (mode() === 'keep' && AN.cur() && await caches.has(localStorage.getItem('an_cache') || '-')) return open(); // offline, aber Programm schon da
    $('load').hidden = true; $('ask').hidden = false;
    if (mode() !== 'live') return err('No internet. Try again when online.');
    $('key').hidden = $('go').hidden = true;
    err({ de: 'Kein Internet. „Sofort benutzen“ braucht Internet – versuch es gleich noch mal.', en: 'No internet. „Use right away“ needs internet – try again in a moment.' }[(navigator.language || 'ru').slice(0, 2)] || 'Нет интернета. «Пользоваться сразу» работает только с интернетом, попробуй ещё раз.');
  }
  $('go').onclick = async () => { const k = $('key').value.trim(); if (!k) return; err(''); $('go').disabled = true; const ok = await useKey(k); $('go').disabled = false; if (ok) afterKey(k); };
  $('key').addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
  // Einladungslink …/#k=PASSWORT. 0.73.2: #k bleibt in der Adresse (nicht mehr löschen): „На экран Домой“ auf iPad/iPhone speichert diese Adresse,
  // und das Symbol hat eigenen Speicher ohne Schlüssel -> ohne #k fragte es nach dem Passwort. Schlüssel schon da -> #k nicht neu prüfen (geht auch offline).
  const hk = (location.hash.match(/[#&]k=([^&]+)/) || [])[1];
  const pw = hk ? decodeURIComponent(hk).trim() : '';
  const FORCE = /[?&]inst=1/.test(location.search);     // aus ⚙ der App („📲 Значок на экран“)
  const I = window.AN_INSTALL;
  // 0.97 (28.12, Maestro): beim Öffnen WÄHLEN, nichts vorher laden.
  //   live = „Пользоваться сразу“: Programm nur für diesen Besuch (Cache an-app-live-*, beim nächsten Öffnen gelöscht und neu geholt), braucht Internet.
  //   keep = „Скачать на устройство“: Programm bleibt auf dem Gerät, geht ohne Internet; iPad/iPhone/Android: danach Fenster „Значок на экран“.
  //   Notizen liegen in beiden Fällen im Speicher dieses Browsers auf dem Gerät (IndexedDB), nicht im Programm-Cache.
  const mode = () => localStorage.getItem('an_mode') || '';
  const gate = () => (I ? I.gate({ closeLabel: FORCE ? 'back' : 'stay' }) : Promise.resolve());
  // iPad/iPhone in Safari, „Скачать“: Adresse muss #k tragen (Symbol = eigener Speicher, sonst fragt es das Passwort) -> einmal mit #k neu laden (dann ohne manifest).
  function withK(k) {
    if (!I || !I.info.safari || I.standalone() || hk || !k || isTok(k)) return false;
    if (localStorage.getItem('an_inst_off') && !FORCE) return false;
    location.replace(location.pathname + location.search + '#k=' + encodeURIComponent(k)); location.reload(); return true;
  }
  async function afterKey(k) {
    if (I && !I.standalone()) {
      let m = mode();
      const kept = AN.cur() && !/-live-/.test(localStorage.getItem('an_cache') || '') && await caches.has(localStorage.getItem('an_cache') || '-');
      if (!m && kept) { m = 'keep'; localStorage.setItem('an_mode', m); }   // schon früher heruntergeladen (vor 0.97) = keep
      if (!m || (FORCE && m === 'live')) { m = await I.choose(); localStorage.setItem('an_mode', m); }
      if (m === 'live') {                               // nichts vom letzten Mal behalten: Programm frisch holen
        for (const c of await caches.keys()) if (c.startsWith('an-app-live-')) await caches.delete(c);
        localStorage.removeItem('an_ver'); localStorage.removeItem('an_cache');
        return run();
      }
      if (withK(k || localStorage.getItem('an_pw'))) return;
    }
    // keep / Symbol: schon auf dem Gerät -> sofort vom Gerät öffnen (vorher ggf. „Значок на экран“). Neue Versionen lädt die App selbst still nach (Glocke).
    if (AN.cur() && await caches.has(localStorage.getItem('an_cache') || '-')) { await gate(); return open(); }
    run();
  }
  if (pw && !AN.key() && !(window.CHANNEL && CHANNEL.pub)) { if (!(await useKey(pw))) return; }
  if (pw && !isTok(pw)) localStorage.setItem('an_pw', pw);
  if (AN.key() || (window.CHANNEL && CHANNEL.pub)) afterKey(pw); else $('ask').hidden = false; // 1.4: открытый вход без пароля
})();
