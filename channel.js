// Azubi Notes – Update-Kanal (EINE Einstellung). Wird von der „Tür“ und von der App (über ../channel.js) benutzt.
// Programm liegt im privaten Repo CHANNEL.repo unter CHANNEL.dir: version.json, bundle.zip, changelog.json.
// Schlüssel (fine-grained token des Nutzers) liegt nur in localStorage dieses iPads.
window.CHANNEL = { owner: 'Master-Cheels', repo: 'azubi-notes-friend', dir: 'app', ref: 'app', on: true };
(function () {
  const C = window.CHANNEL, API = localStorage.getItem('an_api') || 'https://api.github.com'; // an_api nur zum Testen
  const key = () => localStorage.getItem('an_key') || '';
  const cur = () => localStorage.getItem('an_ver') || '';
  async function gh(path, raw) {
    const r = await fetch(`${API}/repos/${C.owner}/${C.repo}/contents/${C.dir}/${path}?ref=${C.ref || 'main'}&t=${Date.now()}`, {
      headers: { Authorization: 'Bearer ' + key(), Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json' }, cache: 'no-store'
    });
    if (r.status === 401 || r.status === 403 || r.status === 404) { const e = new Error('nokey'); e.status = r.status; throw e; }
    if (!r.ok) throw new Error('http ' + r.status);
    return r;
  }
  async function remoteVersion() { const j = await (await gh('version.json', true)).json(); return j; }
  // Lädt bundle.zip, legt jede Datei in den Cache unter ./app/…, merkt sich die Version
  async function install(v, onProg) {
    const r = await gh('bundle.zip', true);
    const total = Number(r.headers.get('content-length')) || v.size || 0, rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (onProg && total) onProg(got / total); }
    const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
    const files = fflate.unzipSync(buf);
    const base = new URL('app/', location.href.replace(/app\/[^]*$/, '').replace(/[^/]*$/, ''));
    const cname = 'an-app-' + v.version, cache = await caches.open(cname);
    const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', txt: 'text/plain' };
    await Promise.all(Object.entries(files).filter(([k]) => !k.endsWith('/')).map(([k, d]) => {
      const ext = k.split('.').pop().toLowerCase();
      return cache.put(new URL(k, base).href, new Response(d, { headers: { 'Content-Type': (T[ext] || 'application/octet-stream') + (/(html|js|css|json|txt)$/.test(ext) ? '; charset=utf-8' : '') } }));
    }));
    localStorage.setItem('an_ver', v.version); localStorage.setItem('an_cache', cname);
    for (const k of await caches.keys()) if (k.startsWith('an-app-') && k !== cname) await caches.delete(k);
  }
  // Prüfen + ggf. installieren. Ergebnis: 'same' | 'new' | 'nokey' | 'off' | 'offline'
  async function check(onProg) {
    if (!C.on) return 'off';
    if (!key()) return 'nokey';
    try {
      const v = await remoteVersion();
      if (v.off) return 'off';                        // letzte Version: Updates aus
      if (v.version === cur() && await caches.has(localStorage.getItem('an_cache') || '-')) return 'same';
      await install(v, onProg); return 'new';
    } catch (e) { return e.message === 'nokey' ? 'nokey' : 'offline'; }
  }
  async function changelog() { try { return await (await gh('changelog.json', true)).json(); } catch (e) { return []; } }
  window.AN = { check, changelog, key, cur, setKey: k => localStorage.setItem('an_key', k.trim()), gh };
})();
