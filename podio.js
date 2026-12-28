(() => {
  // Stili del podio integrati nel tema natalizio del sito
  const style = document.createElement('style');
  style.textContent = `
    .xp-podium-wrapper {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 18px;
      margin: 20px auto;
      flex-wrap: wrap;
      max-width: 960px;
    }
    .xp-side-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 200px;
      opacity: 0;
      transform: translateY(15px);
      transition: all 0.7s ease;
    }
    .xp-side-list.visible {
      opacity: 1;
      transform: translateY(0);
    }
    .xp-side-row {
      background: #fff8e7;
      border: 2px solid #e2c07d;
      border-radius: 10px;
      padding: 8px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.95rem;
      box-shadow: 0 2px 5px rgba(0,0,0,0.08);
    }
    .xp-podium-stage {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 10px;
      min-height: 270px;
      padding-top: 35px;
    }
    .xp-spot {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 115px;
      opacity: 0;
      transform: translateY(40px) scale(0.85);
      transition: all 0.65s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .xp-spot.reveal {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    .xp-avatar { font-size: 2rem; line-height: 1.1; }
    .xp-name { font-weight: bold; font-size: 0.95rem; text-align: center; word-break: break-word; }
    .xp-score { font-size: 0.8rem; color: #7c2d12; font-weight: 600; margin-bottom: 6px; }
    .xp-step {
      width: 100%;
      border-radius: 10px 10px 0 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      font-weight: 900;
      color: #fff;
      text-shadow: 0 2px 4px rgba(0,0,0,0.3);
    }
    .xp-second .xp-step { height: 115px; background: linear-gradient(180deg, #94a3b8, #64748b); }
    .xp-first .xp-step { height: 160px; background: linear-gradient(180deg, #facc15, #ca8a04); box-shadow: 0 0 18px rgba(250,204,21,0.5); }
    .xp-third .xp-step { height: 85px; background: linear-gradient(180deg, #d97706, #92400e); }
    .xp-particle {
      position: fixed;
      pointer-events: none;
      font-size: 1.6rem;
      z-index: 9999;
      animation: xpFly 1.7s ease-out forwards;
    }
    @keyframes xpFly {
      0% { opacity: 1; transform: translate(0, 0) scale(0.5) rotate(0deg); }
      100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(1.3) rotate(360deg); }
    }
  `;
  document.head.appendChild(style);

  function spawnEmojis(el, emojis, count) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + 30;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'xp-particle';
      p.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.setProperty('--tx', ((Math.random() - 0.5) * 260) + 'px');
      p.style.setProperty('--ty', (-Math.random() * 170 - 60) + 'px');
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1700);
    }
  }

  async function initPodium() {
    // Cerca il titolo della classifica nella pagina
    const headings = Array.from(document.querySelectorAll('h2, h3'));
    const targetHeading = headings.find(h => h.textContent.includes('Classifica dei giocatori'));
    if (!targetHeading) return;

    // Crea il contenitore del podio subito sotto il titolo
    let container = document.getElementById('xp-podium-root');
    if (!container) {
      container = document.createElement('div');
      container.id = 'xp-podium-root';
      targetHeading.after(container);
      // Nasconde la vecchia lista testuale se presente subito dopo
      const nextEl = container.nextElementSibling;
      if (nextEl && (nextEl.tagName === 'UL' || nextEl.tagName === 'OL' || nextEl.id?.includes('rank') || nextEl.id?.includes('leader'))) {
        nextEl.style.display = 'none';
      }
    }

    let players = [];
    try {
      const res = await fetch('/api/activity?leaderboard=1');
      if (res.ok) {
        const data = await res.json();
        players = data.leaderboard || [];
      }
    } catch (e) {
      console.warn('Errore caricamento podio', e);
    }

    if (players.length === 0) {
      container.innerHTML = '<p style="text-align:center;">🎄 Nessun giocatore in classifica ancora!</p>';
      return;
    }

    const p1 = players[0] || { name: '-', avatar: '🎅', xp: 0 };
    const p2 = players[1] || { name: '-', avatar: '🦌', xp: 0 };
    const p3 = players[2] || { name: '-', avatar: '⛄', xp: 0 };

    container.innerHTML = `
      <div class="xp-podium-wrapper">
        <div class="xp-side-list" id="xp-left-list"></div>
        <div class="xp-podium-stage">
          <div class="xp-spot xp-second" id="xp-spot-2">
            <div class="xp-avatar">🥈 ${p2.avatar}</div>
            <div class="xp-name">${p2.name}</div>
            <div class="xp-score">✨ ${p2.xp} XP</div>
            <div class="xp-step">2°</div>
          </div>
          <div class="xp-spot xp-first" id="xp-spot-1">
            <div class="xp-avatar">👑 ${p1.avatar}</div>
            <div class="xp-name">${p1.name}</div>
            <div class="xp-score">✨ ${p1.xp} XP</div>
            <div class="xp-step">1°</div>
          </div>
          <div class="xp-spot xp-third" id="xp-spot-3">
            <div class="xp-avatar">🥉 ${p3.avatar}</div>
            <div class="xp-name">${p3.name}</div>
            <div class="xp-score">✨ ${p3.xp} XP</div>
            <div class="xp-step">3°</div>
          </div>
        </div>
        <div class="xp-side-list" id="xp-right-list"></div>
      </div>
    `;

    const leftList = document.getElementById('xp-left-list');
    const rightList = document.getElementById('xp-right-list');

    players.slice(3).forEach((pl, idx) => {
      const rank = idx + 4;
      const row = document.createElement('div');
      row.className = 'xp-side-row';
      row.innerHTML = `<span><strong>#${rank}</strong> ${pl.avatar} ${pl.name}</span><span>✨ ${pl.xp} XP</span>`;
      if (rank % 2 === 0) leftList.appendChild(row);
      else rightList.appendChild(row);
    });

    // Sequenza animazione: 3° (destra) -> 2° (sinistra) -> 1° (centro) -> Laterali
    setTimeout(() => {
      const s3 = document.getElementById('xp-spot-3');
      s3?.classList.add('reveal');
      spawnEmojis(s3, ['🎉', '🎊', '✨'], 18);
    }, 400);

    setTimeout(() => {
      const s2 = document.getElementById('xp-spot-2');
      s2?.classList.add('reveal');
      spawnEmojis(s2, ['🎉', '🎊', '✨', '💫'], 22);
    }, 1500);

    setTimeout(() => {
      const s1 = document.getElementById('xp-spot-1');
      s1?.classList.add('reveal');
      spawnEmojis(s1, ['🏆', '🥇', '🎉', '🎊', '👑', '✨'], 35);
    }, 2700);

    setTimeout(() => {
      leftList?.classList.add('visible');
      rightList?.classList.add('visible');
    }, 3600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPodium);
  } else {
    initPodium();
  }
})();
