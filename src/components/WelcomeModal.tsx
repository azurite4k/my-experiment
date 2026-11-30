"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function WelcomeModal({ open, onClose }: Props) {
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

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            layoutId="lab-dock-shell"
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass w-full max-w-lg p-8 rounded-3xl relative"
            transition={{ type: "spring", stiffness: 340, damping: 32, mass: 0.9 }}
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10">
              <X size={18} />
            </button>
            <div className="glass-pill inline-block px-3 py-1 rounded-full text-[10px] font-mono tracking-widest text-white/70 mb-4">
              EXPERIMENTAL SANDBOX • V2.0
            </div>
            <h2 className="text-4xl font-bold bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
              MY EXPERIMENT
            </h2>
            <p className="mt-4 text-white/70 text-sm leading-relaxed">
              An AI-directed creative coding playground by <span className="text-white font-semibold">azurite4k</span> — testing the limits of browser physics, zero-asset Web Audio synthesis, emergent AI swarms, and interactive Liquid Glass.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {["20 Interactive Labs", "60FPS Delta-Time Engines", "Zero External Assets"].map((t) => (
                <div key={t} className="glass-pill px-3 py-1.5 rounded-full text-xs text-white/80">{t}</div>
              ))}
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={onClose}
              className="mt-6 liquid-glass px-6 py-3 rounded-full font-semibold text-white w-full"
            >
              Enter Experiment Lab →
            </motion.button>
            <div className="mt-3 text-xs text-white/40 text-center">Press Enter or Esc to dismiss</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
