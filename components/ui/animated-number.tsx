"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";

export function AnimatedNumber({
  value,
  duration = 900,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  duration?: number;
  /** Decimal places to render, e.g. 1 for "4.2d". Plain primitives only — this crosses the server/client boundary. */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const prevValue = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const render = (n: number) => {
      el.textContent = `${prefix}${n.toFixed(decimals)}${suffix}`;
    };

    const state = { n: prevValue.current };
    render(state.n);
    animate(state, {
      n: value,
      duration,
      ease: "outExpo",
      onUpdate: () => render(state.n),
    });
    prevValue.current = value;
  }, [value, duration, decimals, prefix, suffix]);

  return <span ref={ref} className={className} />;
}
