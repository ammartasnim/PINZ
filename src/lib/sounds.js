import logonSound from '../assets/sounds/Windows XP Logon Sound.mp3';
import logoffSound from '../assets/sounds/Windows XP Logoff Sound.mp3';
import errorSound from '../assets/sounds/Windows XP Error.mp3';
import shutdownSound from '../assets/sounds/Windows XP Shutdown.mp3';
import notifySound from '../assets/sounds/Windows XP Notify.mp3';
import startupSound from '../assets/sounds/Windows XP Startup.mp3';

const soundSources = {
  logon: logonSound,
  logoff: logoffSound,
  error: errorSound,
  shutdown: shutdownSound,
  notify: notifySound,
  startup: startupSound,
};

const lastPlayedAt = {};

let pendingAudio = null;

const flushPending = () => {
  if (!pendingAudio) return;
  const audio = pendingAudio;
  pendingAudio = null;
  try {
    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  } catch {
    // ignore autoplay-blocked or unsupported audio errors
  }
};

const retryOnGesture = () => {
  flushPending();
  window.removeEventListener('pointerdown', retryOnGesture);
  window.removeEventListener('keydown', retryOnGesture);
};

export const playSound = (name) => {
  const src = soundSources[name];
  if (!src || typeof window === 'undefined' || !window.Audio) return;

  const now = Date.now();
  if (now - (lastPlayedAt[name] || 0) < 150) return;

  lastPlayedAt[name] = now;

  const audio = new Audio(src);

  try {
    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        // Autoplay was blocked (e.g. the 404 page loaded from a typed URL,
        // before any user gesture). Queue it and play on the next interaction.
        pendingAudio = audio;
        window.addEventListener('pointerdown', retryOnGesture);
        window.addEventListener('keydown', retryOnGesture);
      });
    }
  } catch {
    // ignore autoplay-blocked or unsupported audio errors
  }
};