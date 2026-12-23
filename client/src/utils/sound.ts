type Kind = 'click' | 'move' | 'capture' | 'end' | 'card' | 'chip' | 'win';
export let muted = localStorage.getItem('muted') === '1';
export const toggleMute = () => { muted = !muted; localStorage.setItem('muted', muted ? '1' : '0'); return muted; };
const Ctx = window.AudioContext ?? (window as any).webkitAudioContext;
let ctx: AudioContext, out: GainNode, room: ConvolverNode, hiss: AudioBuffer;

function init() {
  if (ctx || !Ctx) return;
  ctx = new Ctx() as AudioContext;
  out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
  const buffer = (seconds: number, fade: number) => {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, fade);
    return b;
  };
  hiss = buffer(1, 0);
  // короткое эхо комнаты делает звуки естественнее
  room = ctx.createConvolver(); room.buffer = buffer(0.35, 3);
  const wet = ctx.createGain(); wet.gain.value = 0.18;
  room.connect(wet).connect(out);
}
addEventListener('pointerdown', () => { init(); void ctx?.resume(); });

function play(source: AudioScheduledSourceNode, chain: AudioNode, at: number, length: number, volume: number, attack: number) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(volume, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  chain.connect(g); g.connect(out); g.connect(room);
  source.start(at); source.stop(at + length + 0.02);
}
function tone(freq: number, delay: number, length: number, volume: number) {
  const o = ctx.createOscillator();
  o.frequency.value = freq * (0.98 + Math.random() * 0.04);
  play(o, o, ctx.currentTime + delay, length, volume, 0.003);
}
function noise(type: BiquadFilterType, from: number, to: number, delay: number, length: number, volume: number, attack = 0.002) {
  const at = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = hiss; f.type = type; f.Q.value = 1;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + length);
  s.connect(f);
  play(s, f, at, length, volume, attack);
}
// стук дерева: щелчок и два глухих резонанса
const knock = (delay: number, volume: number) => {
  noise('bandpass', 2200, 1200, delay, 0.025, volume);
  tone(190, delay, 0.09, volume * 0.7); tone(430, delay, 0.045, volume * 0.35);
};

export function sound(kind: Kind) {
  if (muted) return;
  init();
  if (!ctx) return;
  void ctx.resume();
  if (kind === 'click') { noise('bandpass', 3200, 2400, 0, 0.022, 0.12); tone(520, 0, 0.03, 0.04); }
  if (kind === 'move') knock(0, 0.45);
  if (kind === 'capture') { knock(0, 0.6); knock(0.085, 0.3); }
  if (kind === 'card') { noise('lowpass', 5500, 1400, 0, 0.13, 0.22, 0.04); noise('bandpass', 1800, 900, 0.11, 0.035, 0.3); }
  if (kind === 'chip') [0, 0.055, 0.1].forEach((d) => { tone(2900, d, 0.05, 0.08); tone(4350, d, 0.03, 0.05); noise('highpass', 6000, 6000, d, 0.015, 0.1); });
  if (kind === 'end') [392, 330].forEach((f, i) => { tone(f, i * 0.16, 0.5, 0.14); tone(f * 4, i * 0.16, 0.12, 0.025); });
  if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => { tone(f, 0.1 + i * 0.12, 0.8, 0.13); tone(f * 4, 0.1 + i * 0.12, 0.18, 0.03); });
}
