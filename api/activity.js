import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // 1. Classifica pubblica per il podio
    if (req.query?.leaderboard === '1') {
      try {
        const keys = await redis.keys('player:*');
        const list = [];
        for (const k of keys) {
          const p = await redis.get(k);
          if (p && p.name) {
            const gameXP = typeof p.xp === 'number' ? p.xp : ((p.completed?.length || 0) * 400);
            const bonusXP = Number(p.bonusXP) || 0;
            list.push({
              name: p.name,
              avatar: p.avatar || '🎅',
              totalXP: gameXP + bonusXP,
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

    // 2. Scarica tutti i progressi del giocatore dal server (per login da qualsiasi dispositivo)
    const name = String(req.query?.name || '').trim();
    if (name.length < 2 || name.length > 24) return res.status(400).json({ error: 'Nome non valido' });
    try {
      const p = await redis.get('player:' + encodeURIComponent(name.toLowerCase()));
      if (!p) return res.status(404).json({ error: 'Nuovo giocatore' });
      return res.status(200).json({
        completed: p.completed || [],
        bonusXP: Number(p.bonusXP) || 0,
        xp: typeof p.xp === 'number' ? p.xp : ((p.completed?.length || 0) * 400),
        avatar: p.avatar || '🎅',
        awarded: p.awarded || {},
        errors: p.errors || {},
        stages: p.stages || {},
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

  if (name.length < 2 || name.length > 24 || !['visit', 'complete', 'xp', 'sync'].includes(b.type)) {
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

    // Salva XP, avatar, risposte premiate e avanzamento delle 3 prove sul server
    if (typeof b.xp === 'number' && b.xp >= 0) p.xp = Math.max(p.xp || 0, b.xp);
    if (typeof b.avatar === 'string' && b.avatar.length <= 4) p.avatar = b.avatar;
    if (b.awarded && typeof b.awarded === 'object') p.awarded = { ...(p.awarded || {}), ...b.awarded };
    if (b.errors && typeof b.errors === 'object') p.errors = { ...(p.errors || {}), ...b.errors };
    if (b.stages && typeof b.stages === 'object') p.stages = b.stages;

    await redis.set(key, p);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(503).json({ error: 'Archivio non disponibile' });
  }
}
