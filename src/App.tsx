import { useState } from 'react';
import { ZoomProvider } from './hooks/useSharedState';
import { Canvas } from './components/Canvas';
import { ScaleController } from './components/ScaleController';
import { DataHUD } from './components/DataHUD';
import { SettingsPanel } from './components/SettingsPanel';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './App.css';

function MainAppContent() {
  const [isHudCollapsed, setIsHudCollapsed] = useState(false);

  return (
    <div className="app-container">
      {/* 1. Collapsible Data HUD Sidebar */}
      <aside className={`hud-sidebar ${isHudCollapsed ? 'collapsed' : ''}`}>
        {!isHudCollapsed && <DataHUD />}
      </aside>

      {/* 2. HUD Sidebar Toggle Button */}
      <button
        onClick={() => setIsHudCollapsed(!isHudCollapsed)}
        className={`hud-toggle-btn ${isHudCollapsed ? 'collapsed' : ''}`}
        title={isHudCollapsed ? "Expand HUD Panel" : "Collapse HUD Panel"}
        id="hud-toggle"
      >
        {isHudCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      {/* 3. Physics Canvas Area */}
      <main className="canvas-container">
        <Canvas />
        
        {/* Floating Settings & Spawner Panel */}
        <SettingsPanel />

        {/* 4. Logarithmic Zoom Slider (Absolute overlay at bottom) */}
        <div className={`bottom-controls-container ${isHudCollapsed ? 'hud-collapsed' : ''}`}>
          <ScaleController />
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <ZoomProvider>
      <MainAppContent />
    </ZoomProvider>
  );
}

export default App;
