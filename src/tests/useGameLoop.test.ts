import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useGameLoop } from '../hooks/useGameLoop';
import { LEVEL_MAPS, GHOST_CONFIG } from '../utils/constants';
import { GhostState, type Ghost, type GlobalMode, type Difficulty } from '../types';

type RafCb = (time: number) => void;

let rafCb: RafCb | null = null;
const clock = { t: 0 };

const makeProps = (overrides: {
  ghost: Ghost;
  player?: { x: number; z: number };
}) => ({
  gameStatus: 'playing' as const,
  gameStateRef: {
    current: {
      remainingFood: 200,
      dotsEaten: 100,
      globalMode: 'CHASE' as GlobalMode,
      waveIndex: 7, // final wave has duration -1, so no wave transitions fire
      difficulty: 'HARD' as Difficulty,
    },
  },
  setGlobalMode: vi.fn(),
  setWaveIndex: vi.fn(),
  playerPosRef: { current: overrides.player ?? { x: 17, z: 13 } },
  playerDirRef: { current: { x: 1, z: 0 } },
  ghostsPosRef: { current: [overrides.ghost] },
  layoutRef: { current: LEVEL_MAPS[0] },
  waveTimerRef: { current: 0 },
  notifyListeners: vi.fn(),
  handleCollisionHit: vi.fn(),
});

const normalGhost = (x: number, z: number): Ghost => ({
  x,
  z,
  startX: x,
  startZ: z,
  color: GHOST_CONFIG.BLINKY.color,
  state: GhostState.NORMAL,
  currentDir: { x: 1, z: 0 },
  movementProgress: 0,
});

describe('useGameLoop', () => {
  beforeEach(() => {
    rafCb = null;
    clock.t = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: RafCb) => {
      rafCb = cb;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.spyOn(performance, 'now').mockImplementation(() => clock.t);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const tick = (ms: number) => {
    clock.t += ms;
    act(() => {
      rafCb?.(clock.t);
    });
  };

  it('does not run the loop unless playing', () => {
    const props = makeProps({ ghost: normalGhost(1, 1) });
    renderHook((p) => useGameLoop(p), {
      initialProps: { ...props, gameStatus: 'ready' as unknown as 'playing' },
    });
    expect(rafCb).toBeNull();
  });

  it('advances ghosts and notifies listeners while playing', () => {
    const props = makeProps({ ghost: normalGhost(1, 1), player: { x: 17, z: 13 } });
    renderHook(() => useGameLoop(props));
    expect(rafCb).not.toBeNull();

    // 400ms => 8 ticks of 50ms; at NORMAL speed (0.20) the ghost crosses ~1.6 cells.
    tick(200);
    tick(200);

    const ghost = props.ghostsPosRef.current[0];
    const moved = ghost.x !== 1 || ghost.z !== 1 || ghost.movementProgress !== 0;
    expect(moved).toBe(true);
    expect(props.notifyListeners).toHaveBeenCalled();
  });

  it('does not replay the time it missed after a long gap between frames', () => {
    // A hidden tab or a sleeping laptop stops requestAnimationFrame, so the next
    // frame arrives with all the missed time at once.
    const props = makeProps({ ghost: normalGhost(1, 1), player: { x: 17, z: 13 } });
    const moves = vi.fn();
    let ghosts = props.ghostsPosRef.current;
    props.ghostsPosRef = {
      get current() { return ghosts; },
      set current(next) { moves(); ghosts = next; },
    };
    renderHook(() => useGameLoop(props));

    tick(30_000);

    // At 0.2 cells per tick, five ticks are one cell.
    expect(moves.mock.calls.length).toBeLessThanOrEqual(5);
    expect(props.handleCollisionHit).not.toHaveBeenCalled();
  });

  it('dispatches a collision when a ghost overlaps the player', () => {
    // Ghost and player share a cell; a single tick keeps the ghost in place
    // (progress < 1) so the collision check fires.
    const props = makeProps({ ghost: normalGhost(1, 1), player: { x: 1, z: 1 } });
    renderHook(() => useGameLoop(props));

    tick(50);

    expect(props.handleCollisionHit).toHaveBeenCalled();
  });
});
