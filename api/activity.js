import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

const ALLOWED_AVATARS = ['🎅', '🦌', '⛄', '🧝', '🎁', '🍪'];

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (req.query?.leaderboard === '1') {
      try {
        const keys = await redis.keys('player:*');
        const list = [];
        for (const k of keys) {
          const p = await redis.get(k);
          if (p && p.name) {
            const gameXP = Number(p.gameXP) || 0;
            const bonusXP = Number(p.bonusXP) || 0;
            list.push({
              name: p.name,
              avatar: ALLOWED_AVATARS.includes(p.avatar) ? p.avatar : '🎅',
              gameXP,
              bonusXP,
              totalXP: gameXP + bonusXP,
              completedCount: Array.isArray(p.completed) ? p.completed.length : 0
            });
          }
        }
        list.sort((a, b) => b.totalXP - a.totalXP || b.completedCount - a.completedCount || a.name.localeCompare(b.name, 'it'));
        return res.status(200).json({ leaderboard: list });
      } catch (e) {
        console.error(e);
        return res.status(503).json({ error: 'Archivio non disponibile' });
      }
    }

    const name = String(req.query?.name || '').trim();
    if (name.length < 2 || name.length > 24) return res.status(400).json({ error: 'Nome non valido' });
    try {
      const p = await redis.get('player:' + encodeURIComponent(name.toLowerCase()));
      if (!p) return res.status(404).json({ error: 'Giocatore non trovato' });
      return res.status(200).json({
        completed: p.completed || [],
        bonusXP: Number(p.bonusXP) || 0,
        gameXP: Number(p.gameXP) || 0,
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

  if (name.length < 2 || name.length > 24 || !['visit', 'complete'].includes(b.type)) {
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

    if (ALLOWED_AVATARS.includes(b.avatar)) {
      p.avatar = b.avatar;
    }

    const incomingXP = Number(b.xp);
    if (Number.isFinite(incomingXP) && incomingXP >= 0 && incomingXP <= 20000) {
      p.gameXP = Math.max(Number(p.gameXP) || 0, Math.floor(incomingXP));
    }

    if (b.type === 'complete' && !p.completed.includes(b.day)) {
      p.completed.push(b.day);
    }

    await redis.set(key, p);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(503).json({ error: 'Archivio non disponibile' });
  }
}
