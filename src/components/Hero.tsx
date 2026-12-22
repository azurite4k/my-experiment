"use client";

import { motion } from "framer-motion";

export default function Hero() {
  return (
    <section id="hero" className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden scroll-mt-24">
      <div className="absolute top-24 left-1/2 -translate-x-1/2 z-20">
        <div className="modern-pill px-5 py-2 text-xs font-mono tracking-widest text-white/70">
          CREATIVE CODING LAB • BY AZURITE4K
        </div>
      </div>
      <div className="relative z-10 text-center px-6 max-w-4xl mt-12">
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
          className="mt-10"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.6 }}
        >
          <button
            onClick={() => document.getElementById("exp-01")?.scrollIntoView({ behavior: "smooth" })}
            className="modern-button px-8 py-4 text-white inline-flex items-center gap-2"
          >
            Enter EXP #01
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path></svg>
          </button>
        </motion.div>
      </div>
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 text-white/40 text-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <span>Scroll</span>
        <motion.div
          className="w-6 h-10 rounded-full border border-white/20 flex items-start justify-center p-1"
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
        >
          <motion.div className="w-1.5 h-1.5 rounded-full bg-white/50" animate={{ y: [0, 12, 0] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }} />
        </motion.div>
      </motion.div>
    </section>
  );
}
