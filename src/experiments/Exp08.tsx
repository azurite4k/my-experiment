"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-08", number: 8, title: "4D Tesseract & Hyper-Geometry Slicer", subtitle: "4D Linear Algebra Projection", concept: "Real-time 4D wireframe renderer projecting a Tesseract, 16-Cell, or 24-Cell into 3D/2D glass space.", howItWorks: "4D rotation matrices rotate along XW/ZW hyperplanes; perspective projection collapses W into 3D then 2D.", params: ["4D Rotation Speed", "W-Perspective Distance", "Shape Switcher"] };

type V4 = { x: number; y: number; z: number; w: number };

export default function Exp08() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [shape, setShape] = useState("Tesseract");
  const [speed, setSpeed] = useState(0.6);
  const [wDist, setWDist] = useState(2.5);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

  const anglesRef = useRef({ xy: 0, xz: 0, yz: 0, xw: 0, zw: 0 });
  const dragRef = useRef({ down: false, lx: 0, ly: 0 });

  const getVerts = (shape: string): V4[] => {
    const verts: V4[] = [];
    if (shape === "Tesseract") {
      for (let i = 0; i < 16; i++) {
        verts.push({ x: (i & 1) ? 1 : -1, y: (i & 2) ? 1 : -1, z: (i & 4) ? 1 : -1, w: (i & 8) ? 1 : -1 });
      }
    } else if (shape === "16-Cell") {
      const dirs = [[1,0,0,0],[-1,0,0,0],[0,1,0,0],[0,-1,0,0],[0,0,1,0],[0,0,-1,0],[0,0,0,1],[0,0,0,-1]];
      dirs.forEach((d) => verts.push({ x: d[0], y: d[1], z: d[2], w: d[3] }));
    } else {
      // 24-cell: 24 vertices
      for (let i = 0; i < 4; i++) {
        for (let j = i + 1; j < 4; j++) {
          for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
            const v = [0,0,0,0];
            v[i] = s1; v[j] = s2;
            verts.push({ x: v[0], y: v[1], z: v[2], w: v[3] });
          }
        }
      }
    }
    return verts;
  };

  const getEdges = (shape: string, verts: V4[]): [number, number][] => {
    const edges: [number, number][] = [];
    if (shape === "Tesseract") {
      for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) {
        let diff = 0;
        if (verts[i].x !== verts[j].x) diff++;
        if (verts[i].y !== verts[j].y) diff++;
        if (verts[i].z !== verts[j].z) diff++;
        if (verts[i].w !== verts[j].w) diff++;
        if (diff === 1) edges.push([i, j]);
      }
    } else {
      for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) {
        const d = Math.hypot(verts[i].x - verts[j].x, verts[i].y - verts[j].y, verts[i].z - verts[j].z, verts[i].w - verts[j].w);
        if (d < 1.5) edges.push([i, j]);
      }
    }
    return edges;
  };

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

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const a = anglesRef.current;
      a.xy += dtS * speed * 0.4;
      a.xz += dtS * speed * 0.3;
      a.xw += dtS * speed * 0.5;
      a.zw += dtS * speed * 0.35;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      const verts = getVerts(shape);
      const edges = getEdges(shape, verts);
      const rot = (v: V4) => {
        let { x, y, z, w: ww } = v;
        // xy
        let c = Math.cos(a.xy), s = Math.sin(a.xy); let nx = x * c - y * s; let ny = x * s + y * c; x = nx; y = ny;
        // xz
        c = Math.cos(a.xz); s = Math.sin(a.xz); nx = x * c - z * s; let nz = x * s + z * c; x = nx; z = nz;
        // yz
        c = Math.cos(a.yz); s = Math.sin(a.yz); ny = y * c - z * s; nz = y * s + z * c; y = ny; z = nz;
        // xw
        c = Math.cos(a.xw); s = Math.sin(a.xw); nx = x * c - ww * s; let nw = x * s + ww * c; x = nx; ww = nw;
        // zw
        c = Math.cos(a.zw); s = Math.sin(a.zw); nz = z * c - ww * s; nw = z * s + ww * c; z = nz; ww = nw;
        return { x, y, z, w: ww };
      };

      const proj = (v: V4) => {
        const r = rot(v);
        // 4D -> 3D perspective
        const wFactor = 1 / (wDist - r.w);
        const x3 = r.x * wFactor;
        const y3 = r.y * wFactor;
        const z3 = r.z * wFactor;
        // 3D -> 2D
        const cam = 3;
        const f = cam / (cam - z3);
        return { x: w / 2 + x3 * f * 120, y: h / 2 + y3 * f * 120, z: z3, w: r.w };
      };

      const P = verts.map(proj);

      // edges
      ctx.globalCompositeOperation = "lighter";
      for (const [i, j] of edges) {
        const pi = P[i], pj = P[j];
        const depth = (pi.z + pj.z) / 2;
        const alpha = Math.max(0.15, 0.8 - (depth + 1) * 0.25);
        const grad = ctx.createLinearGradient(pi.x, pi.y, pj.x, pj.y);
        grad.addColorStop(0, `rgba(34,211,238,${alpha})`);
        grad.addColorStop(1, `rgba(168,85,247,${alpha})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pi.x, pi.y);
        ctx.lineTo(pj.x, pj.y);
        ctx.stroke();
      }
      // vertices
      for (const p of P) {
        const depth = p.z;
        const size = Math.max(2, 5 - depth * 1.5);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size * 3);
        g.addColorStop(0, `rgba(255,255,255,0.9)`);
        g.addColorStop(0.5, `rgba(34,211,238,0.6)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };
    raf = requestAnimationFrame(tick);

    const onDown = (e: PointerEvent) => { dragRef.current = { down: true, lx: e.clientX, ly: e.clientY }; canvas.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current.down) return;
      const dx = e.clientX - dragRef.current.lx;
      const dy = e.clientY - dragRef.current.ly;
      dragRef.current.lx = e.clientX;
      dragRef.current.ly = e.clientY;
      anglesRef.current.xy += dx * 0.005;
      anglesRef.current.xz += dy * 0.005;
    };
    const onUp = (e: PointerEvent) => { dragRef.current.down = false; try { canvas.releasePointerCapture(e.pointerId); } catch {} };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullscreen, shape]);

  return (
    <section id="exp-08" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #08</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Shape Switcher</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {["Tesseract", "16-Cell", "24-Cell"].map((s) => (
                  <button key={s} onClick={() => setShape(s)} className={`modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium ${shape === s ? "ring-2 ring-cyan-400" : ""}`}>{s}</button>
                ))}
              </div>
              <label className="block text-xs text-white/60 mb-1">4D Rotation Speed</label>
              <input type="range" min={0} max={2} step={0.01} value={speed} onChange={(e) => setSpeed(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">W-Perspective Distance</label>
              <input type="range" min={1.5} max={4} step={0.01} value={wDist} onChange={(e) => setWDist(+e.target.value)} className="w-full" />
              <div className="mt-3 text-xs text-white/50">Drag on canvas to rotate in 3D space.</div>
            </GlassCard>
          </div>
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => { anglesRef.current = { xy: 0, xz: 0, yz: 0, xw: 0, zw: 0 }; }} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #08 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
