"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";

export default function Footer() {
  const [year] = useState(() => new Date().getFullYear());
  return (
    <footer className="relative z-10 px-6 pt-12 pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <div className="max-w-6xl mx-auto liquid-glass p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-sm text-white/60">
          © {year} <span className="text-white/90 font-semibold">azurite4k</span> — My Experiment
        </div>
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="glass-pill px-5 py-2 rounded-full text-sm font-medium flex items-center gap-2"
        >
          <ArrowUp size={16} /> Back to Top
        </motion.button>
      </div>
    </footer>
  );
}
