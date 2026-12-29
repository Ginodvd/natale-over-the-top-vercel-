import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // 1. Restituisce la classifica pubblica per il podio (include XP giocatori + XP bonus)
    if (req.query?.leaderboard === '1') {
      try {
        const keys = await redis.keys('player:*');
        const list = [];
        for (const k of keys) {
          const p = await redis.get(k);
          if (p && p.name) {
            const syncedXP = typeof p.xp === 'number' ? p.xp : ((p.completed?.length || 0) * 400);
            const bonusXP = Number(p.bonusXP) || 0;
            list.push({
              name: p.name,
              avatar: p.avatar || '🎅',
              totalXP: syncedXP + bonusXP,
              bonusXP: bonusXP
            });
          }
        }
        list.sort((a, b) => b.totalXP - a.totalXP || a.name.localeCompare(b.name, 'it'));
        return res.status(200).json({ leaderboard: list });
      } catch (e) {
        return res.status(503).json({ error: 'Classifica non disponibile' });
      }
    }

    // 2. Restituisce i dati del singolo giocatore al login
    const name = String(req.query?.name || '').trim();
    if (name.length < 2 || name.length > 24) return res.status(400).json({ error: 'Nome non valido' });
    try {
      const p = await redis.get('player:' + encodeURIComponent(name.toLowerCase()));
      if (!p) return res.status(404).json({ error: 'Giocatore non trovato' });
      return res.status(200).json({
        completed: p.completed || [],
        bonusXP: Number(p.bonusXP) || 0,
        xp: Number(p.xp) || 0,
        resetVersion: Number(p.resetVersion) || 0
      });
    } catch (e) {
      return res.status(503).json({ error: 'Archivio non disponibile' });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metodo non consentito' });
  }

  const b = req.body || {};
  const name = String(b.name || '').trim();

  if (name.length < 2 || name.length > 24 || !['visit', 'complete', 'xp'].includes(b.type)) {
    return res.status(400).json({ error: 'Dati non validi' });
  }

  if (b.type === 'complete' && !/^202(6-12-(2[5-9]|3[01])|7-01-0[1-5])$/.test(b.day || '')) {
    return res.status(400).json({ error: 'Data non valida' });
  }

  try {
    const key = 'player:' + encodeURIComponent(name.toLowerCase());
    const p = (await redis.get(key)) || { name, completed: [] };
    p.name = name;
    p.lastSeen = new Date().toISOString();

    if (b.type === 'complete' && !p.completed.includes(b.day)) {
      p.completed.push(b.day);
    }

    if (typeof b.xp === 'number' && b.xp >= 0) p.xp = b.xp;
    if (typeof b.avatar === 'string' && b.avatar.length <= 4) p.avatar = b.avatar;

    await redis.set(key, p);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(503).json({ error: 'Archivio non disponibile' });
  }
}
