(function () {
    'use strict';

    // 1. SUPABASE KONFIGURATION EINTRAGEN
    const SUPABASE_URL = 'https://khainlzhocznvhysnabu.supabase.co/rest/v1/';
    const SUPABASE_ANON_KEY = 'sb_publishable_XG2m5idpwwRRCQQa-ESkIw_6Sq_mC22';

    const overlay = document.getElementById('glaggle-bday-overlay');
    const flickerBtn = document.getElementById('glaggle-bday-flicker');
    const countEl = document.getElementById('glaggle-bday-count');

    if (!overlay || !flickerBtn) return;

const GLAGGLE_COLORS = ['#70C4F7', '#2E94D1', '#4285F4', '#34A853', '#FBBC05', '#EA4335', '#FF6D00'];

function fireConfetti(bigBurst = false) {
    if (typeof confetti !== 'function') return;

    const base = {
        colors: GLAGGLE_COLORS,
        zIndex: 100002,
        spread: 70
    };

    if (bigBurst) {
        confetti({ ...base, particleCount: 70, angle: 60, origin: { x: 0.12, y: 0.7 } });
        confetti({ ...base, particleCount: 95, angle: 90, origin: { x: 0.5, y: 0.6 } });
        confetti({ ...base, particleCount: 70, angle: 120, origin: { x: 0.88, y: 0.7 } });
    } else {
        confetti({
            ...base,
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
