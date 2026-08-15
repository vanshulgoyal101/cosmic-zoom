import React, { useState } from 'react';
import { useZoom } from '../hooks/useSharedState';
import { Volume2, VolumeX, RotateCcw, Plus, Settings, HelpCircle } from 'lucide-react';
import { audioEngine } from '../services/AudioEngine';

export const SettingsPanel: React.FC = () => {
  const {
    activeTier,
    gravityEnabled,
    setGravityEnabled,
    volume,
    setVolume,
    isMuted,
    setIsMuted,
    triggerReset,
    requestSpawn
  } = useZoom();

  const [isOpen, setIsOpen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const handleMuteToggle = () => {
    // Lazy initialize audio engine on first click
    audioEngine.init();
    audioEngine.setMute(!isMuted, volume);
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    if (!isMuted) {
      audioEngine.setVolume(vol);
    }
  };

  const handleSpawn = () => {
    // Choose spawn entity based on tier
    let entityType = "ball";
    if (activeTier.id === 1) entityType = "quark";
    else if (activeTier.id === 2) entityType = Math.random() > 0.5 ? "electron" : "proton";
    else if (activeTier.id === 3) entityType = "carbon";
    else if (activeTier.id === 4) entityType = "organelle";
    else if (activeTier.id === 5) entityType = Math.random() > 0.5 ? "ball" : "crate";
    else if (activeTier.id === 6) entityType = "comet";
    else if (activeTier.id === 7) entityType = "satellite";

    requestSpawn(entityType);
  };

  return (
    <div className="absolute top-4 right-4 flex flex-col items-end gap-3 z-30 pointer-events-auto">
      {/* Circle controls button row */}
      <div className="flex gap-2">
        {/* Help Info Button */}
        <button
          onClick={() => setShowHelp(!showHelp)}
          className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
            showHelp 
              ? 'bg-amber-500/20 border-amber-400 text-amber-200' 
              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
          title="Show Guide"
          id="help-toggle"
        >
          <HelpCircle size={18} />
        </button>

        {/* Settings Toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
            isOpen 
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(0,240,255,0.2)]' 
              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
          title="Toggle Controls Panel"
          id="settings-toggle"
        >
          <Settings size={18} className={isOpen ? 'rotate-45 transition-transform' : ''} />
        </button>
      </div>

      {/* Guide Popup */}
      {showHelp && (
        <div className="hud-panel p-5 max-w-sm flex flex-col gap-3 text-xs leading-relaxed text-slate-300">
          <div className="text-sm font-bold font-hud tracking-wide" style={{ color: activeTier.color }}>
            User Interface Guide
          </div>
          <p>
            Welcome to <strong>The Cosmic Zoom</strong>. Dive from subatomic strings to the edge of the observable universe.
          </p>
          <ul className="list-disc pl-4 flex flex-col gap-1.5 font-sans">
            <li><strong>Zooming:</strong> Use the horizontal slider at the bottom or hit <em>Auto Zoom</em> to animate continuously.</li>
            <li><strong>Interaction:</strong> Click, drag, and toss particles inside the canvas to collide them.</li>
            <li><strong>Sound Engine:</strong> Unmute the panel. The synthesis pitch rises as you zoom down to quarks and drops to a low sub-bass drone in outer space.</li>
            <li><strong>Impacts:</strong> Particle collisions synthesize dynamic drum or metal impact effects depending on the scale and speed.</li>
          </ul>
        </div>
      )}

      {/* Settings Panel */}
      {isOpen && (
        <div className="hud-panel p-5 w-72 flex flex-col gap-4">
          <div className="text-xs font-mono text-slate-400 hud-text tracking-widest border-b border-slate-800 pb-2">
            Environment Controls
          </div>

          {/* 1. Audio controls */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center text-xs font-mono text-slate-300">
              <span>AUDIO OSCILLATOR</span>
              <span className="text-[10px] text-cyan-400 font-bold">{isMuted ? "MUTED" : "ACTIVE"}</span>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleMuteToggle}
                className={`w-9 h-9 rounded flex items-center justify-center transition-all ${
                  isMuted 
                    ? 'bg-red-500/10 border border-red-500/40 text-red-400 hover:bg-red-500/25' 
                    : 'bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25'
                }`}
                id="mute-button"
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>

              <input
                id="volume-slider"
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={volume}
                onChange={handleVolumeChange}
                disabled={isMuted}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer disabled:opacity-30"
              />
            </div>
          </div>

          {/* 2. Physics controls */}
          <div className="flex flex-col gap-2 border-t border-slate-800/80 pt-3">
            <span className="text-xs font-mono text-slate-300">PHYSICS ENVIRONMENT</span>
            
            <div className="flex flex-col gap-2.5 mt-1">
              {/* Gravity control (Only relevant for macro scale) */}
              {activeTier.id === 5 && (
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 text-xs font-mono select-none">
                  <input
                    id="gravity-checkbox"
                    type="checkbox"
                    checked={gravityEnabled}
                    onChange={(e) => setGravityEnabled(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-800 text-cyan-500 focus:ring-0"
                  />
                  <span>EARTH GRAVITY (9.8 m/s²)</span>
                </label>
              )}

              {/* Action buttons */}
              <div className="flex gap-2">
                <button
                  onClick={handleSpawn}
                  className="cyber-button flex-1"
                  id="spawn-element"
                >
                  <Plus size={14} />
                  <span>Spawn</span>
                </button>

                <button
                  onClick={triggerReset}
                  className="cyber-button secondary"
                  title="Reinitialize active tier physics"
                  id="reset-simulation"
                >
                  <RotateCcw size={14} />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
