const random = () => Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');
export const uid = localStorage.getItem('uid') ?? random() + random() + random();
localStorage.setItem('uid', uid);
