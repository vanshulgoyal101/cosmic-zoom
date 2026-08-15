import React, { createContext, useContext, useState, useEffect } from 'react';

export interface ScaleTier {
  id: number;
  name: string;
  minZoom: number;
  maxZoom: number;
  unit: string;
  comparison: string;
  description: string;
  color: string;
  accentColor: string;
}

export const scaleTiers: ScaleTier[] = [
  {
    id: 1,
    name: "Quantum Subatomic",
    minZoom: -18,
    maxZoom: -15,
    unit: "Attometers (10⁻¹⁸ m)",
    comparison: "Size of quarks and gluons",
    description: "Matter dissolves into color charges. Quarks are bound together by gluons via the strong nuclear force, exhibiting asymptotic freedom.",
    color: "#ff007f",
    accentColor: "rgba(255, 0, 127, 0.4)"
  },
  {
    id: 2,
    name: "Atomic Shell",
    minZoom: -15,
    maxZoom: -10,
    unit: "Femtometers to Picometers",
    comparison: "Size of an atomic nucleus & electron orbits",
    description: "Protons and neutrons cluster in a dense nucleus. Bound electrons whirl in orbital shells, governed by electromagnetic forces.",
    color: "#00f0ff",
    accentColor: "rgba(0, 240, 255, 0.4)"
  },
  {
    id: 3,
    name: "Molecular Mesh",
    minZoom: -10,
    maxZoom: -7,
    unit: "Nanometers (10⁻⁹ m)",
    comparison: "Size of water molecules, DNA, and buckyballs",
    description: "Atoms lock together in geometric patterns. Covalent bonds form rigid grids, spirals, and geodesic spheres, forming the building blocks of chemistry.",
    color: "#9d00ff",
    accentColor: "rgba(157, 0, 255, 0.4)"
  },
  {
    id: 4,
    name: "Micro & Cellular",
    minZoom: -7,
    maxZoom: -3,
    unit: "Micrometers to Millimeters",
    comparison: "Size of cells, bacteria, and organelles",
    description: "Living biology emerges. Translucent cell membranes enclose floating mitochondria, organelles, and swimming flagellated microbes.",
    color: "#39ff14",
    accentColor: "rgba(57, 255, 20, 0.4)"
  },
  {
    id: 5,
    name: "Macro World",
    minZoom: -3,
    maxZoom: 3,
    unit: "Centimeters to Kilometers",
    comparison: "Human scale, pendulums, and architecture",
    description: "Classical mechanics rules. Gravity accelerates massive bodies downward, causing chains of collisions, bounces, and everyday physical interactions.",
    color: "#ffaa00",
    accentColor: "rgba(255, 170, 0, 0.4)"
  },
  {
    id: 6,
    name: "Cosmic & Planetary",
    minZoom: 3,
    maxZoom: 15,
    unit: "Megameters to Astronomical Units",
    comparison: "Diameter of Earth, orbital solar systems",
    description: "Celestial scales. Massive stars exert massive gravitational attraction, trapping orbiting planets, spinning moons, and trailing asteroid belts.",
    color: "#ff0055",
    accentColor: "rgba(255, 0, 85, 0.4)"
  },
  {
    id: 7,
    name: "Galactic & Beyond",
    minZoom: 15,
    maxZoom: 26,
    unit: "Light Years to Gigaparsecs",
    comparison: "Spiral galaxies and the Cosmic Web",
    description: "The grandest structure. Billions of stars swirl around central black holes, forming majestic spiral arms connected by filaments of dark matter.",
    color: "#0055ff",
    accentColor: "rgba(0, 85, 255, 0.4)"
  }
];

export interface SpawnRequest {
  type: string;
  time: number;
}

interface ZoomContextType {
  zoom: number;
  setZoom: (z: number) => void;
  isAutoZooming: boolean;
  setIsAutoZooming: (b: boolean) => void;
  zoomSpeed: number;
  setZoomSpeed: (s: number) => void;
  volume: number;
  setVolume: (v: number) => void;
  isMuted: boolean;
  setIsMuted: (b: boolean) => void;
  entropy: number;
  setEntropy: (e: number) => void;
  gravityEnabled: boolean;
  setGravityEnabled: (b: boolean) => void;
  activeTier: ScaleTier;
  resetCounter: number;
  triggerReset: () => void;
  spawnRequest: SpawnRequest | null;
  requestSpawn: (type: string) => void;
}

const ZoomContext = createContext<ZoomContextType | undefined>(undefined);

export const ZoomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [zoom, setZoomState] = useState<number>(0); // Starts at macro human scale (10^0 = 1 meter)
  const [isAutoZooming, setIsAutoZooming] = useState<boolean>(false);
  const [zoomSpeed, setZoomSpeed] = useState<number>(0.02); // speed of log units per frame
  const [volume, setVolume] = useState<number>(0.5);
  const [isMuted, setIsMuted] = useState<boolean>(true); // start muted (browser autoplay policy safe)
  const [entropy, setEntropy] = useState<number>(1);
  const [gravityEnabled, setGravityEnabled] = useState<boolean>(true);
  const [resetCounter, setResetCounter] = useState<number>(0);
  const [spawnRequest, setSpawnRequest] = useState<SpawnRequest | null>(null);
  const [activeTier, setActiveTier] = useState<ScaleTier>(scaleTiers[4]); // Defaults to Macro

  const setZoom = (z: number) => {
    // Clamp zoom to range
    const clamped = Math.max(-18, Math.min(26, z));
    setZoomState(clamped);
  };

  // Update active tier based on zoom
  useEffect(() => {
    const tier = scaleTiers.find(t => zoom >= t.minZoom && zoom < t.maxZoom) || scaleTiers[scaleTiers.length - 1];
    if (tier && tier.id !== activeTier.id) {
      setActiveTier(tier);
    }
  }, [zoom, activeTier]);

  // Handle auto-zooming animation
  useEffect(() => {
    if (!isAutoZooming) return;

    let animFrameId: number;
    const update = () => {
      setZoomState(prev => {
        let next = prev + zoomSpeed;
        if (next > 26) {
          next = -18; // loop around
        } else if (next < -18) {
          next = 26; // loop around backwards
        }
        return next;
      });
      animFrameId = requestAnimationFrame(update);
    };

    animFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animFrameId);
  }, [isAutoZooming, zoomSpeed]);

  const triggerReset = () => {
    setResetCounter(prev => prev + 1);
  };

  const requestSpawn = (type: string) => {
    setSpawnRequest({ type, time: Date.now() });
  };

  return (
    <ZoomContext.Provider value={{
      zoom,
      setZoom,
      isAutoZooming,
      setIsAutoZooming,
      zoomSpeed,
      setZoomSpeed,
      volume,
      setVolume,
      isMuted,
      setIsMuted,
      entropy,
      setEntropy,
      gravityEnabled,
      setGravityEnabled,
      activeTier,
      resetCounter,
      triggerReset,
      spawnRequest,
      requestSpawn
    }}>
      {children}
    </ZoomContext.Provider>
  );
};

export const useZoom = () => {
  const context = useContext(ZoomContext);
  if (!context) {
    throw new Error('useZoom must be used within a ZoomProvider');
  }
  return context;
};
