import { useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { COLORS, brand, brandCode, resetBrand } from './brand';
import { sound } from './utils/sound';

export default function Demo() {
  const [name, setName] = useState(brand?.name ?? '');
  const [color, setColor] = useState(brand?.color ?? 1);
  const link = `https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=${brandCode(name.trim(), color)}`;
  return (
    <main>
      <h1>🏫 Демо для школы</h1>
      <label>Название<input className="field" value={name} maxLength={24} placeholder="Sky Chess" onChange={(e) => setName(e.target.value)} /></label>
      <div className="quick">{COLORS.map(([title, accent], i) => <button key={title} aria-pressed={color === i} onClick={() => setColor(i)}><b style={{ color: accent }}>●</b>{title}</button>)}</div>
      {name.trim() && <>
        <p className="panel notranslate link">{link}</p>
        <div className="actions">
          <button className="gold" onClick={() => { sound('click'); WebApp.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(link)); }}>Отправить ссылку</button>
        </div>
        <p>Ссылка открывает клуб с этим названием и цветом: шахматы, шашки и уголки.</p>
      </>}
      {brand && <button onClick={resetBrand}>Вернуть обычный вид</button>}
    </main>
  );
}
