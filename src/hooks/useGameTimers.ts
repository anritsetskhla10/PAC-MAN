import { useCallback, useEffect, useRef, useState } from 'react';
import { createPausableTimer } from '../utils/pausableTimer';
import { BONUS_EXPIRATION_MS, POWER_MODE_DURATION_MS, POWER_MODE_FLASH_START_MS } from '../utils/constants';

/** Timers of a round. They stand still whenever the game is not running. */
export const useGameTimers = (isRunning: boolean) => {
  const [flashTimer] = useState(createPausableTimer);
  const [powerModeTimer] = useState(createPausableTimer);
  const [bonusTimer] = useState(createPausableTimer);
  const waveTimerRef = useRef<number>(0);

  useEffect(() => {
    if (!isRunning) return;
    const timers = [flashTimer, powerModeTimer, bonusTimer];
    timers.forEach(timer => timer.resume());
    return () => timers.forEach(timer => timer.pause());
  }, [isRunning, flashTimer, powerModeTimer, bonusTimer]);

  const startPowerTimers = useCallback((onFlash: () => void, onEnd: () => void) => {
    flashTimer.start(onFlash, POWER_MODE_FLASH_START_MS);
    powerModeTimer.start(onEnd, POWER_MODE_DURATION_MS);
  }, [flashTimer, powerModeTimer]);

  const startBonusTimer = useCallback((onExpire: () => void) => {
    bonusTimer.start(onExpire, BONUS_EXPIRATION_MS);
  }, [bonusTimer]);

  const clearBonusTimer = bonusTimer.clear;

  const clearAllTimers = useCallback(() => {
    flashTimer.clear();
    powerModeTimer.clear();
    bonusTimer.clear();
  }, [flashTimer, powerModeTimer, bonusTimer]);

  const resetWaveTimer = useCallback(() => {
    waveTimerRef.current = 0;
  }, []);

  useEffect(() => {
    return clearAllTimers;
  }, [clearAllTimers]);

  return {
    waveTimerRef,
    startPowerTimers,
    startBonusTimer,
    clearBonusTimer,
    clearAllTimers,
    resetWaveTimer
  };
};
