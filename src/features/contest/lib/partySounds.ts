'use client';

// Short original music-box cues. A gesture unlocks audio on phones and TVs.
const preferenceKey = 'gingerbread.sound';
const tunes = {
  welcome: [523, 659, 784],
  open: [392, 523, 659, 784, 1047, 1319],
  ready: [784, 1047],
  suspense: [392, 494, 587, 784],
  saved: [659, 988, 1047],
  arrival: [523, 784],
  tally: [880],
  award: [784, 988, 1175],
  podium: [659, 784, 1047, 1319],
  champion: [523, 659, 784, 1047, 988, 1175, 1568],
};
type Cue = keyof typeof tunes;

let audio: AudioContext | undefined;
let muted = false;
let initialized = false;
let lastTick = -Infinity;
const listeners = new Set<() => void>();

export function soundState() {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return 'unavailable';
  return muted ? 'muted' : audio?.state === 'running' ? 'playing' : 'ready';
}

function notify() {
  listeners.forEach((listener) => listener());
}

function readPreference() {
  if (initialized) return;
  initialized = true;
  try { muted = localStorage.getItem(preferenceKey) === 'off'; } catch { /* Session only. */ }
}

export function subscribeToSound(listener: () => void) {
  readPreference();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function unlockSound() {
  readPreference();
  if (muted || typeof window.AudioContext !== 'function') return;
  try {
    if (!audio || audio.state === 'closed') {
      audio = new AudioContext();
      lastTick = -Infinity;
      audio.onstatechange = notify;
    }
    if (audio.state !== 'running') void audio.resume().catch(() => {});
    notify();
  } catch { /* Scoring also works on devices without audio output. */ }
}

export function toggleSound() {
  muted = soundState() === 'playing';
  try { localStorage.setItem(preferenceKey, muted ? 'off' : 'on'); } catch { /* Session only. */ }
  if (muted) {
    void audio?.close().catch(() => {});
    audio = undefined;
  } else {
    unlockSound();
    playCue('welcome');
  }
  notify();
}

function bell(context: AudioContext, frequency: number, start: number, volume: number, duration: number) {
  for (const ratio of [1, 2.01]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency * ratio;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(ratio === 1 ? volume : volume * 0.17, start + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
  }
}

export function playCue(cue: Cue) {
  if (!audio || muted || audio.state === 'closed' || document.hidden) return;
  const context = audio;
  const start = context.currentTime;
  if (cue === 'tally') {
    if (start - lastTick < .55) return;
    lastTick = start;
  }
  const spacing = cue === 'champion' ? .14 : .093;
  tunes[cue].forEach((frequency, i) => {
    bell(context, frequency, start + i * spacing, cue === 'tally' ? .028 : .07, cue === 'tally' ? .16 : .48);
  });
}

export function playSlider(value: number, min: number, max: number) {
  unlockSound();
  if (!audio || muted || audio.currentTime - lastTick < .042) return;
  lastTick = audio.currentTime;
  const step = Math.round((value - min) / Math.max(1, max - min) * 10);
  const notes = [330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319];
  bell(audio, notes[step], audio.currentTime, .052, .16);
}
