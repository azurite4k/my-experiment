"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import { EXPERIMENT_REGISTRY } from "@/experiments/registry";
import type { AppTab } from "@/components/BottomNav";

interface Props {
  open: boolean;
  onClose: () => void;
  setWelcomeOpen: (v: boolean) => void;
  onSelectExperiment: (id: string) => void;
  onNavigate: (tab: AppTab) => void;
}

export default function CommandPalette({
  open,
  onClose,
  setWelcomeOpen,
  onSelectExperiment,
  onNavigate,
}: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const items = [
    { id: "home", label: "Go to Home", action: () => { onNavigate("home"); onClose(); } },
    { id: "experiments", label: "Browse all experiments", action: () => { onNavigate("experiments"); onClose(); } },
    { id: "about", label: "About this app", action: () => { onNavigate("about"); onClose(); } },
    ...EXPERIMENT_REGISTRY.filter((e) => e.id !== "hero").map((e) => ({
      id: e.id,
      label: `Open ${e.label} — ${e.title}`,
      action: () => { onSelectExperiment(e.id); onClose(); },
    })),
    { id: "welcome", label: "Open Welcome Card", action: () => { setWelcomeOpen(true); onClose(); } },
    { id: "drone", label: "Toggle Ambient Drone Audio", action: () => { window.dispatchEvent(new CustomEvent("toggle-drone")); onClose(); } },
    { id: "reset", label: "Reset All Experiments", action: () => { window.dispatchEvent(new CustomEvent("reset-all-experiments")); onClose(); } },
  ].filter((i) => i.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
      if (e.key === "Enter" && items[active]) { items[active].action(); }
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, active, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] p-4 bg-black/70"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            className="modern-card w-full max-w-xl p-4 rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              autoFocus
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              placeholder="Type a command or jump to..."
              className="w-full bg-transparent outline-none text-white placeholder-white/30 text-sm px-2 py-2 border-b border-white/10"
            />
            <div className="mt-2 max-h-72 overflow-y-auto">
              {items.map((it, i) => (
                <button
                  key={it.id + i}
                  onClick={it.action}
                  onMouseEnter={() => setActive(i)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${i === active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5"}`}
                >
                  {it.label}
                </button>
              ))}
              {items.length === 0 && <div className="px-3 py-2 text-sm text-white/30">No results</div>}
            </div>
            <div className="mt-2 text-[10px] text-white/30 font-mono px-2">↑↓ navigate • Enter select • Esc close</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
