// ================================================================
// RankVolt ULTRA PRO MAX — ZERO-WEIGHT WEB AUDIO + HAPTIC ENGINE
// Pure synthesized glass ticks, harmonic chimes & Android micro-haptics
// Zero external audio files · Instant response · 1-tap mute toggle
// ================================================================

const SOUND_STORAGE_KEY = 'rankvolt_sound_enabled';

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (audioCtx && audioCtx.state !== 'closed') {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    audioCtx = new Ctx();
    return audioCtx;
  } catch {
    return null;
  }
}

export function isSoundEnabled() {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {}
}

export function toggleSoundEnabled() {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) playTick();
  return next;
}

export function isSoundMuted() {
  return !isSoundEnabled();
}

export function setSoundMuted(muted) {
  setSoundEnabled(!muted);
}

export function toggleSoundMuted() {
  const nextMuted = !isSoundMuted();
  setSoundMuted(nextMuted);
  if (!nextMuted) playTick();
  return nextMuted;
}

// Crisp Android micro-haptic feedback (silently ignored on unsupported devices)
export function triggerHaptic(pattern = 8) {
  if (!isSoundEnabled()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {}
}

function playTone(freq, duration = 0.08, type = 'sine', peakGain = 0.045, delay = 0, slideTo = null) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {}
}

// Soft crystalline glass tick (option click, tab switch, card flip)
export function playTick() {
  triggerHaptic(7);
  playTone(760, 0.048, 'sine', 0.032, 0, 520);
}

// Clean dual-tone ascending chime (daily goal check, flashcard Know It, bookmark)
export function playChime() {
  triggerHaptic([10, 20, 12]);
  playTone(659.25, 0.11, 'sine', 0.042, 0);
  playTone(987.77, 0.16, 'triangle', 0.036, 0.055);
}

// Escalating pitch combo chime for SpeedBlitz streaks (streak >= 1)
export function playCombo(streak = 1) {
  triggerHaptic(streak >= 3 ? [10, 18, 16] : 10);
  const boost = Math.min(streak, 7) * 52;
  playTone(620 + boost, 0.1, 'sine', 0.042, 0);
  playTone(880 + boost * 1.25, 0.16, 'triangle', 0.038, 0.05);
}

// Warm harmonic triumph triad (test completed, mistake mastered, milestone reached)
export function playSuccess() {
  triggerHaptic([12, 24, 16, 24, 22]);
  playTone(523.25, 0.15, 'sine', 0.042, 0);
  playTone(659.25, 0.16, 'sine', 0.04, 0.075);
  playTone(783.99, 0.22, 'triangle', 0.042, 0.15);
  playTone(1046.5, 0.28, 'sine', 0.032, 0.22);
}

// Muted soft tap (deselect / review again / wrong answer)
export function playSoftTap() {
  triggerHaptic(14);
  playTone(340, 0.07, 'sine', 0.028, 0, 260);
}
