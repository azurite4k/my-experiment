"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { EXPERIMENT_REGISTRY } from "@/experiments/registry";

const hueFor = (n: number) => (n * 47 + 190) % 360;

export default function ExperimentShowcase() {
  const items = EXPERIMENT_REGISTRY.filter((t) => t.number > 0);

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="experiments" className="relative py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div
          className="mb-10"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ type: "spring", stiffness: 200, damping: 24 }}
        >
          <span className="text-xs font-mono text-cyan-300/80 tracking-widest">EXPLORE</span>
          <h2 className="text-3xl sm:text-4xl font-bold mt-2">20 Experiments</h2>
          <p className="text-white/50 text-sm mt-2">Tap a card to jump in.</p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((t, i) => {
            const hue = hueFor(t.number);
            return (
              <motion.button
                key={t.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ type: "spring", stiffness: 260, damping: 26, delay: Math.min(i * 0.03, 0.3) }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => jump(t.id)}
                className="showcase-card group text-left rounded-3xl overflow-hidden border border-white/10 bg-[#0a0e1a] shadow-[0_16px_40px_-16px_rgba(0,0,0,0.7)] hover:border-white/25 focus-visible:border-cyan-300/60 transition-colors"
                style={{ "--hue": hue } as CSSProperties}
                aria-label={`Jump to ${t.label}: ${t.title}`}
              >
                <div className="showcase-art relative aspect-[4/3] overflow-hidden">
                  <div className="showcase-drift absolute -inset-4">
                    <div
                      className="absolute inset-0 opacity-70"
                      style={{
                        background: `radial-gradient(closest-side at 72% 28%, hsla(${hue}, 90%, 70%, 0.35), transparent)`,
                      }}
                    />
                    <div
                      className="absolute rounded-full border"
                      style={{
                        width: "55%",
                        aspectRatio: "1",
                        right: "8%",
                        top: "12%",
                        borderColor: `hsla(${hue}, 90%, 75%, 0.35)`,
                      }}
                    />
                    <div
                      className="absolute rounded-full border"
                      style={{
                        width: "35%",
                        aspectRatio: "1",
                        right: "18%",
                        top: "26%",
                        borderColor: `hsla(${(hue + 40) % 360}, 90%, 75%, 0.3)`,
                      }}
                    />
                  </div>
                  <span className="absolute top-3 left-3 glass-pill px-2.5 py-1 rounded-full text-[10px] font-mono text-white/80">
                    {t.label}
                  </span>
                  <span className="absolute bottom-1 right-3 text-5xl font-bold text-white/15 font-mono select-none">
                    {String(t.number).padStart(2, "0")}
                  </span>
                </div>
                <div className="p-4 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono text-white/40">
                      EXP {String(t.number).padStart(2, "0")}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-white/90 leading-snug">
                      {t.title}
                    </div>
                  </div>
                  <ArrowUpRight
                    size={16}
                    className="mt-1 shrink-0 text-white/40 group-hover:text-cyan-300 transition-colors"
                  />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
