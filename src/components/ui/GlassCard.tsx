"use client";

import { useRef, type ReactNode, type CSSProperties } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export default function GlassCard({ children, className = "", style }: GlassCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--mx", x + "%");
    el.style.setProperty("--my", y + "%");
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      className={`liquid-glass ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
