"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2, Droplets } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = {
  id: "exp-06",
  number: 6,
  title: "Turing Reaction-Diffusion & Living Liquid Ink",
  subtitle: "Gray-Scott PDE Simulation",
  concept: "A real-time Gray-Scott chemical reaction-diffusion simulation rendered onto an optimized offscreen buffer, upscaled smoothly with bilinear interpolation and custom neon-glass color LUT.",
  howItWorks: "Two chemicals U and V react and diffuse on a grid. Visitors paint seeds; organic coral reefs, dividing cells, cyber mazes, and liquid chrome patterns grow in real time.",
  params: ["Chemical Presets", "Feed/Kill Rate", "Seed Burst", "Clear Canvas"],
};

const SIM_W = 220;
const SIM_H = 110;

const PRESETS: Record<string, { f: number; k: number }> = {
  "Coral Growth": { f: 0.0545, k: 0.062 },
  "Mitosis Cells": { f: 0.0367, k: 0.0649 },
  "Cyber Labyrinth": { f: 0.029, k: 0.057 },
  "Liquid Mercury": { f: 0.014, k: 0.047 },
};

export default function Exp06() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [preset, setPreset] = useState("Coral Growth");
  const [f, setF] = useState(PRESETS["Coral Growth"].f);
  const [k, setK] = useState(PRESETS["Coral Growth"].k);
  const paramsRef = useRef({ f, k });
  useEffect(() => { paramsRef.current = { f, k }; }, [f, k]);

  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const resetRef = useRef<() => void>(() => {});

  const paintingRef = useRef(false);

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

    const N = SIM_W * SIM_H;
    let u = new Float32Array(N);
    let v = new Float32Array(N);
    let uNext = new Float32Array(N);
    let vNext = new Float32Array(N);
    for (let i = 0; i < N; i++) { u[i] = 1; v[i] = 0; }

    const simCanvas = document.createElement("canvas");
    simCanvas.width = SIM_W;
    simCanvas.height = SIM_H;
    const simCtx = simCanvas.getContext("2d")!;
    const imgData = simCtx.createImageData(SIM_W, SIM_H);

    // color LUT
    const lut: [number, number, number][] = [];
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      // neon glass: dark -> cyan -> violet -> white
      const r = Math.round(10 + t * 200 + Math.sin(t * Math.PI) * 40);
      const g = Math.round(20 + t * 180);
      const b = Math.round(60 + t * 195);
      lut.push([r, g, b]);
    }

    const idx = (x: number, y: number) => {
      const xx = (x + SIM_W) % SIM_W;
      const yy = (y + SIM_H) % SIM_H;
      return yy * SIM_W + xx;
    };

    const seedAt = (sx: number, sy: number, radius = 4) => {
      // map display coords to sim coords
      const simX = Math.floor((sx / w) * SIM_W);
      const simY = Math.floor((sy / h) * SIM_H);
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const i = idx(simX + dx, simY + dy);
          v[i] = 1;
          u[i] = 0;
        }
      }
    };

    const clear = () => {
      for (let i = 0; i < N; i++) { u[i] = 1; v[i] = 0; }
    };
    resetRef.current = clear;

    const seedBurst = () => {
      for (let n = 0; n < 12; n++) {
        seedAt(Math.random() * w, Math.random() * h, 5);
      }
    };

    // expose seedBurst/clear via window events? We'll handle buttons by calling resetRef? Need separate. Use ref for seedBurst.
    (window as unknown as { __exp06_seedburst?: () => void }).__exp06_seedburst = seedBurst;

    let raf = 0;
    let last = performance.now();
    const Du = 0.16, Dv = 0.08, dt = 1.0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dtFrame = now - last;
      last = now;
      if (dtFrame > 50) dtFrame = 50;

      const { f: F, k: K } = paramsRef.current;

      // multiple substeps for stability
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        for (let y = 0; y < SIM_H; y++) {
          for (let x = 0; x < SIM_W; x++) {
            const i = y * SIM_W + x;
            const uij = u[i];
            const vij = v[i];
            const lapU = u[idx(x - 1, y)] + u[idx(x + 1, y)] + u[idx(x, y - 1)] + u[idx(x, y + 1)] - 4 * uij;
            const lapV = v[idx(x - 1, y)] + v[idx(x + 1, y)] + v[idx(x, y - 1)] + v[idx(x, y + 1)] - 4 * vij;
            const uvv = uij * vij * vij;
            uNext[i] = uij + (Du * lapU - uvv + F * (1 - uij)) * dt;
            vNext[i] = vij + (Dv * lapV + uvv - (F + K) * vij) * dt;
            if (uNext[i] < 0) uNext[i] = 0;
            if (uNext[i] > 1) uNext[i] = 1;
            if (vNext[i] < 0) vNext[i] = 0;
            if (vNext[i] > 1) vNext[i] = 1;
          }
        }
        const tu = u; u = uNext; uNext = tu;
        const tv = v; v = vNext; vNext = tv;
      }

      // render
      for (let i = 0; i < N; i++) {
        const vi = v[i];
        const ci = Math.min(255, Math.max(0, Math.floor(vi * 255 * 1.4)));
        const [r, g, b] = lut[ci];
        const a = Math.min(255, Math.floor(vi * 255 * 1.2) + 40);
        imgData.data[i * 4] = r;
        imgData.data[i * 4 + 1] = g;
        imgData.data[i * 4 + 2] = b;
        imgData.data[i * 4 + 3] = a;
      }
      simCtx.putImageData(imgData, 0, 0);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(simCanvas, 0, 0, w, h);
    };
    raf = requestAnimationFrame(tick);

    const onMove = (e: PointerEvent) => {
      if (!paintingRef.current) return;
      const rect = canvas.getBoundingClientRect();
      seedAt(e.clientX - rect.left, e.clientY - rect.top, 4);
    };
    const onDown = (e: PointerEvent) => {
      paintingRef.current = true;
      const rect = canvas.getBoundingClientRect();
      seedAt(e.clientX - rect.left, e.clientY - rect.top, 5);
      canvas.setPointerCapture(e.pointerId);
    };
    const onUp = (e: PointerEvent) => {
      paintingRef.current = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerleave", onUp);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onUp);
    };
  }, [fullscreen]);

  return (
    <section id="exp-06" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono text-cyan-300/80">EXP #06</span>
            <span className="text-xs text-white/40">{META.subtitle}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>

        <GlassCard className="relative w-full overflow-hidden mb-6 relative isolate" style={{ aspectRatio: "16 / 7" }}>
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair touch-none" />
          <div className="absolute top-3 right-3 flex gap-2 z-10">
            <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
            <button onClick={() => resetRef.current()} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Clear</button>
          </div>
          <div className="absolute top-3 left-3 z-10 flex gap-2">
            <button onClick={() => { const fn = (window as unknown as { __exp06_seedburst?: () => void }).__exp06_seedburst; if (fn) fn(); }} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Droplets size={12} /> Seed Burst</button>
          </div>
        </GlassCard>

        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard className="p-5">
            <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
            <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
              Inspect Idea & Tech
            </motion.button>
            <div className="mt-4 text-xs text-white/50">
              Click/drag on the canvas to paint living chemical seeds. Watch organic patterns grow.
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <h3 className="font-semibold mb-3 text-sm">Chemical Presets</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {Object.keys(PRESETS).map((p) => (
                <button key={p} onClick={() => { setPreset(p); setF(PRESETS[p].f); setK(PRESETS[p].k); }} className={`modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium ${preset === p ? "ring-2 ring-cyan-400" : ""}`}>
                  {p}
                </button>
              ))}
            </div>
            <label className="block text-xs text-white/60 mb-1">Feed Rate (f): {f.toFixed(4)}</label>
            <input type="range" min={0.01} max={0.08} step={0.0001} value={f} onChange={(e) => setF(+e.target.value)} className="w-full" />
            <label className="block text-xs text-white/60 mb-1 mt-3">Kill Rate (k): {k.toFixed(4)}</label>
            <input type="range" min={0.03} max={0.08} step={0.0001} value={k} onChange={(e) => setK(+e.target.value)} className="w-full" />
          </GlassCard>
        </div>
      </div>

      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #06 — Fullscreen">
        <div className="h-[70vh] relative">
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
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
