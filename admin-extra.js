// Funzioni amministrative extra, da includere dopo lo script principale.
(() => {
  const $ = id => document.getElementById(id);
  const results = $('results'), load = $('load'), start = $('start');
  if (!results || !load || !start) return;

  const box = document.createElement('section');
  box.style.cssText = 'padding:12px;background:#fff1cf;border-radius:10px;margin-top:14px';
  const title = document.createElement('h3'); title.textContent = '👑 Gestione risposte e XP bonus';
  const label = document.createElement('label'); label.textContent = 'Giocatore';
  const choose = document.createElement('select'); choose.style.cssText = 'font:inherit;padding:8px;max-width:100%';
  const dayLabel = document.createElement('label'); dayLabel.textContent = 'Giornata da azzerare';
  const day = document.createElement('select'); day.style.cssText = 'font:inherit;padding:8px;max-width:100%';
  const all = document.createElement('option'); all.value='all'; all.textContent='Tutte le giornate'; day.append(all);
  const dates = [ ...Array.from({length:7},(_,i)=>'2026-12-'+String(25+i)), ...Array.from({length:5},(_,i)=>'2027-01-0'+(i+1)) ];
  dates.forEach(d => { const o=document.createElement('option');o.value=d;o.textContent=d;day.append(o); });
  const reset = document.createElement('button'); reset.type='button';reset.textContent='🗑️ Azzera risposte';
  const xpLabel=document.createElement('label');xpLabel.textContent='XP bonus da aggiungere (1-10000)';
  const amount=document.createElement('input');amount.type='number';amount.min='1';amount.max='10000';amount.value='100';amount.style.maxWidth='130px';
  const bonus=document.createElement('button');bonus.type='button';bonus.textContent='⭐ Assegna al giocatore';bonus.style.marginLeft='8px';
  const bonusAll=document.createElement('button');bonusAll.type='button';bonusAll.textContent='🎁 Assegna a TUTTI';bonusAll.style.marginLeft='8px';
  const status=document.createElement('p');status.setAttribute('aria-live','polite');

  const xpBoard = document.createElement('div');
  xpBoard.style.cssText = 'margin-top:16px;padding-top:12px;border-top:2px dashed #d6b35f';
  const xpTitle = document.createElement('h3'); xpTitle.textContent = '📊 Classifica XP Provvisoria (Solo Admin)';
  const xpList = document.createElement('div');
  xpBoard.append(xpTitle, xpList);

  box.append(title,label,choose,dayLabel,day,reset,xpLabel,amount,bonus,bonusAll,status,xpBoard);
  results.after(box);box.hidden=true;

  async function send(action,extra) {
    if (action !== 'bonusAll' && !choose.value) return;
    const name=choose.value;
    const description = action==='reset'
      ? 'azzerare '+(extra.day==='all'?'tutte le giornate':extra.day)+' di '+name
      : action==='bonusAll'
        ? 'assegnare '+extra.amount+' XP a TUTTI i partecipanti'
        : 'assegnare '+extra.amount+' XP a '+name;
    if (!confirm('Vuoi davvero '+description+'?')) return;
    status.textContent='Salvataggio...';
    try {
      const payload = action==='bonusAll' ? {action,...extra} : {name,action,...extra};
      const r=await fetch('/api/admin',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('secret').value},body:JSON.stringify(payload)});
      const j=await r.json();if(!r.ok)throw Error(j.error||'Errore server');
      status.textContent = action==='bonusAll' ? '✅ '+extra.amount+' XP assegnati a tutti ('+(j.count||0)+' giocatori)!' : '✅ Operazione completata';
      load.click();
    } catch(e) { status.textContent='⚠️ '+e.message; }
  }

  reset.addEventListener('click',()=>send('reset',{day:day.value}));
  bonus.addEventListener('click',()=>{const n=Number(amount.value);if(!Number.isInteger(n)||n<1||n>10000){status.textContent='Inserisci da 1 a 10000 XP';return;}send('bonus',{amount:n});});
  bonusAll.addEventListener('click',()=>{const n=Number(amount.value);if(!Number.isInteger(n)||n<1||n>10000){status.textContent='Inserisci da 1 a 10000 XP';return;}send('bonusAll',{amount:n});});

  load.addEventListener('click',async()=>{
    box.hidden=true;
    try {
      const r=await fetch('/api/admin',{headers:{Authorization:'Bearer '+$('secret').value}});
      if(!r.ok)return;
      const j=await r.json();
      const players = j.players || [];

      choose.replaceChildren();
      players.forEach(p=>{
        const o=document.createElement('option');
        o.value=p.name;
        o.textContent=p.name+' • '+(p.bonusXP||0)+' XP bonus';
        choose.append(o);
      });

      // Genera la classifica provvisoria ordinata per XP totali
      xpList.replaceChildren();
      const ranked = players.map(p => {
        const gameXP = Number(p.gameXP) || 0;
        const bonusXP = Number(p.bonusXP) || 0;
        return {
          name: p.name,
          avatar: p.avatar || '🎅',
          gameXP,
          bonusXP,
          total: gameXP + bonusXP
        };
      }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'it'));

      if (!ranked.length) {
        xpList.textContent = 'Nessun giocatore registrato.';
      } else {
        let pos = 0, prev = -1;
        ranked.forEach((p, idx) => {
          if (p.total !== prev) pos = idx + 1;
          prev = p.total;
          const medal = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : '⭐';
          const row = document.createElement('div');
          row.style.cssText = 'padding:8px 10px;background:#fff9e9;border:1px solid #d6b35f;border-radius:8px;margin:6px 0';
          row.textContent = `${medal} ${pos}° ${p.avatar} ${p.name} — ${p.total} XP totali (${p.gameXP} gioco + ${p.bonusXP} bonus)`;
          xpList.append(row);
        });
      }

      box.hidden=false;
    } catch(e) { console.warn(e); }
  });

  // Al login recupera gli azzeramenti e gli XP bonus dal server.
  start.addEventListener('click',async()=>{
    const name=$('name').value.trim();if(name.length<2)return;
    try {
      const r=await fetch('/api/activity?name='+encodeURIComponent(name));
      if(!r.ok)return;
      const j=await r.json();
      const resetKey='natale-last-reset-'+name.toLowerCase();
      const last=Number(localStorage.getItem(resetKey)||0);
      if(Number(j.resetVersion)>last) {
        const completed=new Set(j.completed||[]);
        const key='natale-2026-'+name.toLowerCase();
        const existing=JSON.parse(localStorage.getItem(key)||'{}');
        for(const date of Object.keys(existing)) if(!completed.has(date)) {
          delete existing[date];
          localStorage.removeItem('natale-stage-'+name.toLowerCase()+'-'+date);
        }
        localStorage.setItem(key,JSON.stringify(existing));
        localStorage.setItem(resetKey,String(j.resetVersion));
        if(typeof player!=='undefined' && player.toLowerCase()===name.toLowerCase()) { progress=existing;render(); }
      }
      let display=$('bonusXPDisplay');
      if(!display){display=document.createElement('p');display.id='bonusXPDisplay';display.style.fontWeight='bold';$('medal').after(display);}
      display.textContent='🎁 XP bonus dell’amministratore: '+(j.bonusXP||0);
    } catch(e){console.warn('Sincronizzazione non disponibile',e);}
  });
})();
