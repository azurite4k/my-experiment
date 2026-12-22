"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2, Zap } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";


const META = {
  id: "exp-05",
  number: 5,
  title: "Emergent Boids Swarm & Predator Ecosystem",
  subtitle: "Steering AI + Canvas",
  concept: "160+ autonomous glowing bioluminescent boids simulated using Craig Reynolds' flocking rules (Separation, Alignment, Cohesion) with smooth velocity-colored ribbon trails.",
  howItWorks: "Each boid steers based on neighbors within perception radius. Cursor can act as Magnetic Lure, Apex Predator, or Vortex Field. Sliders tune alignment, cohesion, speed.",
  params: ["Alignment", "Cohesion", "Swarm Speed", "Spawn Shockwave"],
};

type Boid = { x: number; y: number; vx: number; vy: number; trail: { x: number; y: number }[] };

export default function Exp05() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [alignment, setAlignment] = useState(1.0);
  const [cohesion, setCohesion] = useState(1.0);
  const [speed, setSpeed] = useState(1.0);
  const cfgRef = useRef({ alignment, cohesion, speed });
  useEffect(() => { cfgRef.current = { alignment, cohesion, speed }; }, [alignment, cohesion, speed]);

  const [role, setRole] = useState<"lure" | "predator" | "vortex">("lure");
  const roleRef = useRef(role);
  useEffect(() => { roleRef.current = role; }, [role]);

  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const resetRef = useRef<() => void>(() => {});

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

    const N = 160;
    const boids: Boid[] = Array.from({ length: N }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      trail: [],
    }));

    const reset = () => {
      boids.forEach((b) => {
        b.x = Math.random() * w;
        b.y = Math.random() * h;
        b.vx = (Math.random() - 0.5) * 2;
        b.vy = (Math.random() - 0.5) * 2;
        b.trail = [];
      });
    };
    resetRef.current = reset;

    let raf = 0;
    let last = performance.now();
    const perception = 60;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const cfg = cfgRef.current;
      const role = roleRef.current;
      const m = mouseRef.current;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, w, h);

      // faint grid
      ctx.strokeStyle = "rgba(99,102,241,0.06)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      // update boids
      for (let i = 0; i < boids.length; i++) {
        const b = boids[i];
        let sepX = 0, sepY = 0, aliX = 0, aliY = 0, cohX = 0, cohY = 0;
        let count = 0;
        for (let j = 0; j < boids.length; j++) {
          if (i === j) continue;
          const o = boids[j];
          const dx = o.x - b.x;
          const dy = o.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < perception && d > 0) {
            count++;
            // separation
            sepX -= dx / d;
            sepY -= dy / d;
            // alignment
            aliX += o.vx;
            aliY += o.vy;
            // cohesion
            cohX += o.x;
            cohY += o.y;
          }
        }
        let ax = 0, ay = 0;
        if (count > 0) {
          aliX /= count; aliY /= count;
          cohX /= count; cohY /= count;
          const aliMag = Math.hypot(aliX, aliY) || 1;
          ax += (aliX / aliMag) * cfg.alignment * 0.6;
          ay += (aliY / aliMag) * cfg.alignment * 0.6;
          const cohDx = cohX - b.x;
          const cohDy = cohY - b.y;
          const cohD = Math.hypot(cohDx, cohDy) || 1;
          ax += (cohDx / cohD) * cfg.cohesion * 0.5;
          ay += (cohDy / cohD) * cfg.cohesion * 0.5;
          const sepD = Math.hypot(sepX, sepY) || 1;
          ax += (sepX / sepD) * 1.2;
          ay += (sepY / sepD) * 1.2;
        }

        // cursor interaction
        if (m.x > 0) {
          const dx = m.x - b.x;
          const dy = m.y - b.y;
          const d = Math.hypot(dx, dy);
          if (role === "lure" && d < 200) {
            const f = (1 - d / 200) * 1.5;
            ax += (dx / (d + 0.1)) * f;
            ay += (dy / (d + 0.1)) * f;
          } else if (role === "predator" && d < 180) {
            const f = (1 - d / 180) * 2.5;
            ax -= (dx / (d + 0.1)) * f;
            ay -= (dy / (d + 0.1)) * f;
          } else if (role === "vortex" && d < 260) {
            const f = (1 - d / 260) * 2;
            // tangential
            ax += (-dy / (d + 0.1)) * f;
            ay += (dx / (d + 0.1)) * f;
          }
        }

        // speed limit
        b.vx += ax * dtS * 6;
        b.vy += ay * dtS * 6;
        const sp = Math.hypot(b.vx, b.vy);
        const maxSp = 120 * cfg.speed;
        if (sp > maxSp) { b.vx = (b.vx / sp) * maxSp; b.vy = (b.vy / sp) * maxSp; }

        b.x += b.vx * dtS;
        b.y += b.vy * dtS;
        if (b.x < 0) { b.x = 0; b.vx *= -0.5; }
        if (b.x > w) { b.x = w; b.vx *= -0.5; }
        if (b.y < 0) { b.y = 0; b.vy *= -0.5; }
        if (b.y > h) { b.y = h; b.vy *= -0.5; }

        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 12) b.trail.shift();
      }

      // draw trails
      ctx.globalCompositeOperation = "lighter";
      for (const b of boids) {
        if (b.trail.length < 2) continue;
        const sp = Math.hypot(b.vx, b.vy);
        const hue = 160 + (sp / (120 * cfg.speed)) * 80;
        ctx.beginPath();
        ctx.moveTo(b.trail[0].x, b.trail[0].y);
        for (const p of b.trail) ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = `hsla(${hue}, 85%, 65%, 0.45)`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      // draw boids
      for (const b of boids) {
        const sp = Math.hypot(b.vx, b.vy);
        const hue = 160 + (sp / (120 * cfg.speed)) * 80;
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 6);
        g.addColorStop(0, `hsla(${hue}, 90%, 75%, 0.9)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // cursor indicator
      if (m.x > 0) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, 14, 0, Math.PI * 2);
        ctx.strokeStyle = role === "lure" ? "rgba(34,211,238,0.7)" : role === "predator" ? "rgba(244,63,94,0.7)" : "rgba(168,85,247,0.7)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(tick);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };
    const onLeave = () => { mouseRef.current.x = -1000; mouseRef.current.y = -1000; };
    const onClick = () => {
      // shockwave: push boids outward
      const m = mouseRef.current;
      if (m.x < 0) return;
      for (const b of boids) {
        const dx = b.x - m.x;
        const dy = b.y - m.y;
        const d = Math.hypot(dx, dy) + 0.1;
        if (d < 200) {
          const f = (1 - d / 200) * 300;
          b.vx += (dx / d) * f;
          b.vy += (dy / d) * f;
        }
      }
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
  }, [fullscreen]);

  const spawnShockwave = () => {
    // trigger via synthetic click at center
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    mouseRef.current.x = rect.width / 2;
    mouseRef.current.y = rect.height / 2;
    // reuse click logic by dispatching
    canvas.dispatchEvent(new MouseEvent("click", { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }));
    window.setTimeout(() => { mouseRef.current.x = -1000; mouseRef.current.y = -1000; }, 50);
  };

  return (
    <section id="exp-05" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono text-cyan-300/80">EXP #05</span>
            <span className="text-xs text-white/40">{META.subtitle}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
                Inspect Idea & Tech
              </motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Cursor Role</h3>
              <div className="flex gap-2 mb-4">
                {(["lure", "predator", "vortex"] as const).map((r) => (
                  <button key={r} onClick={() => setRole(r)} className={`flex-1 modern-button-ghost px-2 py-2 rounded-full text-xs font-medium capitalize ${role === r ? "ring-2 ring-cyan-400" : ""}`}>
                    {r === "lure" ? "Magnetic Lure" : r === "predator" ? "Apex Predator" : "Vortex Field"}
                  </button>
                ))}
              </div>
              <h3 className="font-semibold mb-3 text-sm">Live Controls</h3>
              <label className="block text-xs text-white/60 mb-1">Alignment</label>
              <input type="range" min={0} max={2} step={0.01} value={alignment} onChange={(e) => setAlignment(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Cohesion</label>
              <input type="range" min={0} max={2} step={0.01} value={cohesion} onChange={(e) => setCohesion(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Swarm Speed</label>
              <input type="range" min={0.2} max={2} step={0.01} value={speed} onChange={(e) => setSpeed(+e.target.value)} className="w-full" />
              <button onClick={spawnShockwave} className="mt-4 w-full modern-button-ghost px-4 py-2 rounded-full text-sm font-medium flex items-center justify-center gap-2">
                <Zap size={14} /> Spawn Shockwave
              </button>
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

      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #05 — Fullscreen">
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
