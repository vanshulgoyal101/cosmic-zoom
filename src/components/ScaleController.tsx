import React from 'react';
import { useZoom } from '../hooks/useSharedState';
import { Play, Pause, ArrowLeftRight } from 'lucide-react';

export const ScaleController: React.FC = () => {
  const {
    zoom,
    setZoom,
    isAutoZooming,
    setIsAutoZooming,
    zoomSpeed,
    setZoomSpeed
  } = useZoom();

  // Jump to middle of a tier
  const jumpToTier = (minZ: number, maxZ: number) => {
    const mid = (minZ + maxZ) / 2;
    setZoom(mid);
  };

  // Preset button details
  const presets = [
    { label: "Subatomic", min: -18, max: -15, symbol: "10⁻¹⁸m" },
    { label: "Atomic", min: -15, max: -10, symbol: "10⁻¹²m" },
    { label: "Molecular", min: -10, max: -7, symbol: "10⁻⁹m" },
    { label: "Cellular", min: -7, max: -3, symbol: "10⁻⁶m" },
    { label: "Macro", min: -3, max: 3, symbol: "10⁰m" },
    { label: "Cosmic", min: 3, max: 15, symbol: "10⁹m" },
    { label: "Galactic", min: 15, max: 26, symbol: "10²¹m" }
  ];

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setZoom(parseFloat(e.target.value));
  };

  const toggleDirection = () => {
    setZoomSpeed(-zoomSpeed);
  };

  return (
    <div className="hud-panel p-6 flex flex-col gap-4 w-full max-w-4xl mx-auto pointer-events-auto">
      {/* 1. Logarithmic Zoom Range Slider */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center text-xs font-mono text-slate-400 hud-text">
          <span>Subatomic (10⁻¹⁸m)</span>
          <span className="text-cyan-400 font-bold text-sm hud-glow">
            Scale factor: 10<sup>{zoom.toFixed(1)}</sup> m
          </span>
          <span>Universe (10²⁶m)</span>
        </div>
        
        <div className="relative flex items-center w-full px-2 py-3 bg-slate-950/40 rounded-lg border border-slate-800">
          <input
            id="zoom-slider"
            type="range"
            min="-18"
            max="26"
            step="0.1"
            value={zoom}
            onChange={handleSliderChange}
            className="w-full relative z-10"
          />
          {/* Visual ticks */}
          <div className="absolute left-2 right-2 flex justify-between pointer-events-none opacity-20 h-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="w-[1px] h-3 bg-cyan-400"></div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Controls Row */}
      <div className="flex flex-wrap justify-between items-center gap-4 border-t border-slate-800/80 pt-4">
        {/* Playback Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAutoZooming(!isAutoZooming)}
            className={`cyber-button ${isAutoZooming ? 'secondary' : ''}`}
            title="Toggle Autopilot Zoom"
            id="autozoom-toggle"
          >
            {isAutoZooming ? <Pause size={16} /> : <Play size={16} />}
            <span>{isAutoZooming ? "Pause Zoom" : "Auto Zoom"}</span>
          </button>

          <button
            onClick={toggleDirection}
            disabled={!isAutoZooming}
            className="cyber-button muted"
            title="Reverse Zoom Direction"
            id="reverse-zoom-dir"
          >
            <ArrowLeftRight size={16} />
            <span>{zoomSpeed > 0 ? "Outward" : "Inward"}</span>
          </button>

          {/* Speed slider */}
          <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono">
            <span className="text-slate-400">SPEED:</span>
            <button
              onClick={() => setZoomSpeed(Math.max(0.005, Math.abs(zoomSpeed) - 0.005) * Math.sign(zoomSpeed))}
              className="text-cyan-400 hover:text-white font-bold px-1"
              id="speed-down"
            >
              -
            </button>
            <span className="text-white min-w-[32px] text-center">
              {Math.abs(zoomSpeed * 100).toFixed(0)}x
            </span>
            <button
              onClick={() => setZoomSpeed(Math.min(0.1, Math.abs(zoomSpeed) + 0.005) * Math.sign(zoomSpeed))}
              className="text-cyan-400 hover:text-white font-bold px-1"
              id="speed-up"
            >
              +
            </button>
          </div>
        </div>

        {/* Preset jumping quicklinks */}
        <div className="flex flex-wrap gap-2">
          {presets.map((pr) => {
            const isCurrent = zoom >= pr.min && zoom < pr.max;
            return (
              <button
                key={pr.label}
                onClick={() => jumpToTier(pr.min, pr.max)}
                className={`text-[10px] px-2.5 py-1.5 rounded font-mono border transition-all ${
                  isCurrent
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(0,240,255,0.2)]'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
                id={`preset-${pr.label.toLowerCase()}`}
              >
                <div className="font-bold uppercase tracking-wider">{pr.label}</div>
                <div className="opacity-60 text-[9px] mt-0.5">{pr.symbol}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
