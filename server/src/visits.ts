import express, { Express } from 'express';
import { db, user, hasDb } from './profile';

type Visit = { id: number; ref: number | null };
const memory = new Map<number, Visit>();

export function visitRoutes(app: Express) {
  app.post('/visit', express.json({ limit: '10kb' }), async (req, res) => {
    try {
      const u = user(req.body?.initData);
      if (!u) { res.sendStatus(401); return; }
      let me: Visit | undefined = hasDb ? (await db(`visits?id=eq.${u.id}`))[0] : memory.get(u.id);
      const today = new Date().toISOString().slice(0, 10);
      if (!me) {
        // награда только за новичков: у старых игроков уже есть профиль
        const old = hasDb && (await db(`profiles?select=id&id=eq.${u.id}`)).length > 0;
        const ref = Number(req.body.ref);
        me = { id: u.id, ref: !old && Number.isSafeInteger(ref) && ref > 0 && ref !== u.id ? ref : null };
        if (hasDb) await db('visits', { ...me, last_seen: today }); else memory.set(u.id, me);
      } else if (hasDb) await db('visits', { id: u.id, last_seen: today });
      if (hasDb) await db('activity', { day: today, id: u.id }).catch((e) => console.error(e));
      const invited = hasDb ? (await db(`visits?select=id&ref=eq.${u.id}&limit=50`)).length : [...memory.values()].filter((v) => v.ref === u.id).length;
      res.json({ invited, welcome: me.ref !== null });
    } catch (e) { console.error(e); res.sendStatus(500); }
  });
}
