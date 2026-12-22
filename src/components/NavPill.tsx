"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { House, FlaskConical, Shuffle, Info, Command } from "lucide-react";
import { EXPERIMENT_REGISTRY } from "@/experiments/registry";

const SPRING = { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.9 };

interface Props {
  setWelcomeOpen: (v: boolean) => void;
  onCmdK: () => void;
}

export default function NavPill({ setWelcomeOpen, onCmdK }: Props) {
  const [zone, setZone] = useState<"home" | "explore">("home");

  useEffect(() => {
    const onScroll = () => {
      const grid = document.getElementById("experiments");
      const trigger = grid
        ? grid.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.5
        : Infinity;
      setZone(window.scrollY >= trigger ? "explore" : "home");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jumpRandom = () => {
    const items = EXPERIMENT_REGISTRY.filter((t) => t.number > 0);
    const pick = items[Math.floor(Math.random() * items.length)];
    scrollTo(pick.id);
  };

  const tabs = [
    { id: "home", label: "Home", icon: House, action: () => scrollTo("hero"), active: zone === "home" },
    { id: "explore", label: "Explore", icon: FlaskConical, action: () => scrollTo("experiments"), active: zone === "explore" },
    { id: "random", label: "Random", icon: Shuffle, action: jumpRandom, active: false },
    { id: "about", label: "About", icon: Info, action: () => setWelcomeOpen(true), active: false },
  ];

  return (
    <div className="fixed left-1/2 -translate-x-1/2 float-bottom-nav z-50 w-[94vw] max-w-[420px]">
      <motion.div
        layoutId="lab-dock-shell"
        transition={SPRING}
        className="nav-glass rounded-[28px] h-[68px] flex items-center px-2 gap-1 select-none"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={tab.action}
            aria-label={tab.label}
            aria-current={tab.active ? "true" : undefined}
            className="relative flex-1 h-full flex flex-col items-center justify-center gap-1 rounded-2xl outline-none"
          >
            {tab.active && (
              <motion.div
                layoutId="nav-active-tab"
                className="absolute inset-0 rounded-2xl bg-white/10 border border-white/15"
                style={{ boxShadow: "inset 0 1px 1px rgba(255,255,255,0.18)" }}
                transition={SPRING}
              />
            )}
            <tab.icon
              size={19}
              className={`relative transition-colors ${tab.active ? "text-cyan-300" : "text-white/55"}`}
            />
            <span
              className={`relative text-[10px] font-medium leading-none transition-colors ${tab.active ? "text-white" : "text-white/50"}`}
            >
              {tab.label}
            </span>
          </button>
        ))}

        <div className="w-px h-8 bg-white/10 mx-1 shrink-0" />

        <button
          onClick={onCmdK}
          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white/55 hover:bg-white/10 hover:text-white transition"
          aria-label="Command palette"
        >
          <Command size={16} />
        </button>
      </motion.div>
    </div>
  );
}
