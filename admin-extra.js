// Funzioni amministrative extra + Tabella dettagliata + Selezione multipla giocatori
(() => {
  const $ = id => document.getElementById(id);
  const results = $('results'), load = $('load'), start = $('start');
  if (!results || !load || !start) return;

  const tableBox = document.createElement('section');
  tableBox.style.cssText = 'padding:14px;background:#fff9e9;border:2px solid #d6b35f;border-radius:12px;margin-top:14px;overflow-x:auto;';
  tableBox.hidden = true;

  const box = document.createElement('section');
  box.style.cssText = 'padding:14px;background:#fff1cf;border:2px solid #d6b35f;border-radius:12px;margin-top:14px';

  const title = document.createElement('h3');
  title.textContent = '👑 Gestione risposte e Premi Speciali XP';

  // SEZIONE 1: SELEZIONE MULTIPLA GIOCATORI
  const label = document.createElement('label');
  label.textContent = '1️⃣ Seleziona uno o più giocatori:';

  const selActions = document.createElement('div');
  selActions.style.cssText = 'display:flex;gap:8px;margin:6px 0;';
  const btnAll = document.createElement('button');
  btnAll.type = 'button';
  btnAll.textContent = '☑️ Seleziona tutti';
  btnAll.style.cssText = 'font-size:0.85rem;padding:6px 10px;margin:0;background:#7c2d12;border-color:#d6b35f;';
  const btnNone = document.createElement('button');
  btnNone.type = 'button';
  btnNone.textContent = '⬜ Deseleziona tutti';
  btnNone.style.cssText = 'font-size:0.85rem;padding:6px 10px;margin:0;background:#7c2d12;border-color:#d6b35f;';
  selActions.append(btnAll, btnNone);

  const chooseList = document.createElement('div');
  chooseList.style.cssText = 'display:flex;flex-direction:column;gap:6px;background:#fff9e9;border:2px solid #d6b35f;border-radius:8px;padding:10px;max-height:220px;overflow-y:auto;margin-bottom:8px;';

  btnAll.addEventListener('click', () => {
    chooseList.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = true; });
  });
  btnNone.addEventListener('click', () => {
    chooseList.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
  });

  function getSelectedPlayers() {
    return Array.from(chooseList.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
  }

  // SEZIONE 2: PULSANTI RAPIDI PREMI SPECIALI
  const quickTitle = document.createElement('label');
  quickTitle.textContent = '2️⃣ Assegna un Premio Speciale ai selezionati con un clic:';
  quickTitle.style.marginTop = '12px';

  const quickWrap = document.createElement('div');
  quickWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px;';

  const quickBonuses = [
    { label: '⚡ Primo della giornata (+150 XP)', amount: 150, desc: 'il premio Fulmine del Polo Nord (+150 XP)' },
    { label: '🤒 Giocato da ammalato (+250 XP)', amount: 250, desc: 'il premio Eroe sotto le Coperte (+250 XP)' },
    { label: '📅 Zero arretrati (+300 XP)', amount: 300, desc: 'il premio Sempre sul Pezzo (+300 XP)' },
    { label: '🎯 Tutto al primo colpo (+100 XP)', amount: 100, desc: 'il premio Mai una Sbagliata (+100 XP)' },
    { label: '🌅 Mattiniero (+100 XP)', amount: 100, desc: 'il premio Mattiniero di Natale (+100 XP)' },
    { label: '🦉 Gufo della mezzanotte (+100 XP)', amount: 100, desc: 'il premio Gufo della Mezzanotte (+100 XP)' },
    { label: '🎄 Spirito natalizio (+150 XP)', amount: 150, desc: 'il premio Spirito Natalizio (+150 XP)' },
    { label: '🚀 Rimonta epica (+200 XP)', amount: 200, desc: 'il premio Rimonta Epica (+200 XP)' }
  ];

  quickBonuses.forEach(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = item.label;
    btn.style.cssText = 'font-size:0.9rem;padding:8px 12px;margin:0;background:#173d2e;border-color:#d6b35f;';
    btn.addEventListener('click', () => send('bonus', { amount: item.amount }, item.desc));
    quickWrap.append(btn);
  });

  // SEZIONE 3: BONUS MANUALE
  const xpLabel = document.createElement('label');
  xpLabel.textContent = '3️⃣ Oppure assegna XP bonus personalizzati ai selezionati (1-10000)';
  const manualWrap = document.createElement('div');
  manualWrap.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;';
  const amount = document.createElement('input');
  amount.type = 'number'; amount.min = '1'; amount.max = '10000'; amount.value = '100'; amount.style.maxWidth = '130px';
  const bonus = document.createElement('button');
  bonus.type = 'button'; bonus.textContent = '⭐ Assegna XP manuali';
  manualWrap.append(amount, bonus);

  // SEZIONE 4: AZZERA RISPOSTE
  const dayLabel = document.createElement('label');
  dayLabel.textContent = '4️⃣ Azzera risposte di una giornata per i selezionati';
  const resetWrap = document.createElement('div');
  resetWrap.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
  const day = document.createElement('select');
  day.style.cssText = 'font:inherit;padding:8px;max-width:100%;border-radius:8px;';
  const all = document.createElement('option'); all.value = 'all'; all.textContent = 'Tutte le giornate'; day.append(all);
  const dates = [ ...Array.from({length:7},(_,i)=>'2026-12-'+String(25+i)), ...Array.from({length:5},(_,i)=>'2027-01-0'+(i+1)) ];
  dates.forEach(d => { const o = document.createElement('option'); o.value = d; o.textContent = d; day.append(o); });
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = '🗑️ Azzera risposte';
  resetWrap.append(day, reset);

  const status = document.createElement('p');
  status.style.fontWeight = 'bold';
  status.setAttribute('aria-live', 'polite');

  box.append(title, label, selActions, chooseList, quickTitle, quickWrap, xpLabel, manualWrap, dayLabel, resetWrap, status);
  results.after(tableBox, box);
  box.hidden = true;

  async function send(action, extra, customDesc) {
    const selectedNames = getSelectedPlayers();
    if (!selectedNames.length) {
      status.textContent = '⚠️ Seleziona almeno un giocatore prima di procedere!';
      return;
    }
    const namesLabel = selectedNames.join(', ');
    const description = customDesc
      ? 'assegnare ' + customDesc + ' a: ' + namesLabel
      : action === 'reset'
        ? 'azzerare ' + (extra.day === 'all' ? 'tutte le giornate' : extra.day) + ' per: ' + namesLabel
        : 'assegnare ' + extra.amount + ' XP a: ' + namesLabel;
    if (!confirm('Vuoi davvero ' + description + '?')) return;

    status.textContent = '⏳ Salvataggio in corso per ' + selectedNames.length + ' giocatori...';
    try {
      for (const name of selectedNames) {
        const r = await fetch('/api/admin', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + $('secret').value },
          body: JSON.stringify({ name, action, ...extra })
        });
        const j = await r.json();
        if (!r.ok) throw Error(name + ': ' + (j.error || 'Errore server'));
      }
      status.textContent = '✅ Operazione completata con successo per: ' + namesLabel + '!';
      load.click();
      if (typeof window.renderPublicXpBoard === 'function') window.renderPublicXpBoard();
    } catch (e) {
      status.textContent = '⚠️ ' + e.message;
    }
  }

  reset.addEventListener('click', () => send('reset', { day: day.value }));
  bonus.addEventListener('click', () => {
    const n = Number(amount.value);
    if (!Number.isInteger(n) || n < 1 || n > 10000) { status.textContent = 'Inserisci da 1 a 10000 XP'; return; }
    send('bonus', { amount: n });
  });
    function renderAdminDetailTable(players) {
    tableBox.replaceChildren();
    if (!players.length) { tableBox.hidden = true; return; }

    const h = document.createElement('h3');
    h.textContent = '📊 Registro Giornate, Puntualità, Orari ed Errori';
    const note = document.createElement('p');
    note.style.cssText = 'font-size:0.85rem;margin-top:0;color:#5c4d3c;';
    note.textContent = '⚡ = Primo a completare • 📅 In giornata = Fatto il giorno stesso • ⏳ Ritardo = Fatto dopo • 🎯 = 0 errori';

    const firstByDate = {};
    dates.forEach(d => {
      let earliestTime = Infinity;
      let winnerName = null;
      players.forEach(p => {
        const ts = p.completedAt?.[d] ? new Date(p.completedAt[d]).getTime() : NaN;
        if (!Number.isNaN(ts) && ts < earliestTime) {
          earliestTime = ts;
          winnerName = p.name;
        }
      });
      if (winnerName) firstByDate[d] = winnerName;
    });

    const table = document.createElement('table');
    table.style.cssText = 'width:100%;border-collapse:collapse;font-size:0.85rem;text-align:center;';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    headRow.style.background = '#ffe4a3';
    const thPlayer = document.createElement('th');
    thPlayer.textContent = 'Giocatore';
    thPlayer.style.cssText = 'padding:8px;border:1px solid #d6b35f;position:sticky;left:0;background:#ffe4a3;z-index:1;';
    headRow.append(thPlayer);

    dates.forEach(d => {
      const th = document.createElement('th');
      th.textContent = d.slice(8, 10) + '/' + d.slice(5, 7);
      th.style.cssText = 'padding:8px;border:1px solid #d6b35f;min-width:105px;';
      headRow.append(th);
    });
    thead.append(headRow);
    table.append(thead);

    const tbody = document.createElement('tbody');
    players.forEach(p => {
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.style.cssText = 'padding:8px;border:1px solid #d6b35f;font-weight:bold;text-align:left;position:sticky;left:0;background:#fff9e9;';
      const totalErrs = Object.keys(p.errors || {}).filter(k => p.errors[k]).length;
      tdName.innerHTML = `${p.avatar || '🎅'} ${p.name}<br><span style="font-size:0.75rem;font-weight:normal;color:#7c2d12;">Tot. errori: ${totalErrs}</span>`;
      tr.append(tdName);

      const completedSet = new Set(p.completed || []);
      dates.forEach(d => {
        const td = document.createElement('td');
        td.style.cssText = 'padding:6px;border:1px solid #d6b35f;vertical-align:middle;';
        const errCount = [0, 1, 2].filter(st => p.errors && p.errors[d + ':' + st]).length;

        if (completedSet.has(d)) {
          const isFirst = firstByDate[d] === p.name;
          let timeStr = 'Fatto';
          let timingBadge = '<div style="font-size:0.75rem;color:#4b5563;">🕒 Orario n.d.</div>';
          let isLate = false;

          if (p.completedAt?.[d]) {
            const dt = new Date(p.completedAt[d]);
            if (!Number.isNaN(dt.getTime())) {
              timeStr = dt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
              const doneDate = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
              const shortDay = String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0');
              if (doneDate === d) {
                timingBadge = '<div style="font-size:0.75rem;font-weight:bold;color:#15803d;">📅 In giornata</div>';
              } else {
                isLate = true;
                timingBadge = `<div style="font-size:0.75rem;font-weight:bold;color:#c2410c;">⏳ Ritardo (${shortDay})</div>`;
              }
            }
          }

          td.style.background = isFirst ? '#fef08a' : isLate ? '#ffedd5' : '#dcfce7';
          td.innerHTML =
            (isFirst ? '<div style="font-weight:bold;color:#b45309;">⚡ 1°!</div>' : '') +
            `<div>✅ ${timeStr}</div>` +
            timingBadge +
            `<div style="font-size:0.75rem;color:${errCount ? '#b91c1c' : '#15803d'};">${errCount ? '❌ ' + errCount + ' err.' : '🎯 0 err.'}</div>`;
        } else {
          const stage = p.stages?.[d] || 0;
          if (stage > 0 || errCount > 0) {
            td.style.background = '#fef9c3';
            td.innerHTML = `<div>🧩 Prova ${stage + 1}/3</div>` + (errCount ? `<div style="font-size:0.75rem;color:#b91c1c;">❌ ${errCount} err.</div>` : '');
          } else {
            td.textContent = '—';
            td.style.color = '#9ca3af';
          }
        }
        tr.append(td);
      });
      tbody.append(tr);
    });

    table.append(tbody);
    tableBox.append(h, note, table);
    tableBox.hidden = false;
  }

  load.addEventListener('click', async () => {
    const prevChecked = new Set(getSelectedPlayers());
    box.hidden = true;
    tableBox.hidden = true;
    try {
      const r = await fetch('/api/admin', { headers: { Authorization: 'Bearer ' + $('secret').value } });
      if (!r.ok) return;
      const j = await r.json();
      const players = j.players || [];
      renderAdminDetailTable(players);

      chooseList.replaceChildren();
      players.forEach(p => {
        const gameXP = typeof p.xp === 'number' ? p.xp : ((p.completed?.length || 0) * 400);
        const bonusXP = Number(p.bonusXP) || 0;
        const totalXP = gameXP + bonusXP;

        const rowLabel = document.createElement('label');
        rowLabel.style.cssText = 'display:flex;align-items:center;gap:8px;margin:0;padding:4px 6px;border-radius:6px;cursor:pointer;font-weight:normal;';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.value = p.name;
        cb.checked = prevChecked.has(p.name);
        cb.style.cssText = 'width:18px;height:18px;margin:0;cursor:pointer;';

        const textSpan = document.createElement('span');
        textSpan.innerHTML = `<strong>${p.avatar || '🎅'} ${p.name}</strong> • ${totalXP} XP totali (${gameXP} gioco + ${bonusXP} bonus)`;

        rowLabel.append(cb, textSpan);
        chooseList.append(rowLabel);
      });
      box.hidden = false;
    } catch (e) {
      console.warn(e);
    }
  });

  start.addEventListener('click', async () => {
    const name = $('name').value.trim();
    if (name.length < 2) return;
    try {
      const r = await fetch('/api/activity?name=' + encodeURIComponent(name));
      if (!r.ok) return;
      const j = await r.json();
      const resetKey = 'natale-last-reset-' + name.toLowerCase();
      const last = Number(localStorage.getItem(resetKey) || 0);
      if (Number(j.resetVersion) > last) {
        const completed = new Set(j.completed || []);
        const key = 'natale-2026-' + name.toLowerCase();
        const existing = JSON.parse(localStorage.getItem(key) || '{}');
        for (const date of Object.keys(existing)) if (!completed.has(date)) {
          delete existing[date];
          localStorage.removeItem('natale-stage-' + name.toLowerCase() + '-' + date);
        }
        localStorage.setItem(key, JSON.stringify(existing));
        localStorage.setItem(resetKey, String(j.resetVersion));
        if (typeof player !== 'undefined' && player.toLowerCase() === name.toLowerCase()) { progress = existing; render(); }
      }
      let display = $('bonusXPDisplay');
      if (!display) { display = document.createElement('p'); display.id = 'bonusXPDisplay'; display.style.fontWeight = 'bold'; $('medal').after(display); }
      display.textContent = '🎁 XP bonus dell’amministratore: ' + (j.bonusXP || 0);
    } catch (e) { console.warn('Sincronizzazione non disponibile', e); }
  });
})();

