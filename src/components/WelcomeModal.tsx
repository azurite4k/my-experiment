"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

interface Props {
  open: boolean;
  onClose: () => void;
  onEnter: () => void;
}

export default function WelcomeModal({ open, onClose, onEnter }: Props) {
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
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            layoutId="lab-dock-shell"
            onClick={(e) => e.stopPropagation()}
            className="modern-card w-full max-w-lg p-8 rounded-2xl relative"
            transition={{ type: "spring", stiffness: 340, damping: 32, mass: 0.9 }}
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 transition">
              <X size={18} />
            </button>
            <div className="modern-pill inline-block px-3 py-1 text-[10px] font-mono tracking-widest text-white/60 mb-4">
              EXPERIMENTAL SANDBOX • V2.0
            </div>
            <h2 className="text-4xl font-bold gradient-text">
              MY EXPERIMENT
            </h2>
            <p className="mt-4 text-white/60 text-sm leading-relaxed">
              An AI-directed creative coding playground by <span className="text-white font-semibold">azurite4k</span> — testing the limits of browser physics, zero-asset Web Audio synthesis, emergent AI swarms, and interactive experiments.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {["20 Interactive Labs", "60FPS Delta-Time Engines", "Zero External Assets"].map((t) => (
                <div key={t} className="modern-pill px-3 py-1.5 text-xs text-white/70">{t}</div>
              ))}
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => { onClose(); onEnter(); }}
              className="mt-6 modern-button px-6 py-3 w-full"
            >
              Enter Experiment Lab →
            </motion.button>
            <div className="mt-3 text-xs text-white/30 text-center">Press Enter or Esc to dismiss</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
