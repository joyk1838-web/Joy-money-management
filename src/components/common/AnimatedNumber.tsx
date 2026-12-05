import React, { useEffect, useRef, useState } from 'react';
import { CurrencyCode } from '../../types/finance';
import { formatCurrency } from '../../utils/currency';

interface AnimatedNumberProps {
  value: number;
  currency: CurrencyCode;
  compact?: boolean;
  showSign?: boolean;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  currency,
  compact = false,
  showSign = false,
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || Math.abs(value - prevValueRef.current) < 0.001) {
      prevValueRef.current = value;
      setDisplayValue(value);
      return;
    }

    const startVal = prevValueRef.current;
    const targetVal = value;
    const duration = 420;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth ease-out cubic curve
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (targetVal - startVal) * eased;
      setDisplayValue(current);

      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevValueRef.current = targetVal;
        setDisplayValue(targetVal);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      prevValueRef.current = targetVal;
    };
  }, [value]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatCurrency(displayValue, currency, { compact, showSign })}
    </span>
  );
};
