import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { clampZoom, tierForZoom, wrapZoom, type ScaleTier } from '../utils/scale';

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

  // Active tier is derived from the current zoom rather than stored separately.
  const activeTier = useMemo<ScaleTier>(() => tierForZoom(zoom), [zoom]);

  const setZoom = (z: number) => {
    setZoomState(clampZoom(z));
  };

  // Handle auto-zooming animation
  useEffect(() => {
    if (!isAutoZooming) return;

    let animFrameId: number;
    const update = () => {
      setZoomState(prev => wrapZoom(prev + zoomSpeed));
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

// The context hook is intentionally colocated with its provider.
// eslint-disable-next-line react-refresh/only-export-components
export const useZoom = () => {
  const context = useContext(ZoomContext);
  if (!context) {
    throw new Error('useZoom must be used within a ZoomProvider');
  }
  return context;
};
