"use client";

import { motion } from "framer-motion";
import { ArrowRight, LayoutGrid } from "lucide-react";

interface HeroProps {
  onEnter: () => void;
  onExplore: () => void;
}

export default function Hero({ onEnter, onExplore }: HeroProps) {
  return (
    <section
      id="hero"
      className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden px-6 pb-24 pt-28 text-center scroll-mt-24"
    >
      <div className="modern-pill px-5 py-2 text-xs font-mono tracking-widest text-white/70">
        CREATIVE CODING LAB • BY AZURITE4K
      </div>
      <div className="relative z-10 mt-8 max-w-4xl">
        <motion.h1
          className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-tight"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.1 }}
        >
          <span className="gradient-text">MY EXPERIMENT</span>
        </motion.h1>
        <motion.p
          className="mt-6 text-lg sm:text-xl text-white/60 max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.3 }}
        >
          Pushing browser capabilities through AI-directed creative coding — interactive physics, generative audio, and playable web experiments
        </motion.p>
        <motion.div
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.45 }}
        >
          {["20 Interactive Experiments", "60FPS Web Audio & Physics", "Zero External Assets"].map((t) => (
            <div key={t} className="modern-pill px-4 py-2 text-xs font-medium text-white/70">
              {t}
            </div>
          ))}
        </motion.div>
        <motion.div
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.6 }}
        >
          <button onClick={onEnter} className="modern-button px-8 py-4 text-white inline-flex items-center gap-2">
            Enter EXP #01
            <ArrowRight size={18} />
          </button>
          <button
            onClick={onExplore}
            className="modern-button-ghost px-6 py-4 inline-flex items-center gap-2"
          >
            <LayoutGrid size={18} />
            Browse all 20
          </button>
        </motion.div>
      </div>
    </section>
  );
}
