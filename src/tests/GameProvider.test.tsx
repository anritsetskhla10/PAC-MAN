import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useEffect } from 'react';
import { act, render } from '@testing-library/react';
import { ThemeProvider } from '../context/ThemeProvider';
import { GameProvider } from '../context/GameProvider';
import {
  useGameMetrics,
  useGameSession,
  useGameLayout,
  useGameRefs,
  useGameActions,
} from '../context/GameContext';
import { TileType, GhostState } from '../types';

// Audio relies on Howler/use-sound which does not run under jsdom.
vi.mock('../hooks/useGameAudio', () => ({
  useGameAudio: () => ({
    playIntro: vi.fn(),
    stopIntro: vi.fn(),
    playLevelUp: vi.fn(),
    playChomp: vi.fn(),
    playDeath: vi.fn(),
    playEatGhost: vi.fn(),
    playExtraLife: vi.fn(),
    playFruit: vi.fn(),
    playPowerPellet: vi.fn(),
  }),
}));

// The requestAnimationFrame loop is covered separately (useGameLoop.test.ts);
// here we exercise the synchronous action logic in isolation.
vi.mock('../hooks/useGameLoop', () => ({
  useGameLoop: () => {},
}));

type Api = {
  metrics: ReturnType<typeof useGameMetrics>;
  session: ReturnType<typeof useGameSession>;
  layout: ReturnType<typeof useGameLayout>;
  refs: ReturnType<typeof useGameRefs>;
  actions: ReturnType<typeof useGameActions>;
};

const setup = () => {
  let latest: Api | null = null;

  const Harness = () => {
    const metrics = useGameMetrics();
    const session = useGameSession();
    const layout = useGameLayout();
    const refs = useGameRefs();
    const actions = useGameActions();
    useEffect(() => {
      latest = { metrics, session, layout, refs, actions };
    });
    return null;
  };

  render(
    <ThemeProvider>
      <GameProvider>
        <Harness />
      </GameProvider>
    </ThemeProvider>
  );
  const api = () => latest!;
  act(() => api().actions.startGame()); // idle -> ready (restartGame)
  act(() => api().actions.startRound()); // ready -> playing
  return api;
};

const findTile = (layout: number[][], type: number) => {
  for (let z = 0; z < layout.length; z++) {
    for (let x = 0; x < layout[z].length; x++) {
      if (layout[z][x] === type) return { x, z };
    }
  }
  throw new Error(`tile ${type} not found`);
};

describe('GameProvider game logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('starts a round in the playing state with full lives', () => {
    const api = setup();
    expect(api().session.gameStatus).toBe('playing');
    expect(api().metrics.lives).toBe(3);
    expect(api().metrics.remainingFood).toBeGreaterThan(0);
  });

  it('eating a dot adds 10 points and empties the cell', () => {
    const api = setup();
    const scoreBefore = api().metrics.score;
    const foodBefore = api().metrics.remainingFood;
    const dot = findTile(api().refs.layoutRef.current, TileType.FOOD);

    act(() => api().actions.movePlayer(dot.x, dot.z));

    expect(api().metrics.score).toBe(scoreBefore + 10);
    expect(api().metrics.remainingFood).toBe(foodBefore - 1);
    expect(api().refs.layoutRef.current[dot.z][dot.x]).toBe(TileType.EMPTY);
  });

  it('eating a power pellet adds 50 and scares the ghosts', () => {
    const api = setup();
    const scoreBefore = api().metrics.score;
    const power = findTile(api().refs.layoutRef.current, TileType.POWER_PELLET);

    act(() => api().actions.movePlayer(power.x, power.z));

    expect(api().metrics.score).toBe(scoreBefore + 50);
    expect(
      api().refs.ghostsPosRef.current.every((g) => g.state === GhostState.SCARED)
    ).toBe(true);
  });

  it('eating a scared ghost adds 200 and marks it EATEN', () => {
    const api = setup();
    const power = findTile(api().refs.layoutRef.current, TileType.POWER_PELLET);
    act(() => api().actions.movePlayer(power.x, power.z));

    const scoreBefore = api().metrics.score;
    const ghost = api().refs.ghostsPosRef.current[0];
    act(() =>
      api().actions.movePlayer(Math.round(ghost.x), Math.round(ghost.z))
    );

    expect(api().metrics.score).toBe(scoreBefore + 200);
    expect(api().refs.ghostsPosRef.current[0].state).toBe(GhostState.EATEN);
  });

  it('colliding with a normal ghost costs a life and resets to ready', () => {
    const api = setup();
    const livesBefore = api().metrics.lives;
    const ghost = api().refs.ghostsPosRef.current[0];
    expect(ghost.state).toBe(GhostState.NORMAL);

    act(() =>
      api().actions.movePlayer(Math.round(ghost.x), Math.round(ghost.z))
    );

    expect(api().metrics.lives).toBe(livesBefore - 1);
    expect(api().session.gameStatus).toBe('ready');
  });

  it('eating all food wins the level', () => {
    const api = setup();
    act(() => {
      const layout = api().refs.layoutRef.current;
      const cells: { x: number; z: number }[] = [];
      for (let z = 0; z < layout.length; z++) {
        for (let x = 0; x < layout[z].length; x++) {
          const t = layout[z][x];
          if (t === TileType.FOOD || t === TileType.POWER_PELLET) {
            cells.push({ x, z });
          }
        }
      }
      for (const c of cells) api().actions.movePlayer(c.x, c.z);
    });

    expect(api().metrics.remainingFood).toBe(0);
    expect(api().session.gameStatus).toBe('won');
  });

  it('pauses when the tab is hidden, and waits for the player to resume', () => {
    const api = setup();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(api().session.gameStatus).toBe('paused');

    hidden.mockReturnValue(false);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(api().session.gameStatus).toBe('paused');
    hidden.mockRestore();
  });

  it('power mode stands still while paused and continues with the time left', () => {
    const api = setup();
    const power = findTile(api().refs.layoutRef.current, TileType.POWER_PELLET);
    const everyGhostIs = (state: GhostState) =>
      api().refs.ghostsPosRef.current.every((g) => g.state === state);

    act(() => api().actions.movePlayer(power.x, power.z));
    act(() => { vi.advanceTimersByTime(3000); });
    act(() => api().actions.pauseGame());
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(everyGhostIs(GhostState.SCARED)).toBe(true);

    act(() => api().actions.resumeGame());
    act(() => { vi.advanceTimersByTime(1900); });
    expect(everyGhostIs(GhostState.SCARED)).toBe(true);
    act(() => { vi.advanceTimersByTime(200); });
    expect(everyGhostIs(GhostState.FLASHING)).toBe(true);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(everyGhostIs(GhostState.NORMAL)).toBe(true);
  });

  it('a bonus fruit does not expire while the game is paused', () => {
    const api = setup();
    // The ghosts are out of the way: only the food count matters here.
    api().refs.ghostsPosRef.current = [];
    for (let dot = 0; dot < 30; dot++) {
      const food = findTile(api().refs.layoutRef.current, TileType.FOOD);
      act(() => api().actions.movePlayer(food.x, food.z));
    }
    expect(api().layout.activeBonus?.type).toBe('CHERRY');

    act(() => api().actions.pauseGame());
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(api().layout.activeBonus?.type).toBe('CHERRY');

    act(() => api().actions.resumeGame());
    act(() => { vi.advanceTimersByTime(15_100); });
    expect(api().layout.activeBonus).toBeNull();
  });

  it('nextLevel advances the level and reloads the food', () => {
    const api = setup();
    const levelBefore = api().session.level;

    act(() => api().actions.nextLevel());

    expect(api().session.level).toBe(levelBefore + 1);
    expect(api().session.gameStatus).toBe('ready');
    expect(api().metrics.remainingFood).toBeGreaterThan(0);
  });
});
