import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPausableTimer } from '../utils/pausableTimer';

describe('createPausableTimer', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('counts only the time it was running, across several pauses', () => {
    const done = vi.fn();
    const timer = createPausableTimer();
    timer.start(done, 1000);
    for (let i = 0; i < 3; i++) {
      vi.advanceTimersByTime(300);
      timer.pause();
      timer.pause();
      vi.advanceTimersByTime(5000);
      timer.resume();
      timer.resume();
    }
    vi.advanceTimersByTime(99);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a new start replaces the pending one', () => {
    const first = vi.fn();
    const second = vi.fn();
    const timer = createPausableTimer();
    timer.start(first, 1000);
    vi.advanceTimersByTime(500);
    timer.start(second, 1000);
    vi.advanceTimersByTime(1000);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('does not come back after clear, or after it has already fired', () => {
    const done = vi.fn();
    const timer = createPausableTimer();
    timer.start(done, 1000);
    timer.pause();
    timer.clear();
    timer.resume();
    vi.advanceTimersByTime(5000);
    expect(done).not.toHaveBeenCalled();

    timer.start(done, 100);
    vi.advanceTimersByTime(100);
    timer.resume();
    vi.advanceTimersByTime(5000);
    expect(done).toHaveBeenCalledTimes(1);
  });
});
