import React, { useEffect, useRef } from 'react';
import { useZoom } from '../hooks/useSharedState';
import { audioEngine } from '../services/AudioEngine';

// Get detailed scientific units and comparisons based on zoom factor
export function getScaleDetails(zoom: number): {
  unit: string;
  comparison: string;
  symbol: string;
} {
  const z = Math.floor(zoom);

  if (z >= -18 && z < -17) return { unit: "Attometers", symbol: "am", comparison: "Quark structure limit" };
  if (z >= -17 && z < -16) return { unit: "Attometers", symbol: "am", comparison: "Estimated size of an Up/Down Quark" };
  if (z >= -16 && z < -15) return { unit: "Attometers", symbol: "am", comparison: "Range of the weak nuclear force" };
  if (z >= -15 && z < -14) return { unit: "Femtometers", symbol: "fm", comparison: "Classical radius of a Proton" };
  if (z >= -14 && z < -13) return { unit: "Femtometers", symbol: "fm", comparison: "Size of carbon-12 nucleus" };
  if (z >= -13 && z < -12) return { unit: "Femtometers", symbol: "fm", comparison: "Nucleus of a heavy Uranium atom" };
  if (z >= -12 && z < -11) return { unit: "Picometers", symbol: "pm", comparison: "Wavelength of high-energy gamma rays" };
  if (z >= -11 && z < -10) return { unit: "Picometers", symbol: "pm", comparison: "Bohr radius of Hydrogen atom (~53 pm)" };
  if (z >= -10 && z < -9) return { unit: "Picometers", symbol: "pm", comparison: "Diameter of Helium atom electron shell" };
  if (z >= -9 && z < -8) return { unit: "Nanometers", symbol: "nm", comparison: "Width of a Water molecule (~0.28 nm)" };
  if (z >= -8 && z < -7) return { unit: "Nanometers", symbol: "nm", comparison: "Diameter of DNA double helix (~2 nm)" };
  if (z >= -7 && z < -6) return { unit: "Nanometers", symbol: "nm", comparison: "Size of an Influenza virus (~100 nm)" };
  if (z >= -6 && z < -5) return { unit: "Micrometers", symbol: "µm", comparison: "Length of E. coli bacterium (~2 µm)" };
  if (z >= -5 && z < -4) return { unit: "Micrometers", symbol: "µm", comparison: "Diameter of a human red blood cell (~7 µm)" };
  if (z >= -4 && z < -3) return { unit: "Micrometers", symbol: "µm", comparison: "Width of a single strand of human hair" };
  if (z >= -3 && z < -2) return { unit: "Millimeters", symbol: "mm", comparison: "Size of a dust mite (~0.4 mm) / Grain of sand" };
  if (z >= -2 && z < -1) return { unit: "Centimeters", symbol: "cm", comparison: "Size of an average honeybee (~1.5 cm)" };
  if (z >= -1 && z < 0) return { unit: "Decimeters", symbol: "dm", comparison: "Size of a standard apple / computer mouse" };
  if (z === 0) return { unit: "Meters", symbol: "m", comparison: "Standard human height (~1.75 m)" };
  if (z >= 1 && z < 2) return { unit: "Meters", symbol: "m", comparison: "Length of a blue whale (~30 m)" };
  if (z >= 2 && z < 3) return { unit: "Hectometers", symbol: "hm", comparison: "Height of the Eiffel Tower (~330 m)" };
  if (z >= 3 && z < 4) return { unit: "Kilometers", symbol: "km", comparison: "Elevation of Mount Everest (~8.8 km)" };
  if (z >= 4 && z < 5) return { unit: "Kilometers", symbol: "km", comparison: "Diameter of a typical neutron star (~20 km)" };
  if (z >= 5 && z < 6) return { unit: "Kilometers", symbol: "km", comparison: "Diameter of Ceres, largest asteroid (~940 km)" };
  if (z >= 6 && z < 7) return { unit: "Megameters", symbol: "Mm", comparison: "Equatorial diameter of planet Earth (~12,742 km)" };
  if (z >= 7 && z < 8) return { unit: "Megameters", symbol: "Mm", comparison: "Equatorial diameter of Jupiter (~142,984 km)" };
  if (z >= 8 && z < 9) return { unit: "Gigameters", symbol: "Gm", comparison: "Diameter of the Sun (~1,392,700 km)" };
  if (z >= 9 && z < 10) return { unit: "Gigameters", symbol: "Gm", comparison: "Radius of the Moon's orbit around Earth" };
  if (z >= 10 && z < 11) return { unit: "Gigameters", symbol: "Gm", comparison: "Distance from Earth to Mars at closest approach" };
  if (z >= 11 && z < 12) return { unit: "Terameters", symbol: "Tm", comparison: "Distance from Sun to Saturn (~1.4 billion km)" };
  if (z >= 12 && z < 13) return { unit: "Terameters", symbol: "Tm", comparison: "Diameter of Pluto's orbit / Kuiper Belt inner edge" };
  if (z >= 13 && z < 14) return { unit: "Terameters", symbol: "Tm", comparison: "Voyager 1 space probe distance from Earth" };
  if (z >= 14 && z < 15) return { unit: "Terameters", symbol: "Tm", comparison: "Estimated inner boundary of Oort Cloud" };
  if (z >= 15 && z < 16) return { unit: "Light Years", symbol: "ly", comparison: "Distance to Proxima Centauri (~4.24 light years)" };
  if (z >= 16 && z < 17) return { unit: "Light Years", symbol: "ly", comparison: "Length of the Crab Nebula supernova remnant" };
  if (z >= 17 && z < 18) return { unit: "Light Years", symbol: "ly", comparison: "Height of the Pillars of Creation structure" };
  if (z >= 18 && z < 19) return { unit: "Light Years", symbol: "ly", comparison: "Diameter of the Pleiades open star cluster" };
  if (z >= 19 && z < 20) return { unit: "Light Years", symbol: "ly", comparison: "Average thickness of Milky Way galactic spiral disc" };
  if (z >= 20 && z < 21) return { unit: "Light Years", symbol: "ly", comparison: "Diameter of the Milky Way galaxy (~100,000 ly)" };
  if (z >= 21 && z < 22) return { unit: "Megaparsecs", symbol: "Mpc", comparison: "Distance to Andromeda Galaxy (~2.5 million ly)" };
  if (z >= 22 && z < 23) return { unit: "Megaparsecs", symbol: "Mpc", comparison: "Diameter of the Local Group of galaxies" };
  if (z >= 23 && z < 24) return { unit: "Megaparsecs", symbol: "Mpc", comparison: "Diameter of the Laniakea Supercluster" };
  if (z >= 24 && z < 25) return { unit: "Gigaparsecs", symbol: "Gpc", comparison: "Thickness of cosmic web galaxy superfilaments" };
  return { unit: "Gigaparsecs", symbol: "Gpc", comparison: "Limit of the Observable Universe (~93 billion light years)" };
}

export const DataHUD: React.FC = () => {
  const { zoom, activeTier } = useZoom();
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  
  const scaleInfo = getScaleDetails(zoom);

  // Audio Oscilloscope Waveform render loop
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const renderWave = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const waveData = audioEngine.getAnalyserData();
      
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = activeTier.color;

      if (!waveData) {
        // Draw flat line if audio is muted or inactive
        ctx.moveTo(0, canvas.height / 2);
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();
      } else {
        const sliceWidth = canvas.width / waveData.length;
        let x = 0;

        for (let i = 0; i < waveData.length; i++) {
          const v = waveData[i] / 128.0; // Normalized -1.0 to 1.0
          const y = (v * canvas.height) / 2;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }

          x += sliceWidth;
        }
      }
      
      ctx.shadowBlur = 6;
      ctx.shadowColor = activeTier.color;
      ctx.stroke();
      ctx.shadowBlur = 0; // reset

      animId = requestAnimationFrame(renderWave);
    };

    renderWave();
    
    return () => cancelAnimationFrame(animId);
  }, [activeTier]);

  return (
    <div className="hud-panel p-6 flex flex-col justify-between w-full h-full pointer-events-auto border-r-0 rounded-r-none border-l-0 rounded-l-none select-none">
      
      {/* 1. Header Section */}
      <div className="flex flex-col gap-1">
        <div className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">Telemetry System</div>
        <h2 className="text-2xl font-bold text-white tracking-wide font-hud uppercase" style={{ color: activeTier.color }}>
          {activeTier.name}
        </h2>
        <div className="text-[10px] text-cyan-400 font-mono">
          STATUS: <span className="text-success animate-pulse">MONITORING</span>
        </div>
      </div>

      {/* 2. Scale Telemetry */}
      <div className="my-4 flex flex-col gap-3 bg-slate-950/50 p-4 border border-slate-800/80 rounded-lg font-mono">
        <div className="flex flex-col">
          <span className="text-[10px] text-slate-500 uppercase">Scale Value</span>
          <span className="text-xl font-bold text-white tracking-widest font-hud">
            10<sup>{zoom.toFixed(2)}</sup> m
          </span>
        </div>

        <div className="flex flex-col border-t border-slate-900 pt-2">
          <span className="text-[10px] text-slate-500 uppercase">Active Unit</span>
          <span className="text-sm font-semibold text-cyan-200">
            {scaleInfo.unit} ({scaleInfo.symbol})
          </span>
        </div>

        <div className="flex flex-col border-t border-slate-900 pt-2">
          <span className="text-[10px] text-slate-500 uppercase">Comparison Reference</span>
          <span className="text-xs text-slate-300 font-sans italic mt-0.5">
            {scaleInfo.comparison}
          </span>
        </div>
      </div>

      {/* 3. Description Panel */}
      <div className="text-xs text-slate-400 leading-relaxed font-sans border-l-2 pl-3 py-1 my-3" style={{ borderLeftColor: activeTier.color }}>
        {activeTier.description}
      </div>

      {/* 4. Audio Engine Waveform */}
      <div className="mt-auto flex flex-col gap-2">
        <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono uppercase tracking-wider">
          <span>Acoustic Frequency Spectrum</span>
          <span style={{ color: activeTier.color }}>Web Audio LFO</span>
        </div>
        <div className="relative h-20 bg-slate-950/80 border border-slate-850 rounded overflow-hidden">
          <canvas
            ref={waveCanvasRef}
            width="250"
            height="80"
            className="w-full h-full opacity-80"
          />
          {/* Subtle grid lines over oscilloscope */}
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(transparent_50%,rgba(0,0,0,0.5))]"></div>
        </div>
      </div>
      
    </div>
  );
};
