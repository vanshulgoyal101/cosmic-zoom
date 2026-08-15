import Matter from 'matter-js';

// Setup Matter modules
const { Bodies, Body, Constraint, Composite, Vector } = Matter;

export interface PhysicsTierManager {
  setup: (world: Matter.World, width: number, height: number) => void;
  update: (engine: Matter.Engine, width: number, height: number) => void;
  spawnElement: (world: Matter.World, type: string, x: number, y: number) => void;
}

// Global reference array to customize rendering logic
export const customRenderData: {
  orbitalPaths: { x: number; y: number; rx: number; ry: number; angle?: number }[];
  trails: { [key: number]: { x: number; y: number }[] };
  gluonBonds: Matter.Constraint[];
  molecularBonds: Matter.Constraint[];
  cellularBonds: Matter.Constraint[];
  cosmicWebBonds: Matter.Constraint[];
} = {
  orbitalPaths: [],
  trails: {},
  gluonBonds: [],
  molecularBonds: [],
  cellularBonds: [],
  cosmicWebBonds: []
};

// Helper to keep track of body trails
function updateTrails(bodies: Matter.Body[], maxLen = 30) {
  bodies.forEach(body => {
    if (body.isStatic) return;
    if (!customRenderData.trails[body.id]) {
      customRenderData.trails[body.id] = [];
    }
    const trail = customRenderData.trails[body.id];
    trail.push({ x: body.position.x, y: body.position.y });
    if (trail.length > maxLen) {
      trail.shift();
    }
  });
}

// Clean up references
export function resetCustomRenderData() {
  customRenderData.orbitalPaths = [];
  customRenderData.trails = {};
  customRenderData.gluonBonds = [];
  customRenderData.molecularBonds = [];
  customRenderData.cellularBonds = [];
  customRenderData.cosmicWebBonds = [];
}

// ----------------------------------------------------
// TIER 1: SUBATOMIC (Quarks & Gluons)
// ----------------------------------------------------
const SubatomicTier: PhysicsTierManager = {
  setup: (world, width, height) => {
    resetCustomRenderData();
    
    // Spawns 2 proton/neutron groups of quarks (3 quarks each)
    const centers = [
      { x: width * 0.35, y: height * 0.5 },
      { x: width * 0.65, y: height * 0.5 }
    ];

    centers.forEach((center, gIdx) => {
      const q1 = Bodies.circle(center.x - 30, center.y + 20, 22, {
        restitution: 0.9,
        frictionAir: 0.01,
        density: 0.002,
        label: 'quark',
        plugin: { colorCharge: 'red', charge: gIdx === 0 ? 'up' : 'down' }
      });
      const q2 = Bodies.circle(center.x + 30, center.y + 20, 22, {
        restitution: 0.9,
        frictionAir: 0.01,
        density: 0.002,
        label: 'quark',
        plugin: { colorCharge: 'green', charge: gIdx === 0 ? 'up' : 'down' }
      });
      const q3 = Bodies.circle(center.x, center.y - 30, 22, {
        restitution: 0.9,
        frictionAir: 0.01,
        density: 0.002,
        label: 'quark',
        plugin: { colorCharge: 'blue', charge: 'up' }
      });

      // Constraints: Strong force confinement (stiff, elastic springs)
      const stiffness = 0.06;
      const damping = 0.05;
      const length = 75;

      const c1 = Constraint.create({ bodyA: q1, bodyB: q2, stiffness, damping, length, render: { visible: false } });
      const c2 = Constraint.create({ bodyA: q2, bodyB: q3, stiffness, damping, length, render: { visible: false } });
      const c3 = Constraint.create({ bodyA: q3, bodyB: q1, stiffness, damping, length, render: { visible: false } });

      Composite.add(world, [q1, q2, q3, c1, c2, c3]);
      customRenderData.gluonBonds.push(c1, c2, c3);
    });

    // Spawn free floating gluons/mesons
    for (let i = 0; i < 4; i++) {
      const x = width * 0.2 + Math.random() * width * 0.6;
      const y = height * 0.2 + Math.random() * height * 0.6;
      const meson = Bodies.circle(x, y, 12, {
        restitution: 1.0,
        frictionAir: 0,
        density: 0.001,
        label: 'meson',
        plugin: { colorCharge: Math.random() > 0.5 ? 'cyan' : 'magenta' }
      });
      Body.setVelocity(meson, { x: (Math.random() - 0.5) * 8, y: (Math.random() - 0.5) * 8 });
      Composite.add(world, meson);
    }
  },

  update: (engine) => {
    const world = engine.world;
    const quarks = world.bodies.filter(b => b.label === 'quark' || b.label === 'meson');
    updateTrails(quarks, 15);

    // Apply tiny random kinetic jitter (quantum fluctuations)
    quarks.forEach(q => {
      const jitter = 0.0001;
      Body.applyForce(q, q.position, {
        x: (Math.random() - 0.5) * jitter,
        y: (Math.random() - 0.5) * jitter
      });
    });
  },

  spawnElement: (world, _type, x, y) => {
    const quark = Bodies.circle(x, y, 22, {
      restitution: 0.9,
      frictionAir: 0.01,
      density: 0.002,
      label: 'quark',
      plugin: { 
        colorCharge: ['red', 'green', 'blue'][Math.floor(Math.random() * 3)],
        charge: Math.random() > 0.5 ? 'up' : 'down'
      }
    });
    Body.setVelocity(quark, { x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 5 });
    
    // Connect new quark to closest quark in world
    const quarks = world.bodies.filter(b => b.label === 'quark');
    if (quarks.length > 0) {
      let closest = quarks[0];
      let minDist = Infinity;
      quarks.forEach(q => {
        const dist = Vector.magnitude(Vector.sub(q.position, quark.position));
        if (dist < minDist) {
          minDist = dist;
          closest = q;
        }
      });
      
      const bond = Constraint.create({
        bodyA: quark,
        bodyB: closest,
        stiffness: 0.03,
        damping: 0.05,
        length: 80,
        render: { visible: false }
      });
      Composite.add(world, [quark, bond]);
      customRenderData.gluonBonds.push(bond);
    } else {
      Composite.add(world, quark);
    }
  }
};

// ----------------------------------------------------
// TIER 2: ATOMIC SHELL (Nucleus & Orbiting Electrons)
// ----------------------------------------------------
const AtomicTier: PhysicsTierManager = {
  setup: (world, width, height) => {
    resetCustomRenderData();

    const center = { x: width / 2, y: height / 2 };

    // Create a compact nucleus at the center
    const nucleusParticles: Matter.Body[] = [];
    const particleCount = 14; // Protons and Neutrons
    const radius = 18;

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const offsetRadius = Math.random() * 20;
      const px = center.x + Math.cos(angle) * offsetRadius;
      const py = center.y + Math.sin(angle) * offsetRadius;
      
      const isProton = i % 2 === 0;
      const particle = Bodies.circle(px, py, radius, {
        restitution: 0.1,
        frictionAir: 0.08,
        density: 0.01,
        label: 'nucleus-particle',
        plugin: { isProton }
      });
      nucleusParticles.push(particle);
      Composite.add(world, particle);
    }

    // Connect nucleus particles tightly with constraints
    for (let i = 0; i < nucleusParticles.length; i++) {
      for (let j = i + 1; j < nucleusParticles.length; j++) {
        const dist = Vector.magnitude(Vector.sub(nucleusParticles[i].position, nucleusParticles[j].position));
        if (dist < 55) {
          const c = Constraint.create({
            bodyA: nucleusParticles[i],
            bodyB: nucleusParticles[j],
            stiffness: 0.7,
            length: dist,
            render: { visible: false }
          });
          Composite.add(world, c);
        }
      }
    }

    // Spawn 3 Electrons in defined orbital bands
    const orbits = [
      { radiusX: 120, radiusY: 100, speed: 0.05, angleOffset: 0 },
      { radiusX: 200, radiusY: 140, speed: 0.03, angleOffset: Math.PI / 3 },
      { radiusX: 280, radiusY: 180, speed: 0.02, angleOffset: -Math.PI / 4 }
    ];

    orbits.forEach((orbit, idx) => {
      // Custom orbits are elliptical
      customRenderData.orbitalPaths.push({
        x: center.x,
        y: center.y,
        rx: orbit.radiusX,
        ry: orbit.radiusY,
        angle: orbit.angleOffset
      });

      // Spawn electron
      const ex = center.x + Math.cos(orbit.angleOffset) * orbit.radiusX;
      const ey = center.y + Math.sin(orbit.angleOffset) * orbit.radiusY;
      
      const electron = Bodies.circle(ex, ey, 8, {
        frictionAir: 0,
        density: 0.0001,
        label: 'electron',
        plugin: { orbitIndex: idx, orbitAngle: 0, orbitSpeed: orbit.speed }
      });
      Composite.add(world, electron);
    });
  },

  update: (engine, width, height) => {
    const center = { x: width / 2, y: height / 2 };
    const electrons = engine.world.bodies.filter(b => b.label === 'electron');
    updateTrails(electrons, 25);

    // Drive electrons along orbital paths using custom physics forces
    electrons.forEach(el => {
      const idx = el.plugin.orbitIndex;
      const orbit = customRenderData.orbitalPaths[idx];
      if (!orbit) return;

      el.plugin.orbitAngle += el.plugin.orbitSpeed;
      const a = el.plugin.orbitAngle;

      // Compute ideal position on rotated ellipse
      const rx = orbit.rx;
      const ry = orbit.ry;
      const rot = orbit.angle || 0;

      // Ellipse formula
      const localX = Math.cos(a) * rx;
      const localY = Math.sin(a) * ry;

      // Rotate ellipse
      const targetX = center.x + (localX * Math.cos(rot) - localY * Math.sin(rot));
      const targetY = center.y + (localX * Math.sin(rot) + localY * Math.cos(rot));

      // Calculate vector towards target position
      const forceVec = Vector.sub({ x: targetX, y: targetY }, el.position);
      const dist = Vector.magnitude(forceVec);
      
      // Apply spring force to lock electron to its orbit path
      const forceMag = dist * 0.0001; 
      Body.applyForce(el, el.position, Vector.mult(Vector.normalise(forceVec), forceMag));
    });

    // Keep nucleus anchored at center using a weak constraint or central force
    const nucleus = engine.world.bodies.filter(b => b.label === 'nucleus-particle');
    nucleus.forEach(p => {
      const toCenter = Vector.sub(center, p.position);
      const dist = Vector.magnitude(toCenter);
      if (dist > 10) {
        Body.applyForce(p, p.position, Vector.mult(Vector.normalise(toCenter), dist * 0.0002));
      }
    });
  },

  spawnElement: (world, type, x, y) => {
    if (type === 'electron') {
      const idx = customRenderData.orbitalPaths.length;
      const rx = 100 + idx * 50;
      const ry = 80 + idx * 40;
      const rot = Math.random() * Math.PI;

      customRenderData.orbitalPaths.push({ x: x, y: y, rx, ry, angle: rot });

      const electron = Bodies.circle(x, y, 8, {
        frictionAir: 0,
        density: 0.0001,
        label: 'electron',
        plugin: { orbitIndex: idx, orbitAngle: 0, orbitSpeed: 0.04 }
      });
      Composite.add(world, electron);
    } else {
      // Spawn extra neutron/proton in nucleus
      const proton = Bodies.circle(x, y, 18, {
        restitution: 0.1,
        frictionAir: 0.08,
        density: 0.01,
        label: 'nucleus-particle',
        plugin: { isProton: Math.random() > 0.5 }
      });
      Composite.add(world, proton);

      // Connect to nucleus center
      const nucleus = world.bodies.filter(b => b.label === 'nucleus-particle');
      if (nucleus.length > 0) {
        const c = Constraint.create({
          bodyA: proton,
          bodyB: nucleus[Math.floor(Math.random() * nucleus.length)],
          stiffness: 0.5,
          length: 30,
          render: { visible: false }
        });
        Composite.add(world, c);
      }
    }
  }
};

// ----------------------------------------------------
// TIER 3: MOLECULAR MESH (Chemical Bonds & Grids)
// ----------------------------------------------------
const MolecularTier: PhysicsTierManager = {
  setup: (world, width, height) => {
    resetCustomRenderData();

    // Create 3 Water Molecules (H2O)
    for (let i = 0; i < 3; i++) {
      const cx = width * (0.2 + i * 0.3);
      const cy = height * 0.3;

      // Oxygen
      const oxy = Bodies.circle(cx, cy, 25, {
        density: 0.002,
        label: 'atom-oxygen',
        plugin: { element: 'O' }
      });
      // Hydrogen 1 & 2
      const angle1 = (104.5 / 2) * (Math.PI / 180);
      const h1x = cx + Math.cos(Math.PI/2 - angle1) * 60;
      const h1y = cy + Math.sin(Math.PI/2 - angle1) * 60;
      const h2x = cx - Math.cos(Math.PI/2 - angle1) * 60;
      const h2y = cy + Math.sin(Math.PI/2 - angle1) * 60;

      const hyd1 = Bodies.circle(h1x, h1y, 14, {
        density: 0.0005,
        label: 'atom-hydrogen',
        plugin: { element: 'H' }
      });
      const hyd2 = Bodies.circle(h2x, h2y, 14, {
        density: 0.0005,
        label: 'atom-hydrogen',
        plugin: { element: 'H' }
      });

      const bond1 = Constraint.create({ bodyA: oxy, bodyB: hyd1, stiffness: 0.3, length: 55, render: { visible: false } });
      const bond2 = Constraint.create({ bodyA: oxy, bodyB: hyd2, stiffness: 0.3, length: 55, render: { visible: false } });
      const angleBond = Constraint.create({ bodyA: hyd1, bodyB: hyd2, stiffness: 0.1, length: 85, render: { visible: false } });

      Composite.add(world, [oxy, hyd1, hyd2, bond1, bond2, angleBond]);
      customRenderData.molecularBonds.push(bond1, bond2, angleBond);
    }

    // Create a Hexagonal Carbon grid (Benzene-like rings or mesh)
    const meshX = width * 0.5;
    const meshY = height * 0.65;
    const cRadius = 18;
    const bondLength = 50;
    const carbons: Matter.Body[] = [];

    // Hexagonal ring coordinates
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const cx = meshX + Math.cos(angle) * bondLength;
      const cy = meshY + Math.sin(angle) * bondLength;

      const carbon = Bodies.circle(cx, cy, cRadius, {
        density: 0.0015,
        label: 'atom-carbon',
        plugin: { element: 'C' }
      });
      carbons.push(carbon);
      Composite.add(world, carbon);
    }

    // Connect hexagons
    for (let i = 0; i < 6; i++) {
      const nextIdx = (i + 1) % 6;
      const bond = Constraint.create({
        bodyA: carbons[i],
        bodyB: carbons[nextIdx],
        stiffness: 0.6,
        length: bondLength,
        render: { visible: false }
      });
      Composite.add(world, bond);
      customRenderData.molecularBonds.push(bond);
    }
  },

  update: (engine) => {
    const atoms = engine.world.bodies.filter(b => b.label?.startsWith('atom-'));
    updateTrails(atoms, 10);
  },

  spawnElement: (world, _type, x, y) => {
    // Spawns Carbon Carbon diatomic molecule
    const c1 = Bodies.circle(x - 25, y, 18, {
      density: 0.0015,
      label: 'atom-carbon',
      plugin: { element: 'C' }
    });
    const c2 = Bodies.circle(x + 25, y, 18, {
      density: 0.0015,
      label: 'atom-carbon',
      plugin: { element: 'C' }
    });
    const bond = Constraint.create({
      bodyA: c1,
      bodyB: c2,
      stiffness: 0.5,
      length: 50,
      render: { visible: false }
    });
    
    Composite.add(world, [c1, c2, bond]);
    customRenderData.molecularBonds.push(bond);
  }
};

// ----------------------------------------------------
// TIER 4: MICRO & CELLULAR (Soft Body Cells)
// ----------------------------------------------------
const CellularTier: PhysicsTierManager = {
  setup: (world, width, height) => {
    resetCustomRenderData();

    // Create a squishy biological cell (soft-body)
    const centerX = width * 0.45;
    const centerY = height * 0.5;
    const membraneParticles = 16;
    const membraneRadius = 120;
    const particleRadius = 14;
    const cellBodies: Matter.Body[] = [];

    // Central core (Nucleus)
    const nucleus = Bodies.circle(centerX, centerY, 35, {
      density: 0.003,
      label: 'organelle-nucleus',
      plugin: { organelleType: 'nucleus' }
    });
    cellBodies.push(nucleus);
    Composite.add(world, nucleus);

    // Circular ring of membrane particles
    for (let i = 0; i < membraneParticles; i++) {
      const angle = (i / membraneParticles) * Math.PI * 2;
      const px = centerX + Math.cos(angle) * membraneRadius;
      const py = centerY + Math.sin(angle) * membraneRadius;

      const membraneNode = Bodies.circle(px, py, particleRadius, {
        density: 0.001,
        frictionAir: 0.05,
        label: 'cell-membrane-node'
      });
      cellBodies.push(membraneNode);
      Composite.add(world, membraneNode);
    }

    // Connect membrane particles in a ring, and to nucleus
    for (let i = 1; i <= membraneParticles; i++) {
      const currNode = cellBodies[i];
      const nextNode = cellBodies[i === membraneParticles ? 1 : i + 1];

      // Ring bond
      const ringBond = Constraint.create({
        bodyA: currNode,
        bodyB: nextNode,
        stiffness: 0.35,
        length: Vector.magnitude(Vector.sub(currNode.position, nextNode.position)),
        render: { visible: false }
      });
      Composite.add(world, ringBond);
      customRenderData.cellularBonds.push(ringBond);

      // Radial elastic constraint to nucleus
      const radialBond = Constraint.create({
        bodyA: currNode,
        bodyB: nucleus,
        stiffness: 0.06,
        length: membraneRadius,
        render: { visible: false }
      });
      Composite.add(world, radialBond);
      customRenderData.cellularBonds.push(radialBond);
    }

    // Spawns swimming microbes (Flagellates)
    for (let i = 0; i < 2; i++) {
      const sx = width * (0.2 + i * 0.6);
      const sy = height * 0.25;
      
      const microbe = Bodies.rectangle(sx, sy, 55, 20, {
        chamfer: { radius: 10 },
        density: 0.001,
        frictionAir: 0.03,
        label: 'microbe-swimmer',
        plugin: { swimTimer: Math.random() * 100 }
      });
      Composite.add(world, microbe);
    }

    // Spawn chloroplasts/mitochondria
    for (let i = 0; i < 4; i++) {
      const ox = width * 0.2 + Math.random() * width * 0.6;
      const oy = height * 0.2 + Math.random() * height * 0.6;
      const organelle = Bodies.circle(ox, oy, 15, {
        density: 0.001,
        frictionAir: 0.04,
        label: 'organelle-free',
        plugin: { organelleType: Math.random() > 0.5 ? 'mitochondria' : 'chloroplast' }
      });
      Composite.add(world, organelle);
    }
  },

  update: (engine) => {
    const swimmers = engine.world.bodies.filter(b => b.label === 'microbe-swimmer');
    updateTrails(swimmers, 12);
    
    // Simulate swimming propulsion
    swimmers.forEach(sw => {
      sw.plugin.swimTimer += 0.08;
      const thrust = 0.00015;
      
      // Thrust oscillates back and forth
      const propAngle = sw.angle;
      const speedCoeff = Math.sin(sw.plugin.swimTimer) + 1; // 0 to 2
      
      const fx = Math.cos(propAngle) * thrust * speedCoeff;
      const fy = Math.sin(propAngle) * thrust * speedCoeff;
      
      // Swimming wiggle force
      const torque = Math.cos(sw.plugin.swimTimer * 1.5) * 0.00008;

      Body.applyForce(sw, sw.position, { x: fx, y: fy });
      sw.torque = torque;
    });

    // Make organelles drift organically in cellular fluid
    const drift = engine.world.bodies.filter(b => b.label === 'organelle-free');
    drift.forEach(dr => {
      const angle = Math.random() * Math.PI * 2;
      Body.applyForce(dr, dr.position, {
        x: Math.cos(angle) * 0.00005,
        y: Math.sin(angle) * 0.00005
      });
    });
  },

  spawnElement: (world, _type, x, y) => {
    const organelle = Bodies.circle(x, y, 16, {
      density: 0.001,
      frictionAir: 0.04,
      label: 'organelle-free',
      plugin: { organelleType: Math.random() > 0.5 ? 'mitochondria' : 'lysosome' }
    });
    Body.setVelocity(organelle, { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2 });
    Composite.add(world, organelle);
  }
};

// ----------------------------------------------------
// TIER 5: MACRO WORLD (Gravity, Newton's Cradle, Boxes)
// ----------------------------------------------------
const MacroTier: PhysicsTierManager = {
  setup: (world, width, height) => {
    resetCustomRenderData();

    // 1. Newton's Cradle (cradle of 5 steel balls hanging from ropes)
    const cradleSize = 5;
    const bRadius = 18;
    const ropeLength = 150;
    const startX = width * 0.5 - (cradleSize - 1) * bRadius;
    const startY = height * 0.15;

    for (let i = 0; i < cradleSize; i++) {
      const bx = startX + i * bRadius * 2;
      const ball = Bodies.circle(bx, startY + ropeLength, bRadius, {
        restitution: 1.0,
        friction: 0.0,
        frictionAir: 0.0,
        slop: 0.0,
        density: 0.005,
        label: 'macro-cradle-ball'
      });
      
      const constraint = Constraint.create({
        pointA: { x: bx, y: startY },
        bodyB: ball,
        stiffness: 0.9,
        length: ropeLength,
        render: { visible: true, strokeStyle: 'rgba(0, 240, 255, 0.4)', lineWidth: 2 }
      });

      // Swing the first ball of the cradle
      if (i === 0) {
        Body.setPosition(ball, { x: bx - ropeLength * 0.6, y: startY + ropeLength * 0.8 });
      }

      Composite.add(world, [ball, constraint]);
    }

    // 2. Stack of wooden crates/boxes (pyramid layout)
    const boxSize = 35;
    const cols = 5;
    const pyX = width * 0.75;
    const pyY = height * 0.85;

    for (let row = 0; row < cols; row++) {
      const itemsInRow = cols - row;
      for (let col = 0; col < itemsInRow; col++) {
        const bx = pyX - (itemsInRow - 1) * (boxSize + 2) * 0.5 + col * (boxSize + 2);
        const by = pyY - row * (boxSize + 2);
        
        const box = Bodies.rectangle(bx, by, boxSize, boxSize, {
          restitution: 0.15,
          friction: 0.5,
          label: 'macro-crate'
        });
        Composite.add(world, box);
      }
    }

    // 3. A double pendulum swing in the left quadrant
    const penX = width * 0.22;
    const penY = height * 0.25;

    const arm1 = Bodies.rectangle(penX, penY + 50, 12, 100, {
      collisionFilter: { group: -1 },
      density: 0.002,
      label: 'macro-pendulum'
    });
    const arm2 = Bodies.rectangle(penX, penY + 140, 10, 80, {
      collisionFilter: { group: -1 },
      density: 0.002,
      label: 'macro-pendulum'
    });

    const cJoint1 = Constraint.create({
      pointA: { x: penX, y: penY },
      bodyB: arm1,
      pointB: { x: 0, y: -45 },
      stiffness: 0.9,
      render: { strokeStyle: 'rgba(255, 0, 127, 0.4)' }
    });

    const cJoint2 = Constraint.create({
      bodyA: arm1,
      bodyB: arm2,
      pointA: { x: 0, y: 45 },
      pointB: { x: 0, y: -35 },
      stiffness: 0.9,
      render: { strokeStyle: 'rgba(0, 240, 255, 0.4)' }
    });

    // Give it initial push
    Body.setAngle(arm1, Math.PI / 3);
    Body.setAngle(arm2, Math.PI / 2);

    Composite.add(world, [arm1, arm2, cJoint1, cJoint2]);
  },

  update: (_engine) => {
    // Standard Matter.js engine handles macro gravity automatically
  },

  spawnElement: (world, type, x, y) => {
    if (type === 'ball') {
      const ball = Bodies.circle(x, y, 16 + Math.random() * 16, {
        restitution: 0.75,
        friction: 0.2,
        label: 'macro-ball'
      });
      Body.setVelocity(ball, { x: (Math.random() - 0.5) * 4, y: 0 });
      Composite.add(world, ball);
    } else {
      const block = Bodies.rectangle(x, y, 32 + Math.random() * 32, 24 + Math.random() * 24, {
        restitution: 0.1,
        friction: 0.6,
        label: 'macro-crate'
      });
      Composite.add(world, block);
    }
  }
};

// ----------------------------------------------------
// TIER 6: COSMIC & PLANETARY (Orbital Gravity Field)
// ----------------------------------------------------
const CosmicTier: PhysicsTierManager = {
  setup: (world, width, height) => {
    resetCustomRenderData();

    const center = { x: width / 2, y: height / 2 };

    // Massive Sun (Static, heavy, central attractor)
    const sun = Bodies.circle(center.x, center.y, 45, {
      isStatic: true,
      label: 'cosmic-star',
      plugin: { mass: 2500 } // custom mass for gravitational equation
    });
    Composite.add(world, sun);

    // Orbit configurations for 3 planets
    // radius, planetMass, planetRadius, color, orbitalVelocity
    const orbits = [
      { r: 110, mass: 2, radius: 10, name: "Mercurius", color: "#8b949e", speed: 4.8 },
      { r: 180, mass: 6, radius: 16, name: "Vesper", color: "#e5a93b", speed: 3.7 },
      { r: 260, mass: 8, radius: 20, name: "Tellus", color: "#00f0ff", speed: 3.1, moons: 1 }
    ];

    orbits.forEach(orb => {
      // Ideal circular orbital velocity: v = sqrt(G * M / r)
      // We will place them along the X-axis and launch them with perpendicular Y-velocity
      const px = center.x + orb.r;
      const py = center.y;

      const planet = Bodies.circle(px, py, orb.radius, {
        frictionAir: 0,
        density: 0.001,
        label: 'cosmic-planet',
        plugin: { 
          mass: orb.mass,
          name: orb.name,
          color: orb.color
        }
      });
      
      // Perpendicular orbital velocity (moving upwards)
      Body.setVelocity(planet, { x: 0, y: -orb.speed });
      Composite.add(world, planet);

      // Save orbit circle visual
      customRenderData.orbitalPaths.push({
        x: center.x,
        y: center.y,
        rx: orb.r,
        ry: orb.r
      });

      // Spawn Moon for Tellus
      if (orb.moons) {
        const mx = px + 35;
        const my = py;
        const moon = Bodies.circle(mx, my, 5, {
          frictionAir: 0,
          density: 0.0005,
          label: 'cosmic-moon',
          plugin: {
            parentPlanetId: planet.id,
            orbitRadius: 35,
            orbitAngle: 0,
            orbitSpeed: 0.08
          }
        });
        // Initial moon orbital velocity relative to planet
        Body.setVelocity(moon, { x: 0, y: -orb.speed - 1.2 });
        Composite.add(world, moon);
      }
    });

    // Add Asteroid Belt (25 tiny particles)
    for (let i = 0; i < 25; i++) {
      const angle = Math.random() * Math.PI * 2;
      // Orbiting between planet 2 and 3
      const r = 210 + Math.random() * 25; 
      const ax = center.x + Math.cos(angle) * r;
      const ay = center.y + Math.sin(angle) * r;

      const asteroid = Bodies.circle(ax, ay, 3 + Math.random() * 3, {
        frictionAir: 0,
        density: 0.0002,
        label: 'cosmic-asteroid'
      });

      // Circular orbital velocity direction vector
      const orbSpeed = 3.4;
      const vx = -Math.sin(angle) * orbSpeed;
      const vy = Math.cos(angle) * orbSpeed;

      Body.setVelocity(asteroid, { x: vx, y: vy });
      Composite.add(world, asteroid);
    }
  },

  update: (engine, width, height) => {
    const center = { x: width / 2, y: height / 2 };
    const world = engine.world;

    const planets = world.bodies.filter(b => b.label === 'cosmic-planet' || b.label === 'cosmic-asteroid');
    updateTrails(planets, 30);

    // Apply Newtonian Gravity pull towards the central static Sun
    const sunMass = 2500;
    const G = 0.2; // Gravity Constant for scaled system

    planets.forEach(pl => {
      const toSun = Vector.sub(center, pl.position);
      const distSq = Vector.magnitudeSquared(toSun);
      const dist = Math.sqrt(distSq);

      if (dist > 15) {
        // F = G * M1 * M2 / r^2
        const forceMag = (G * sunMass * (pl.plugin.mass || 1)) / distSq;
        // Apply force vector
        const force = Vector.mult(Vector.normalise(toSun), forceMag * 0.001);
        Body.applyForce(pl, pl.position, force);
      }
    });

    // Animate Moons around parent planets manually or via force gravity
    const moons = world.bodies.filter(b => b.label === 'cosmic-moon');
    moons.forEach(mn => {
      const parentId = mn.plugin.parentPlanetId;
      const parent = world.bodies.find(b => b.id === parentId);
      if (!parent) return;

      // Make moon gravitate towards parent planet
      const toPlanet = Vector.sub(parent.position, mn.position);
      const distSq = Vector.magnitudeSquared(toPlanet);
      const forceMag = (G * 350 * 1) / distSq; // virtual planet mass for moon orbit
      
      const force = Vector.mult(Vector.normalise(toPlanet), forceMag * 0.001);
      Body.applyForce(mn, mn.position, force);

      // Centripetal force alignment
      const sunForce = Vector.sub(center, mn.position);
      const sunDistSq = Vector.magnitudeSquared(sunForce);
      const sunForceMag = (G * sunMass * 1) / sunDistSq;
      Body.applyForce(mn, mn.position, Vector.mult(Vector.normalise(sunForce), sunForceMag * 0.001));
    });
  },

  spawnElement: (world, _type, x, y) => {
    // Spawns a comet with custom velocity flying in from the edge
    const comet = Bodies.circle(x, y, 12, {
      frictionAir: 0,
      density: 0.0015,
      label: 'cosmic-planet',
      plugin: { name: "Comet", color: "#00ffff", mass: 4 }
    });
    
    // Slingshot velocity towards the Sun
    const canvasCenter = { x: 400, y: 300 }; // Fallback, updated in engine
    const toSun = Vector.normalise(Vector.sub(canvasCenter, { x, y }));
    Body.setVelocity(comet, { 
      x: toSun.x * 5 + (Math.random() - 0.5) * 2, 
      y: toSun.y * 5 + (Math.random() - 0.5) * 2 
    });

    Composite.add(world, comet);
  }
};

// ----------------------------------------------------
// TIER 7: GALACTIC & BEYOND (Swirling Galaxies & Filaments)
// ----------------------------------------------------
const GalacticTier: PhysicsTierManager = {
  setup: (world, width, height) => {
    resetCustomRenderData();

    const center = { x: width / 2, y: height / 2 };

    // Central Supermassive Black Hole
    const blackHole = Bodies.circle(center.x, center.y, 40, {
      isStatic: true,
      label: 'galactic-blackhole',
      plugin: { mass: 5000 }
    });
    Composite.add(world, blackHole);

    // Cosmic Web Node Clusters (4 massive structures)
    const clusterCenters = [
      { x: width * 0.2, y: height * 0.25 },
      { x: width * 0.8, y: height * 0.25 },
      { x: width * 0.25, y: height * 0.75 },
      { x: width * 0.75, y: height * 0.75 }
    ];

    const clusters: Matter.Body[] = [];
    clusterCenters.forEach((cc, cIdx) => {
      const cluster = Bodies.circle(cc.x, cc.y, 30, {
        density: 0.008,
        frictionAir: 0.03,
        label: 'galactic-cluster',
        plugin: { id: cIdx, color: '#9d00ff' }
      });
      clusters.push(cluster);
      Composite.add(world, cluster);

      // Add a couple of orbiting galaxies around each cluster node
      for (let k = 0; k < 2; k++) {
        const offsetAngle = k * Math.PI + Math.random();
        const gx = cc.x + Math.cos(offsetAngle) * 65;
        const gy = cc.y + Math.sin(offsetAngle) * 65;
        
        const satellite = Bodies.circle(gx, gy, 12, {
          density: 0.001,
          frictionAir: 0,
          label: 'galactic-satellite'
        });
        
        const speed = 2.0;
        const vx = -Math.sin(offsetAngle) * speed;
        const vy = Math.cos(offsetAngle) * speed;
        
        Body.setVelocity(satellite, { x: vx, y: vy });
        Composite.add(world, satellite);
      }
    });

    // Interconnect cosmic web clusters with faint elastic strings (cosmic filaments)
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const dist = Vector.magnitude(Vector.sub(clusters[i].position, clusters[j].position));
        // Connect diagonals and neighbors
        if (dist < width * 0.8) {
          const string = Constraint.create({
            bodyA: clusters[i],
            bodyB: clusters[j],
            stiffness: 0.005, // very flexible filament
            length: dist * 0.9,
            render: { visible: false }
          });
          Composite.add(world, string);
          customRenderData.cosmicWebBonds.push(string);
        }
      }
    }

    // Swirling Galactic Dust Stars around central Black Hole (40 small bodies)
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 90 + Math.random() * 160;
      
      // Position with offset to create spiral arm visual bias
      const armIndex = i % 2; // 2 spiral arms
      const spiralAngle = angle + (armIndex * Math.PI) + (r * 0.015);
      
      const sx = center.x + Math.cos(spiralAngle) * r;
      const sy = center.y + Math.sin(spiralAngle) * r;

      const star = Bodies.circle(sx, sy, 3 + Math.random() * 4, {
        frictionAir: 0.001,
        density: 0.0001,
        label: 'galactic-star',
        plugin: { starType: Math.random() > 0.4 ? 'spark' : 'gas' }
      });

      // Velocity for orbital rotation
      const orbSpeed = Math.sqrt((0.15 * 5000) / r); // v = sqrt(G*M/r)
      const vx = -Math.sin(spiralAngle) * orbSpeed * 1.05;
      const vy = Math.cos(spiralAngle) * orbSpeed * 1.05;

      Body.setVelocity(star, { x: vx, y: vy });
      Composite.add(world, star);
    }
  },

  update: (engine, width, height) => {
    const center = { x: width / 2, y: height / 2 };
    const world = engine.world;
    const stars = world.bodies.filter(b => b.label === 'galactic-star' || b.label === 'galactic-satellite');
    updateTrails(stars, 10);

    // Apply Black Hole pull on Stars
    const bhMass = 5000;
    const G = 0.15;

    stars.forEach(st => {
      const toBH = Vector.sub(center, st.position);
      const distSq = Vector.magnitudeSquared(toBH);
      const dist = Math.sqrt(distSq);

      if (dist > 25) {
        const forceMag = (G * bhMass * st.mass) / distSq;
        // Gravity force mult
        const force = Vector.mult(Vector.normalise(toBH), Math.max(0.00001, forceMag * 0.0008));
        Body.applyForce(st, st.position, force);
      }
    });

    // Keep clusters loosely pulled to center so they don't drift away
    const clusters = world.bodies.filter(b => b.label === 'galactic-cluster');
    clusters.forEach(cl => {
      const toCenter = Vector.sub(center, cl.position);
      const dist = Vector.magnitude(toCenter);
      if (dist > width * 0.1) {
        Body.applyForce(cl, cl.position, Vector.mult(Vector.normalise(toCenter), dist * 0.00002));
      }
      
      // Orbiting satellites attracted to their respective clusters
      const satellites = world.bodies.filter(b => b.label === 'galactic-satellite');
      satellites.forEach(sat => {
        const toCluster = Vector.sub(cl.position, sat.position);
        const distSq = Vector.magnitudeSquared(toCluster);
        if (distSq < 150 * 150) {
          const forceMag = (0.2 * 300 * sat.mass) / distSq;
          Body.applyForce(sat, sat.position, Vector.mult(Vector.normalise(toCluster), forceMag * 0.001));
        }
      });
    });
  },

  spawnElement: (world, _type, x, y) => {
    // Spawns a mini galaxy (swirling cluster)
    const mGalaxy = Bodies.circle(x, y, 16, {
      density: 0.002,
      frictionAir: 0.01,
      label: 'galactic-satellite'
    });
    
    // Slingshot orbit
    const canvasCenter = { x: 400, y: 300 };
    const toBH = Vector.normalise(Vector.sub(canvasCenter, { x, y }));
    Body.setVelocity(mGalaxy, { 
      x: -toBH.y * 3.5 + toBH.x * 0.5, 
      y: toBH.x * 3.5 + toBH.y * 0.5 
    });

    Composite.add(world, mGalaxy);
  }
};

// ----------------------------------------------------
// TIER REGISTRY & EXPORTS
// ----------------------------------------------------
export const physicsTiers: { [key: number]: PhysicsTierManager } = {
  1: SubatomicTier,
  2: AtomicTier,
  3: MolecularTier,
  4: CellularTier,
  5: MacroTier,
  6: CosmicTier,
  7: GalacticTier
};
