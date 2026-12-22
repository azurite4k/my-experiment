/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-10", number: 10, title: "Pathfinding Algorithm Arena", subtitle: "Live CS Visualizer", concept: "Interactive grid maze where visitors draw walls and watch A*, Dijkstra, and BFS race in color-coded exploration waves.", howItWorks: "Three algorithms expand frontiers simultaneously on a shared grid; first to reach goal wins.", params: ["Draw Walls", "Generate Maze", "Nodes Visited", "Path Length"] };

const COLS = 40;
const ROWS = 22;

export default function Exp10() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState({ astar: { visited: 0, path: 0 }, dijkstra: { visited: 0, path: 0 }, bfs: { visited: 0, path: 0 } });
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

    const cellW = () => w / COLS;
    const cellH = () => h / ROWS;

    // grid walls
    const walls = new Set<number>();
    const key = (x: number, y: number) => y * COLS + x;

    const generateMaze = () => {
      walls.clear();
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (Math.random() < 0.28) walls.add(key(x, y));
      }
      // keep start/end clear
      walls.delete(key(0, 0)); walls.delete(key(1, 0)); walls.delete(key(0, 1));
      walls.delete(key(COLS - 1, ROWS - 1)); walls.delete(key(COLS - 2, ROWS - 1)); walls.delete(key(COLS - 1, ROWS - 2));
    };
    generateMaze();

    // painting
    const paintingRef = { current: false, erase: false };
    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const cx = Math.floor(((e.clientX - rect.left) / w) * COLS);
      const cy = Math.floor(((e.clientY - rect.top) / h) * ROWS);
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return;
      if (cx === 0 && cy === 0) return;
      if (cx === COLS - 1 && cy === ROWS - 1) return;
      const k = key(cx, cy);
      if (walls.has(k)) { walls.delete(k); paintingRef.erase = true; }
      else { walls.add(k); paintingRef.erase = false; }
      paintingRef.current = true;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!paintingRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const cx = Math.floor(((e.clientX - rect.left) / w) * COLS);
      const cy = Math.floor(((e.clientY - rect.top) / h) * ROWS);
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return;
      if (cx === 0 && cy === 0) return;
      if (cx === COLS - 1 && cy === ROWS - 1) return;
      const k = key(cx, cy);
      if (paintingRef.erase) walls.delete(k); else walls.add(k);
    };
    const onUp = (e: PointerEvent) => { paintingRef.current = false; try { canvas.releasePointerCapture(e.pointerId); } catch {} };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);

    const neighbors = (x: number, y: number) => {
      const res: [number, number][] = [];
      if (x > 0) res.push([x - 1, y]);
      if (x < COLS - 1) res.push([x + 1, y]);
      if (y > 0) res.push([x, y - 1]);
      if (y < ROWS - 1) res.push([x, y + 1]);
      return res.filter(([nx, ny]) => !walls.has(key(nx, ny)));
    };
    const heuristic = (x: number, y: number) => Math.abs(x - (COLS - 1)) + Math.abs(y - (ROWS - 1));

    // frontier structures
    let runningState = false;
    const resetSearch = () => {
      // visited sets and queues
      (window as any).__exp10_state = {
        astar: { open: [{ x: 0, y: 0, g: 0, f: heuristic(0, 0), parent: null }], closed: new Set<number>(), parent: new Map<number, number | null>(), visited: 0, path: 0, done: false, found: false },
        dijkstra: { open: [{ x: 0, y: 0, g: 0, f: 0, parent: null }], closed: new Set<number>(), parent: new Map(), visited: 0, path: 0, done: false, found: false },
        bfs: { queue: [{ x: 0, y: 0 }], visited: new Set<number>([key(0, 0)]), parent: new Map(), visitedCount: 0, path: 0, done: false, found: false },
      };
    };
    resetSearch();

    const step = (state: any, algo: string) => {
      if (state.done) return;
      const batchSize = 6;
      for (let b = 0; b < batchSize; b++) {
        if (state.done) break;
        if (algo === "bfs") {
          if (state.queue.length === 0) { state.done = true; return; }
          const cur = state.queue.shift();
          state.visitedCount++;
          if (cur.x === COLS - 1 && cur.y === ROWS - 1) { state.done = true; state.found = true; return; }
          for (const [nx, ny] of neighbors(cur.x, cur.y)) {
            const nk = key(nx, ny);
            if (!state.visited.has(nk)) {
              state.visited.add(nk);
              state.parent.set(nk, key(cur.x, cur.y));
              state.queue.push({ x: nx, y: ny });
            }
          }
        } else {
          if (state.open.length === 0) { state.done = true; return; }
          // pop min f (astar) or min g (dijkstra)
          state.open.sort((a: any, b: any) => algo === "astar" ? a.f - b.f : a.g - b.g);
          const cur = state.open.shift();
          const ck = key(cur.x, cur.y);
          if (state.closed.has(ck)) continue;
          state.closed.add(ck);
          state.visited++;
          if (cur.x === COLS - 1 && cur.y === ROWS - 1) { state.done = true; state.found = true; state.parent.set(ck, cur.parent); return; }
          for (const [nx, ny] of neighbors(cur.x, cur.y)) {
            const nk = key(nx, ny);
            if (state.closed.has(nk)) continue;
            const g = cur.g + 1;
            const existing = state.open.find((n: any) => n.x === nx && n.y === ny);
            if (!existing || g < existing.g) {
              if (existing) existing.g = g;
              else state.open.push({ x: nx, y: ny, g, f: g + (algo === "astar" ? heuristic(nx, ny) : 0), parent: ck });
              state.parent.set(nk, ck);
            }
          }
        }
      }
    };

    let raf = 0;
    const last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      const st = (window as any).__exp10_state;
      if (runningState) {
        step(st.astar, "astar");
        step(st.dijkstra, "dijkstra");
        step(st.bfs, "bfs");
      }

      // render
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);
      const cw = cellW(), ch = cellH();
      // walls
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      for (const k of walls) {
        const x = k % COLS, y = Math.floor(k / COLS);
        ctx.fillRect(x * cw, y * ch, cw, ch);
      }
      // visited
      const drawVisited = (setOrClosed: any, color: string) => {
        ctx.fillStyle = color;
        let arr: number[] = [];
        if (setOrClosed instanceof Set) arr = Array.from(setOrClosed);
        else arr = Array.from(setOrClosed);
        for (const k of arr) {
          const x = k % COLS, y = Math.floor(k / COLS);
          ctx.fillRect(x * cw + 1, y * ch + 1, cw - 2, ch - 2);
        }
      };
      drawVisited(st.astar.closed, "rgba(34,211,238,0.18)");
      drawVisited(st.dijkstra.closed, "rgba(168,85,247,0.18)");
      drawVisited(st.bfs.visited, "rgba(250,204,21,0.18)");
      // open frontiers
      for (const n of st.astar.open) {
        ctx.fillStyle = "rgba(34,211,238,0.5)";
        ctx.fillRect(n.x * cw + 2, n.y * ch + 2, cw - 4, ch - 4);
      }
      for (const n of st.dijkstra.open) {
        ctx.fillStyle = "rgba(168,85,247,0.5)";
        ctx.fillRect(n.x * cw + 2, n.y * ch + 2, cw - 4, ch - 4);
      }
      // start/end
      ctx.fillStyle = "rgba(34,211,238,1)";
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = "rgba(244,63,94,1)";
      ctx.fillRect((COLS - 1) * cw, (ROWS - 1) * ch, cw, ch);

      // update stats periodically
      if (now - last > 200) {
        setStats({
          astar: { visited: st.astar.visited, path: st.astar.path },
          dijkstra: { visited: st.dijkstra.visited, path: st.dijkstra.path },
          bfs: { visited: st.bfs.visitedCount, path: st.bfs.path },
        });
      }
    };
    raf = requestAnimationFrame(tick);

    // expose controls
    (window as any).__exp10 = { generateMaze, resetSearch, setRunning: (v: boolean) => { runningState = v; if (v) resetSearch(); } };

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      delete (window as any).__exp10;
    };
  }, [fullscreen]);

  const genMaze = () => { const c = (window as any).__exp10; if (c) c.generateMaze(); };
  const startRace = () => { const c = (window as any).__exp10; if (c) { c.resetSearch(); c.setRunning(true); setRunning(true); } };
  const resetAll = () => { const c = (window as any).__exp10; if (c) { c.resetSearch(); c.setRunning(false); } setRunning(false); };

  return (
    <section id="exp-10" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #10</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
              <div className="absolute top-3 right-3 flex gap-2 z-10">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={genMaze} className="modern-pill px-3 py-1.5 text-xs">Maze</button>
                <button onClick={startRace} className="modern-pill px-3 py-1.5 text-xs">{running ? "Racing..." : "Race"}</button>
                <button onClick={resetAll} className="modern-pill px-3 py-1.5 text-xs"><RotateCcw size={12} /></button>
              </div>
            </GlassCard>
          </div>
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Live Telemetry</h3>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="modern-button-ghost p-2 rounded-lg text-center"><div className="text-cyan-300">A*</div><div>Visited: {stats.astar.visited}</div></div>
                <div className="modern-button-ghost p-2 rounded-lg text-center"><div className="text-fuchsia-300">Dijkstra</div><div>Visited: {stats.dijkstra.visited}</div></div>
                <div className="modern-button-ghost p-2 rounded-lg text-center"><div className="text-yellow-300">BFS</div><div>Visited: {stats.bfs.visited}</div></div>
              </div>
              <div className="mt-3 text-xs text-white/50">Click & drag on grid to draw/erase walls.</div>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #10 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}

