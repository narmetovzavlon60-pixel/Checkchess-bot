import { useState } from 'react';
import WebApp from '@twa-dev/sdk';
import Root from './Root';
import Legal, { VERSION } from './Legal';
import { sync } from './data/themesShop';

// пока условия не приняты, игра не запускается и данные не отправляются
const accepted = () => { try { return localStorage.getItem('terms') === VERSION; } catch { return false; } };
if (accepted()) sync();

export default function Gate() {
  const [ok, setOk] = useState(accepted);
  if (ok) return <Root />;
  return <Legal onAccept={() => { localStorage.setItem('terms', VERSION); sync(); setOk(true); try { WebApp.requestWriteAccess(); } catch { /* старый Telegram */ } }} />;
}
