"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { HelpCircle, Command } from "lucide-react";
import { EXPERIMENT_REGISTRY } from "@/experiments/registry";

const SPRING = { type: "spring" as const, stiffness: 340, damping: 32, mass: 0.9 };

interface Props {
  setWelcomeOpen: (v: boolean) => void;
  onCmdK: () => void;
}

export default function NavPill({ setWelcomeOpen, onCmdK }: Props) {
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lockRef = useRef(false);
  const draggingRef = useRef(false);

  const scrollToSection = (idx: number) => {
    const id = EXPERIMENT_REGISTRY[idx].id;
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const activate = (idx: number, scroll = true) => {
    setActive(idx);
    lockRef.current = true;
    if (scroll) scrollToSection(idx);
    // center active tab in dock
    const el = tabRefs.current[idx];
    if (el) el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    window.setTimeout(() => { lockRef.current = false; }, 900);
  };

  // scroll sync
  useEffect(() => {
    const onScroll = () => {
      if (lockRef.current || draggingRef.current) return;
      const mid = window.scrollY + window.innerHeight * 0.4;
      let best = 0;
      let bestDist = Infinity;
      EXPERIMENT_REGISTRY.forEach((t, i) => {
        const el = document.getElementById(t.id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const d = Math.abs(top - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      setActive((prev) => (prev === best ? prev : best));
      const el = tabRefs.current[best];
      if (el) el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const indexFromPointer = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return active;
    const rect = track.getBoundingClientRect();
    const x = clientX - rect.left;
    let best = 0;
    let bestDist = Infinity;
    tabRefs.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const center = r.left + r.width / 2 - rect.left;
      const d = Math.abs(center - x);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const idx = indexFromPointer(e.clientX);
    activate(idx, true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const idx = indexFromPointer(e.clientX);
    if (idx !== active) activate(idx, true);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    draggingRef.current = false;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
  };

  const onWheel = (e: React.WheelEvent) => {
    const track = trackRef.current;
    if (!track) return;
    e.preventDefault();
    track.scrollLeft += e.deltaY * 0.85;
  };

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-[580px]">
      <motion.div
        layoutId="lab-dock-shell"
        className="glass-pill rounded-full h-12 flex items-center px-2 gap-1 select-none touch-none"
        transition={SPRING}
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
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="flex-1 overflow-x-auto no-scrollbar relative flex items-center gap-1 px-1 touch-pan-x cursor-grab active:cursor-grabbing"
        >
          {EXPERIMENT_REGISTRY.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => { tabRefs.current[i] = el; }}
              onClick={() => activate(i, true)}
              className="relative shrink-0 whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-full"
            >
              {active === i && (
                <motion.div
                  layoutId="active-nav-pill"
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: "linear-gradient(135deg, rgba(99,102,241,0.55), rgba(34,211,238,0.35))",
                    boxShadow: "inset 0 1px 1px rgba(255,255,255,0.35), 0 0 24px rgba(99,102,241,0.45)",
                    border: "1px solid rgba(255,255,255,0.25)",
                  }}
                  transition={SPRING}
                />
              )}
              <span className="relative shrink-0 whitespace-nowrap select-none">{t.label}</span>
            </button>
          ))}
        </div>

        <button
          onClick={onCmdK}
          className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition text-xs font-mono"
          aria-label="Command palette"
        >
          <Command size={14} />
        </button>
      </motion.div>
    </div>
  );
}
