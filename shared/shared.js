/* =========================================================
   GLAGGLE SHARED LOADER
   ---------------------------------------------------------
   Einbinden (auf jeder Seite, am Ende von <body>):

   <script src="/shared/shared.js"
           data-features="navbar,design,voice"></script>

   Verfügbare Features:
     navbar       Navbar + Sidebar + Login-Bereich
     design       Theme, Musik, Hintergrund (hängt sich in die Sidebar)
     smart-mouse  Smart Cursor
     voice        Glaggle Assistant

   Pro Feature passiert in dieser Reihenfolge:
     Abhängigkeiten -> HTML einfügen (components/*.html) + CSS -> JS

   Abhängigkeiten werden automatisch aufgelöst.
   ========================================================= */
/* Hauptseite erkennen */
(function () {
    const p = location.pathname.replace(/\/+$/, '').toLowerCase();
    const isHome = p === '' || p === '/index' || p === '/index.html';
    if (isHome) document.documentElement.classList.add('is-home');
})();
/* ---- */
(function () {
    'use strict';

    if (window.Glaggle && window.Glaggle.ready) return; // nie doppelt laden

    // ---- Konfiguration -------------------------------------------------
    const script  = document.currentScript;
    const BASE    = script.src.replace(/[^/]*$/, '');          // Ordner von shared.js
    let VERSION = localStorage.getItem('glaggle_v') || script.dataset.version || '1';       // Fallback; echte Version steht in version.json
    const wanted  = (script.dataset.features || 'navbar')
                      .split(',').map(s => s.trim()).filter(Boolean);

    // Jedes Feature:
    //   deps: welche Features vorher geladen werden müssen
    //   html: [Datei, Ziel-Selektor, Position] -> wird per fetch geholt und eingefügt (VOR dem JS)
    //   css / js: Dateien (relativ zu shared.js, oder absolut mit / bzw. https://)
    // Position = insertAdjacentHTML: 'afterbegin' | 'beforeend' | 'beforebegin' | 'afterend'
    const FEATURES = {
        core: {
            deps: [],
            html: [['components/core.html', 'body', 'afterbegin']],          // Preloader, Hintergrund, Back-to-Top
            css:  ['css/base.css'],
           js:  ['js/core.js']
        },
        navbar: {
            deps: ['core'],
            html: [['components/navbar.html', 'body', 'beforeend']],         // Navbar, Sidebar, Overlay
            css:  ['css/navbar.css'],
        },
        design: {
            deps: ['navbar', 'smart-mouse'],   // Maus-Button sitzt im Design-Panel
            html: [['components/design-panel.html', '.sidebar-content', 'beforeend']],
            css:  ['css/design.css'],
            js:   ['js/theme.js', 'js/music.js', 'js/background.js']
        },
        'smart-mouse': {
            deps: ['core'],
            html: [['components/smart-mouse.html', 'body', 'afterbegin']],
            css:  ['css/smart-mouse.css'],
            js:   ['js/smart-mouse.js']
        },
       birthday: {
            deps: ['core'],
            html: [['components/birthday.html', 'body', 'beforeend']],
            css:  ['css/birthday.css'],
            js:   [
                'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js',
                'js/birthday.js'
            ]
        },
        voice: {
            deps: ['design', 'smart-mouse'],   // Voice ruft applyTheme, setBgMode, glaggleAudio, enableSmartMouse auf
            html: [['components/voice-assistant.html', 'body', 'beforeend']],
            css:  ['css/voice.css'],
            js:   ['js/voice-assistant.js']
        }
    };

    // ---- Hilfsfunktionen -----------------------------------------------
    const loaded = new Set();     // bereits geladene URLs
    const done   = new Set();     // bereits fertig geladene Features

    function resolve(path) {
        const abs = /^(https?:)?\/\//.test(path) || path.startsWith('/');
        const url = abs ? path : BASE + path;
        // Cache-Busting nur für eigene Dateien
        return (abs && !path.startsWith('/')) ? url
             : url + (url.includes('?') ? '&' : '?') + 'v=' + VERSION;
    }

    function loadCSS(path) {
        const url = resolve(path);
        if (loaded.has(url)) return Promise.resolve();
        loaded.add(url);
        return new Promise(res => {
            const l = document.createElement('link');
            l.rel = 'stylesheet';
            l.href = url;
            l.onload = l.onerror = () => res();   // CSS-Fehler sollen die Seite nicht blockieren
            document.head.appendChild(l);
        });
    }

    async function loadHTML([file, target, position]) {
        const url = resolve(file);
        if (loaded.has(url)) return;
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTML nicht gefunden: ' + url + ' (' + res.status + ')');
        const html = await res.text();
        const el = document.querySelector(target);
        if (!el) throw new Error('Ziel "' + target + '" existiert nicht für ' + file);
        el.insertAdjacentHTML(position || 'beforeend', html);
        loaded.add(url);   // erst nach Erfolg merken, sonst wird ein Retry übersprungen
        // Hinweis: <script> innerhalb der HTML-Dateien wird NICHT ausgeführt -> Logik gehört in js/
    }

    function loadJS(path) {
        const url = resolve(path);
        if (loaded.has(url)) return Promise.resolve();
        loaded.add(url);
        return new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = url;
            s.async = false;                       // Reihenfolge beibehalten
            s.onload = () => res();
            s.onerror = () => rej(new Error('Konnte nicht laden: ' + url));
            document.body.appendChild(s);
        });
    }

const pending = {};
    function loadFeature(name) {
        if (done.has(name)) return Promise.resolve();
        if (!pending[name]) {
            pending[name] = runFeature(name).finally(() => {
                delete pending[name];
            });
        }
        return pending[name];
    }

    async function runFeature(name) {
        if (done.has(name)) return;
        const f = FEATURES[name];
        if (!f) { console.warn('[Glaggle] Unbekanntes Feature:', name); return; }

        // 1. Abhängigkeiten zuerst (nacheinander, damit die Reihenfolge stimmt)
        for (const dep of f.deps) await loadFeature(dep);

        // 2. HTML einfügen (nacheinander) + CSS parallel, danach JS nacheinander
        const cssDone = Promise.all((f.css || []).map(loadCSS));
        for (const h of (f.html || [])) {
    for (let attempt = 1; attempt <= 3; attempt++) {
        try { await loadHTML(h); break; }
        catch (err) {
            if (attempt === 3) throw err;
            console.warn(`[Glaggle] HTML-Load Versuch ${attempt} fehlgeschlagen, retry:`, h[0]);
            await new Promise(r => setTimeout(r, 400 * attempt));
        }
    }
}
        await cssDone;
        for (const file of (f.js || [])) await loadJS(file);

        done.add(name);
        document.dispatchEvent(new CustomEvent('glaggle:feature', { detail: name }));
    }

    function domReady() {
        return document.readyState === 'loading'
            ? new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }))
            : Promise.resolve();
    }

    // ---- Preloader ------------------------------------------------------
    // Wird IMMER ausgeblendet, egal ob ein Feature fehlgeschlagen ist.
    // Unabhängig von CSS: Inline-Styles + Entfernen nach dem Ausblenden.
    function hidePreloader() {
        document.querySelectorAll('#preloader').forEach(p => {
            p.classList.add('preloader-hidden');
            p.style.transition = 'opacity .5s ease';
            p.style.opacity = '0';
            p.style.pointerEvents = 'none';
            setTimeout(() => p.remove(), 600);
        });
    }
// ---- Start ---------------------------------------------------------
    const ready = (async () => {
        try {
            await domReady();
            // Version im Hintergrund prüfen (blockiert nichts). Neue Version greift beim nächsten Aufruf.
            fetch(BASE + 'version.json', { cache: 'no-store' })
                .then(r => r.ok ? r.json() : null)
                .then(j => { if (j && j.v) localStorage.setItem('glaggle_v', String(j.v)); })
                .catch(() => {});

            try { await loadFeature('core'); }
            catch (err) { console.error('[Glaggle] core', err); }

            // Automatisches Laden von birthday (ohne data-features="birthday")
            try { await loadFeature('birthday'); }
            catch (err) { console.error('[Glaggle] birthday auto-load fehlgeschlagen:', err); }

            for (const name of wanted) {
                if (name === 'birthday') continue; // schon automatisch geladen
                try { await loadFeature(name); }
                catch (err) { console.error('[Glaggle]', name, err); }
            }
            document.dispatchEvent(new CustomEvent('glaggle:ready', { detail: [...done] }));
            return [...done];
        } finally {
            setTimeout(hidePreloader, 300);
        }
    })();
    setTimeout(hidePreloader, 10000);   // Notausgang, falls irgendetwas hängt

    // Öffentliche API: Glaggle.ready.then(...) oder Glaggle.has('voice')
    window.Glaggle = {
        ready,
        has: name => done.has(name),
        load: loadFeature            // Feature später nachladen: Glaggle.load('voice')
    };
})();
