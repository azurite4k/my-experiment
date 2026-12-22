"use client";

import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useVelocity, useSpring, useTransform, useMotionValue } from "framer-motion";
import { Maximize2, RotateCcw } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";
import { EXPERIMENTS } from "@/experiments";

const META = EXPERIMENTS[3];

export default function Exp04() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const scrollVelocity = useVelocity(scrollYProgress);
  const smoothVelocity = useSpring(scrollVelocity, { stiffness: 200, damping: 30, mass: 0.5 });

  const rotateX = useTransform(smoothVelocity, [-1, 0, 1], [22, 0, -22]);
  const rotateY = useTransform(smoothVelocity, [-1, 0, 1], [-22, 0, 22]);
  const scale = useTransform(smoothVelocity, (v) => 1 + Math.min(Math.abs(v) * 0.5, 0.4));

  const dragX = useMotionValue(0);
  const springDragX = useSpring(dragX, { stiffness: 200, damping: 20 });

  const [hovering, setHovering] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const [warp, setWarp] = useState(false);
  const overdriveRef = useRef(false);
  const [tel, setTel] = useState({ progress: 0, velocity: 0 });
  useEffect(() => {
    const unsubP = scrollYProgress.on("change", (v) => setTel((t) => ({ ...t, progress: v })));
    const unsubV = smoothVelocity.on("change", (v) => setTel((t) => ({ ...t, velocity: v })));
    return () => { unsubP(); unsubV(); };
  }, [scrollYProgress, smoothVelocity]);

  const rings = Array.from({ length: 12 }, (_, i) => i);

  // floating depth particles canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const parent = canvas.parentElement;
      w = parent ? parent.clientWidth : canvas.clientWidth;
      h = parent ? parent.clientHeight : canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random(),
      v: Math.random() * 0.4 + 0.1,
      phase: Math.random() * Math.PI * 2,
    }));

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const vel = smoothVelocity.get() * (overdriveRef.current ? 3 : 1);

      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.z -= (0.1 + Math.abs(vel) * 0.4) * dtS;
        if (p.z <= 0) { p.z = 1; p.x = Math.random() * w; p.y = Math.random() * h; }
        const scale = 1 / (0.3 + p.z);
        const x = (p.x - w / 2) * scale + w / 2 + vel * 40 * (1 - p.z);
        const y = (p.y - h / 2) * scale + h / 2;
        const size = (1 - p.z) * 2.5 + 0.5;
        const alpha = (1 - p.z) * 0.7;
        const hue = vel > 0 ? 190 : 285;
        ctx.fillStyle = `hsla(${hue}, 80%, 70%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [smoothVelocity]);

  return (
    <section id="exp-04" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono text-cyan-300/80">EXP #04</span>
            <span className="text-xs text-white/40">{META.subtitle}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate" style={{ perspective: 1200 }}>
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
              <div
                ref={containerRef}
                className="absolute inset-0 flex items-center justify-center"
                style={{ transformStyle: "preserve-3d" }}
                onPointerMove={(e) => {
                  const rect = containerRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  const x = (e.clientX - rect.left) / rect.width - 0.5;
                  dragX.set(x * 80);
                }}
                onPointerLeave={() => { dragX.set(0); }}
              >
                <motion.div
                  style={{
                    rotateX,
                    rotateY,
                    scale,
                    rotateZ: springDragX,
                    transformStyle: "preserve-3d",
                  }}
                  className="relative"
                  animate={hovering ? { scale: 1.06 } : {}}
                  onHoverStart={() => setHovering(true)}
                  onHoverEnd={() => setHovering(false)}
                >
                  {rings.map((i) => (
                    <motion.div
                      key={i}
                      className="absolute rounded-full border border-white/15"
                      style={{
                        width: 90 + i * 26,
                        height: 90 + i * 26,
                        left: -(45 + i * 13),
                        top: -(45 + i * 13),
                        transform: `translateZ(${i * 22 - 120}px)`,
                        background: `radial-gradient(circle, rgba(99,102,241,${0.12 - i * 0.008}), transparent)`,
                        backdropFilter: "blur(6px)",
                        boxShadow: `0 0 ${8 + i * 2}px rgba(99,102,241,0.25)`,
                      }}
                    />
                  ))}
                  {/* RGB-split kinetic typography */}
                  <motion.div className="relative z-10 text-center" style={{ transform: "translateZ(100px)" }}>
                    <div className="relative text-4xl font-bold tracking-widest">
                      <span className="absolute inset-0 text-cyan-400/70" style={{ transform: "translate(-2px,0)" }}>WARP</span>
                      <span className="absolute inset-0 text-fuchsia-400/70" style={{ transform: "translate(2px,0)" }}>WARP</span>
                      <span className="relative text-white">WARP</span>
                    </div>
                    <div className="text-xs text-cyan-300/80 mt-2 font-mono">scroll velocity</div>
                  </motion.div>
                </motion.div>
              </div>
              <div className="absolute top-3 right-3 flex gap-2 z-10">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => { dragX.set(0); }} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>

          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
                Inspect Idea & Tech
              </motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Live Telemetry</h3>
              <div className="text-xs text-white/60 space-y-1 font-mono">
                <div>scrollYProgress: {tel.progress.toFixed(3)}</div>
                <div>velocity: {tel.velocity.toFixed(3)}</div>
              </div>
              <button
                onPointerDown={() => { overdriveRef.current = true; setWarp(true); }}
                onPointerUp={() => { overdriveRef.current = false; setWarp(false); }}
                onPointerLeave={() => { overdriveRef.current = false; setWarp(false); }}
                className={`mt-3 w-full modern-button-ghost px-4 py-2 rounded-full text-sm font-medium ${warp ? "ring-2 ring-cyan-400" : ""}`}
              >
                Engage Warp Drive
              </button>
              <div className="mt-3 text-xs text-white/50">
                Scroll the page to warp geometry. Hover/drag over the totem to rotate.
              </div>
            </GlassCard>
          </div>
        </div>
      </div>

      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #04 — Fullscreen">
        <div className="h-[70vh] relative" style={{ perspective: 1200 }}>
          <div className="absolute inset-0 flex items-center justify-center" style={{ transformStyle: "preserve-3d" }}>
            <div className="relative">
              {rings.map((i) => (
                <div key={i} className="absolute rounded-full border border-white/15" style={{ width: 90 + i * 26, height: 90 + i * 26, left: -(45 + i * 13), top: -(45 + i * 13), transform: `translateZ(${i * 22 - 120}px)`, background: `radial-gradient(circle, rgba(99,102,241,${0.12 - i * 0.008}), transparent)` }} />
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}>
        <div className="space-y-3 text-sm text-white/75">
          <p><strong className="text-white">Concept:</strong> {META.concept}</p>
          <p><strong className="text-white">How it works:</strong> {META.howItWorks}</p>
          <p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p>
        </div>
      </Modal>
    </section>
  );
}

