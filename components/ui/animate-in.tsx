"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { cn } from "@/lib/utils";

/**
 * Generic fade/slide-in wrapper. Only ever receives already-rendered `children`, never a component
 * reference or function as a prop — that's what lets server components use it directly (passing
 * rendered JSX across the server/client boundary is fine; passing a component or function isn't).
 */
export function AnimateIn({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    animate(ref.current, { opacity: [0, 1], translateY: [8, 0], duration: 400, ease: "outQuad" });
  }, []);

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}
