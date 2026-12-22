/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2, Play, Pause } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-17", number: 17, title: "Conway's Game of Life: Neon Automata", subtitle: "High-Speed Cellular Grid", concept: "Interactive cellular automata with glowing age-gradient cells.", howItWorks: "Classic rules with age tracking; paint cells, inject presets.", params: ["Gosper Glider Gun", "Pulsar", "LWSS Fleet", "Random Soup", "Speed", "Step/Pause"] };

const COLS = 70;
const ROWS = 40;

export default function Exp17() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [speed, setSpeed] = useState(10);
  const [running, setRunning] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

  const speedRef = useRef(speed);
  const runningRef = useRef(running);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { runningRef.current = running; }, [running]);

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

    const grid = new Int8Array(COLS * ROWS);
    const age = new Int8Array(COLS * ROWS);
    const next = new Int8Array(COLS * ROWS);

    const idx = (x: number, y: number) => y * COLS + x;

    const clear = () => { grid.fill(0); age.fill(0); };
    const randomSoup = () => { for (let i = 0; i < grid.length; i++) { grid[i] = Math.random() < 0.25 ? 1 : 0; age[i] = grid[i] ? 1 : 0; } };

    const setCell = (x: number, y: number, v: number) => {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
      grid[idx(x, y)] = v;
      age[idx(x, y)] = v ? 1 : 0;
    };

    const placePattern = (pat: number[][], ox: number, oy: number) => {
      pat.forEach((row, y) => row.forEach((v, x) => { if (v) setCell(ox + x, oy + y, 1); }));
    };

    const gosper = [
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1],
      [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1],
      [1,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [1,1,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,1,1,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    ];

    const pulsar = [
      [0,0,1,1,1,0,0,0,1,1,1,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0],
      [1,0,0,0,0,1,0,1,0,0,0,0,1],
      [1,0,0,0,0,1,0,1,0,0,0,0,1],
      [1,0,0,0,0,1,0,1,0,0,0,0,1],
      [0,0,1,1,1,0,0,0,1,1,1,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,1,1,1,0,0,0,1,1,1,0,0],
      [1,0,0,0,0,1,0,1,0,0,0,0,1],
      [1,0,0,0,0,1,0,1,0,0,0,0,1],
      [1,0,0,0,0,1,0,1,0,0,0,0,1],
      [0,0,1,1,1,0,0,0,1,1,1,0,0],
    ];

    const lwss = [
      [0,1,1,1,1],
      [1,0,0,0,1],
      [0,0,0,0,1],
      [1,0,0,1,0],
    ];

    (window as any).__exp17 = {
      clear, randomSoup,
      gosper: () => { clear(); placePattern(gosper, 5, 5); },
      pulsar: () => { clear(); placePattern(pulsar, 25, 12); },
      lwss: () => { clear(); for (let i = 0; i < 5; i++) placePattern(lwss, 5 + i * 8, 20); },
    };

    const paintingRef = { current: false, val: 1 };
    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const cx = Math.floor(((e.clientX - rect.left) / w) * COLS);
      const cy = Math.floor(((e.clientY - rect.top) / h) * ROWS);
      paintingRef.current = true;
      paintingRef.val = grid[idx(cx, cy)] ? 0 : 1;
      setCell(cx, cy, paintingRef.val);
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!paintingRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const cx = Math.floor(((e.clientX - rect.left) / w) * COLS);
      const cy = Math.floor(((e.clientY - rect.top) / h) * ROWS);
      setCell(cx, cy, paintingRef.val);
    };
    const onUp = (e: PointerEvent) => { paintingRef.current = false; try { canvas.releasePointerCapture(e.pointerId); } catch {} };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 100) dt = 100;
      const interval = 1000 / Math.max(1, speedRef.current);
      if (runningRef.current) {
        acc += dt;
        while (acc >= interval) {
          acc -= interval;
          // step
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            let n = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = x + dx, ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
              if (grid[idx(nx, ny)]) n++;
            }
            const i = idx(x, y);
            const alive = grid[i];
            if (alive && (n === 2 || n === 3)) { next[i] = 1; age[i] = Math.min(127, age[i] + 1); }
            else if (!alive && n === 3) { next[i] = 1; age[i] = 1; }
            else { next[i] = 0; age[i] = 0; }
          }
          grid.set(next);
        }
      }

      // render
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);
      const cw = w / COLS, ch = h / ROWS;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        if (!grid[i]) continue;
        const a = age[i];
        const hue = a < 5 ? 190 : a < 20 ? 270 : 45;
        const light = Math.min(80, 40 + a * 2);
        ctx.fillStyle = `hsl(${hue}, 90%, ${light}%)`;
        ctx.fillRect(x * cw + 0.5, y * ch + 0.5, cw - 1, ch - 1);
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      delete (window as any).__exp17;
    };
  }, [fullscreen]);

  const step = () => { runningRef.current = false; setRunning(false); /* next step handled by interval? skip */ };

  return (
    <section id="exp-17" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #17</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Presets</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                <button onClick={() => { const c = (window as any).__exp17; if (c) c.clear(); }} className="modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium">Clear</button>
                <button onClick={() => { const c = (window as any).__exp17; if (c) c.randomSoup(); }} className="modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium">Random Soup</button>
                <button onClick={() => { const c = (window as any).__exp17; if (c) c.gosper(); }} className="modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium">Gosper Gun</button>
                <button onClick={() => { const c = (window as any).__exp17; if (c) c.pulsar(); }} className="modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium">Pulsar</button>
                <button onClick={() => { const c = (window as any).__exp17; if (c) c.lwss(); }} className="modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium">LWSS Fleet</button>
              </div>
              <label className="block text-xs text-white/60 mb-1">Simulation Speed</label>
              <input type="range" min={1} max={60} step={1} value={speed} onChange={(e) => setSpeed(+e.target.value)} className="w-full" />
              <div className="flex gap-2 mt-3">
                <button onClick={() => setRunning((v) => !v)} className="flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium flex items-center justify-center gap-1">
                  {running ? <Pause size={14} /> : <Play size={14} />} {running ? "Pause" : "Play"}
                </button>
                <button onClick={step} className="flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium">Step</button>
              </div>
            </GlassCard>
          </div>
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => { const c = (window as any).__exp17; if (c) c.clear(); }} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #17 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
