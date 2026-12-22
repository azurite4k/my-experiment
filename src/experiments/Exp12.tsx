"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-12", number: 12, title: "2D Raymarched Light & Shadow Labyrinth", subtitle: "Visibility Polygon Engine", concept: "Floating geometric pillars and prisms; draggable colored light emitters with real-time 360-degree raycast visibility cones.", howItWorks: "For each light, cast radial rays and find nearest obstacle intersection to build visibility polygon.", params: ["Spawn Obstacle", "Shuffle Pillars", "Light Radius"] };

type Obs = { x: number; y: number; r: number };
type Light = { x: number; y: number; color: string; radius: number; drag: boolean };

export default function Exp12() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [radius, setRadius] = useState(220);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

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

    const obstacles: Obs[] = [];
    const lights: Light[] = [
      { x: w * 0.3, y: h * 0.4, color: "34,211,238", radius, drag: false },
      { x: w * 0.7, y: h * 0.5, color: "244,63,94", radius, drag: false },
      { x: w * 0.5, y: h * 0.7, color: "250,204,21", radius, drag: false },
    ];

    const shuffle = () => {
      obstacles.length = 0;
      for (let i = 0; i < 14; i++) obstacles.push({ x: Math.random() * w, y: Math.random() * h, r: 12 + Math.random() * 24 });
    };
    shuffle();
    (window as unknown as { __exp12_shuffle?: () => void; __exp12_spawn?: () => void }).__exp12_shuffle = shuffle;
    (window as unknown as { __exp12_shuffle?: () => void; __exp12_spawn?: () => void }).__exp12_spawn = () => { obstacles.push({ x: Math.random() * w, y: Math.random() * h, r: 12 + Math.random() * 24 }); };

    const cast = (lx: number, ly: number, ang: number, maxR: number) => {
      let best = maxR;
      // check obstacles
      for (const o of obstacles) {
        // circle intersection along ray
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const fx = lx - o.x, fy = ly - o.y;
        const b = 2 * (fx * dx + fy * dy);
        const c = fx * fx + fy * fy - o.r * o.r;
        const disc = b * b - 4 * c;
        if (disc >= 0) {
          const t = (-b - Math.sqrt(disc)) / 2;
          if (t > 0 && t < best) best = t;
        }
      }
      // ignore infinite; clamp maxR
      return Math.min(best, maxR);
    };
    const mouse = { x: -1000, y: -1000, down: false, dragLight: -1 };

    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      for (let i = 0; i < lights.length; i++) {
        if (Math.hypot(lights[i].x - mx, lights[i].y - my) < 18) { mouse.dragLight = i; break; }
      }
      mouse.down = true;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      if (mouse.dragLight >= 0) {
        lights[mouse.dragLight].x = mouse.x;
        lights[mouse.dragLight].y = mouse.y;
      }
    };
    const onUp = (e: PointerEvent) => { mouse.down = false; mouse.dragLight = -1; try { canvas.releasePointerCapture(e.pointerId); } catch {} };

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

      // update light radius
      for (const l of lights) l.radius = radius;

      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      // obstacles
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      for (const o of obstacles) {
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.stroke();
      }

      // lights visibility polygons
      ctx.globalCompositeOperation = "lighter";
      for (const l of lights) {
        const rays = 90;
        ctx.beginPath();
        for (let i = 0; i <= rays; i++) {
          const ang = (i / rays) * Math.PI * 2;
          const dist = cast(l.x, l.y, ang, l.radius);
          const px = l.x + Math.cos(ang) * dist;
          const py = l.y + Math.sin(ang) * dist;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.radius);
        g.addColorStop(0, `rgba(${l.color},0.35)`);
        g.addColorStop(1, `rgba(${l.color},0)`);
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // light centers
      for (const l of lights) {
        const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 12);
        g.addColorStop(0, `rgba(${l.color},1)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(l.x, l.y, 12, 0, Math.PI * 2);
        ctx.fill();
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
  }, [fullscreen, radius]);

  return (
    <section id="exp-12" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #12</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <GlassCard className="relative w-full overflow-hidden mb-6" style={{ aspectRatio: "16 / 7" }}>
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab" />
          <div className="absolute top-3 right-3 flex gap-2 z-10">
            <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
            <button onClick={() => { const fn = (window as unknown as { __exp12_shuffle?: () => void }).__exp12_shuffle; if (fn) fn(); }} className="modern-pill px-3 py-1.5 text-xs">Shuffle</button>
            <button onClick={() => { const fn = (window as unknown as { __exp12_spawn?: () => void }).__exp12_spawn; if (fn) fn(); }} className="modern-pill px-3 py-1.5 text-xs">Spawn</button>
          </div>
        </GlassCard>
        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard className="p-5">
            <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
            <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
          </GlassCard>
          <GlassCard className="p-5">
            <h3 className="font-semibold mb-3 text-sm">Light Radius</h3>
            <input type="range" min={80} max={400} step={1} value={radius} onChange={(e) => setRadius(+e.target.value)} className="w-full" />
            <div className="mt-3 text-xs text-white/50">Drag colored lights across the arena.</div>
          </GlassCard>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #12 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
