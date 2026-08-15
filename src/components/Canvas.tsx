import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { useZoom } from '../hooks/useSharedState';
import { physicsTiers, customRenderData, resetCustomRenderData } from '../services/PhysicsTiers';
import { audioEngine } from '../services/AudioEngine';

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

export const Canvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const {
    zoom,
    activeTier,
    gravityEnabled,
    resetCounter,
    spawnRequest,
    isMuted
  } = useZoom();

  // Matter.js references
  const engineRef = useRef<Matter.Engine | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const mouseConstraintRef = useRef<Matter.MouseConstraint | null>(null);
  
  // Custom states
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const ripplesRef = useRef<Ripple[]>([]);
  const animationFrameIdRef = useRef<number | null>(null);
  const lastTierIdRef = useRef<number>(0);

  // 1. Handle resize
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight
        });
      }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize(); // Initial call
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 2. Initialize Matter.js Engine
  useEffect(() => {
    if (!canvasRef.current) return;

    // Create Matter Engine
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0 } // No global gravity initially (controlled per tier)
    });
    engineRef.current = engine;

    // Create Matter Runner
    const runner = Matter.Runner.create();
    Matter.Runner.run(runner, engine);
    runnerRef.current = runner;

    // Add boundaries (invisible barriers at the canvas edges)
    const { width, height } = dimensions;
    const thickness = 100;
    const offset = thickness / 2;

    const topWall = Matter.Bodies.rectangle(width / 2, -offset, width + thickness * 2, thickness, { isStatic: true, label: 'wall' });
    const bottomWall = Matter.Bodies.rectangle(width / 2, height + offset, width + thickness * 2, thickness, { isStatic: true, label: 'wall' });
    const leftWall = Matter.Bodies.rectangle(-offset, height / 2, thickness, height + thickness * 2, { isStatic: true, label: 'wall' });
    const rightWall = Matter.Bodies.rectangle(width + offset, height / 2, thickness, height + thickness * 2, { isStatic: true, label: 'wall' });

    Matter.Composite.add(engine.world, [topWall, bottomWall, leftWall, rightWall]);

    // Setup Mouse Interaction
    const mouse = Matter.Mouse.create(canvasRef.current);
    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: {
        stiffness: 0.1,
        render: { visible: false }
      }
    });
    Matter.Composite.add(engine.world, mouseConstraint);
    mouseConstraintRef.current = mouseConstraint;

    // Hook collision events for synthesizer sound triggers and visual ripples
    Matter.Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach((pair) => {
        const bodyA = pair.bodyA;
        const bodyB = pair.bodyB;

        // Skip wall collisions for SFX to prevent constant border banging
        if (bodyA.label === 'wall' || bodyB.label === 'wall') return;

        // Calculate relative speed of impact
        const velA = bodyA.velocity;
        const velB = bodyB.velocity;
        const relVel = {
          x: velA.x - velB.x,
          y: velA.y - velB.y
        };
        const speed = Matter.Vector.magnitude(relVel);

        // Play collision synth sound
        if (!isMuted) {
          audioEngine.playCollision(speed, zoom);
        }

        // Spawn visual collision ripple
        const contact = pair.activeContacts[0];
        if (contact) {
          ripplesRef.current.push({
            x: contact.vertex.x,
            y: contact.vertex.y,
            r: 0,
            maxR: 20 + Math.min(100, speed * 12),
            alpha: 1.0,
            color: activeTier.color
          });
        }
      });
    });

    return () => {
      Matter.Runner.stop(runner);
      Matter.Events.off(engine, 'collisionStart', () => {});
      Matter.Engine.clear(engine);
      resetCustomRenderData();
    };
  }, [dimensions]); // Rebuild bounds on window size change

  // 3. Populate physics tier on tier change or reset
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    // Clear existing bodies (except bounds and mouse constraint)
    const allBodies = Matter.Composite.allBodies(engine.world);
    const nonStatic = allBodies.filter(b => !b.isStatic);
    const allConstraints = Matter.Composite.allConstraints(engine.world);
    const nonMouseConstraints = allConstraints.filter(c => c.label !== 'MouseConstraint');

    nonStatic.forEach(b => Matter.Composite.remove(engine.world, b));
    nonMouseConstraints.forEach(c => Matter.Composite.remove(engine.world, c));
    resetCustomRenderData();

    // Call Setup for the specific physics environment
    const tierManager = physicsTiers[activeTier.id];
    if (tierManager) {
      tierManager.setup(engine.world, dimensions.width, dimensions.height);
    }

    lastTierIdRef.current = activeTier.id;
  }, [activeTier.id, resetCounter, dimensions]);

  // 4. Update gravity & custom forces per frame
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    // Tier 5 uses default downwards gravity. Others are zero or custom.
    if (activeTier.id === 5 && gravityEnabled) {
      engine.gravity.y = 1.0;
    } else {
      engine.gravity.y = 0.0;
    }
  }, [activeTier.id, gravityEnabled]);

  // 5. Handle particle spawning request
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !spawnRequest) return;

    // Spawn at random location near center
    const rx = dimensions.width / 2 + (Math.random() - 0.5) * 200;
    const ry = dimensions.height / 2 + (Math.random() - 0.5) * 200;

    const tierManager = physicsTiers[activeTier.id];
    if (tierManager) {
      tierManager.spawnElement(engine.world, spawnRequest.type, rx, ry);
    }
  }, [spawnRequest]);

  // 6. Custom Render Pipeline (WebGL/2D Hybrid Aesthetics)
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const engine = engineRef.current;

    if (!canvas || !ctx || !engine) return;

    const draw = () => {
      // Clear canvas
      ctx.clearRect(0, 0, dimensions.width, dimensions.height);

      // Run Tier custom update loops (gravitational attraction, swimming cells, etc.)
      const tierManager = physicsTiers[activeTier.id];
      if (tierManager) {
        tierManager.update(engine, dimensions.width, dimensions.height);
      }

      // Calculate Visual Zoom Scale Factor relative to current logarithmic range
      // Center of active scale tier
      const tierCenter = (activeTier.minZoom + activeTier.maxZoom) / 2;
      // Exponential zoom multiplier (gently scales up or down)
      const scaleFactor = Math.pow(1.5, zoom - tierCenter);

      const centerX = dimensions.width / 2;
      const centerY = dimensions.height / 2;

      // Update Mouse scale & offset in Matter.js to match the render zoom!
      const mouseConstraint = mouseConstraintRef.current;
      if (mouseConstraint) {
        const mouse = mouseConstraint.mouse;
        Matter.Mouse.setScale(mouse, { x: 1 / scaleFactor, y: 1 / scaleFactor });
        Matter.Mouse.setOffset(mouse, {
          x: centerX - (centerX / scaleFactor),
          y: centerY - (centerY / scaleFactor)
        });
      }

      // Apply zoom zoom transforms to the render context
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(scaleFactor, scaleFactor);
      ctx.translate(-centerX, -centerY);

      // --- Custom Draw: Ambient Background Grid/Stars ---
      // The draw helpers are hoisted function declarations grouped below this
      // RAF loop; calling them ahead of their textual position is safe.
      /* eslint-disable react-hooks/immutability */
      drawLocalAestheticExtras(ctx, activeTier.id, scaleFactor);

      // --- Custom Draw: Physics Bodies ---
      const bodies = Matter.Composite.allBodies(engine.world);

      bodies.forEach((body) => {
        if (body.label === 'wall') return; // skip border bounds
        ctx.save();
        ctx.translate(body.position.x, body.position.y);
        ctx.rotate(body.angle);

        // Call helper to draw custom aesthetic shapes per tier
        drawCustomBody(ctx, body, activeTier.id);

        ctx.restore();

        // Draw Trails (outside of body rotation matrix)
        drawBodyTrail(ctx, body, activeTier.id);
      });

      // --- Custom Draw: Physics Constraints ---
      drawConstraints(ctx, activeTier.id);

      ctx.restore(); // end of scaling matrix

      // --- Draw Ripples (Impact Effects - unscaled screen space for visual crispness) ---
      drawRipples(ctx);
      /* eslint-enable react-hooks/immutability */

      // Loop audio telemetry update
      audioEngine.updateAmbient(zoom, activeTier.id);

      animationFrameIdRef.current = requestAnimationFrame(draw);
    };

    animationFrameIdRef.current = requestAnimationFrame(draw);

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [zoom, activeTier, dimensions]);

  // Helper: Draw Ripples (Screen Space)
  function drawRipples(ctx: CanvasRenderingContext2D) {
    const ripples = ripplesRef.current;
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rip = ripples[i];
      rip.r += (rip.maxR - rip.r) * 0.1;
      rip.alpha -= 0.03;

      if (rip.alpha <= 0) {
        ripples.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
      ctx.strokeStyle = rip.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = rip.alpha;
      
      // Cyber radial glow
      ctx.shadowBlur = 10;
      ctx.shadowColor = rip.color;
      
      ctx.stroke();
      ctx.restore();
    }
  };

  // Helper: Draw Extra Aesthetic elements per scale (e.g. Orbit Guides, galaxy spirals)
  function drawLocalAestheticExtras(ctx: CanvasRenderingContext2D, tierId: number, _scale: number) {
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;

    if (tierId === 2 || tierId === 6) {
      // Draw atomic orbit ellipses & planet orbit circles
      customRenderData.orbitalPaths.forEach(orb => {
        ctx.beginPath();
        if (tierId === 2) {
          // Elliptical atomic orbits
          ctx.ellipse(orb.x, orb.y, orb.rx, orb.ry, orb.angle || 0, 0, Math.PI * 2);
        } else {
          // Circular orbits for planets
          ctx.arc(orb.x, orb.y, orb.rx, 0, Math.PI * 2);
        }
        ctx.strokeStyle = tierId === 2 ? 'rgba(0, 240, 255, 0.15)' : 'rgba(255, 0, 127, 0.1)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    if (tierId === 7) {
      // Swirling galactic center grid lines (Space-time warp mesh)
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.beginPath();
      for (let r = 80; r < 300; r += 50) {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
      }
      ctx.strokeStyle = 'rgba(0, 85, 255, 0.05)';
      ctx.stroke();

      // Curved spiral spokes
      ctx.strokeStyle = 'rgba(157, 0, 255, 0.03)';
      for (let d = 0; d < 8; d++) {
        const startAngle = (d / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let r = 10; r < 320; r += 10) {
          const theta = startAngle + r * 0.005;
          ctx.lineTo(Math.cos(theta) * r, Math.sin(theta) * r);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // Helper: Draw Custom body shapes
  function drawCustomBody(ctx: CanvasRenderingContext2D, body: Matter.Body, tierId: number) {
    const color = activeTier.color;

    // Retrieve circular bounds or use vertices
    const r = body.circleRadius || 15;

    ctx.shadowBlur = 0; // reset
    
    // TIER 1: SUBATOMIC (Glow Spheres)
    if (tierId === 1) {
      const charge = body.plugin.colorCharge || 'red';
      const cMap: { [key: string]: string } = {
        red: '#ff3366', green: '#33ff66', blue: '#3366ff',
        cyan: '#00ffff', magenta: '#ff00ff'
      };
      const bColor = cMap[charge] || color;

      // Glow effect
      ctx.shadowBlur = 15;
      ctx.shadowColor = bColor;

      // Draw quark sphere
      const grad = ctx.createRadialGradient(-r/3, -r/3, 1, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.3, bColor);
      grad.addColorStop(1, '#050515');

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Draw color letters (u, d) representing up/down quarks
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 12px Orbitron';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(body.plugin.charge === 'up' ? 'u' : 'd', 0, 0);
    }
    
    // TIER 2: ATOMIC NUCLEUS & ELECTRON
    else if (tierId === 2) {
      if (body.label === 'nucleus-particle') {
        const isProton = body.plugin.isProton;
        const bColor = isProton ? '#ff0055' : '#4b5563'; // Protons Red, Neutrons Grey
        
        const grad = ctx.createRadialGradient(-r/4, -r/4, 1, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, bColor);
        grad.addColorStop(1, '#111827');

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Label protons with +
        if (isProton) {
          ctx.fillStyle = '#ffffff';
          ctx.font = '14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', 0, -1);
        }
      } else {
        // Electron
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f0ff';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fill();
      }
    }
    
    // TIER 3: MOLECULAR
    else if (tierId === 3) {
      const atomSymbol = body.plugin.element || 'C';
      const cMap: { [key: string]: string } = { O: '#ef4444', H: '#e5e7eb', C: '#9b00ff' };
      const bColor = cMap[atomSymbol] || '#3b82f6';

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = bColor;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Symbol text
      ctx.fillStyle = atomSymbol === 'H' ? '#000' : '#fff';
      ctx.font = 'bold 12px Orbitron';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(atomSymbol, 0, 0);
    }
    
    // TIER 4: CELLULAR ORGANELLES & SWIMMERS
    else if (tierId === 4) {
      if (body.label === 'cell-membrane-node') {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(57, 255, 20, 0.4)';
        ctx.fill();
      } else if (body.label === 'organelle-nucleus') {
        // Large cell nucleus
        const grad = ctx.createRadialGradient(0, 0, 5, 0, 0, r);
        grad.addColorStop(0, '#a7f3d0');
        grad.addColorStop(0.6, '#047857');
        grad.addColorStop(1, '#064e3b');

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      } else if (body.label === 'organelle-free') {
        const type = body.plugin.organelleType;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = type === 'mitochondria' ? '#ffaa00' : '#34d399';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.stroke();
      } else if (body.label === 'microbe-swimmer') {
        // Swimmer capsule
        ctx.beginPath();
        // Drawing a rectangle with rounded corners inside transform matrix
        const w = 55;
        const h = 20;
        ctx.roundRect(-w/2, -h/2, w, h, 10);
        ctx.fillStyle = 'rgba(57, 255, 20, 0.2)';
        ctx.fill();
        ctx.strokeStyle = '#39ff14';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Eye spot
        ctx.beginPath();
        ctx.arc(w/2 - 10, 0, 3, 0, Math.PI*2);
        ctx.fillStyle = '#ff0055';
        ctx.fill();

        // Squiggly oscillating flagellum tail
        ctx.beginPath();
        ctx.moveTo(-w/2, 0);
        const timer = body.plugin.swimTimer;
        ctx.strokeStyle = '#39ff14';
        ctx.lineWidth = 1.5;
        for (let xOffset = 0; xOffset < 30; xOffset += 5) {
          const wave = Math.sin(timer * 2 - xOffset * 0.4) * 6;
          ctx.lineTo(-w/2 - xOffset, wave);
        }
        ctx.stroke();
      }
    }
    
    // TIER 5: MACRO (Newton's Cradle, wood boxes)
    else if (tierId === 5) {
      if (body.label === 'macro-cradle-ball' || body.label === 'macro-ball') {
        // Steel balls: nice radial metallic gradient
        const grad = ctx.createRadialGradient(-r/3, -r/3, 1, 0, 0, r);
        grad.addColorStop(0, '#f9fafb');
        grad.addColorStop(0.4, '#9ca3af');
        grad.addColorStop(1, '#374151');
        
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = '#d1d5db';
        ctx.stroke();
      } else {
        // Wooden Boxes: drawn using polygon vertices
        ctx.beginPath();
        ctx.moveTo(body.vertices[0].x - body.position.x, body.vertices[0].y - body.position.y);
        for (let i = 1; i < body.vertices.length; i++) {
          ctx.lineTo(body.vertices[i].x - body.position.x, body.vertices[i].y - body.position.y);
        }
        ctx.closePath();
        
        // Brown wood color
        ctx.fillStyle = '#b45309';
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw wood panel cross (X) inside box
        const sized = body as Matter.Body & { width?: number; height?: number };
        const w = sized.width || 35;
        const h = sized.height || 35;
        ctx.beginPath();
        ctx.moveTo(-w/2 + 2, -h/2 + 2);
        ctx.lineTo(w/2 - 2, h/2 - 2);
        ctx.moveTo(w/2 - 2, -h/2 + 2);
        ctx.lineTo(-w/2 + 2, h/2 - 2);
        ctx.strokeStyle = '#78350f';
        ctx.stroke();
      }
    }
    
    // TIER 6: COSMIC (Stars & Planets)
    else if (tierId === 6) {
      if (body.label === 'cosmic-star') {
        // Glowing Star
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.3, '#ffaa00');
        grad.addColorStop(0.7, '#ff3300');
        grad.addColorStop(1, 'transparent');

        ctx.shadowBlur = 30;
        ctx.shadowColor = '#ffaa00';

        ctx.beginPath();
        ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2); // Star flare is bigger than physical body
        ctx.fillStyle = grad;
        ctx.fill();
      } else if (body.label === 'cosmic-planet') {
        // Planet
        const pColor = body.plugin.color || '#3b82f6';
        const grad = ctx.createRadialGradient(-r/4, -r/4, 1, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, pColor);
        grad.addColorStop(1, '#0c1020');

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Planet atmospheric glow
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.stroke();
      } else if (body.label === 'cosmic-asteroid') {
        // Asteroids
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#4b5563';
        ctx.fill();
      } else if (body.label === 'cosmic-moon') {
        // Moon
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#9ca3af';
        ctx.fill();
      }
    }
    
    // TIER 7: GALACTIC (Stars & Black Hole accretion disk)
    else if (tierId === 7) {
      if (body.label === 'galactic-blackhole') {
        // Event horizon (Black center) with beautiful glowing accretion disc
        ctx.shadowBlur = 40;
        ctx.shadowColor = '#ff00aa';

        // Accretion disk glow
        const grad = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.8);
        grad.addColorStop(0, '#000000');
        grad.addColorStop(0.1, '#ff00aa');
        grad.addColorStop(0.5, '#7b00ff');
        grad.addColorStop(1, 'transparent');

        ctx.beginPath();
        ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Solid Event Horizon
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#000';
        ctx.fill();
      } else if (body.label === 'galactic-cluster') {
        // Galaxy Cluster Node
        const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, '#9d00ff');
        grad.addColorStop(1, 'transparent');

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      } else if (body.label === 'galactic-satellite') {
        // Satellite spiral galaxy
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.8)';
        ctx.fill();
      } else if (body.label === 'galactic-star') {
        // Dust stars
        const starType = body.plugin.starType;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = starType === 'spark' ? '#ffffff' : 'rgba(0, 240, 255, 0.6)';
        ctx.fill();
      }
    }
  };

  // Helper: Draw Fading Trails
  function drawBodyTrail(ctx: CanvasRenderingContext2D, body: Matter.Body, tierId: number) {
    const trail = customRenderData.trails[body.id];
    if (!trail || trail.length < 2) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i++) {
      ctx.lineTo(trail[i].x, trail[i].y);
    }

    let strokeColor = 'rgba(0, 240, 255, 0.15)';
    if (tierId === 1) {
      const charge = body.plugin.colorCharge;
      strokeColor = charge === 'red' ? 'rgba(255, 51, 102, 0.15)' : 
                    charge === 'green' ? 'rgba(51, 255, 102, 0.15)' : 'rgba(51, 102, 255, 0.15)';
    } else if (tierId === 6) {
      strokeColor = body.plugin.color ? `${body.plugin.color}1e` : 'rgba(255,255,255,0.06)';
    } else if (tierId === 7) {
      strokeColor = body.plugin.starType === 'spark' ? 'rgba(255,255,255,0.08)' : 'rgba(0, 240, 255, 0.08)';
    }

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = body.circleRadius ? body.circleRadius * 0.4 : 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  };

  // Helper: Draw Custom Connection constraints
  function drawConstraints(ctx: CanvasRenderingContext2D, tierId: number) {
    let bonds: Matter.Constraint[] = [];
    let style = 'rgba(0, 240, 255, 0.3)';
    let width = 2.0;
    let isSpring = false;

    if (tierId === 1) {
      bonds = customRenderData.gluonBonds;
      style = 'rgba(255, 0, 127, 0.6)';
      width = 3.0;
      isSpring = true; // Zig-zag gluon drawing
    } else if (tierId === 3) {
      bonds = customRenderData.molecularBonds;
      style = 'rgba(157, 0, 255, 0.4)';
      width = 2.5;
    } else if (tierId === 4) {
      bonds = customRenderData.cellularBonds;
      style = 'rgba(57, 255, 20, 0.2)';
      width = 1.5;
    } else if (tierId === 7) {
      bonds = customRenderData.cosmicWebBonds;
      style = 'rgba(0, 85, 255, 0.15)';
      width = 1.0;
    }

    ctx.save();
    bonds.forEach((bond) => {
      if (!bond.bodyA || !bond.bodyB) return;
      const start = bond.bodyA.position;
      const end = bond.bodyB.position;

      ctx.beginPath();
      if (isSpring) {
        // Gluon strong force Spring Representation (Sine-wave zig-zag)
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        const segments = 12;
        
        ctx.moveTo(start.x, start.y);
        
        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const currX = start.x + dx * t;
          const currY = start.y + dy * t;
          
          if (i > 0 && i < segments) {
            // Add perpendicular offset for wave ripple
            const perpX = -dy / len;
            const perpY = dx / len;
            const amp = 8 * Math.sin(t * Math.PI * 4); // 4 peaks/valleys
            ctx.lineTo(currX + perpX * amp, currY + perpY * amp);
          } else {
            ctx.lineTo(currX, currY);
          }
        }
      } else {
        // Standard straight chemical or cellular bonds
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
      }

      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.stroke();
    });
    ctx.restore();
  };

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-[#03030c]">
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="block w-full h-full cursor-grab active:cursor-grabbing"
      />
      <div className="scanner-line"></div>
    </div>
  );
};
