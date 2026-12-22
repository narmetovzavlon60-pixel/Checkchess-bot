let ctx: AudioContext | undefined;
export let muted = localStorage.getItem('muted') === '1';
export const toggleMute = () => { muted = !muted; localStorage.setItem('muted', muted ? '1' : '0'); return muted; };
export function sound(kind: 'click' | 'move' | 'capture' | 'end') {
  if (muted) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const notes = { click: [600], move: [330], capture: [220, 150], end: [440, 550, 660] }[kind];
  notes.forEach((f, i) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.09;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g).connect(ctx!.destination);
    o.start(t); o.stop(t + 0.13);
  });
}
