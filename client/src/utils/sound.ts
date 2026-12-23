let ctx: AudioContext | undefined;
let hiss: AudioBuffer | undefined;
const Audio_ = window.AudioContext ?? (window as any).webkitAudioContext;
// iOS разрешает звук только после касания
addEventListener('pointerdown', () => { if (Audio_) { ctx ??= new Audio_(); void ctx!.resume(); } });
export let muted = localStorage.getItem('muted') === '1';
export const toggleMute = () => { muted = !muted; localStorage.setItem('muted', muted ? '1' : '0'); return muted; };

function envelope(at: number, length: number, volume: number) {
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(volume, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  g.connect(ctx!.destination);
  return g;
}
// мягкий «деревянный» тон: основная частота и тихий обертон
function tone(freq: number, delay: number, length: number, volume = 0.16) {
  const at = ctx!.currentTime + delay;
  [[1, 1], [2.76, 0.18]].forEach(([ratio, level]) => {
    const o = ctx!.createOscillator();
    o.frequency.value = freq * ratio;
    o.connect(envelope(at, length / ratio, volume * level));
    o.start(at); o.stop(at + length);
  });
}
// шорох и щелчки из отфильтрованного шума
function noise(freq: number, delay: number, length: number, volume = 0.25) {
  const at = ctx!.currentTime + delay;
  if (!hiss) {
    hiss = ctx!.createBuffer(1, ctx!.sampleRate, ctx!.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx!.createBufferSource(), filter = ctx!.createBiquadFilter();
  source.buffer = hiss;
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.9;
  source.connect(filter).connect(envelope(at, length, volume));
  source.start(at); source.stop(at + length);
}
export function sound(kind: 'click' | 'move' | 'capture' | 'end' | 'card' | 'chip' | 'win') {
  if (muted || !Audio_) return;
  ctx ??= new Audio_() as AudioContext;
  void ctx.resume();
  if (kind === 'click') tone(880, 0, 0.07, 0.07);
  if (kind === 'move') { noise(900, 0, 0.05); tone(210, 0, 0.12); }
  if (kind === 'capture') { noise(600, 0, 0.09, 0.4); tone(150, 0, 0.18); noise(1400, 0.07, 0.05); }
  if (kind === 'card') noise(2600, 0, 0.16, 0.3);
  if (kind === 'chip') [0, 0.05, 0.11].forEach((d, i) => { noise(5200, d, 0.035, 0.3); tone(2300 + i * 260, d, 0.06, 0.04); });
  if (kind === 'end') [392, 523].forEach((f, i) => tone(f, i * 0.14, 0.6, 0.12));
  if (kind === 'win') {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.15 + i * 0.11, 0.4, 0.13));
    [523, 659, 784, 1047].forEach((f) => tone(f, 0.85, 1.2, 0.08));
    [0.2, 0.45, 0.9].forEach((d) => noise(7000, d, 0.3, 0.07));
  }
}
