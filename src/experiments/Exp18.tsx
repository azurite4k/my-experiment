"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-18", number: 18, title: "Navier-Stokes Iridescent Fluid Smoke", subtitle: "2D Eulerian Grid Solver", concept: "Real-time 2D grid-based fluid velocity and dye advection simulation.", howItWorks: "Velocity field advects dye; mouse injects vorticity and color.", params: ["Vorticity Curl", "Dye Dissipation", "Color Palette", "Auto-Swirl Fountain"] };

const GW = 96;
const GH = 54;

export default function Exp18() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [vorticity, setVorticity] = useState(0.6);
  const [dissipation, setDissipation] = useState(0.98);
  const [palette, setPalette] = useState(0);
  const [autoSwirl, setAutoSwirl] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

  const paramsRef = useRef({ vorticity, dissipation, palette, autoSwirl });
  useEffect(() => { paramsRef.current = { vorticity, dissipation, palette, autoSwirl }; }, [vorticity, dissipation, palette, autoSwirl]);

  const mouseRef = useRef({ x: -1000, y: -1000, prevX: -1000, prevY: -1000, down: false });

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

    const N = GW * GH;
    const vx = new Float32Array(N);
    const vy = new Float32Array(N);
    const dye = new Float32Array(N * 3);

    const idx = (x: number, y: number) => {
      const xx = Math.max(0, Math.min(GW - 1, x));
      const yy = Math.max(0, Math.min(GH - 1, y));
      return yy * GW + xx;
    };

    const addDye = (x: number, y: number, r: number, g: number, b: number) => {
      const i = idx(x, y);
      dye[i * 3] = Math.min(1, dye[i * 3] + r);
      dye[i * 3 + 1] = Math.min(1, dye[i * 3 + 1] + g);
      dye[i * 3 + 2] = Math.min(1, dye[i * 3 + 2] + b);
    };
    const addVel = (x: number, y: number, vxv: number, vyv: number) => {
      const i = idx(x, y);
      vx[i] += vxv;
      vy[i] += vyv;
    };

    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = (e.clientX - rect.left) / w * GW;
      mouseRef.current.y = (e.clientY - rect.top) / h * GH;
      mouseRef.current.prevX = mouseRef.current.x;
      mouseRef.current.prevY = mouseRef.current.y;
      mouseRef.current.down = true;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.prevX = mouseRef.current.x;
      mouseRef.current.prevY = mouseRef.current.y;
      mouseRef.current.x = (e.clientX - rect.left) / w * GW;
      mouseRef.current.y = (e.clientY - rect.top) / h * GH;
    };
    const onUp = (e: PointerEvent) => { mouseRef.current.down = false; try { canvas.releasePointerCapture(e.pointerId); } catch {} };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);

    const simCanvas = document.createElement("canvas");
    simCanvas.width = GW;
    simCanvas.height = GH;
    const simCtx = simCanvas.getContext("2d")!;
    const imgData = simCtx.createImageData(GW, GH);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const { vorticity, dissipation, palette, autoSwirl } = paramsRef.current;
      const m = mouseRef.current;

      // mouse injection
      if (m.down) {
        const dx = m.x - m.prevX;
        const dy = m.y - m.prevY;
        addVel(m.x, m.y, dx * 2, dy * 2);
        const col = palette === 0 ? [0.2, 0.8, 1] : palette === 1 ? [1, 0.3, 0.6] : [1, 0.9, 0.2];
        addDye(m.x, m.y, col[0] * 0.3, col[1] * 0.3, col[2] * 0.3);
      }
      if (autoSwirl) {
        const cx = GW / 2 + Math.sin(now * 0.001) * 10;
        const cy = GH / 2 + Math.cos(now * 0.0013) * 8;
        addVel(cx, cy, Math.cos(now * 0.002) * 3, Math.sin(now * 0.002) * 3);
        addDye(cx, cy, 0.3, 0.6, 1);
      }

      // vorticity confinement-ish: curl
      // simple advection + diffusion
      const newVx = new Float32Array(N);
      const newVy = new Float32Array(N);
      const newDye = new Float32Array(N * 3);

      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const i = y * GW + x;
        // advect velocity
        const px = x - vx[i] * dtS * 2;
        const py = y - vy[i] * dtS * 2;
        // bilinear sample
        const x0 = Math.floor(px), y0 = Math.floor(py);
        const x1 = Math.min(GW - 1, x0 + 1), y1 = Math.min(GH - 1, y0 + 1);
        const fx = px - x0, fy = py - y0;
        const i00 = y0 * GW + x0, i10 = y0 * GW + x1, i01 = y1 * GW + x0, i11 = y1 * GW + x1;
        newVx[i] = (vx[i00] * (1 - fx) + vx[i10] * fx) * (1 - fy) + (vx[i01] * (1 - fx) + vx[i11] * fx) * fy;
        newVy[i] = (vy[i00] * (1 - fx) + vy[i10] * fx) * (1 - fy) + (vy[i01] * (1 - fx) + vy[i11] * fx) * fy;
        // dye
        for (let c = 0; c < 3; c++) {
          newDye[i * 3 + c] = ((dye[i00 * 3 + c] * (1 - fx) + dye[i10 * 3 + c] * fx) * (1 - fy) + (dye[i01 * 3 + c] * (1 - fx) + dye[i11 * 3 + c] * fx) * fy) * dissipation;
        }
        // damping
        newVx[i] *= 0.995;
        newVy[i] *= 0.995;
      }
      vx.set(newVx);
      vy.set(newVy);
      dye.set(newDye);

      // vorticity curl boost
      if (vorticity > 0) {
        for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
          const i = y * GW + x;
          const curl = (vy[i + 1] - vy[i - 1]) - (vx[i + GW] - vx[i - GW]);
          vx[i] += -curl * vorticity * 0.05;
          vy[i] += curl * vorticity * 0.05;
        }
      }

      // render
      for (let i = 0; i < N; i++) {
        const r = Math.min(1, dye[i * 3]);
        const g = Math.min(1, dye[i * 3 + 1]);
        const b = Math.min(1, dye[i * 3 + 2]);
        imgData.data[i * 4] = Math.round(r * 255);
        imgData.data[i * 4 + 1] = Math.round(g * 255);
        imgData.data[i * 4 + 2] = Math.round(b * 255);
        imgData.data[i * 4 + 3] = 255;
      }
      simCtx.putImageData(imgData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(simCanvas, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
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
    <section id="exp-18" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #18</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <GlassCard className="relative w-full overflow-hidden mb-6" style={{ aspectRatio: "16 / 7" }}>
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
          <div className="absolute top-3 right-3 flex gap-2 z-10">
            <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
            <button onClick={() => setAutoSwirl((v) => !v)} className={`modern-pill px-3 py-1.5 text-xs ${autoSwirl ? "ring-2 ring-cyan-400" : ""}`}>Auto-Swirl</button>
          </div>
        </GlassCard>
        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard className="p-5">
            <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
            <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
          </GlassCard>
          <GlassCard className="p-5">
            <h3 className="font-semibold mb-3 text-sm">Controls</h3>
            <label className="block text-xs text-white/60 mb-1">Vorticity Curl</label>
            <input type="range" min={0} max={1} step={0.01} value={vorticity} onChange={(e) => setVorticity(+e.target.value)} className="w-full" />
            <label className="block text-xs text-white/60 mb-1 mt-3">Dye Dissipation</label>
            <input type="range" min={0.9} max={0.999} step={0.001} value={dissipation} onChange={(e) => setDissipation(+e.target.value)} className="w-full" />
            <div className="flex gap-2 mt-3">
              {["Cyan", "Magenta", "Gold"].map((p, i) => (
                <button key={p} onClick={() => setPalette(i)} className={`modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium ${palette === i ? "ring-2 ring-cyan-400" : ""}`}>{p}</button>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #18 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
