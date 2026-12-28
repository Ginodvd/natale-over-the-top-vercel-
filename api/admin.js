import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

export default async function handler(req, res) {
  if (!['GET', 'DELETE', 'PATCH'].includes(req.method)) {
    return res.status(405).json({ error: 'Metodo non consentito' });
  }

  const pass = process.env.NATALE_ADMIN_PASSWORD;
  if (!pass || pass.length < 12) {
    return res.status(503).json({ error: 'Imposta NATALE_ADMIN_PASSWORD in Vercel (12 caratteri minimo)' });
  }

  if (req.headers.authorization !== 'Bearer ' + pass) {
    return res.status(401).json({ error: 'Password errata' });
  }

  if (req.method === 'DELETE' || req.method === 'PATCH') {
    const b = req.body || {};

    if (req.method === 'PATCH' && b.action === 'bonusAll') {
      const amount = Number(b.amount);
      if (!Number.isInteger(amount) || amount < 1 || amount > 10000) {
        return res.status(400).json({ error: 'Bonus da 1 a 10000 XP' });
      }
      try {
        const keys = await redis.keys('player:*');
        let count = 0;
        for (const k of keys) {
          const p = await redis.get(k);
          if (p && p.name) {
            p.bonusXP = (Number(p.bonusXP) || 0) + amount;
            await redis.set(k, p);
            count++;
          }
        }
        return res.status(200).json({ ok: true, count });
      } catch (e) {
        console.error(e);
        return res.status(503).json({ error: 'Archivio non disponibile' });
      }
    }

    const name = String(b.name || '').trim();
    if (name.length < 2 || name.length > 24) return res.status(400).json({ error: 'Nome non valido' });
    const key = 'player:' + encodeURIComponent(name.toLowerCase());
    try {
      const p = await redis.get(key);
      if (!p) return res.status(404).json({ error: 'Giocatore non trovato' });
      if (req.method === 'DELETE') {
        await redis.del(key);
        return res.status(200).json({ ok: true });
      }
      if (b.action === 'bonus') {
        const amount = Number(b.amount);
        if (!Number.isInteger(amount) || amount < 1 || amount > 10000) return res.status(400).json({ error: 'Bonus da 1 a 10000 XP' });
        p.bonusXP = (Number(p.bonusXP) || 0) + amount;
      } else if (b.action === 'reset') {
        if (b.day === 'all') p.completed = [];
        else if (/^202(6-12-(2[5-9]|3[01])|7-01-0[1-5])$/.test(b.day || '')) {
          p.completed = (p.completed || []).filter(day => day !== b.day);
        } else return res.status(400).json({ error: 'Giornata non valida' });
        p.resetVersion = (Number(p.resetVersion) || 0) + 1;
      } else return res.status(400).json({ error: 'Operazione non valida' });
      await redis.set(key, p);
      return res.status(200).json({ ok: true, player: p });
    } catch (e) {
      console.error(e);
      return res.status(503).json({ error: 'Archivio non disponibile' });
    }
  }

  try {
    const keys = await redis.keys('player:*');
    const players = [];

    for (const k of keys) {
      const p = await redis.get(k);
      if (p && p.name) players.push(p);
    }

    players.sort((a, b) => a.name.localeCompare(b.name, 'it'));
    return res.status(200).json({ players });
  } catch (e) {
    console.error(e);
    return res.status(503).json({ error: 'Archivio non disponibile' });
  }
}
