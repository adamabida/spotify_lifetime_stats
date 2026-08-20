import { useEffect, useState } from 'react';

interface CounterOptions {
  target: number;
  duration?: number;
  active: boolean;
}

/** Animates a number from 0 to target over `duration` ms */
export function useAnimatedCounter({ target, duration = 1800, active }: CounterOptions): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active || target === 0) { setValue(0); return; }

    const start = performance.now();
    let raf: number;

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(ease * target));
      if (progress < 1) raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, active]);

  return value;
}
