import { useCallback, useEffect, useRef, useState } from 'react';
import { cycleDurationMs, phaseAt, phaseMidpoint, type CardiacCycleClock } from './cardiacCycle.ts';
import type { Phase } from './data.ts';

type CycleListener = (position: number) => void;
export type SubscribeCardiacCycle = (listener: CycleListener) => () => void;

const motionPreference = '(prefers-reduced-motion: reduce)';

function allowsAutoplay() {
  return typeof window !== 'undefined' && !window.matchMedia(motionPreference).matches;
}

const standardCycle = [cycleDurationMs];

export function useCardiacCycle(enabled = true, durations: readonly number[] = standardCycle) {
  const [clock] = useState<CardiacCycleClock>(() => ({ position: phaseMidpoint('pumping') }));
  const [phase, setPhase] = useState<Phase>('pumping');
  const [playing, setPlaying] = useState(allowsAutoplay);
  const activePhase = useRef(phase);
  const activePlayback = useRef(playing);
  const lastFrame = useRef<number | null>(null);
  const interval = useRef(0);
  const listeners = useRef(new Set<CycleListener>());

  const setPosition = useCallback((position: number) => {
    clock.position = position;
    const nextPhase = phaseAt(position);

    if (nextPhase !== activePhase.current) {
      activePhase.current = nextPhase;
      setPhase(nextPhase);
    }

    listeners.current.forEach((listener) => listener(position));
  }, [clock]);

  const setPlayback = useCallback((enabled: boolean) => {
    activePlayback.current = enabled;
    lastFrame.current = null;
    setPlaying(enabled);
  }, []);

  const pause = useCallback(() => setPlayback(false), [setPlayback]);
  const resumeAutoplay = useCallback(() => {
    if (allowsAutoplay()) setPlayback(true);
  }, [setPlayback]);
  const toggle = useCallback(() => setPlayback(!activePlayback.current), [setPlayback]);

  const choosePhase = useCallback((nextPhase: Phase) => {
    pause();
    setPosition(phaseMidpoint(nextPhase));
  }, [pause, setPosition]);

  const reset = useCallback(() => {
    interval.current = 0;
    setPosition(phaseMidpoint('pumping'));
    setPlayback(allowsAutoplay());
  }, [setPlayback, setPosition]);

  const subscribe = useCallback<SubscribeCardiacCycle>((listener) => {
    const subscriptions = listeners.current;
    subscriptions.add(listener);
    return () => { subscriptions.delete(listener); };
  }, []);

  useEffect(() => {
    const query = window.matchMedia(motionPreference);
    const onPreferenceChange = (event: MediaQueryListEvent) => { if (event.matches) pause(); };
    query.addEventListener('change', onPreferenceChange);
    return () => query.removeEventListener('change', onPreferenceChange);
  }, [pause]);

  useEffect(() => {
    if (!enabled || !playing) return;
    let frame: number | null = null;

    function update(now: number) {
      frame = null;
      if (!activePlayback.current || document.hidden) return;

      if (lastFrame.current !== null) {
        const cycleLength = durations[interval.current];
        const elapsed = Math.min(now - lastFrame.current, 100);
        const next = clock.position + elapsed / cycleLength;
        if (next >= 1) {
          interval.current = (interval.current + 1) % durations.length;
          setPosition((next - 1) * cycleLength / durations[interval.current]);
        } else {
          setPosition(next);
        }
      }

      lastFrame.current = now;
      frame = requestAnimationFrame(update);
    }

    function syncVisibility() {
      if (frame !== null) cancelAnimationFrame(frame);
      lastFrame.current = null;
      frame = !document.hidden && activePlayback.current ? requestAnimationFrame(update) : null;
    }

    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      lastFrame.current = null;
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [clock, durations, enabled, playing, setPosition]);

  const follow = useCallback((position: number, running: boolean) => {
    setPosition(position);
    if (activePlayback.current !== running) setPlayback(running);
  }, [setPlayback,setPosition]);
  return { clock, phase, playing, pause, resumeAutoplay, toggle, choosePhase, reset, subscribe, follow };
}
