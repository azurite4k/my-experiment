"use client";

import { useRef, type WheelEvent } from "react";
import { motion } from "framer-motion";
import { HelpCircle, Command } from "lucide-react";
import { EXPERIMENT_REGISTRY } from "@/experiments/registry";

interface Props {
  activeId: string | null;
  onSelect: (id: string) => void;
  setWelcomeOpen: (v: boolean) => void;
  onCmdK: () => void;
}

export default function NavPill({ activeId, onSelect, setWelcomeOpen, onCmdK }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const current = activeId ?? "hero";

  const onWheel = (e: WheelEvent) => {
    const track = trackRef.current;
    if (!track) return;
    e.preventDefault();
    track.scrollLeft += e.deltaY * 0.85;
  };

  return (
    <div className="fixed top-4 left-1/2 z-50 w-[92vw] max-w-[680px] -translate-x-1/2">
      <div
        className="modern-pill flex h-12 items-center gap-1 rounded-full px-2"
        style={{ background: "rgba(24, 24, 27, 0.96)" }}
      >
        <button
          onClick={() => setWelcomeOpen(true)}
          className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition"
          aria-label="Lab info"
        >
          <HelpCircle size={16} />
        </button>

        <div
          ref={trackRef}
          onWheel={onWheel}
          className="flex-1 overflow-x-auto no-scrollbar relative flex items-center gap-1 px-1"
        >
          {EXPERIMENT_REGISTRY.map((item) => {
            const isActive = current === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={`relative shrink-0 whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-full transition ${
                  isActive ? "text-white" : "text-white/60 hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="active-nav-pill"
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-lg"
                    transition={{ type: "spring", stiffness: 340, damping: 32 }}
                  />
                )}
                <span className="relative">{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={onCmdK}
          className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition text-xs font-mono"
          aria-label="Command palette"
        >
          <Command size={14} />
        </button>
      </div>
    </div>
  );
}
