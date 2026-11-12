import { useState } from 'react';
import { readPref, writePref } from './prefs';

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Độ rộng kéo được, được nhớ giữa các lần mở (SPEC §8.1). */
export function usePersistedNumber(key: string, initial: number, min: number, max: number) {
  const [value, setValue] = useState(() => clamp(readPref(key, initial), min, max));
  const set = (v: number) => {
    const next = clamp(v, min, max);
    setValue(next);
    writePref(key, next);
  };
  return [value, set] as const;
}

export function usePersistedBool(key: string, initial: boolean) {
  const [value, setValue] = useState(() => readPref(key, initial));
  const set = (v: boolean) => {
    setValue(v);
    writePref(key, v);
  };
  return [value, set] as const;
}
