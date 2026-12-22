"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-13", number: 13, title: "Chaos Theory & Strange Attractors", subtitle: "3D Differential Equation Sculptor", concept: "Hypnotic 3D particle-stream visualizer plotting glowing trajectories along Lorenz, Aizawa, and Halvorsen attractors.", howItWorks: "Particles integrate differential equations; camera orbits with damped drag.", params: ["Attractor Preset", "Trail Length", "Auto Turntable"] };

export default function Exp13() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [attractor, setAttractor] = useState("Lorenz");
  const [trail, setTrail] = useState(400);
  const [autoSpin, setAutoSpin] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

  const attractorRef = useRef(attractor);
  const trailRef = useRef(trail);
  const autoSpinRef = useRef(autoSpin);
  useEffect(() => { attractorRef.current = attractor; }, [attractor]);
  useEffect(() => { trailRef.current = trail; }, [trail]);
  useEffect(() => { autoSpinRef.current = autoSpin; }, [autoSpin]);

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

    const cam = { theta: 0.5, phi: 0.3, dist: 60, dragging: false, lx: 0, ly: 0 };
    const deriv = (x: number, y: number, z: number, type: string) => {
      if (type === "Lorenz") {
        const s = 10, r = 28, b = 8 / 3;
        return { dx: s * (y - x), dy: x * (r - z) - y, dz: x * y - b * z };
      } else if (type === "Aizawa") {
        const a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, f = 0.1;
        return { dx: (z - b) * x - d * y, dy: d * x + (z - b) * y, dz: c + a * z - z * z * z / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x };
      } else {
        const a = 1.4;
        return { dx: -a * x - 4 * y - 4 * z - y * y, dy: -a * y - 4 * z - 4 * x - z * z, dz: -a * z - 4 * x - 4 * y - x * x };
      }
    };

    const particles: { x: number; y: number; z: number; trail: { x: number; y: number; z: number }[] }[] = [];
    for (let i = 0; i < 6; i++) {
      particles.push({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: (Math.random() - 0.5) * 2, trail: [] });
    }

    const onDown = (e: PointerEvent) => { cam.dragging = true; cam.lx = e.clientX; cam.ly = e.clientY; canvas.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!cam.dragging) return;
      cam.theta -= (e.clientX - cam.lx) * 0.005;
      cam.phi += (e.clientY - cam.ly) * 0.005;
      cam.lx = e.clientX; cam.ly = e.clientY;
    };
    const onUp = (e: PointerEvent) => { cam.dragging = false; try { canvas.releasePointerCapture(e.pointerId); } catch {} };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);

    let raf = 0;
    let last = performance.now();
    const dtStep = 0.005;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const type = attractorRef.current;
      const tr = trailRef.current;

      if (autoSpinRef.current && !cam.dragging) cam.theta += dt / 1000 * 0.3;

      // integrate
      for (const p of particles) {
        for (let s = 0; s < 8; s++) {
          const d = deriv(p.x, p.y, p.z, type);
          p.x += d.dx * dtStep;
          p.y += d.dy * dtStep;
          p.z += d.dz * dtStep;
        }
        p.trail.push({ x: p.x, y: p.y, z: p.z });
        if (p.trail.length > tr) p.trail.shift();
      }

      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      const project = (x: number, y: number, z: number) => {
        const ct = Math.cos(cam.theta), st = Math.sin(cam.theta);
        const cp = Math.cos(cam.phi), sp = Math.sin(cam.phi);
        const x1 = x * ct - z * st;
        const z1 = x * st + z * ct;
        const y1 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const f = cam.dist / (cam.dist - z2);
        return { x: w / 2 + x1 * f * 8, y: h / 2 + y1 * f * 8 };
      };

      ctx.globalCompositeOperation = "lighter";
      const colors = ["34,211,238", "168,85,247", "244,63,94", "250,204,21", "34,197,94", "255,255,255"];
      particles.forEach((p, i) => {
        if (p.trail.length < 2) return;
        ctx.beginPath();
        const first = project(p.trail[0].x, p.trail[0].y, p.trail[0].z);
        ctx.moveTo(first.x, first.y);
        for (const pt of p.trail) {
          const pr = project(pt.x, pt.y, pt.z);
          ctx.lineTo(pr.x, pr.y);
        }
        ctx.strokeStyle = `rgba(${colors[i % colors.length]},0.6)`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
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
    <section id="exp-13" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #13</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => {}} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Attractor Preset</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {["Lorenz", "Aizawa", "Halvorsen"].map((a) => (
                  <button key={a} onClick={() => setAttractor(a)} className={`modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium ${attractor === a ? "ring-2 ring-cyan-400" : ""}`}>{a}</button>
                ))}
              </div>
              <label className="block text-xs text-white/60 mb-1">Trail Length</label>
              <input type="range" min={50} max={800} step={10} value={trail} onChange={(e) => setTrail(+e.target.value)} className="w-full" />
              <button onClick={() => setAutoSpin((v) => !v)} className={`mt-3 w-full modern-button-ghost px-3 py-2 rounded-full text-xs font-medium ${autoSpin ? "ring-2 ring-cyan-400" : ""}`}>Auto Turntable</button>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #13 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
