(function () {
    'use strict';

    // 1. SUPABASE KONFIGURATION EINTRAGEN
    const SUPABASE_URL = 'https://khainlzhocznvhysnabu.supabase.co/rest/v1/';
    const SUPABASE_ANON_KEY = 'sb_publishable_XG2m5idpwwRRCQQa-ESkIw_6Sq_mC22';

    const overlay = document.getElementById('glaggle-bday-overlay');
    const flickerBtn = document.getElementById('glaggle-bday-flicker');
    const countEl = document.getElementById('glaggle-bday-count');

    if (!overlay || !flickerBtn) return;

    // Sicherstellen, dass Konfetti immer ÜBER dem Overlay liegt
    function fireConfetti(bigBurst = false) {
        if (typeof confetti !== 'function') return;

        const defaults = { zIndex: 99999, spread: 70, origin: { y: 0.65 } };

        if (bigBurst) {
            // Großer Schwarm für den Start (links, mitte, rechts)
            confetti({ ...defaults, particleCount: 70, angle: 60, origin: { x: 0.1, y: 0.7 } });
            confetti({ ...defaults, particleCount: 90, angle: 90, origin: { x: 0.5, y: 0.6 } });
            confetti({ ...defaults, particleCount: 70, angle: 120, origin: { x: 0.9, y: 0.7 } });
        } else {
            // Kleinerer Schuss beim Klick auf den Flicker unten
            confetti({
                ...defaults,
                particleCount: 45,
                spread: 60,
                origin: { x: 0.5, y: 0.92 }
            });
        }
    }

    // --- Supabase REST Helfer (kein extra SDK nötig) ---
    async function fetchGlobalCount() {
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/glaggle_stats?id=eq.birthday_1yr&select=count`, {
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
                }
            });
            const data = await res.json();
            if (data && data[0] && typeof data[0].count === 'number') {
                countEl.textContent = data[0].count.toLocaleString('de-DE');
            }
        } catch (err) {
            console.warn('[Glaggle Birthday] Zähler konnte nicht geladen werden:', err);
        }
    }

    async function incrementGlobalCount() {
        // Optimistisches UI-Update (fühlt sich sofort reaktiv an)
        const current = parseInt(countEl.textContent.replace(/\D/g, ''), 10) || 0;
        countEl.textContent = (current + 1).toLocaleString('de-DE');

        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_birthday_counter`, {
                method: 'POST',
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                    'Content-Type': 'application/json'
                }
            });
            const newCount = await res.json();
            if (typeof newCount === 'number') {
                countEl.textContent = newCount.toLocaleString('de-DE');
            }
        } catch (err) {
            console.warn('[Glaggle Birthday] Klick konnte nicht gespeichert werden:', err);
        }
    }

    // --- Ablaufsteuerung ---
    // 1. Zähler im Hintergrund laden
    fetchGlobalCount();

    // 2. Direkt beim Laden Konfetti starten
    fireConfetti(true);
    setTimeout(() => fireConfetti(true), 800); // Zweite Welle nach 0.8s

    // 3. Nach 3 Sekunden Overlay ausblenden & Flicker unten anzeigen
    setTimeout(() => {
        overlay.classList.add('is-hidden');
        flickerBtn.classList.add('is-visible');

        // Overlay nach Ausblend-Animation komplett aus dem DOM entfernen
        setTimeout(() => overlay.remove(), 700);
    }, 3000);

    // 4. Klick-Event für den dauerhaften Flicker unten
    flickerBtn.addEventListener('click', () => {
        fireConfetti(false);
        incrementGlobalCount();
    });
})();
