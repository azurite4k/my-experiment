"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-14", number: 14, title: "Bioluminescent L-System Fractal Flora", subtitle: "Recursive Grammar + Wind Field", concept: "Glowing recursive glass-and-neon botanical structures that sway organically to cursor wind currents.", howItWorks: "Recursive branching with configurable angle/depth; wind force bends segments toward cursor.", params: ["Branch Angle", "Recursion Depth", "Wind Turbulence"] };

export default function Exp14() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [preset, setPreset] = useState("Cyber Sakura");
  const [angle, setAngle] = useState(25);
  const [depth, setDepth] = useState(9);
  const [turb, setTurb] = useState(0.5);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

  const paramsRef = useRef({ preset, angle, depth, turb });
  useEffect(() => { paramsRef.current = { preset, angle, depth, turb }; }, [preset, angle, depth, turb]);

  const mouseRef = useRef({ x: -1000, y: -1000 });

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

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };
    canvas.addEventListener("pointermove", onMove);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const t = now * 0.001;
      const { preset, angle, depth, turb } = paramsRef.current;
      const m = mouseRef.current;

      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      const baseAngle = (angle * Math.PI) / 180;
      const wind = (x: number, y: number) => {
        if (m.x < 0) return 0;
        const dx = m.x - x;
        const dy = m.y - y;
        const d = Math.hypot(dx, dy) + 0.1;
        return (dx / d) * (1 - Math.min(1, d / 300)) * turb * 0.3;
      };

      const drawBranch = (x: number, y: number, ang: number, len: number, d: number) => {
        if (d <= 0 || len < 2) return;
        const wforce = wind(x, y);
        const a = ang + wforce + Math.sin(t + x * 0.01) * turb * 0.05;
        const nx = x + Math.cos(a) * len;
        const ny = y + Math.sin(a) * len;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        const hue = preset === "Cyber Sakura" ? 330 : preset === "Koch Crystal" ? 190 : preset === "Neural Dendrite" ? 150 : 40;
        ctx.strokeStyle = `hsla(${hue}, 85%, 65%, ${0.4 + d * 0.06})`;
        ctx.lineWidth = Math.max(0.5, d * 0.5);
        ctx.stroke();
        const nextLen = len * (preset === "Golden Fern" ? 0.78 : 0.72);
        const spread = baseAngle * (preset === "Koch Crystal" ? 1.2 : 1);
        drawBranch(nx, ny, a - spread, nextLen, d - 1);
        drawBranch(nx, ny, a + spread, nextLen, d - 1);
        if (preset === "Neural Dendrite" && d > 3) {
          drawBranch(nx, ny, a, nextLen * 0.9, d - 2);
        }
      };

      ctx.globalCompositeOperation = "lighter";
      const roots = preset === "Golden Fern" ? 1 : 3;
      for (let i = 0; i < roots; i++) {
        const rx = w * (0.3 + i * 0.2);
        drawBranch(rx, h * 0.95, -Math.PI / 2, 60, depth);
      }
      ctx.globalCompositeOperation = "source-over";
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
    };
  }, [fullscreen]);

  return (
    <section id="exp-14" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #14</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Preset</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {["Cyber Sakura", "Koch Crystal", "Neural Dendrite", "Golden Fern"].map((p) => (
                  <button key={p} onClick={() => setPreset(p)} className={`modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium ${preset === p ? "ring-2 ring-cyan-400" : ""}`}>{p}</button>
                ))}
              </div>
              <label className="block text-xs text-white/60 mb-1">Branch Angle</label>
              <input type="range" min={10} max={60} step={1} value={angle} onChange={(e) => setAngle(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Recursion Depth</label>
              <input type="range" min={5} max={12} step={1} value={depth} onChange={(e) => setDepth(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Wind Turbulence</label>
              <input type="range" min={0} max={1} step={0.01} value={turb} onChange={(e) => setTurb(+e.target.value)} className="w-full" />
            </GlassCard>
          </div>
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => {}} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #14 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
