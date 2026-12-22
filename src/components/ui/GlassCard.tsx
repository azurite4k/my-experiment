import { type ReactNode, type CSSProperties } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export default function GlassCard({ children, className = "", style, onPointerMove }: GlassCardProps) {
  return (
    <div
      onPointerMove={onPointerMove}
      className={`modern-card ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
