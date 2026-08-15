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

/** Inclusive lower/upper bounds of the log-scale zoom axis (powers of ten). */
export const ZOOM_MIN = -18;
export const ZOOM_MAX = 26;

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

/** Clamp a zoom value to the supported [ZOOM_MIN, ZOOM_MAX] range. */
export function clampZoom(zoom: number): number {
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom));
}

/** Resolve the scale tier that contains the given zoom level. */
export function tierForZoom(zoom: number): ScaleTier {
  return (
    scaleTiers.find((tier) => zoom >= tier.minZoom && zoom < tier.maxZoom) ??
    scaleTiers[scaleTiers.length - 1]
  );
}

/** Advance a zoom value, wrapping around the axis for continuous auto-zoom. */
export function wrapZoom(zoom: number): number {
  if (zoom > ZOOM_MAX) return ZOOM_MIN;
  if (zoom < ZOOM_MIN) return ZOOM_MAX;
  return zoom;
}

export interface ScaleDetails {
  unit: string;
  comparison: string;
  symbol: string;
}

/** Detailed scientific unit + real-world comparison for a given zoom level. */
export function getScaleDetails(zoom: number): ScaleDetails {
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

