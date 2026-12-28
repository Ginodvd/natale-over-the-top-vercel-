// Modulo aggiuntivo: XP e avatar + sincronizzazione con il Podio
(() => {
  const avatars = ['🎅','🦌','⛄','🧝','🎁','🍪'];
  const labels = ['Babbo Natale','Renna','Pupazzo di neve','Elfo','Pacco regalo','Biscotto'];
  const login = document.getElementById('login');
  const start = document.getElementById('start');
  const welcome = document.getElementById('welcome');
  const question = document.getElementById('question');
  if (!login || !start || !welcome || !question) return;

  const panel = document.createElement('div');
  panel.style.margin = '12px 0';
  const label = document.createElement('label');
  label.textContent = '🎭 Scegli il tuo personaggio';
  label.htmlFor = 'avatarChoice';
  const select = document.createElement('select');
  select.id = 'avatarChoice';
  select.style.cssText = 'font:inherit;padding:10px;border-radius:9px;max-width:100%;background:#fff1cf';
  avatars.forEach((a,i) => {
    const opt = document.createElement('option');
    opt.value = a; opt.textContent = a + ' ' + labels[i]; select.append(opt);
  });
  panel.append(label, select);
  start.before(panel);

  const info = document.createElement('p');
  info.id = 'xpInfo';
  info.style.fontWeight = 'bold';
  welcome.after(info);

  const getName = () => document.getElementById('name').value.trim().toLowerCase();
  const safeRead = (k, fallback) => { try { return localStorage.getItem(k) ?? fallback; } catch { return fallback; } };
  const safeWrite = (k,v) => { try { localStorage.setItem(k,v); } catch {} };
  const profileKey = name => 'natale-profile-v1-' + name;
  const readProfile = name => { try { return JSON.parse(safeRead(profileKey(name),'{}')) || {}; } catch { return {}; } };
  const saveProfile = (name,p) => safeWrite(profileKey(name), JSON.stringify(p));

  // Invia XP e avatar al server Redis per il Podio
  async function syncServerXP(rawName, xp, avatar) {
    try {
      await fetch('/api/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'xp', name: rawName, xp, avatar })
      });
      if (typeof window.reloadXPPodium === 'function') {
        window.reloadXPPodium();
      }
    } catch (e) { console.warn('Sync XP fallita', e); }
  }

  let currentName = '';
  function refresh() {
    if (!currentName) return;
    const p = readProfile(currentName);
    const avatar = avatars.includes(p.avatar) ? p.avatar : '🎅';
    info.textContent = avatar + ' ' + (p.xp || 0) + ' XP guadagnati nelle nuove prove';
    if (!welcome.textContent.startsWith(avatar + ' ')) {
      welcome.textContent = avatar + ' 🎅 Ciao, ' + document.getElementById('name').value.trim() + '!';
    }
  }

  document.getElementById('name').addEventListener('input', () => {
    const p = readProfile(getName());
    if (avatars.includes(p.avatar)) select.value = p.avatar;
  });

  start.addEventListener('click', () => {
    const rawName = document.getElementById('name').value.trim();
    if (rawName.length < 2) return;
    currentName = rawName.toLowerCase();
    const p = readProfile(currentName);
    p.avatar = select.value;
    p.xp = Number.isFinite(p.xp) && p.xp >= 0 ? p.xp : 0;
    saveProfile(currentName, p);
    syncServerXP(rawName, p.xp, p.avatar);
    setTimeout(refresh, 0);
  });

  const switchButton = document.getElementById('switch');
  if (switchButton) switchButton.addEventListener('click', () => { currentName=''; });

  document.addEventListener('click', event => {
    const btn = event.target.closest?.('.opt-btn');
    if (!btn || !question.contains(btn) || !currentName) return;
    try {
      const day = tasks.find(t => t.date <= today() && !progress[t.date]);
      if (!day) return;
      const stageKey = 'natale-stage-' + currentName + '-' + day.date;
      const stage = Number(safeRead(stageKey,'0'));
      if (![0,1,2].includes(stage)) return;
      const extra = extraGames[tasks.indexOf(day)];
      const answer = stage === 0 ? day.answer : stage === 1 ? extra.answer : extra.truth ? 'Vero' : 'Falso';
      const chosen = btn.textContent.replace(/^👉\s*/, '').trim();
      const mistakeKey = 'natale-xp-error-' + currentName + '-' + day.date + '-' + stage;
      const rewardKey = 'natale-xp-award-' + currentName + '-' + day.date + '-' + stage;
      if (chosen !== answer) { safeWrite(mistakeKey,'1'); return; }
      if (safeRead(rewardKey,'0') === '1') return;
      const p = readProfile(currentName);
      p.xp = (Number(p.xp) || 0) + (safeRead(mistakeKey,'0') === '1' ? 50 : 100) + (stage === 2 ? 200 : 0);
      saveProfile(currentName, p);
      safeWrite(rewardKey,'1');
      syncServerXP(document.getElementById('name').value.trim(), p.xp, p.avatar || '🎅');
      setTimeout(refresh, 0);
    } catch (e) { console.warn('XP non disponibili',e); }
  }, true);
})();
