import WebApp from '@twa-dev/sdk';

export const COLORS = [
  ['Золото', '#d8b46a', '#10151c'], ['Синий', '#4aa8ff', '#0a1426'], ['Зелёный', '#4fd18b', '#0b1a14'], ['Красный', '#ff6b6b', '#1c0e11'], ['Фиолет', '#a98bff', '#140f24'],
];
export const SCHOOL_GAMES = ['chess', 'checkers', 'corners'];

// название передаётся в ссылке, поэтому новую школу можно показать без изменения кода
export const brandCode = (name: string, color: number) =>
  `brand_${color}_${btoa(String.fromCharCode(...new TextEncoder().encode(name))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')}`;

function parse(code: string) {
  const m = /^brand_(\d)_([\w-]+)$/.exec(code);
  if (!m || !COLORS[+m[1]]) return null;
  try {
    const bytes = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    return { name: new TextDecoder().decode(bytes).slice(0, 24), color: +m[1] };
  } catch { return null; }
}
const param = WebApp.initDataUnsafe.start_param ?? '';
if (parse(param)) localStorage.setItem('brand', param);
export const brand = parse(localStorage.getItem('brand') ?? '');
export const resetBrand = () => { localStorage.removeItem('brand'); location.reload(); };

if (brand) {
  const style = document.createElement('style');
  style.textContent = `:root{--accent:${COLORS[brand.color][1]}!important;--bg:${COLORS[brand.color][2]}!important}.find{background:var(--accent)}`;
  document.head.append(style);
  document.title = brand.name;
}
