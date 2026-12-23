import express, { Express } from 'express';
import { createHmac, timingSafeEqual } from 'crypto';

type Row = { id: number; name: string; data: any; wins: number };
const memory = new Map<number, Row>();
const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;

async function db(query: string, body?: unknown): Promise<Row[]> {
  const res = await fetch(`${url}/rest/v1/profiles${query}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key!, ...(key!.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  return body ? [] : (await res.json()) as Row[];
}

// проверка подписи Telegram: чужой профиль подменить нельзя
function user(initData: unknown): { id: number; first_name: string } | null {
  if (typeof initData !== 'string' || !process.env.BOT_TOKEN) return null;
  const params = new URLSearchParams(initData);
  const hash = Buffer.from(params.get('hash') ?? '', 'hex');
  params.delete('hash');
  const text = [...params].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(process.env.BOT_TOKEN).digest();
  const mine = createHmac('sha256', secret).update(text).digest();
  if (hash.length !== mine.length || !timingSafeEqual(hash, mine)) return null;
  if (Date.now() / 1000 - Number(params.get('auth_date')) > 86400) return null;
  return JSON.parse(params.get('user') ?? 'null');
}

export function profileRoutes(app: Express) {
  app.post('/profile', express.json({ limit: '10kb' }), async (req, res) => {
    try {
      const u = user(req.body?.initData);
      if (!u) { res.sendStatus(401); return; }
      const save = req.body.save;
      if (save) {
        const row = { id: u.id, name: u.first_name.slice(0, 32), data: save, wins: Math.max(0, Math.floor(Number(save.wins) || 0)) };
        if (url && key) await db('', row); else memory.set(u.id, row);
        res.json({});
        return;
      }
      const found = url && key ? (await db(`?id=eq.${u.id}`))[0] : memory.get(u.id);
      res.json({ save: found?.data ?? null });
    } catch (e) { console.error(e); res.sendStatus(500); }
  });
  app.get('/top', async (_q, res) => {
    try {
      const rows = url && key ? await db('?select=name,wins&order=wins.desc&limit=10')
        : [...memory.values()].sort((a, b) => b.wins - a.wins).slice(0, 10);
      res.json(rows.map(({ name, wins }) => ({ name, wins })));
    } catch (e) { console.error(e); res.sendStatus(500); }
  });
}
