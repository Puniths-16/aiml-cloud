import * as THREE from 'three';
import { createVolumetricScanCone } from './studioScene';

/**
 * Cached Procedural Aerospace PBR Textures (Zero external file dependencies)
 */
let cachedCarbonTextures = null;
let cachedRotorBlurTexture = null;
let cachedPcbTexture = null;
let cachedBatteryCellTexture = null;
let cachedCanopyDetailTexture = null;

function getCarbonTextures(maxAnisotropy = 8) {
  if (cachedCarbonTextures) return cachedCarbonTextures;

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  ctx.fillStyle = '#11161f';
  ctx.fillRect(0, 0, size, size);

  // Authentic 2x2 3K twill carbon fiber weave
  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const diag = ((x / cell) + (y / cell)) % 4;
      const isWarp = diag < 2;
      const grad = isWarp
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      if (isWarp) {
        grad.addColorStop(0, '#121822');
        grad.addColorStop(0.5, '#2a3345');
        grad.addColorStop(1, '#10151e');
      } else {
        grad.addColorStop(0, '#0d121a');
        grad.addColorStop(0.5, '#1d2534');
        grad.addColorStop(1, '#0b1017');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#585858';
  rctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const diag = ((x / cell) + (y / cell)) % 4;
      rctx.fillStyle = diag < 2 ? '#3e3e3e' : '#767676';
      rctx.fillRect(x, y, cell - 1, cell - 1);
    }
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);

  cachedCarbonTextures = { map, roughnessMap };
  return cachedCarbonTextures;
}

function getPcbTexture(maxAnisotropy = 8) {
  if (cachedPcbTexture) return cachedPcbTexture;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep aerospace matte-emerald/obsidian solder mask
  ctx.fillStyle = '#0c231e';
  ctx.fillRect(0, 0, size, size);

  // Subtle fiberglass grid weave
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Gold ENIG copper signal traces (45-degree routed buses)
  ctx.strokeStyle = '#c89e47';
  ctx.lineWidth = 2.2;
  for (let b = 0; b < 14; b++) {
    const y0 = 44 + b * 31;
    ctx.beginPath();
    ctx.moveTo(28, y0);
    ctx.lineTo(140 + (b % 4) * 24, y0);
    ctx.lineTo(185 + (b % 4) * 24, y0 + (b % 2 === 0 ? 22 : -22));
    ctx.lineTo(480, y0 + (b % 2 === 0 ? 22 : -22));
    ctx.stroke();
  }

  // Vertical differential bus traces
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
  ctx.lineWidth = 1.6;
  for (let c = 0; c < 10; c++) {
    const x0 = 56 + c * 42;
    ctx.beginPath();
    ctx.moveTo(x0, 26);
    ctx.lineTo(x0, 486);
    ctx.stroke();
  }

  // Gold ENIG micro-vias & solder pads
  for (let y = 36; y < size - 24; y += 34) {
    for (let x = 36; x < size - 24; x += 38) {
      if ((x + y) % 3 === 0) {
        ctx.fillStyle = '#e3bc5a';
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#071411';
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // SMD Resistor / Capacitor arrays
  for (let k = 0; k < 28; k++) {
    const sx = 42 + ((k * 73) % 410);
    const sy = 40 + ((k * 107) % 420);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(sx - 2, sy, 14, 7);
    ctx.fillStyle = k % 3 === 0 ? '#8c5a2b' : '#1b1f29';
    ctx.fillRect(sx + 1, sy + 0.5, 8, 6);
  }

  // Corner mounting holes (gold annular rings)
  [[32, 32], [480, 32], [32, 480], [480, 480]].forEach(([mx, my]) => {
    ctx.fillStyle = '#e5be5c';
    ctx.beginPath();
    ctx.arc(mx, my, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#05080d';
    ctx.beginPath();
    ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // White silkscreen technical markings
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('AEROMIND X8 AVIONICS REV 4.2', 42, 462);
  ctx.font = '12px monospace';
  ctx.fillText('ORIN-NX-16G · CAN-FD · DUAL-IMU · 6S-200A', 42, 482);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  cachedPcbTexture = tex;
  return tex;
}

function getBatteryCellTexture(maxAnisotropy = 8) {
  if (cachedBatteryCellTexture) return cachedBatteryCellTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Brushed silver aluminum pouch foil
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#9aa5b5');
  grad.addColorStop(0.45, '#cfd8e3');
  grad.addColorStop(0.55, '#b1bccb');
  grad.addColorStop(1, '#828fa0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brushed aluminum grain
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 256; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Technical LiPo cell spec stencil
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(18, 28, 220, 44);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('HV-LiPo 6S · 22.8V', 32, 56);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('12,000 mAh · 273.6 Wh', 32, 108);
  ctx.font = '12px monospace';
  ctx.fillText('HIGH-DISCHARGE 25C CELL', 32, 132);
  ctx.fillText('SMART BMS TELEMETRY', 32, 152);

  // Caution amber strip
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(18, 198, 220, 24);
  ctx.fillStyle = '#090d16';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('LITHIUM POLYMER · DO NOT PUNCTURE', 24, 214);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  cachedBatteryCellTexture = tex;
  return tex;
}

function getCanopyDetailTexture(maxAnisotropy = 8) {
  if (cachedCanopyDetailTexture) return cachedCanopyDetailTexture;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // Subtle aerospace panel seam lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 36, size - 92, size - 72);

  ctx.beginPath();
  ctx.moveTo(46, 175);
  ctx.lineTo(size - 46, 175);
  ctx.moveTo(46, 340);
  ctx.lineTo(size - 46, 340);
  ctx.moveTo(size / 2, 36);
  ctx.lineTo(size / 2, 175);
  ctx.stroke();

  // Micro service hatch fasteners
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  [[64, 54], [448, 54], [64, 158], [448, 158], [64, 356], [448, 356], [64, 456], [448, 456]].forEach(([fx, fy]) => {
    ctx.beginPath();
    ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Subtle stencil lettering
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('AEROMIND X8', 186, 405);
  ctx.font = '12px monospace';
  ctx.fillText('AUTONOMOUS SAR PLATFORM', 168, 428);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  cachedCanopyDetailTexture = tex;
  return tex;
}

function getRotorBlurTexture() {
  if (cachedRotorBlurTexture) return cachedRotorBlurTexture;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 2; i++) {
    const startA = i * Math.PI;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.48);
    grad.addColorStop(0.0, 'rgba(226, 232, 240, 0.01)');
    grad.addColorStop(0.55, 'rgba(148, 163, 184, 0.12)');
    grad.addColorStop(0.86, 'rgba(125, 211, 252, 0.22)');
    grad.addColorStop(0.95, 'rgba(186, 230, 253, 0.48)');
    grad.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, size * 0.49, startA, startA + Math.PI * 0.68);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.465, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedRotorBlurTexture = tex;
  return tex;
}

export const DRONE_FINISHES = {
  GRAPHITE: {
    name: 'Stealth Graphite',
    canopyColor: 0x1e2636,
    canopyRoughness: 0.28,
    canopyMetalness: 0.45,
    accentColor: 0x38bdf8,
  },
  ARCTIC: {
    name: 'Arctic Ceramic',
    canopyColor: 0xe2e8f0,
    canopyRoughness: 0.2,
    canopyMetalness: 0.15,
    accentColor: 0x0ea5e9,
  },
  TITANIUM: {
    name: 'Brushed Titanium',
    canopyColor: 0x7c8ea6,
    canopyRoughness: 0.17,
    canopyMetalness: 0.9,
    accentColor: 0xf59e0b,
  },
};

export const DRONE_COMPONENTS = [
  {
    id: 'lidar',
    code: '01',
    name: '360° Solid-State LiDAR & Dual RTK',
    spec: '16-Channel 120m Range · ±1.5cm RTK-GNSS',
    detail: 'Spinning multi-beam optical prism beneath sapphire dome with twin ceramic RTK-GNSS antennas.',
    camera: { azimuth: 0.55, elevation: 0.38, radius: 7.4, lookY: 5.1 },
  },
  {
    id: 'canopy',
    code: '02',
    name: '3K Carbon Aerodynamic Cowling',
    spec: 'Autoclave Monocoque · IP55 Sealed',
    detail: 'Sculpted top fuselage fairing with recessed Ram-Air cooling louvers and CNC titanium M3 latches.',
    camera: { azimuth: 0.72, elevation: 0.34, radius: 8.6, lookY: 4.1 },
  },
  {
    id: 'compute',
    code: '03',
    name: 'Jetson Orin NX & Flight Controller',
    spec: '100 TOPS INT8 · Dual-IMU STM32H7 Cube',
    detail: '12-fin CNC aluminum + copper vapor-chamber heatsink with axial blower cooling the MAPPO neural inference board.',
    camera: { azimuth: 0.65, elevation: 0.24, radius: 6.8, lookY: 3.3 },
  },
  {
    id: 'pdb',
    code: '04',
    name: '200A Power Distribution & 4x ESC Bus',
    spec: 'Gold Busbars · 4×60A BLHeli32 · XT90',
    detail: 'High-current copper busbars, low-ESR filter capacitors, braided silicone motor harnesses, and stereo vision module.',
    camera: { azimuth: 0.9, elevation: 0.26, radius: 7.2, lookY: 2.5 },
  },
  {
    id: 'battery',
    code: '05',
    name: '6S 12,000mAh LiPo Stack & Smart BMS',
    spec: '22.8V · 273.6 Wh · 6 Pouch Cells',
    detail: 'Six matched high-discharge aluminum-pouch LiPo cells with cell-balancing BMS PCB inside hot-swap armor.',
    camera: { azimuth: 2.45, elevation: 0.25, radius: 7.8, lookY: 2.3 },
  },
  {
    id: 'propulsion',
    code: '06',
    name: '6010 340KV 12-Pole Brushless Motors',
    spec: '12 Wound Copper Coils · Folding Carbon Blades',
    detail: 'CNC vented titanium outrunner bells lifting off precision 12-pole copper stator windings and quick-release props.',
    camera: { azimuth: 0.92, elevation: 0.32, radius: 8.4, lookY: 3.1 },
  },
  {
    id: 'gimbal',
    code: '07',
    name: '3-Axis 4K EO + FLIR Thermal Gimbal',
    spec: '4K Optical Zoom · 640×512 LWIR · 1200m LRF',
    detail: 'Vibration-isolated 3-axis brushless yoke housing multi-coated EO optics, germanium thermal core, and laser rangefinder.',
    camera: { azimuth: 0.28, elevation: -0.02, radius: 5.8, lookY: 1.3 },
  },
  {
    id: 'landing',
    code: '08',
    name: 'Carbon T-Skid & Altimeter Pod',
    spec: 'Tubular 3K Struts · Optical Flow + Sonar',
    detail: 'Shock-damped forward-swept carbon landing gear with integrated downward ultrasonic & optical-flow hover module.',
    camera: { azimuth: 0.85, elevation: -0.06, radius: 8.6, lookY: 1.0 },
  },
];

function createAirfoilBladeGeometry(radius = 1.62) {
  // Single realistic swept carbon-fiber folding airfoil blade (extends along +X from hub)
  const shape = new THREE.Shape();
  shape.moveTo(0.12, -0.065);
  shape.quadraticCurveTo(radius * 0.32, -0.155, radius * 0.72, -0.125);
  shape.quadraticCurveTo(radius * 0.95, -0.09, radius, -0.015);
  shape.quadraticCurveTo(radius * 0.98, 0.065, radius * 0.84, 0.09);
  shape.quadraticCurveTo(radius * 0.45, 0.145, 0.14, 0.075);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  // Subtle aerodynamic pitch twist along blade
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((x - 0.12) / (radius - 0.12), 0, 1);
    const twist = 0.28 * (1 - t * 0.55); // steeper pitch near root, flatter near tip
    const c = Math.cos(twist);
    const s = Math.sin(twist);
    pos.setY(i, y * c - z * s);
    pos.setZ(i, y * s + z * c);
  }
  geo.computeVertexNormals();
  return geo;
}

function createChassisPlateGeometry(width = 1.72, length = 2.66, depth = 0.22) {
  const hw = width / 2;
  const hl = length / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw * 0.48, hl);
  shape.lineTo(hw * 0.48, hl);
  shape.lineTo(hw * 0.92, hl * 0.58);
  shape.lineTo(hw, hl * 0.15);
  shape.lineTo(hw * 0.96, -hl * 0.48);
  shape.lineTo(hw * 0.56, -hl);
  shape.lineTo(-hw * 0.56, -hl);
  shape.lineTo(-hw * 0.96, -hl * 0.48);
  shape.lineTo(-hw, hl * 0.15);
  shape.lineTo(-hw * 0.92, hl * 0.58);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.065,
    bevelSegments: 3,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

function createSculptedCanopyGeometry(width = 1.62, length = 2.48, depth = 0.24) {
  const hw = width / 2;
  const hl = length / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw * 0.42, hl);
  shape.quadraticCurveTo(0, hl * 1.08, hw * 0.42, hl);
  shape.lineTo(hw * 0.92, hl * 0.52);
  shape.quadraticCurveTo(hw * 1.04, 0, hw * 0.92, -hl * 0.54);
  shape.lineTo(hw * 0.5, -hl);
  shape.lineTo(-hw * 0.5, -hl);
  shape.lineTo(-hw * 0.92, -hl * 0.54);
  shape.quadraticCurveTo(-hw * 1.04, 0, -hw * 0.92, hl * 0.52);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.1,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const spanX = Math.max(0.001, bb.max.x - bb.min.x);
  const spanZ = Math.max(0.001, bb.max.z - bb.min.z);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / spanX, (pos.getZ(i) - bb.min.z) / spanZ);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Aerospace-grade procedural quadcopter (AeroMind X8)
 * - studioDetail = true builds the FULL internal aerospace avionics & propulsion hardware
 *   (Jetson Orin NX + 12-fin copper/aluminum heatsink + cooling fan, Pixhawk H7 FC Cube,
 *    200A PDB with gold busbars/capacitors/XT90/braided silicone cables, 6-cell LiPo stack + BMS,
 *    12-pole wound copper motor stators + exploding CNC motor bells & folding props,
 *    internal rotating LiDAR mirror optics, and CAD explode axis guides).
 * - studioDetail = false builds the lightweight flight-ready exterior for 8-drone real-time swarms.
 */
export function createAeroMindDrone({
  accentColor = 0x38bdf8,
  finish = 'GRAPHITE',
  scale = 1.0,
  includeSensorCone = true,
  studioDetail = false,
  isSoftwareGl = false,
  maxAnisotropy = 8,
} = {}) {
  const finishSpec = DRONE_FINISHES[finish] || DRONE_FINISHES.GRAPHITE;
  const carbonTex = getCarbonTextures(maxAnisotropy);
  const blurTex = getRotorBlurTexture();

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // --- Shared Calibrated PBR Materials ---
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: carbonTex.map,
    roughnessMap: carbonTex.roughnessMap,
    roughness: 0.42,
    metalness: 0.34,
  });

  const canopyDetailTex = studioDetail ? getCanopyDetailTexture(maxAnisotropy) : null;
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: finishSpec.canopyColor,
    map: canopyDetailTex,
    roughness: finishSpec.canopyRoughness,
    metalness: finishSpec.canopyMetalness,
    clearcoat: 0.82,
    clearcoatRoughness: 0.16,
  });

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0xb6c4d6,
    roughness: 0.16,
    metalness: 0.94,
    anisotropy: isSoftwareGl ? 0 : 0.72,
    clearcoat: 0.25,
  });

  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1a2333,
    roughness: 0.32,
    metalness: 0.84,
  });

  const brushedAluMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.9,
  });

  const copperStatorMat = new THREE.MeshStandardMaterial({
    color: 0xd97724,
    roughness: 0.22,
    metalness: 0.92,
  });

  const goldBusMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.18,
    metalness: 0.96,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x0d121c,
    roughness: 0.92,
    metalness: 0.04,
  });

  const siliconeRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.58,
    metalness: 0.05,
  });

  const siliconeBlackMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.62,
    metalness: 0.05,
  });

  const xt90YellowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.38,
    metalness: 0.08,
  });

  const orangeDamperMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.65,
    metalness: 0.05,
  });

  const siliconDieMat = new THREE.MeshPhysicalMaterial({
    color: 0x101827,
    roughness: 0.08,
    metalness: 0.75,
    clearcoat: 1.0,
  });

  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c4a6e,
    roughness: 0.03,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 1.0,
    ior: 1.78,
    clearcoat: 1.0,
  });

  const thermalLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4866,
    roughness: 0.05,
    metalness: 0.9,
    clearcoat: 1.0,
  });

  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.75,
    roughness: 0.18,
    metalness: 0.2,
  });

  const propBladeMat = new THREE.MeshStandardMaterial({
    color: 0x131924,
    map: carbonTex.map,
    roughness: 0.24,
    metalness: 0.36,
  });

  const pcbMat = studioDetail
    ? new THREE.MeshStandardMaterial({
        map: getPcbTexture(maxAnisotropy),
        roughness: 0.36,
        metalness: 0.28,
      })
    : darkAnodizedMat;

  const lipoCellMat = studioDetail
    ? new THREE.MeshStandardMaterial({
        map: getBatteryCellTexture(maxAnisotropy),
        roughness: 0.28,
        metalness: 0.72,
      })
    : brushedAluMat;

  // --- Mechanical Assembly Hierarchy ---
  const assemblies = {
    coreDeck: new THREE.Group(),
    pdbModule: new THREE.Group(),
    computeStack: new THREE.Group(),
    canopy: new THREE.Group(),
    lidarModule: new THREE.Group(),
    batteryCells: new THREE.Group(),
    batteryShell: new THREE.Group(),
    gimbalAssembly: new THREE.Group(),
    landingGear: new THREE.Group(),
    armsGroup: new THREE.Group(),
    explodeGuides: new THREE.Group(),
  };

  Object.values(assemblies).forEach((grp) => root.add(grp));

  // Animated internal references (cooling fan, LiDAR optical drum)
  let lidarSpinner = null;
  let orinFanGroup = null;
  const explodeGuideMats = [];

  // =========================================================================
  // 1. LOWER CARBON MONOCOQUE CHASSIS DECK & FORWARD STEREO VISION SENSORS
  // =========================================================================
  const lowerPlate = new THREE.Mesh(createChassisPlateGeometry(1.76, 2.66, 0.16), carbonMat);
  lowerPlate.position.y = -0.06;
  lowerPlate.castShadow = true;
  lowerPlate.receiveShadow = true;
  assemblies.coreDeck.add(lowerPlate);

  // CNC aluminum avionics side rails & anodized heat-spreader channels
  [-0.84, 0.84].forEach((sideX) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 1.56), darkAnodizedMat);
    rail.position.set(sideX, 0.04, 0.04);
    assemblies.coreDeck.add(rail);

    const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.04, 1.42), titaniumMat);
    trimStrip.position.set(sideX + (sideX > 0 ? 0.075 : -0.075), 0.13, 0.04);
    assemblies.coreDeck.add(trimStrip);

    const sideLed = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.042, 0.72), accentGlowMat);
    sideLed.position.set(sideX + (sideX > 0 ? 0.075 : -0.075), 0.03, 0.18);
    assemblies.coreDeck.add(sideLed);

    // Side cooling louvers
    if (studioDetail) {
      for (let g = 0; g < 6; g++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.045), brushedAluMat);
        fin.position.set(sideX + (sideX > 0 ? 0.072 : -0.072), 0.03, -0.58 + g * 0.11);
        assemblies.coreDeck.add(fin);
      }
    }
  });

  // Brass hex standoffs connecting lower deck -> PDB -> upper deck
  if (studioDetail) {
    const standoffGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.36, 6);
    [[-0.64, 0.88], [0.64, 0.88], [-0.68, 0.1], [0.68, 0.1], [-0.62, -0.78], [0.62, -0.78]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(standoffGeo, goldBusMat);
      post.position.set(sx, 0.18, sz);
      assemblies.coreDeck.add(post);
    });
  }

  // Forward Stereo Binocular Obstacle-Avoidance Cameras
  [-0.28, 0.28].forEach((ox) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.14, 20), darkAnodizedMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(ox, 0.1, 1.32);
    assemblies.coreDeck.add(housing);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 8, 22), titaniumMat);
    bezel.position.set(ox, 0.1, 1.39);
    assemblies.coreDeck.add(bezel);

    const optic = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), lensGlassMat);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(ox, 0.1, 1.35);
    assemblies.coreDeck.add(optic);
  });

  // =========================================================================
  // 2. HIGH-CURRENT 200A POWER DISTRIBUTION BOARD (PDB) & 4x 60A ESCs
  // =========================================================================
  if (studioDetail) {
    const pdbBoard = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.055, 1.98), pcbMat);
    pdbBoard.position.set(0, 0.08, 0.0);
    assemblies.pdbModule.add(pdbBoard);

    // Dual solid copper/gold 200A positive & negative main busbars
    [-0.18, 0.18].forEach((bx) => {
      const busbar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 1.56), goldBusMat);
      busbar.position.set(bx, 0.125, -0.08);
      assemblies.pdbModule.add(busbar);
    });

    // 4x Individual 60A BLHeli32 ESC Power Stages + Aluminum MOSFET Heatsinks
    [[-0.46, 0.58], [0.46, 0.58], [-0.46, -0.56], [0.46, -0.56]].forEach(([ex, ez]) => {
      const escBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.44), darkAnodizedMat);
      escBase.position.set(ex, 0.13, ez);
      assemblies.pdbModule.add(escBase);

      for (let f = 0; f < 4; f++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.04), brushedAluMat);
        rib.position.set(ex, 0.165, ez - 0.14 + f * 0.095);
        assemblies.pdbModule.add(rib);
      }

      // Low-ESR Electrolytic Filter Capacitor per ESC
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.19, 16), darkAnodizedMat);
      cap.position.set(ex * 0.72, 0.18, ez * 0.92);
      assemblies.pdbModule.add(cap);
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.015, 16), brushedAluMat);
      capTop.position.set(ex * 0.72, 0.278, ez * 0.92);
      assemblies.pdbModule.add(capTop);
    });

    // Rear XT90-S Anti-Spark Battery Connector Block
    const xt90 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.22), xt90YellowMat);
    xt90.position.set(0, 0.15, -0.96);
    assemblies.pdbModule.add(xt90);

    [-0.065, 0.065].forEach((px) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 12), goldBusMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(px, 0.15, -1.1);
      assemblies.pdbModule.add(pin);
    });

    // Braided 10AWG Red & Black Silicone Power Cables curved from XT90 to busbars
    [
      { x: -0.07, mat: siliconeRedMat },
      { x: 0.07, mat: siliconeBlackMat },
    ].forEach(({ x, mat }) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.15, -0.88),
        new THREE.Vector3(x * 2.2, 0.21, -0.62),
        new THREE.Vector3(x * 2.5, 0.14, -0.25),
      ]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.032, 8, false), mat);
      assemblies.pdbModule.add(cable);
    });
  }

  // =========================================================================
  // 3. NVIDIA JETSON ORIN NX COMPUTE MODULE & PIXHAWK H7 FLIGHT CONTROLLER
  // =========================================================================
  if (studioDetail) {
    // Upper Avionics Carrier PCB
    const carrierPcb = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 1.72), pcbMat);
    carrierPcb.position.set(0, 0.24, 0.05);
    assemblies.computeStack.add(carrierPcb);

    // NVIDIA Jetson Orin NX Module (Forward Half)
    const orinSubstrate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.72), darkAnodizedMat);
    orinSubstrate.position.set(0, 0.29, 0.36);
    assemblies.computeStack.add(orinSubstrate);

    // Copper Vapor-Chamber Baseplate + Heatpipe
    const copperBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.68), copperStatorMat);
    copperBase.position.set(0, 0.33, 0.36);
    assemblies.computeStack.add(copperBase);

    const heatpipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32, 0.36, 0.62),
      new THREE.Vector3(-0.32, 0.36, 0.12),
      new THREE.Vector3(0.32, 0.36, 0.12),
      new THREE.Vector3(0.32, 0.36, 0.62),
    ]);
    const heatpipe = new THREE.Mesh(new THREE.TubeGeometry(heatpipeCurve, 24, 0.028, 10, false), copperStatorMat);
    assemblies.computeStack.add(heatpipe);

    // 12-Fin CNC Anodized Aluminum Heatsink Array
    for (let f = 0; f < 12; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.13, 0.018), darkAnodizedMat);
      fin.position.set(0, 0.41, 0.06 + f * 0.054);
      assemblies.computeStack.add(fin);
    }

    // Miniature Active Cooling Axial Blower Fan recessed into heatsink
    const fanShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 24, 1, true), brushedAluMat);
    fanShroud.position.set(0, 0.44, 0.36);
    assemblies.computeStack.add(fanShroud);

    orinFanGroup = new THREE.Group();
    orinFanGroup.position.set(0, 0.44, 0.36);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), titaniumMat);
    orinFanGroup.add(fanHub);
    for (let b = 0; b < 7; b++) {
      const ang = (b / 7) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.055), darkAnodizedMat);
      blade.position.set(Math.cos(ang) * 0.12, 0, Math.sin(ang) * 0.12);
      blade.rotation.y = -ang;
      blade.rotation.x = 0.45;
      orinFanGroup.add(blade);
    }
    assemblies.computeStack.add(orinFanGroup);

    // Pixhawk-Class Dual-IMU Flight Controller Cube (Rear Half) on Orange Silicone Dampers
    [[-0.24, -0.22], [0.24, -0.22], [-0.24, -0.62], [0.24, -0.62]].forEach(([dx, dz]) => {
      const grommet = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.07, 12), orangeDamperMat);
      grommet.position.set(dx, 0.295, dz);
      assemblies.computeStack.add(grommet);
    });

    const fcCube = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.48), darkAnodizedMat);
    fcCube.position.set(0, 0.41, -0.42);
    assemblies.computeStack.add(fcCube);

    const fcBezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.38), siliconDieMat);
    fcBezel.position.set(0, 0.505, -0.42);
    assemblies.computeStack.add(fcBezel);

    // Gold RF SMA Coax Connectors + Telemetry Status Micro-LEDs on Avionics Carrier
    [-0.46, 0.46].forEach((sx) => {
      const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 12), goldBusMat);
      sma.position.set(sx, 0.31, -0.7);
      assemblies.computeStack.add(sma);
    });

    const fcLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.03), accentGlowMat);
    fcLed.position.set(0, 0.515, -0.2);
    assemblies.computeStack.add(fcLed);
  }

  // =========================================================================
  // 4. SCULPTED AERODYNAMIC UPPER CANOPY COWLING
  // =========================================================================
  const upperShell = new THREE.Mesh(createSculptedCanopyGeometry(1.6, 2.42, 0.22), canopyMat);
  upperShell.position.set(0, 0.42, 0.04);
  upperShell.castShadow = true;
  upperShell.receiveShadow = true;
  assemblies.canopy.add(upperShell);

  const noseFairing = new THREE.Mesh(createSculptedCanopyGeometry(1.12, 0.92, 0.14), canopyMat);
  noseFairing.position.set(0, 0.34, 0.96);
  noseFairing.rotation.x = 0.22;
  assemblies.canopy.add(noseFairing);

  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 1.56), darkAnodizedMat);
  dorsalSpine.position.set(0, 0.62, -0.02);
  assemblies.canopy.add(dorsalSpine);

  const noseChevron = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.13), accentGlowMat);
  noseChevron.position.set(0, 0.54, 1.02);
  assemblies.canopy.add(noseChevron);

  // Ram-air intake louvers & titanium M3 canopy hex fasteners
  for (let v = 0; v < 5; v++) {
    [-0.48, 0.48].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.055), rubberMat);
      vent.position.set(vx, 0.61, 0.52 - v * 0.19);
      assemblies.canopy.add(vent);
    });
  }

  if (studioDetail) {
    const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.025, 6);
    [[-0.62, 0.72], [0.62, 0.72], [-0.66, -0.05], [0.66, -0.05], [-0.56, -0.82], [0.56, -0.82]].forEach(([bx, bz]) => {
      const bolt = new THREE.Mesh(boltGeo, titaniumMat);
      bolt.position.set(bx, 0.61, bz);
      assemblies.canopy.add(bolt);
    });
  }

  // =========================================================================
  // 5. TOP 360° SOLID-STATE LIDAR TURRET (WITH INTERNAL SPINNING OPTICS) & DUAL RTK-GNSS
  // =========================================================================
  const lidarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 32), darkAnodizedMat);
  lidarBase.position.set(0, 0.72, 0.22);
  assemblies.lidarModule.add(lidarBase);

  // Internal rotating laser mirror drum & twin collimator optics visible through sapphire window
  if (studioDetail) {
    lidarSpinner = new THREE.Group();
    lidarSpinner.position.set(0, 0.89, 0.22);

    const drumCore = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16), darkAnodizedMat);
    lidarSpinner.add(drumCore);

    // 4-Facet Optical Mirror Prism + Twin Emitting Lenses
    const mirrorPrism = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.11, 4), titaniumMat);
    lidarSpinner.add(mirrorPrism);

    [-1, 1].forEach((dir) => {
      const diode = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 14), goldBusMat);
      diode.rotation.z = Math.PI / 2;
      diode.position.set(dir * 0.22, 0, 0);
      lidarSpinner.add(diode);

      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 14), accentGlowMat);
      emitter.rotation.z = Math.PI / 2;
      emitter.position.set(dir * 0.27, 0, 0);
      lidarSpinner.add(emitter);
    });

    assemblies.lidarModule.add(lidarSpinner);
  }

  // Clear dark-tinted sapphire optical window cylinder
  const lidarWindow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.39, 0.24, 32),
    new THREE.MeshPhysicalMaterial({
      color: 0x091628,
      roughness: 0.04,
      metalness: 0.2,
      transparent: true,
      opacity: studioDetail ? 0.42 : 0.92,
      clearcoat: 1.0,
      depthWrite: !studioDetail,
    })
  );
  lidarWindow.position.set(0, 0.89, 0.22);
  lidarWindow.renderOrder = 2;
  assemblies.lidarModule.add(lidarWindow);

  const lidarRing = new THREE.Mesh(new THREE.TorusGeometry(0.398, 0.013, 8, 36), accentGlowMat);
  lidarRing.rotation.x = Math.PI / 2;
  lidarRing.position.set(0, 0.89, 0.22);
  assemblies.lidarModule.add(lidarRing);

  // Machined titanium cooling cap on top of LiDAR
  const lidarCap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.41, 0.1, 32), titaniumMat);
  lidarCap.position.set(0, 1.05, 0.22);
  assemblies.lidarModule.add(lidarCap);

  if (studioDetail) {
    [0.16, 0.25].forEach((r) => {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 28), darkAnodizedMat);
      groove.rotation.x = Math.PI / 2;
      groove.position.set(0, 1.105, 0.22);
      assemblies.lidarModule.add(groove);
    });
  }

  // Dual Rear RTK-GNSS Carbon Masts & Ceramic Antenna Pucks
  [-0.4, 0.4].forEach((gx) => {
    const mastMount = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.08, 12), titaniumMat);
    mastMount.position.set(gx, 0.62, -0.68);
    assemblies.lidarModule.add(mastMount);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.68, 12), carbonMat);
    mast.position.set(gx, 0.92, -0.76);
    mast.rotation.x = -0.22;
    assemblies.lidarModule.add(mast);

    const gpsPuck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.115, 0.075, 22), canopyMat);
    gpsPuck.position.set(gx, 1.24, -0.84);
    assemblies.lidarModule.add(gpsPuck);

    const gpsBezel = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.013, 8, 22), titaniumMat);
    gpsBezel.rotation.x = Math.PI / 2;
    gpsBezel.position.set(gx, 1.24, -0.84);
    assemblies.lidarModule.add(gpsBezel);
  });

  // =========================================================================
  // 6. HOT-SWAPPABLE 6S LIPO BATTERY PACK (SEPARATING INTO 6 CELLS + BMS + ARMOR SHELL)
  // =========================================================================
  if (studioDetail) {
    // 6 Individual Aluminum-Pouch LiPo Cells stacked vertically with separator pads & copper tabs
    for (let c = 0; c < 6; c++) {
      const cy = -0.09 + c * 0.066;
      const cellMesh = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.052, 0.86), lipoCellMat);
      cellMesh.position.set(0, cy, -1.24);
      assemblies.batteryCells.add(cellMesh);

      // Copper anode/cathode tabs protruding cleanly toward the BMS front board
      [-0.22, 0.22].forEach((tx) => {
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.014, 0.1), copperStatorMat);
        tab.position.set(tx, cy, -0.78);
        assemblies.batteryCells.add(tab);
      });
    }

    // Smart BMS (Battery Management System) PCB mounted across front face of cell stack
    const bmsBoard = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.39, 0.045), pcbMat);
    bmsBoard.position.set(0, 0.075, -0.77);
    assemblies.batteryCells.add(bmsBoard);

    // Battery-side XT90 Male Plug
    const battPlug = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.12), xt90YellowMat);
    battPlug.position.set(0, 0.12, -0.71);
    assemblies.batteryCells.add(battPlug);
  }

  // Ruggedized Outer Battery Casing with Latch Collar & 4-Bar SoC LED Gauge
  const batteryBody = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.48, 1.02), rubberMat);
  batteryBody.position.set(0, 0.08, -1.32);
  batteryBody.castShadow = true;
  assemblies.batteryShell.add(batteryBody);

  // Molded structural grip ribs along outer casing
  [-0.5, 0.5].forEach((rx) => {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.36), titaniumMat);
    latch.position.set(rx, 0.08, -1.52);
    assemblies.batteryShell.add(latch);
  });

  const batteryCollar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 0.18), titaniumMat);
  batteryCollar.position.set(0, 0.1, -1.75);
  assemblies.batteryShell.add(batteryCollar);

  const batteryLedMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  for (let b = 0; b < 4; b++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.042, 0.03), batteryLedMat);
    seg.position.set(-0.225 + b * 0.15, 0.21, -1.85);
    assemblies.batteryShell.add(seg);
  }

  // =========================================================================
  // 7. UNDERSLUNG 3-AXIS STABILIZED 4K EO / FLIR THERMAL CAMERA GIMBAL
  // =========================================================================
  const upperDamperPlate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 0.66), carbonMat);
  upperDamperPlate.position.set(0, -0.2, 0.96);
  assemblies.gimbalAssembly.add(upperDamperPlate);

  [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].forEach(([bx, bz]) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), rubberMat);
    ball.position.set(bx, -0.28, 0.96 + bz);
    assemblies.gimbalAssembly.add(ball);
  });

  const lowerDamperPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), darkAnodizedMat);
  lowerDamperPlate.position.set(0, -0.35, 0.96);
  assemblies.gimbalAssembly.add(lowerDamperPlate);

  // Yaw Brushless Gimbal Motor Drum
  const yawMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.14, 22), titaniumMat);
  yawMotor.position.set(0, -0.44, 0.96);
  assemblies.gimbalAssembly.add(yawMotor);

  const gimbalPivot = new THREE.Group();
  gimbalPivot.position.set(0, -0.68, 1.04);
  assemblies.gimbalAssembly.add(gimbalPivot);

  // CNC Machined Yoke Bridge + Roll Motor Drum + Pitch Axis Motors
  const yokeArm = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.22), titaniumMat);
  yokeArm.position.set(0, 0.22, -0.06);
  gimbalPivot.add(yokeArm);

  const rollMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.11, 20), darkAnodizedMat);
  rollMotor.rotation.x = Math.PI / 2;
  rollMotor.position.set(0, 0.02, -0.32);
  gimbalPivot.add(rollMotor);

  [-0.3, 0.3].forEach((yx) => {
    const sideYoke = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.36, 0.18), titaniumMat);
    sideYoke.position.set(yx, 0.08, -0.02);
    gimbalPivot.add(sideYoke);

    // Brushless pitch axis encoder housing
    const pitchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 20), darkAnodizedMat);
    pitchDrum.rotation.z = Math.PI / 2;
    pitchDrum.position.set(yx + (yx > 0 ? 0.045 : -0.045), -0.01, -0.02);
    gimbalPivot.add(pitchDrum);

    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 18), titaniumMat);
    capRing.rotation.y = Math.PI / 2;
    capRing.position.set(yx + (yx > 0 ? 0.076 : -0.076), -0.01, -0.02);
    gimbalPivot.add(capRing);
  });

  // Main Sculpted Magnesium-Alloy Sensor Payload Body
  const cameraHousing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.56), darkAnodizedMat);
  cameraHousing.castShadow = true;
  gimbalPivot.add(cameraHousing);

  // Rear Thermal Finned Radiator on Camera Payload
  if (studioDetail) {
    for (let rf = 0; rf < 5; rf++) {
      const rFin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.05), brushedAluMat);
      rFin.position.set(0, -0.12 + rf * 0.06, -0.29);
      gimbalPivot.add(rFin);
    }
  }

  // Primary 4K Optical Zoom Lens Stack (Barrel + Knurled Focus Ring + Multi-Coated Sapphire Element)
  const eoBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.142, 0.22, 26), darkAnodizedMat);
  eoBarrel.rotation.x = Math.PI / 2;
  eoBarrel.position.set(-0.095, 0.0, 0.34);
  gimbalPivot.add(eoBarrel);

  const eoFocusRing = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.015, 8, 28), titaniumMat);
  eoFocusRing.position.set(-0.095, 0.0, 0.38);
  gimbalPivot.add(eoFocusRing);

  const eoGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    lensGlassMat
  );
  eoGlass.rotation.x = Math.PI / 2;
  eoGlass.position.set(-0.095, 0.0, 0.42);
  gimbalPivot.add(eoGlass);

  // FLIR Boson 640x512 Germanium Thermal Core Lens
  const irBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.094, 0.17, 22), titaniumMat);
  irBarrel.rotation.x = Math.PI / 2;
  irBarrel.position.set(0.13, 0.045, 0.32);
  gimbalPivot.add(irBarrel);

  const irGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 22), thermalLensMat);
  irGlass.rotation.x = Math.PI / 2;
  irGlass.position.set(0.13, 0.045, 0.405);
  gimbalPivot.add(irGlass);

  // 1200m Laser Rangefinder (LRF) Aperture
  const lrfBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 16), titaniumMat);
  lrfBezel.rotation.x = Math.PI / 2;
  lrfBezel.position.set(0.13, -0.095, 0.3);
  gimbalPivot.add(lrfBezel);

  const lrfLens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 14), accentGlowMat);
  lrfLens.rotation.x = Math.PI / 2;
  lrfLens.position.set(0.13, -0.095, 0.335);
  gimbalPivot.add(lrfLens);

  // =========================================================================
  // 8. FOUR SWEPT CARBON ARMS, CNC FOLDING KNUCKLES, 12-POLE BRUSHLESS MOTORS & FOLDING PROPS
  // =========================================================================
  const armSpecs = [
    { angle: Math.PI * 0.23, isFront: true, isPort: false, spinDir: 1 },
    { angle: Math.PI * 0.77, isFront: true, isPort: true, spinDir: -1 },
    { angle: -Math.PI * 0.26, isFront: false, isPort: false, spinDir: -1 },
    { angle: -Math.PI * 0.74, isFront: false, isPort: true, spinDir: 1 },
  ];

  const armLength = 3.25;
  const singleBladeGeo = createAirfoilBladeGeometry(1.62);
  const rotors = [];
  const blurDiscs = [];
  const navLeds = [];
  const armSubGroups = [];
  const motorBellGroups = [];
  const propHubGroups = [];

  armSpecs.forEach((spec) => {
    const armUnit = new THREE.Group();
    const ux = Math.cos(spec.angle);
    const uz = Math.sin(spec.angle);
    const tipX = ux * armLength;
    const tipZ = uz * armLength;
    const tipY = 0.28;

    // CNC Folding Knuckle Hinge + Quick-Lock Lever
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.4, 20), titaniumMat);
    knuckle.position.set(ux * 0.88, 0.05, uz * 0.88);
    armUnit.add(knuckle);

    const lockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.46, 12), darkAnodizedMat);
    lockPin.position.set(ux * 0.88, 0.05, uz * 0.88);
    armUnit.add(lockPin);

    // Tapered 3K Carbon Boom Tube
    const startPt = new THREE.Vector3(ux * 0.88, 0.05, uz * 0.88);
    const endPt = new THREE.Vector3(tipX, tipY, tipZ);
    const boomVec = new THREE.Vector3().subVectors(endPt, startPt);
    const boomLen = boomVec.length();

    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.145, boomLen, 18), carbonMat);
    boom.position.copy(startPt).addScaledVector(boomVec, 0.5);
    boom.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), boomVec.clone().normalize());
    boom.castShadow = true;
    armUnit.add(boom);

    // In-Arm Finned ESC Cooling Collar
    const escCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.48, 16), darkAnodizedMat);
    escCollar.position.copy(startPt).addScaledVector(boomVec, 0.56);
    escCollar.quaternion.copy(boom.quaternion);
    armUnit.add(escCollar);

    // Motor Mount Base Pod
    const motorPod = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.22, 24), darkAnodizedMat);
    motorPod.position.set(tipX, tipY - 0.02, tipZ);
    motorPod.castShadow = true;
    armUnit.add(motorPod);

    // Central Stainless Steel Motor Shaft & Top Ball Bearing
    const motorShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.44, 14), titaniumMat);
    motorShaft.position.set(tipX, tipY + 0.24, tipZ);
    armUnit.add(motorShaft);

    // 12-POLE WOUND COPPER STATOR COILS (Real brushless motor internals!)
    if (studioDetail) {
      const statorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 18), darkAnodizedMat);
      statorCore.position.set(tipX, tipY + 0.16, tipZ);
      armUnit.add(statorCore);

      const coilGeo = new THREE.BoxGeometry(0.072, 0.15, 0.11);
      for (let p = 0; p < 12; p++) {
        const pa = (p / 12) * Math.PI * 2;
        const coil = new THREE.Mesh(coilGeo, copperStatorMat);
        coil.position.set(tipX + Math.cos(pa) * 0.205, tipY + 0.16, tipZ + Math.sin(pa) * 0.205);
        coil.rotation.y = -pa;
        armUnit.add(coil);
      }
    } else {
      const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.17, 18), copperStatorMat);
      stator.position.set(tipX, tipY + 0.16, tipZ);
      armUnit.add(stator);
    }

    // Separate Explodable CNC Vented Outrunner Motor Bell (lifts off the copper coils!)
    const motorBellGroup = new THREE.Group();
    motorBellGroup.position.set(tipX, tipY + 0.26, tipZ);

    const bellOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 26, 1, true), titaniumMat);
    bellOuter.castShadow = true;
    motorBellGroup.add(bellOuter);

    const bellCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.055, 26), darkAnodizedMat);
    bellCrown.position.y = 0.11;
    motorBellGroup.add(bellCrown);

    // Cooling spokes on top of bell crown
    if (studioDetail) {
      for (let s = 0; s < 6; s++) {
        const sa = (s / 6) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.045), titaniumMat);
        spoke.position.set(Math.cos(sa) * 0.15, 0.13, Math.sin(sa) * 0.15);
        spoke.rotation.y = -sa;
        motorBellGroup.add(spoke);
      }
      // Internal neodymium arc magnet lining visible from below when exploded
      const magnetRing = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.16, 20, 1, true), brushedAluMat);
      magnetRing.material = brushedAluMat.clone();
      magnetRing.material.side = THREE.BackSide;
      motorBellGroup.add(magnetRing);
    }
    armUnit.add(motorBellGroup);
    motorBellGroups.push({ group: motorBellGroup, baseY: tipY + 0.26 });

    // Swept Carbon Prop Guard Arc
    const guardArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.68, 0.032, 8, 28, Math.PI * 1.15),
      carbonMat
    );
    guardArc.rotation.x = Math.PI / 2;
    guardArc.rotation.z = -spec.angle - Math.PI * 0.575;
    guardArc.position.set(tipX, tipY + 0.38, tipZ);
    armUnit.add(guardArc);

    // Port (Red) / Starboard (Green) Aviation Navigation Beacon beneath Motor Pod
    const ledColor = spec.isPort ? 0xf43f5e : 0x10b981;
    const navLedMat = new THREE.MeshBasicMaterial({ color: ledColor });
    const navLed = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), navLedMat);
    navLed.position.set(tipX, tipY - 0.16, tipZ);
    armUnit.add(navLed);
    navLeds.push({ mesh: navLed, mat: navLedMat, defaultColor: ledColor });

    // Separate Explodable Quick-Release Folding Carbon Propeller Hub
    const rotorHubGroup = new THREE.Group();
    rotorHubGroup.position.set(tipX, tipY + 0.44, tipZ);

    const hubClamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.17), darkAnodizedMat);
    rotorHubGroup.add(hubClamp);

    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.19, 20), titaniumMat);
    spinner.position.y = 0.095;
    rotorHubGroup.add(spinner);

    // Two opposing swept carbon folding blades with pivot bolts & safety tip stripes
    [0, Math.PI].forEach((rotY) => {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = rotY;

      const pivotBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.095, 10), titaniumMat);
      pivotBolt.position.set(0.18, 0.01, 0);
      bladePivot.add(pivotBolt);

      const bladeMesh = new THREE.Mesh(singleBladeGeo, propBladeMat);
      bladeMesh.castShadow = true;
      bladePivot.add(bladeMesh);

      const tipStripe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.11), accentGlowMat);
      tipStripe.position.set(1.48, 0.0, 0);
      bladePivot.add(tipStripe);

      rotorHubGroup.add(bladePivot);
    });

    const blurMat = new THREE.MeshBasicMaterial({
      map: blurTex,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(1.64, 36), blurMat);
    blurDisc.rotation.x = -Math.PI / 2;
    blurDisc.position.y = 0.014;
    rotorHubGroup.add(blurDisc);

    armUnit.add(rotorHubGroup);
    assemblies.armsGroup.add(armUnit);

    rotors.push({ group: rotorHubGroup, spinDir: spec.spinDir });
    blurDiscs.push(blurMat);
    armSubGroups.push({ group: armUnit, dirX: ux, dirZ: uz });
    propHubGroups.push({ group: rotorHubGroup, baseY: tipY + 0.44 });
  });

  // =========================================================================
  // 9. FORWARD-SWEPT CARBON-FIBER T-SKID LANDING GEAR & DOWNWARD ALTIMETER POD
  // =========================================================================
  [-1.02, 1.02].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 2.9, 14), carbonMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -1.3, 0.02);
    skid.castShadow = true;
    assemblies.landingGear.add(skid);

    // Shock-absorbing rubber end boots
    [-1.45, 1.45].forEach((ez) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.16, 12), rubberMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(sx, -1.3, ez);
      assemblies.landingGear.add(cap);
    });

    // Angled carbon struts + CNC T-joint clamps
    [-0.68, 0.68].forEach((sz) => {
      const topPt = new THREE.Vector3(sx * 0.62, -0.14, sz * 0.72);
      const botPt = new THREE.Vector3(sx, -1.28, sz);
      const v = new THREE.Vector3().subVectors(botPt, topPt);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, v.length(), 12), carbonMat);
      strut.position.copy(topPt).addScaledVector(v, 0.5);
      strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
      assemblies.landingGear.add(strut);

      const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 12), titaniumMat);
      clamp.rotation.x = Math.PI / 2;
      clamp.position.set(sx, -1.28, sz);
      assemblies.landingGear.add(clamp);
    });
  });

  // Belly Downward Ultrasonic + Optical-Flow Hover Altimeter Pod
  if (studioDetail) {
    const altPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.52), darkAnodizedMat);
    altPod.position.set(0, -0.22, -0.18);
    assemblies.landingGear.add(altPod);

    [-0.1, 0.1].forEach((ax) => {
      const sonar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 18), brushedAluMat);
      sonar.position.set(ax, -0.28, -0.1);
      assemblies.landingGear.add(sonar);
    });

    const flowLens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 16), lensGlassMat);
    flowLens.position.set(0, -0.28, -0.3);
    assemblies.landingGear.add(flowLens);
  }

  // =========================================================================
  // 10. SUBTLE CAD EXPLODE AXIS ALIGNMENT GUIDES (Studio Detail Mode Only)
  // =========================================================================
  if (studioDetail) {
    const addGuideLine = (p1, p2) => {
      const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const mat = new THREE.LineDashedMaterial({
        color: 0x38bdf8,
        dashSize: 0.14,
        gapSize: 0.1,
        transparent: true,
        opacity: 0,
      });
      const line = new THREE.Line(geo, mat);
      line.computeLineDistances();
      assemblies.explodeGuides.add(line);
      explodeGuideMats.push(mat);
    };

    // Vertical main avionics stack axis
    addGuideLine(new THREE.Vector3(0, -1.4, 0.12), new THREE.Vector3(0, 4.1, 0.12));
    // Rear battery slide axis
    addGuideLine(new THREE.Vector3(0, 0.08, -0.9), new THREE.Vector3(0, 0.08, -3.7));
    // Forward gimbal axis
    addGuideLine(new THREE.Vector3(0, -0.25, 0.96), new THREE.Vector3(0, -1.5, 1.9));
    // Four radial arm axes
    armSpecs.forEach((spec) => {
      const ux = Math.cos(spec.angle);
      const uz = Math.sin(spec.angle);
      addGuideLine(
        new THREE.Vector3(ux * 0.9, 0.15, uz * 0.9),
        new THREE.Vector3(ux * 4.4, 0.35, uz * 4.4)
      );
    });
  }

  // =========================================================================
  // 11. VOLUMETRIC SHADER DOWNWARD LIDAR / SEARCHLIGHT CONE
  // =========================================================================
  let laserCone = null;
  let coneMat = null;
  if (includeSensorCone) {
    const cone = createVolumetricScanCone({
      radius: 2.5,
      height: 11.0,
      color: accentColor,
      opacity: 0.28,
    });
    laserCone = cone.mesh;
    coneMat = cone.material;
    laserCone.position.set(0, -0.58, 0.75);
    root.add(laserCone);
  }

  // =========================================================================
  // ANIMATION, EXPLODED KINEMATICS & COMPONENT ANCHOR PROJECTION HELPERS
  // =========================================================================
  let currentExplode = 0;

  function updateRotors(delta, throttle = 1.0, elapsedTime = 0) {
    const clamped = Math.max(0, Math.min(1.5, throttle));
    const angularStep = clamped * 44.0 * delta;
    rotors.forEach((r) => {
      r.group.rotation.y += r.spinDir * angularStep;
    });
    const blurOpacity = clamped > 0.18 ? Math.min(0.72, clamped * 0.54) : 0;
    blurDiscs.forEach((m) => {
      m.opacity = blurOpacity;
    });

    // Subtle internal motion: spinning LiDAR optical prism & Orin cooling blower
    if (lidarSpinner) {
      lidarSpinner.rotation.y += delta * 5.2;
    }
    if (orinFanGroup) {
      orinFanGroup.rotation.y -= delta * 18.0;
    }

    if (coneMat?.uniforms?.uTime) {
      coneMat.uniforms.uTime.value = elapsedTime;
    }
  }

  function setExplodeFactor(factor) {
    const f = Math.max(0, Math.min(1, factor));
    currentExplode = f;

    // Layered aerospace CAD explosion along true assembly axes
    assemblies.pdbModule.position.y = f * 0.42;
    assemblies.computeStack.position.y = f * 1.15;
    assemblies.canopy.position.y = f * 2.02;
    assemblies.lidarModule.position.y = f * 3.08;

    // 6-Cell LiPo stack separates cleanly out of its outer armor shell
    assemblies.batteryCells.position.z = -f * 0.95;
    assemblies.batteryShell.position.z = -f * 2.15;

    // Gimbal translates forward & down; Landing gear drops cleanly beneath
    assemblies.gimbalAssembly.position.y = -f * 1.02;
    assemblies.gimbalAssembly.position.z = f * 0.92;
    assemblies.landingGear.position.y = -f * 1.32;

    // Arms slide outward radially AND motor bells + prop hubs lift off 12-pole copper stators!
    armSubGroups.forEach((a, idx) => {
      a.group.position.x = a.dirX * f * 1.08;
      a.group.position.z = a.dirZ * f * 1.08;

      if (studioDetail) {
        motorBellGroups[idx].group.position.y = motorBellGroups[idx].baseY + f * 0.68;
        propHubGroups[idx].group.position.y = propHubGroups[idx].baseY + f * 1.35;
      }
    });

    // Fade in subtle CAD axis guide lines when expanded
    const guideOpacity = f > 0.06 ? Math.min(0.38, (f - 0.06) * 0.5) : 0;
    for (let i = 0; i < explodeGuideMats.length; i++) {
      explodeGuideMats[i].opacity = guideOpacity;
    }
  }

  // Local-space anchor positions for each major hardware subsystem (updated dynamically with explodeFactor)
  const _anchorLocal = new THREE.Vector3();
  function getComponentWorldAnchor(componentId, outVec) {
    const f = currentExplode;
    switch (componentId) {
      case 'lidar':
        _anchorLocal.set(0, 1.02 + f * 3.08, 0.22);
        break;
      case 'canopy':
        _anchorLocal.set(0.45, 0.55 + f * 2.02, 0.2);
        break;
      case 'compute':
        _anchorLocal.set(-0.32, 0.42 + f * 1.15, 0.3);
        break;
      case 'pdb':
        _anchorLocal.set(0.55, 0.16 + f * 0.42, 0.35);
        break;
      case 'battery':
        _anchorLocal.set(0, 0.15, -1.25 - f * 1.35);
        break;
      case 'propulsion': {
        const ux = Math.cos(Math.PI * 0.23);
        const uz = Math.sin(Math.PI * 0.23);
        _anchorLocal.set(
          ux * (armLength + f * 1.08),
          0.48 + f * 0.72,
          uz * (armLength + f * 1.08)
        );
        break;
      }
      case 'gimbal':
        _anchorLocal.set(0, -0.68 - f * 1.02, 1.25 + f * 0.92);
        break;
      case 'landing':
        _anchorLocal.set(-1.0, -1.25 - f * 1.32, 0.2);
        break;
      default:
        _anchorLocal.set(0, 0, 0);
    }
    return outVec.copy(_anchorLocal).applyMatrix4(root.matrixWorld);
  }

  function setGimbalPitch(degrees) {
    gimbalPivot.rotation.x = THREE.MathUtils.degToRad(degrees);
  }

  function setFinish(finishKey) {
    const spec = DRONE_FINISHES[finishKey] || DRONE_FINISHES.GRAPHITE;
    canopyMat.color.setHex(spec.canopyColor);
    canopyMat.roughness = spec.canopyRoughness;
    canopyMat.metalness = spec.canopyMetalness;
    accentGlowMat.color.setHex(spec.accentColor);
    accentGlowMat.emissive.setHex(spec.accentColor);
    if (coneMat?.uniforms?.uColor) coneMat.uniforms.uColor.value.setHex(spec.accentColor);
  }

  function setAccentColor(hex) {
    accentGlowMat.color.setHex(hex);
    accentGlowMat.emissive.setHex(hex);
    if (coneMat?.uniforms?.uColor) coneMat.uniforms.uColor.value.setHex(hex);
  }

  function setFailureState(failed) {
    navLeds.forEach((n) => {
      n.mat.color.setHex(failed ? 0xf43f5e : n.defaultColor);
    });
    batteryLedMat.color.setHex(failed ? 0xf43f5e : 0x10b981);
    if (coneMat?.uniforms?.uOpacity) coneMat.uniforms.uOpacity.value = failed ? 0 : 0.28;
  }

  return {
    group: root,
    rotors,
    blurDiscs,
    laserCone,
    coneMat,
    accentGlowMat,
    updateRotors,
    setExplodeFactor,
    getComponentWorldAnchor,
    setGimbalPitch,
    setFinish,
    setAccentColor,
    setFailureState,
  };
}
