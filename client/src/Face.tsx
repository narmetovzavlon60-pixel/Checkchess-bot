const gold = { fill: '#f2c14e', stroke: '#7a5410', strokeWidth: 1.5, strokeLinejoin: 'round' as const };

const ART: Record<string, JSX.Element> = {
  // король: высокая корона с камнями и крестом
  'К': <>
    <path {...gold} d="M8 36 5 14l10 9 5-13 5 13 10-9-3 22z" />
    <path {...gold} d="M18.500 2h3v3h3v3h-3v3h-3V8h-3V5h3z" />
    <rect {...gold} x="7" y="36" width="26" height="7" rx="2" />
    <g fill="currentColor"><circle cx="13" cy="39.500" r="2" /><circle cx="20" cy="29" r="3.500" /><circle cx="27" cy="39.500" r="2" /></g>
  </>,
  // дама: тиара с жемчужинами и цветок
  'Д': <>
    <path {...gold} d="M7 26q3-13 7-4 2-16 6-16t6 16q4-9 7 4-13-6-26 0z" />
    <g fill="#fff" stroke="#7a5410"><circle cx="8" cy="16" r="2.500" /><circle cx="20" cy="4" r="2.500" /><circle cx="32" cy="16" r="2.500" /></g>
    <g fill="currentColor">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="20" cy="31" rx="3.500" ry="6" transform={`rotate(${a} 20 37)`} />)}</g>
    <circle {...gold} cx="20" cy="37" r="3.500" />
  </>,
  // валет: щит и два скрещённых копья
  'В': <>
    <path stroke="#7a5410" strokeWidth="2.500" d="M6 6l28 36M34 6 6 42" />
    <path {...gold} d="M3 2l8 3-5 6zM37 2l-8 3 5 6z" />
    <path {...gold} d="M10 14h20v12q-1 10-10 15-9-5-10-15z" />
    <path fill="currentColor" d="M20 18l6 8-6 9-6-9z" />
  </>,
};

export function Face({ label }: { label: string }) {
  const rank = label.slice(0, -1), suit = label.slice(-1);
  return (
    <>
      <span>{rank}</span>
      {ART[rank] ? <svg className="art" viewBox="0 0 40 46" aria-label={suit}>{ART[rank]}</svg>
        : <b className={rank === 'Т' ? 'ace' : ''}>{suit}</b>}
      {(ART[rank] || rank === 'Т') && <em>{suit}</em>}
    </>
  );
}
