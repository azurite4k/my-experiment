export interface ExperimentRegistryItem {
  id: string;
  number: number;
  label: string;
  title: string;
}

export const EXPERIMENT_REGISTRY: ExperimentRegistryItem[] = [
  { id: "hero", number: 0, label: "Intro", title: "Intro" },
  { id: "exp-01", number: 1, label: "EXP 01", title: "Refractive Liquid Lens" },
  { id: "exp-02", number: 2, label: "EXP 02", title: "Web Audio Synth" },
  { id: "exp-03", number: 3, label: "EXP 03", title: "Orbital Gravity" },
  { id: "exp-04", number: 4, label: "EXP 04", title: "Kinetic Warp" },
  { id: "exp-05", number: 5, label: "EXP 05", title: "Boids Swarm" },
  { id: "exp-06", number: 6, label: "EXP 06", title: "Reaction-Diffusion" },
  { id: "exp-07", number: 7, label: "EXP 07", title: "Plasma Lightning" },
  { id: "exp-08", number: 8, label: "EXP 08", title: "4D Tesseract" },
  { id: "exp-09", number: 9, label: "EXP 09", title: "Cyber-Snake" },
  { id: "exp-10", number: 10, label: "EXP 10", title: "Pathfinding Arena" },
  { id: "exp-11", number: 11, label: "EXP 11", title: "Liquid-Silk Mesh" },
  { id: "exp-12", number: 12, label: "EXP 12", title: "Raymarched Labyrinth" },
  { id: "exp-13", number: 13, label: "EXP 13", title: "Strange Attractors" },
  { id: "exp-14", number: 14, label: "EXP 14", title: "L-System Flora" },
  { id: "exp-15", number: 15, label: "EXP 15", title: "Neon Brick-Breaker" },
  { id: "exp-16", number: 16, label: "EXP 16", title: "Ferrofluid Blob" },
  { id: "exp-17", number: 17, label: "EXP 17", title: "Game of Life" },
  { id: "exp-18", number: 18, label: "EXP 18", title: "Navier-Stokes Fluid" },
  { id: "exp-19", number: 19, label: "EXP 19", title: "Fourier Epicycles" },
  { id: "exp-20", number: 20, label: "EXP 20", title: "Vector Asteroids" },
];
