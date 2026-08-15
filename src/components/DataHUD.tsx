import React, { useEffect, useRef } from 'react';
import { useZoom } from '../hooks/useSharedState';
import { audioEngine } from '../services/AudioEngine';
import { getScaleDetails } from '../utils/scale';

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
