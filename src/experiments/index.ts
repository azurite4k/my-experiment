export interface ExperimentMeta {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  concept: string;
  howItWorks: string;
  params: string[];
}

export const EXPERIMENTS: ExperimentMeta[] = [
  {
    id: "exp-01",
    number: 1,
    title: "Refractive Liquid Lens & Cursor Caustics",
    subtitle: "HTML5 Canvas + Physics",
    concept:
      "An interactive fluid-ripple & chromatic-refraction simulation over a glowing geometric grid and floating light orbs. Moving the cursor bends light like a thick glass droplet; clicking sends concentric shockwave ripples across the surface.",
    howItWorks:
      "A canvas rAF loop (delta-time clamped) draws a perspective grid and orbs. Cursor proximity displaces grid vertices to simulate refraction; clicks spawn expanding ripple rings that modulate displacement. Sliders tune viscosity, refraction strength and color shift.",
    params: ["Viscosity", "Refraction Strength", "Color Shift", "Pulse Shockwave"],
  },
  {
    id: "exp-02",
    number: 2,
    title: "Zero-Asset Web Audio Synth & Harmonic Cymatics",
    subtitle: "Web Audio API + Canvas",
    concept:
      "A real-time browser synthesizer generating warm polyphonic ambient chords & plucks using pure AudioContext oscillators, filters, and stereo delay — zero external audio files. Paired with a circular Cymatics visualizer morphing sacred geometry.",
    howItWorks:
      "AudioContext with oscillator -> filter -> gain -> stereo delay -> master. Clickable pads trigger envelopes. An AnalyserNode feeds FFT data to a canvas drawing n-fold symmetric cymatics patterns that morph with active frequencies.",
    params: ["Synth Pads", "Auto Hypnotic Arpeggio", "Mute / Audio Unlock"],
  },
  {
    id: "exp-03",
    number: 3,
    title: "Orbital Gravity Sandbox & Neon Mini-Arcade",
    subtitle: "2D Physics Engine",
    concept:
      "A wide interactive space-physics playground. Click-and-drag to slingshot glowing energy orbs into orbit around gravity wells/black holes, leaving neon motion trails and triggering particle bursts on collision. Includes Void Collector arcade mode.",
    howItWorks:
      "Euler-integrated particles with gravitational attraction to draggable wells. Trails via alpha fade. Arcade mode: ship (mouse/WASD) collects cores, dodges singularities, score/combo/best persisted in localStorage.",
    params: ["Sandbox Mode", "Void Collector Arcade", "Score / Combo / Best"],
  },
  {
    id: "exp-04",
    number: 4,
    title: "Scroll-Velocity Kinetic Warp & 3D Glass Totem",
    subtitle: "Framer Motion useScroll + useVelocity",
    concept:
      "A multi-layered 3D perspective stack of translucent frosted glass rings and kinetic typography that dynamically tilts, expands, and warps geometry based on real-time scroll velocity and direct drag/hover rotation.",
    howItWorks:
      "useScroll + useVelocity + useSpring drive rotateX/rotateY/scale transforms on stacked motion.div rings. Drag and hover add manual rotation. Perspective container creates 3D depth.",
    params: ["Scroll Velocity", "Drag Rotation", "Hover Tilt"],
  },
  {
    id: "exp-05",
    number: 5,
    title: "Emergent Boids Swarm & Predator Ecosystem",
    subtitle: "Steering AI + Canvas",
    concept:
      "160+ autonomous glowing bioluminescent boids simulated using Craig Reynolds' flocking rules with smooth velocity-colored ribbon trails.",
    howItWorks:
      "Each boid steers based on neighbors. Cursor acts as Magnetic Lure, Apex Predator, or Vortex Field.",
    params: ["Alignment", "Cohesion", "Swarm Speed", "Spawn Shockwave"],
  },
  {
    id: "exp-06",
    number: 6,
    title: "Turing Reaction-Diffusion & Living Liquid Ink",
    subtitle: "Gray-Scott PDE Simulation",
    concept:
      "A real-time Gray-Scott chemical reaction-diffusion simulation rendered onto an optimized offscreen buffer.",
    howItWorks:
      "Two chemicals U and V react and diffuse on a grid. Visitors paint seeds; organic patterns grow in real time.",
    params: ["Chemical Presets", "Feed/Kill Rate", "Seed Burst", "Clear Canvas"],
  },
];
