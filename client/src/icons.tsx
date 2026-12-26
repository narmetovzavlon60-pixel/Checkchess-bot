const line = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
export const NAV = {
  lobby: line('M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
  tour: line('M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v5M8 20h8'),
  awards: line('M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14L7 21l5-3 5 3-1.5-7'),
  shop: line('M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2'),
  profile: line('M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-4 4-6 8-6s7 2 8 6'),
};
const art = (children: React.ReactNode) => <svg viewBox="0 0 64 64" aria-hidden="true">{children}</svg>;
const card = (x: number, turn: number, mark: string, color: string) =>
  <g transform={`rotate(${turn} 32 52)`}><rect x={x} y="10" width="26" height="38" rx="4" fill="#fff" stroke="#0004" /><text x={x + 13} y="37" textAnchor="middle" fontSize="22" fill={color}>{mark}</text></g>;
export const ART: Record<string, JSX.Element> = {
  chess: art(<><path fill="#f4f1e8" d="M18 56h30v-5c-3-2-4-4-4-8 8-14 4-31-12-32l-4-6-3 8c-6 3-12 12-14 19l6 6 10-5c1 6-9 9-9 18z" /><circle cx="27" cy="21" r="2.500" fill="#222" /></>),
  checkers: art(<>{[['22', '38', '#f4f1e8'], ['40', '24', '#232733']].map(([x, y, f]) => <g key={f}><ellipse cx={x} cy={+y + 6} rx="17" ry="11" fill={f} opacity=".65" /><ellipse cx={x} cy={y} rx="17" ry="11" fill={f} /><ellipse cx={x} cy={y} rx="10" ry="6" fill="none" stroke="#8887" strokeWidth="2" /></g>)}</>),
  corners: art(<>{[[8, 40], [20, 40], [8, 52], [20, 52]].map(([x, y]) => <circle key={`${x}${y}`} cx={x + 2} cy={y} r="5.500" fill="#f4f1e8" />)}{[[42, 10], [54, 10], [42, 22], [54, 22]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5.500" fill="#232733" />)}<path d="M22 36C24 22 34 18 40 18m-6-5l7 5-7 5" fill="none" stroke="#ffd86b" strokeWidth="3" /></>),
  sea: art(<><path fill="#f4f1e8" d="M8 36h48l-8 14H18zM22 36V24h18v12zM29 24V12h5v12z" /><path d="M4 55q7-6 14 0t14 0 14 0 14 0" fill="none" stroke="#8fd3ff" strokeWidth="3" /></>),
  durak: art(<>{card(10, -14, '♠', '#171b26')}{card(28, 12, '♥', '#c81e3c')}</>),
  poker: art(<><circle cx="32" cy="32" r="24" fill="#c81e3c" /><circle cx="32" cy="32" r="21" fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="9 7.500" /><circle cx="32" cy="32" r="12" fill="#fff" /><text x="32" y="39" textAnchor="middle" fontSize="19" fill="#171b26">♦</text></>),
  nardy: art(<>{[[8, 22, -12], [32, 14, 14]].map(([x, y, r]) => <g key={x} transform={`rotate(${r} ${x + 13} ${y + 13})`}><rect x={x} y={y} width="26" height="26" rx="6" fill="#f4f1e8" />{[[7, 7], [19, 19], [13, 13]].map(([a, b]) => <circle key={a} cx={x + a} cy={y + b} r="2.800" fill="#3a1f0c" />)}</g>)}</>),
};
