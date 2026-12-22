"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-11", number: 11, title: "Tearable Liquid-Silk Mesh", subtitle: "Verlet Integration Physics", concept: "A suspended 2D grid of physics nodes and spring constraints simulating a shimmering translucent glass-silk curtain.", howItWorks: "Verlet integration with distance constraints. Wind/drag or laser slicer modes.", params: ["Wind & Drag", "Laser Slicer", "Gravity", "Restore Mesh"] };

export default function Exp11() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [mode, setMode] = useState<"wind" | "slicer">("wind");
  const [gravity, setGravity] = useState(0.4);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const resetRef = useRef<() => void>(() => {});
  const modeRef = useRef(mode);
  const gravityRef = useRef(gravity);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { gravityRef.current = gravity; }, [gravity]);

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

    const COLS = 34;
    const ROWS = 20;
    const spacing = () => Math.min(w / (COLS + 2), h / (ROWS + 2));
    let sp = spacing();
    const originX = () => (w - (COLS - 1) * sp) / 2;
    const originY = () => h * 0.15;

    type Node = { x: number; y: number; ox: number; oy: number; pinned: boolean };
    type Spring = { a: number; b: number; rest: number; active: boolean };
    let nodes: Node[] = [];
    let springs: Spring[] = [];

    const build = () => {
      nodes = [];
      springs = [];
      sp = spacing();
      const ox = originX(), oy = originY();
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const px = ox + x * sp;
          const py = oy + y * sp;
          nodes.push({ x: px, y: py, ox: px, oy: py, pinned: y === 0 });
        }
      }
      const idx = (x: number, y: number) => y * COLS + x;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (x < COLS - 1) springs.push({ a: idx(x, y), b: idx(x + 1, y), rest: sp, active: true });
        if (y < ROWS - 1) springs.push({ a: idx(x, y), b: idx(x, y + 1), rest: sp, active: true });
      }
    };
    build();
    resetRef.current = build;

    const mouse = { x: -1000, y: -1000, down: false, prevX: -1000, prevY: -1000 };

    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.down = true;
      mouse.prevX = mouse.x; mouse.prevY = mouse.y;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.prevX = mouse.x; mouse.prevY = mouse.y;
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onUp = (e: PointerEvent) => { mouse.down = false; try { canvas.releasePointerCapture(e.pointerId); } catch {} };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const t = now * 0.001;
      const g = gravityRef.current;
      const mode = modeRef.current;

      // wind force
      const windX = Math.sin(t * 0.8) * 40;
      const windY = Math.cos(t * 0.6) * 10;

      // verlet integration
      for (const n of nodes) {
        if (n.pinned) { n.x = n.ox; n.y = n.oy; continue; }
        const vx = (n.x - n.ox) * 0.99;
        const vy = (n.y - n.oy) * 0.99;
        n.ox = n.x;
        n.oy = n.y;
        n.x += vx + windX * dtS + (Math.random() - 0.5) * 2;
        n.y += vy + g * 60 * dtS + windY * dtS;
        // floor
        if (n.y > h - 10) { n.y = h - 10; }
      }

      // springs
      for (const s of springs) {
        if (!s.active) continue;
        const a = nodes[s.a], b = nodes[s.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = (d - s.rest) / d * 0.5;
        const ox = dx * diff;
        const oy = dy * diff;
        if (!a.pinned) { a.x += ox; a.y += oy; }
        if (!b.pinned) { b.x -= ox; b.y -= oy; }
      }

      // mouse interaction
      if (mouse.down) {
        if (mode === "wind") {
          for (const n of nodes) {
            if (n.pinned) continue;
            const d = Math.hypot(n.x - mouse.x, n.y - mouse.y);
            if (d < 80) {
              const f = (1 - d / 80) * 200;
              n.x += (mouse.x - mouse.prevX) * f * 0.02;
              n.y += (mouse.y - mouse.prevY) * f * 0.02;
            }
          }
        } else {
          // slicer: cut springs crossing segment
          for (const s of springs) {
            if (!s.active) continue;
            const a = nodes[s.a], b = nodes[s.b];
            // segment intersection
            if (segIntersect(mouse.prevX, mouse.prevY, mouse.x, mouse.y, a.x, a.y, b.x, b.y)) {
              s.active = false;
            }
          }
        }
      }

      // render
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = "lighter";
      // springs
      for (const s of springs) {
        if (!s.active) continue;
        const a = nodes[s.a], b = nodes[s.b];
        const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        g.addColorStop(0, "rgba(34,211,238,0.4)");
        g.addColorStop(1, "rgba(168,85,247,0.4)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // nodes
      for (const n of nodes) {
        const gg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 4);
        gg.addColorStop(0, "rgba(255,255,255,0.8)");
        gg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // mouse indicator
      if (mouse.down && mode === "slicer") {
        ctx.strokeStyle = "rgba(244,63,94,0.8)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mouse.prevX, mouse.prevY);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
    };
  }, [fullscreen]);

  return (
    <section id="exp-11" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #11</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Mode</h3>
              <div className="flex gap-2 mb-4">
                <button onClick={() => setMode("wind")} className={`flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium ${mode === "wind" ? "ring-2 ring-cyan-400" : ""}`}>Wind & Drag</button>
                <button onClick={() => setMode("slicer")} className={`flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium ${mode === "slicer" ? "ring-2 ring-cyan-400" : ""}`}>Laser Slicer</button>
              </div>
              <label className="block text-xs text-white/60 mb-1">Gravity: {gravity.toFixed(2)}</label>
              <input type="range" min={0} max={1.5} step={0.01} value={gravity} onChange={(e) => setGravity(+e.target.value)} className="w-full" />
              <button onClick={() => resetRef.current()} className="mt-4 w-full modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Restore Mesh</button>
            </GlassCard>
          </div>
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => resetRef.current()} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #11 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}

function segIntersect(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number) {
  const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (d === 0) return false;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
