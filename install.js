// 0.97 (28.12.2026): Fenster „Установить на iPad / iPhone“ – für die Tür (door/index.html) und die Browser-Version der App.
// Maestro: Adresse bekommen → „Браузерный режим“ → Programm öffnet sich und bietet selbst an, sich aufs Gerät zu legen
// (eigenes Symbol, ohne Browser, ohne Internet). Fremder Browser auf iOS → in Safari öffnen.
// Was iOS erlaubt (Stand 12.2026, geprüft): Symbol nur von Hand (Teilen → „Zum Home-Bildschirm“), kein beforeinstallprompt.
// iOS 26: Teilen steckt hinter „⋯“, Web-App-Schalter ist an. x-safari-https:// öffnet Safari ab iOS 17 (nicht iOS 16).
// Symbol = eigener, leerer Speicher (nur Cookies werden kopiert) -> Fenster VOR dem ersten Schreiben, #k bleibt in der Adresse.
// Zeigt sich nur im Browser (nie vom Symbol), einmal geschlossen = nie wieder von selbst (an_inst_off), in ⚙ Einstellungen immer da.
(function () {
  'use strict';
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const phone = /iPhone|iPod/.test(ua);
  const android = /Android/i.test(ua);
  const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return navigator.standalone === true; } };
  const inApp = !!window.TelegramWebviewProxy || /Telegram|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|; wv\)/.test(ua) || (ios && !/Safari\//.test(ua));
  const otherBrowser = ios && /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser|DuckDuckGo|Ddg\/|GSA\/|Mercury|Focus\//.test(ua);
  const safari = ios && !inApp && !otherBrowser;
  const osMaj = Number((ua.match(/OS (\d+)_/) || [])[1] || 0);
  const safVer = Number((ua.match(/Version\/(\d+)/) || [])[1] || 0);
  const ios26 = safVer >= 26;                     // iOS 26: UA meldet weiter „OS 18_6“, aber Version/26
  const xSafariOk = !(osMaj === 16 && !/Macintosh/.test(ua)); // iOS 16 kann x-safari-https nicht
  const behindDoor = /\/app\/[^/]*$/.test(location.pathname);
  const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };

  // ---- Sprache: in der App die App-Sprache (und für die Tür merken), in der Tür die gemerkte oder die des Geräts ----
  const lang = () => {
    let l = typeof lang39 === 'function' ? lang39() : (LS.get('an_lang') || (navigator.language || 'en').slice(0, 2));
    if (typeof lang39 === 'function') LS.set('an_lang', l);
    return ['ru', 'de', 'en'].includes(l) ? l : 'en';
  };
  const dev = () => (phone ? 'iPhone' : ios ? 'iPad' : android ? 'Android' : '');
  const TX = {
    title: ['Icon on the {d} home screen', 'Значок на экран {d}', 'Symbol auf den {d}-Bildschirm'],
    titleAny: ['Azubi Notes icon', 'Значок Azubi Notes', 'Azubi-Notes-Symbol'],
    ask: ['How do you want to open it?', 'Как открыть?', 'Wie möchtest du sie öffnen?'],
    live: ['Use right away', 'Пользоваться сразу', 'Sofort benutzen'],
    liveS: ['Opens in the browser. Nothing is saved on the device, internet is needed.', 'Открывается в браузере. Программа на устройство не сохраняется, нужен интернет.', 'Öffnet im Browser. Auf dem Gerät wird nichts gespeichert, Internet nötig.'],
    keep: ['Download to the device', 'Скачать на устройство', 'Aufs Gerät herunterladen'],
    keepS: ['Download once, then it works without internet. You can put an icon on the screen.', 'Один раз скачать, дальше работает без интернета. Можно поставить значок на экран.', 'Einmal herunterladen, danach geht es ohne Internet. Ein Symbol auf den Bildschirm geht auch.'],
    why: ['Then Azubi Notes opens from its own icon like a normal app: no browser bar, works without internet.', 'Тогда Azubi Notes открывается своим значком, как обычная программа: без строки браузера и без интернета.', 'Dann öffnet sich Azubi Notes über ein eigenes Symbol wie eine normale App: ohne Browser-Leiste, auch ohne Internet.'],
    s26a: ['Tap ⋯ next to the address', 'Нажми ⋯ рядом с адресом', 'Tippe auf ⋯ neben der Adresse'],
    s26b: ['Tap „Share“', 'Нажми «Поделиться»', 'Tippe auf „Teilen“'],
    sShare: ['Tap „Share“ {where}', 'Нажми «Поделиться» {where}', 'Tippe auf „Teilen“ {where}'],
    wPad: ['(top right)', '(вверху справа)', '(oben rechts)'],
    wPhone: ['(bottom middle)', '(внизу посередине)', '(unten in der Mitte)'],
    sHome: ['Scroll down and tap this line', 'Листай вниз и нажми эту строку', 'Nach unten wischen und diese Zeile tippen'],
    sWeb: ['„Open as Web App“ must be on', '«Открыть как веб-приложение» должно быть включено', '„Als Web-App öffnen“ muss an sein'],
    sAdd: ['Tap „Add“ at the top right', 'Нажми «Добавить» вверху справа', 'Tippe oben rechts auf „Hinzufügen“'],
    sOpen: ['Open the new icon once with internet – Azubi Notes downloads into it. After that it works offline.', 'Открой новый значок один раз с интернетом: программа скачается в него. Дальше работает без сети.', 'Öffne das neue Symbol einmal mit Internet: Azubi Notes lädt sich hinein. Danach geht es ohne Netz.'],
    notes: ['⚠ The icon has its own storage: notes from the browser do not move by themselves. First „💾 Save copy“, then in the icon „Load copy“.', '⚠ У значка свой склад: записи из браузера сами туда не переедут. Сначала «💾 Сохранить копию», потом в значке «Загрузить копию».', '⚠ Das Symbol hat einen eigenen Speicher: Notizen aus dem Browser ziehen nicht von selbst um. Erst „💾 Kopie sichern“, dann im Symbol „Kopie laden“.'],
    other: ['Another browser is open. The icon is made from Safari.', 'Сейчас открыт другой браузер. Значок ставится из Safari.', 'Gerade ist ein anderer Browser offen. Das Symbol geht nur aus Safari.'],
    openSaf: ['Open in Safari', 'Открыть в Safari', 'In Safari öffnen'],
    copy: ['Copy address', 'Скопировать адрес', 'Adresse kopieren'],
    copied: ['✓ Copied. Open Safari, tap the address bar, „Paste and Go“.', '✓ Скопировано. Открой Safari, нажми на строку адреса, «Вставить и перейти».', '✓ Kopiert. Öffne Safari, tippe in die Adresszeile, „Einsetzen und öffnen“.'],
    notOpened: ['Did not open? Copy the address and paste it in Safari.', 'Не открылось? Скопируй адрес и вставь его в Safari.', 'Nicht geöffnet? Kopiere die Adresse und füge sie in Safari ein.'],
    stay: ['Keep using it in the browser', 'Пока работать в браузере', 'Erst mal im Browser weiter'],
    later: ['Not now', 'Не сейчас', 'Nicht jetzt'],
    close: ['Close', 'Закрыть', 'Schließen'],
    back: ['Back to Azubi Notes', 'Вернуться в программу', 'Zurück zu Azubi Notes'],
    inSet: ['This window is always in ⚙ Settings → „📲 Icon on the home screen“.', 'Это окно всегда есть в ⚙ Настройках → «📲 Значок на экран».', 'Dieses Fenster gibt es immer in ⚙ Einstellungen → „📲 Symbol auf den Startbildschirm“.'],
    already: ['✓ Already installed: you opened Azubi Notes from its own icon.', '✓ Уже установлено: ты открыл Azubi Notes с её значка.', '✓ Schon installiert: du hast Azubi Notes über ihr Symbol geöffnet.'],
    andInst: ['Icon on the home screen', 'Значок на экран', 'Symbol auf den Bildschirm'],
    andMenu: ['Browser menu ⋮ (top right) → „Install app“ or „Add to Home screen“', 'Меню браузера ⋮ (вверху справа) → «Установить приложение» или «На главный экран»', 'Browser-Menü ⋮ (oben rechts) → „App installieren“ oder „Zum Startbildschirm“'],
    andDone: ['✓ The icon is on your home screen', '✓ Значок уже на экране', '✓ Das Symbol ist auf dem Bildschirm'],
    pcMenu: ['In the address bar on the right: „Install“ ⊕, or menu ⋮ → „Install Azubi Notes“', 'В адресной строке справа: «Установить» ⊕, или меню ⋮ → «Установить Azubi Notes»', 'In der Adresszeile rechts: „Installieren“ ⊕, oder Menü ⋮ → „Azubi Notes installieren“'],
  };
  const t = (k, d) => { const i = { en: 0, ru: 1, de: 2 }[lang()]; return (TX[k][i] || TX[k][0]).replace('{d}', d || dev() || 'device').replace('{where}', d || ''); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- Android: Systemangebot (beforeinstallprompt) ----
  let bip = window._bip40 || null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; window._bip40 = e; });

  // ---- Bilder der Schritte (kleine Safari-Ausschnitte, SVG) ----
  const SVG = (w, inner) => `<svg viewBox="0 0 ${w} 44" width="${w}" height="44" aria-hidden="true">${inner}</svg>`;
  const bar = (w, hi) => `<rect x="1" y="6" width="${w - 2}" height="32" rx="16" fill="#2b3346" stroke="#4a5570"/>` + hi;
  const ring = (cx) => `<circle cx="${cx}" cy="22" r="15" fill="none" stroke="#ffd23f" stroke-width="3"><animate attributeName="r" values="13;17;13" dur="1.2s" repeatCount="indefinite"/></circle>`;
  const shareIco = (x) => `<g transform="translate(${x - 9} 9)" fill="none" stroke="#8fb8ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v14M4.5 6.5L9 2l4.5 4.5"/><path d="M4 10H2.5v13h13V10H14"/></g>`;
  const PIC = {
    dots: () => SVG(130, bar(130, `<rect x="18" y="18" width="54" height="8" rx="4" fill="#4a5570"/><text x="108" y="28" text-anchor="middle" font-size="20" fill="#fff" font-family="system-ui" font-weight="700">⋯</text>` + ring(108))),
    share: () => SVG(130, bar(130, `<rect x="18" y="18" width="54" height="8" rx="4" fill="#4a5570"/>` + shareIco(106) + ring(106))),
    home: () => SVG(150, `<rect x="1" y="4" width="148" height="36" rx="9" fill="#2b3346" stroke="#ffd23f" stroke-width="2"/><rect x="8" y="13" width="18" height="18" rx="4" fill="none" stroke="#fff" stroke-width="2"/><path d="M17 17.5v9M12.5 22h9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><text x="32" y="26.5" font-size="11.5" fill="#fff" font-family="system-ui" textLength="112" lengthAdjust="spacingAndGlyphs">${esc(['Add to Home Screen', 'На экран «Домой»', 'Zum Home-Bildschirm'][{ en: 0, ru: 1, de: 2 }[lang()]])}</text>`),
    web: () => SVG(130, `<rect x="1" y="4" width="128" height="36" rx="9" fill="#2b3346" stroke="#4a5570"/><rect x="78" y="11" width="42" height="22" rx="11" fill="#34c759"/><circle cx="109" cy="22" r="9" fill="#fff"/><text x="10" y="26.5" font-size="12" fill="#cfd6e6" font-family="system-ui">Web App</text>`),
    add: () => SVG(130, `<rect x="1" y="4" width="128" height="36" rx="9" fill="#2b3346" stroke="#4a5570"/><rect x="10" y="17" width="34" height="10" rx="5" fill="#4a5570"/><rect x="50" y="9" width="74" height="26" rx="8" fill="none" stroke="#ffd23f" stroke-width="2.5"/><text x="87" y="26.5" text-anchor="middle" font-size="13" fill="#8fb8ff" font-weight="700" font-family="system-ui" textLength="${({ en: 26, ru: 62, de: 64 })[lang()]}" lengthAdjust="spacingAndGlyphs">${esc(['Add', 'Добавить', 'Hinzufügen'][{ en: 0, ru: 1, de: 2 }[lang()]])}</text>`),
    icon: () => `<img src="${iconSrc()}" width="44" height="44" alt="" style="border-radius:11px;display:block">`,
  };
  const iconSrc = () => (document.querySelector('link[rel="apple-touch-icon"]') || {}).href || 'icon-512.png';

  // ---- Aussehen: Stil der Programm-Symbole (dunkel #201c33, Neon-Rahmen rosa→blau, abgeschrägte Ecken) ----
  const CSS = `
#inst97{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;background:rgba(8,8,16,.62);padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom));box-sizing:border-box;font-family:-apple-system,system-ui,sans-serif;-webkit-text-size-adjust:100%}
#inst97 .f97{position:relative;width:min(460px,100%);max-height:100%;padding:3px;box-sizing:border-box;background:linear-gradient(135deg,#ff4fa3,#9b6bff 50%,#3fd0ff);clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px);filter:drop-shadow(0 0 14px #9b6bff88)}
#inst97 .c97{background:#201c33;color:#eef;max-height:calc(100vh - 40px);max-height:calc(100dvh - 40px);display:flex;flex-direction:column;padding:18px 18px 16px;box-sizing:border-box;clip-path:polygon(14px 0,calc(100% - 14px) 0,100% 14px,100% calc(100% - 14px),calc(100% - 14px) 100%,14px 100%,0 calc(100% - 14px),0 14px)}
#inst97 .m97{overflow:auto;-webkit-overflow-scrolling:touch;min-height:0;flex:1 1 auto}
#inst97 .h97{display:flex;gap:14px;align-items:center}
#inst97 .h97 img{width:60px;height:60px;border-radius:14px;flex:none;image-rendering:pixelated}
#inst97 h2{margin:0;font:600 22px/1.15 'Pixelify Sans',-apple-system,system-ui,sans-serif;letter-spacing:.02em}
#inst97 .w97{margin:12px 0 4px;font-size:16px;line-height:1.4;color:#cfd3ea}
#inst97 ol{list-style:none;margin:12px 0 0;padding:0;counter-reset:s97}
#inst97 li{counter-increment:s97;display:flex;gap:12px;align-items:center;padding:8px 0;border-top:1px dashed #ffffff1f}
#inst97 li:before{content:counter(s97);flex:none;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font:700 16px 'Pixelify Sans',system-ui;color:#201c33;background:#3fd0ff;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}
#inst97 li .p97{flex:none;min-width:44px;line-height:0}
#inst97 li img{width:44px!important;height:44px!important;border-radius:11px}
#inst97 li .t97{font-size:16px;line-height:1.3}
#inst97 .n97{margin-top:12px;padding:10px 12px;font-size:15px;line-height:1.35;background:#ffd23f1a;border-left:4px solid #ffd23f;color:#ffe9a6}
#inst97 .o97{margin-top:10px;font-size:15px;line-height:1.35;color:#ffd6e8}
#inst97 .ok97{margin-top:10px;font-size:15px;color:#9ff0c0;min-height:1px}
#inst97 .b97{display:flex;flex-direction:column;gap:10px;margin-top:14px;flex:none}
#inst97 button{font:600 18px/1.2 -apple-system,system-ui,sans-serif;padding:14px 16px;border:0;color:#fff;background:#2e2850;cursor:pointer;clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 8px,100% calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,0 calc(100% - 8px),0 8px)}
#inst97 button.pri97{background:linear-gradient(90deg,#ff4fa3,#9b6bff);}
#inst97 button.sec97{background:#3a3366}
#inst97 button.ch97{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:14px 16px}
#inst97 button.ch97 small{font:400 14px/1.3 -apple-system,system-ui,sans-serif;opacity:.85}
#inst97 .q97{margin:14px 0 2px;font:600 19px 'Pixelify Sans',-apple-system,system-ui,sans-serif}
#inst97 .s97{margin-top:12px;font-size:13px;color:#a9a4c9;text-align:center}
#arr97{position:fixed;z-index:2147483101;width:54px;height:54px;pointer-events:none;filter:drop-shadow(0 0 8px #ffd23f)}
#arr97.up{top:max(2px,env(safe-area-inset-top))}#arr97.down{bottom:max(2px,env(safe-area-inset-bottom))}
#arr97 svg{width:100%;height:100%}
#arr97.up svg{animation:u97 1s ease-in-out infinite}#arr97.down svg{animation:d97 1s ease-in-out infinite;transform:rotate(180deg)}
@keyframes u97{50%{transform:translateY(-8px)}}@keyframes d97{0%,100%{transform:rotate(180deg)}50%{transform:rotate(180deg) translateY(-8px)}}
@media (max-width:480px){#inst97 .c97{padding:14px 12px 12px}#inst97 .w97{font-size:15px}#inst97 li{gap:9px}#inst97 li .t97{font-size:15px}#inst97 h2{font-size:20px}#inst97 .h97 img{width:48px;height:48px}#inst97 button{padding:12px 14px;font-size:17px}}
@media (max-height:560px){#inst97 li{padding:5px 0}#inst97 .w97{font-size:15px}#inst97 h2{font-size:19px}}`;

  // Wo ist die Safari-Taste (Bildschirmrand, außerhalb der Seite)? iPad: oben rechts. iPhone: bis iOS 18 Teilen unten Mitte, ab iOS 26 „⋯“ unten rechts.
  function arrow() {
    if (!safari) return '';
    let cls = 'up', pos = 'right:' + (ios26 ? 70 : 104) + 'px';
    if (phone) { cls = 'down'; pos = ios26 ? 'right:14px' : 'left:calc(50% - 27px)'; }
    return `<div id="arr97" class="${cls}" style="${pos}"><svg viewBox="0 0 54 54"><path d="M27 4L8 26h12v22h14V26h12z" fill="#ffd23f" stroke="#201c33" stroke-width="3" stroke-linejoin="round"/></svg></div>`;
  }

  function steps() {
    const li = (pic, txt) => `<li><span class="p97">${pic}</span><span class="t97">${txt}</span></li>`;
    let h = '';
    if (ios26) h += li(PIC.dots(), esc(t('s26a'))) + li(PIC.share(), esc(t('s26b')));
    else h += li(PIC.share(), esc(t('sShare', phone ? t('wPhone') : t('wPad'))));
    h += li(PIC.home(), esc(t('sHome')));
    if (ios26) h += li(PIC.web(), esc(t('sWeb')));
    h += li(PIC.add(), esc(t('sAdd')));
    h += li(PIC.icon(), esc(t('sOpen')));
    return `<ol>${h}</ol>`;
  }
  const hasNotes = () => {
    try { if (window.N && N.allFiles) { const n = N.allFiles().length; LS.set('an_has', n > 3 ? '1' : '0'); return n > 3; } } catch (e) { }
    return LS.get('an_has') === '1';
  };
  const addr = () => location.href.replace(/[?&]inst=1/, '').replace(/\?(#|$)/, '$1');

  async function copyAddr(box) {
    const u = addr(); let ok = false;
    try { await navigator.clipboard.writeText(u); ok = true; } catch (e) { }
    if (!ok) { try { const ta = document.createElement('textarea'); ta.value = u; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, u.length); ok = document.execCommand('copy'); ta.remove(); } catch (e) { } }
    const o = box.querySelector('.ok97'); if (o) o.textContent = ok ? t('copied') : u; // nicht kopierbar -> Adresse zum Abschreiben zeigen
  }

  // opts: { auto: true (von selbst gezeigt), onClose: fn, closeLabel: 'back' | 'stay' | 'close' }
  function show(opts) {
    opts = opts || {};
    if (document.getElementById('inst97')) return;
    if (standalone()) { if (!opts.auto) toastOr(t('already')); if (opts.onClose) opts.onClose(); return; }
    if (!document.getElementById('inst97css')) { const s = document.createElement('style'); s.id = 'inst97css'; s.textContent = CSS; document.head.appendChild(s); }
    LS.set('an_inst_seen', '1');
    const head = `<div class="h97"><img src="${esc(iconSrc())}" alt=""><h2>${esc(ios || android ? t('title') : t('titleAny'))}</h2></div><div class="w97">${esc(t('why'))}</div>`;
    let body = '', btns = '';
    const closeTxt = t(opts.closeLabel || (opts.auto ? 'stay' : 'close'));
    if (ios && !safari) {
      body = `<div class="o97">${esc(t('other'))}</div><div class="ok97"></div>`;
      btns = (xSafariOk ? `<button class="pri97" data-a="saf">🧭 ${esc(t('openSaf'))}</button>` : '') + `<button class="${xSafariOk ? 'sec97' : 'pri97'}" data-a="copy">📋 ${esc(t('copy'))}</button>`;
      if (!inApp) btns += `<button data-a="x">${esc(closeTxt)}</button>`;
    } else if (ios) {
      body = steps() + (hasNotes() ? `<div class="n97">${esc(t('notes'))}</div>` : '');
      btns = `<button data-a="x">${esc(closeTxt)}</button>`;
    } else {
      body = (bip ? '' : `<div class="o97" style="color:#cfd3ea">${esc(android ? t('andMenu') : t('pcMenu'))}</div>`) + (hasNotes() ? `<div class="n97">${esc(t('notes'))}</div>` : '') + '<div class="ok97"></div>';
      btns = (bip ? `<button class="pri97" data-a="bip">📲 ${esc(t('andInst'))}</button>` : '') + `<button data-a="x">${esc(bip ? t('later') : closeTxt)}</button>`;
    }
    const foot = opts.auto && !inApp ? `<div class="s97">${esc(t('inSet'))}</div>` : '';
    const w = document.createElement('div'); w.id = 'inst97'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = `<div class="f97"><div class="c97"><div class="m97">${head}${body}${foot}</div><div class="b97">${btns}</div></div></div>` + (ios && safari ? arrow() : '');
    document.body.appendChild(w);
    const done = () => { LS.set('an_inst_off', '1'); w.remove(); if (opts.onClose) opts.onClose(); };
    w.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'x') done();
      else if (a === 'copy') copyAddr(w);
      else if (a === 'saf') {
        const u = addr(); location.href = 'x-safari-' + u;
        setTimeout(() => { if (document.visibilityState === 'visible' && document.getElementById('inst97')) { const o = w.querySelector('.ok97'); if (o) o.textContent = t('notOpened'); const c = w.querySelector('[data-a="copy"]'); if (c) c.className = 'pri97'; } }, 1600);
      } else if (a === 'bip' && bip) {
        const e = bip; e.prompt(); (e.userChoice || Promise.resolve({})).then(c => { if (c && c.outcome === 'accepted') { bip = null; window._bip40 = null; const o = w.querySelector('.ok97'); if (o) o.textContent = t('andDone'); setTimeout(done, 1400); } });
      }
    });
  }
  function toastOr(msg) { if (typeof toast === 'function') toast(msg); }

  // Soll das Fenster von selbst kommen? Nur im Browser, nicht vom Symbol, nur bis zum ersten Schließen.
  // Android ohne Systemangebot: nicht von selbst (Weg steht in ⚙). Wartet bis 1,5 s auf beforeinstallprompt.
  async function need() {
    if (standalone() || LS.get('an_inst_off') || window.NO_INST97) return false;
    if (ios) return true;
    if (android) { if (!bip) await new Promise(r => setTimeout(r, 1500)); return !!bip; }
    return false;
  }
  // Tür: Fenster zeigen (falls nötig) und warten, bis es zu ist.
  async function gate(opts) {
    const force = /[?&]inst=1/.test(location.search);
    if (force) { try { history.replaceState(null, '', addr()); } catch (e) { } }
    if (!force && !(await need())) return;
    await new Promise(r => show(Object.assign({ auto: !force, onClose: r }, opts || {})));
  }
  // App (hinter der Tür): Symbol muss die Tür-Adresse samt #k bekommen -> zur Tür mit ?inst=1. Sonst Fenster hier.
  function fromApp() {
    if (standalone()) { toastOr(t('already')); return; }
    hasNotes();
    // iOS: Symbol braucht die Tür-Adresse mit #k; „Пользоваться сразу“: an der Tür neu wählen
    if (behindDoor && (ios || LS.get('an_mode') === 'live')) { const pw = LS.get('an_pw'); location.href = '../?inst=1' + (pw ? '#k=' + encodeURIComponent(pw) : ''); return; }
    show({ closeLabel: 'close' });
  }
  // 0.97 (28.12, Maestro): beim Öffnen der Tür wählen – „Пользоваться сразу“ (live) oder „Скачать на устройство“ (keep). Vorher wird nichts geladen.
  function choose() {
    return new Promise(res => {
      if (!document.getElementById('inst97css')) { const st = document.createElement('style'); st.id = 'inst97css'; st.textContent = CSS; document.head.appendChild(st); }
      const w = document.createElement('div'); w.id = 'inst97'; w.className = 'choose97'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
      w.innerHTML = `<div class="f97"><div class="c97"><div class="m97"><div class="h97"><img src="${esc(iconSrc())}" alt=""><h2>Azubi Notes</h2></div><div class="q97">${esc(t('ask'))}</div></div>
        <div class="b97"><button class="ch97 pri97" data-m="live">▶ ${esc(t('live'))}<small>${esc(t('liveS'))}</small></button><button class="ch97 sec97" data-m="keep">⬇ ${esc(t('keep'))}<small>${esc(t('keepS'))}</small></button></div></div></div>`;
      document.body.appendChild(w);
      w.addEventListener('click', ev => { const b = ev.target.closest('button[data-m]'); if (!b) return; w.remove(); res(b.dataset.m); });
    });
  }
  window.AN_INSTALL = { show, need, gate, fromApp, choose, standalone, info: { ios, phone, android, inApp, otherBrowser, safari, ios26, osMaj, xSafariOk } };
  if (typeof installApp44 === 'function') window.installApp44 = fromApp; // ⚙ „📲 Symbol auf den Bildschirm“ und Startseite öffnen das neue Fenster
  hasNotes();
})();
