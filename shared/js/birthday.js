(function () {
    'use strict';

    // 1. SUPABASE KONFIGURATION
    const SUPABASE_URL = 'https://khainlzhocznvhysnabu.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_XG2m5idpwwRRCQQa-ESkIw_6Sq_mC22';

    const flickerBtn = document.getElementById('glaggle-bday-flicker');
    const countEl = document.getElementById('glaggle-bday-count');

    // Nur noch der Button ist Pflicht – kein Overlay mehr nötig
    if (!flickerBtn || !countEl) {
        console.warn('[Glaggle Birthday] Flicker-Button oder Zähler nicht im DOM gefunden.');
        return;
    }

    const GLAGGLE_COLORS = ['#70C4F7', '#2E94D1', '#4285F4', '#34A853', '#FBBC05', '#EA4335', '#FF6D00'];

    function fireConfetti() {
        if (typeof confetti !== 'function') return;
        confetti({
            colors: GLAGGLE_COLORS,
            zIndex: 100002,
            particleCount: 45,
            spread: 60,
            origin: { x: 0.5, y: 0.92 }
        });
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
        // Optimistisches UI-Update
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

    // 2. Button sichtbar machen (falls dein CSS ihn standardmäßig versteckt)
    flickerBtn.classList.add('is-visible');

    // 3. Klick-Event
    flickerBtn.addEventListener('click', () => {
        fireConfetti();
        incrementGlobalCount();
    });
})();
