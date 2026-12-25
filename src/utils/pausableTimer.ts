export interface PausableTimer {
  /** Runs the callback once after delayMs of unpaused time. Replaces a pending one. */
  start(callback: () => void, delayMs: number): void;
  pause(): void;
  resume(): void;
  clear(): void;
}

export const createPausableTimer = (): PausableTimer => {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let pending: (() => void) | null = null;
  let remainingMs = 0;
  let runningSince = 0;

  const clear = () => {
    if (timeoutId !== null) clearTimeout(timeoutId);
    timeoutId = null;
    pending = null;
  };

  const run = () => {
    runningSince = performance.now();
    timeoutId = setTimeout(() => {
      const callback = pending;
      clear();
      callback?.();
    }, remainingMs);
  };

  return {
    start(callback, delayMs) {
      clear();
      pending = callback;
      remainingMs = delayMs;
      run();
    },
    pause() {
      if (timeoutId === null) return;
      clearTimeout(timeoutId);
      timeoutId = null;
      remainingMs = Math.max(0, remainingMs - (performance.now() - runningSince));
    },
    resume() {
      if (timeoutId === null && pending !== null) run();
    },
    clear,
  };
};
