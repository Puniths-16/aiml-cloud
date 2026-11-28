import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Play, Pause, RotateCcw, ChevronDown, ChevronUp, Layers, Compass, AlertTriangle, Camera, Maximize2, Minimize2, Tag
} from 'lucide-react';
import { createAeroMindDrone, DRONE_FINISHES, DRONE_COMPONENTS } from '../three/createDroneModel';
import {
  detectSoftwareWebGL,
  createAerospaceRenderer,
  applyStudioEnvironment,
  addAerospaceLighting,
  createAtmosphericSkyDome,
  scheduleFrame,
  cancelScheduledFrame,
  createContactShadow,
} from '../three/studioScene';

const STUDIO_CAMERAS = {
  HERO:     { label: '3/4 Hero',  azimuth: 0.68, elevation: 0.30, radius: 10.6, lookY: 2.2 },
  EXPLODED: { label: 'Teardown',  azimuth: 0.74, elevation: 0.26, radius: 13.8, lookY: 2.95 },
  GIMBAL:   { label: 'Gimbal',    azimuth: 0.34, elevation: 0.04, radius: 5.6,  lookY: 1.45 },
  TOP:      { label: 'Blueprint', azimuth: 0.0,  elevation: 1.38, radius: 11.4, lookY: 2.1 },
  PROFILE:  { label: 'Profile',   azimuth: 1.57, elevation: 0.14, radius: 9.8,  lookY: 2.2 },
};

const FORMATION_PRESETS = {
  V_FORMATION: {
    name: 'Tactical V-Formation',
    shortLabel: 'Tactical V',
    coords: [
      { id: 1, x: 0, y: 12, z: 12, label: 'D1' },
      { id: 2, x: -10, y: 13, z: 4, label: 'D2' },
      { id: 3, x: 10, y: 13, z: 4, label: 'D3' },
      { id: 4, x: -20, y: 14, z: -4, label: 'D4' },
      { id: 5, x: 20, y: 14, z: -4, label: 'D5' },
      { id: 6, x: -30, y: 15, z: -12, label: 'D6' },
      { id: 7, x: 30, y: 15, z: -12, label: 'D7' },
      { id: 8, x: 0, y: 16, z: -16, label: 'D8' },
    ],
  },
  CIRCLE_PERIMETER: {
    name: '360° Perimeter Ring',
    shortLabel: 'Perimeter',
    coords: Array.from({ length: 8 }, (_, idx) => {
      const a = (idx * Math.PI) / 4;
      return {
        id: idx + 1,
        x: 22 * Math.cos(a),
        y: 13.5 + (idx % 2) * 0.6,
        z: 22 * Math.sin(a),
        label: `D${idx + 1}`,
      };
    }),
  },
  GRID_SWEEP: {
    name: 'Parallel Search Grid',
    shortLabel: 'Grid Sweep',
    coords: [
      { id: 1, x: -24, y: 12.5, z: 14, label: 'D1' },
      { id: 2, x: -8, y: 13.5, z: 14, label: 'D2' },
      { id: 3, x: 8, y: 13.5, z: 14, label: 'D3' },
      { id: 4, x: 24, y: 12.5, z: 14, label: 'D4' },
      { id: 5, x: -24, y: 14.5, z: -10, label: 'D5' },
      { id: 6, x: -8, y: 14.5, z: -10, label: 'D6' },
      { id: 7, x: 8, y: 14.5, z: -10, label: 'D7' },
      { id: 8, x: 24, y: 14.5, z: -10, label: 'D8' },
    ],
  },
  DISPERSED_SEARCH: {
    name: 'MAPPO Dispersed Recon',
    shortLabel: 'Dispersed',
    coords: [
      { id: 1, x: 0, y: 12, z: 4, label: 'D1' },
      { id: 2, x: -16, y: 15, z: 12, label: 'D2' },
      { id: 3, x: 18, y: 11, z: 10, label: 'D3' },
      { id: 4, x: -28, y: 13.5, z: -8, label: 'D4' },
      { id: 5, x: 28, y: 16, z: -6, label: 'D5' },
      { id: 6, x: -12, y: 12, z: -20, label: 'D6' },
      { id: 7, x: 14, y: 14, z: -18, label: 'D7' },
      { id: 8, x: 2, y: 10, z: -24, label: 'D8' },
    ],
  },
};

const INITIAL_DRONES_DATA = [
  { id: 1, name: 'D1-Alpha', task: 'Swarm Command', battery: 97, alt: 18.2, speed: 4.8, rpm: 8420, status: 'Nominal', role: 'Avionics Lead' },
  { id: 2, name: 'D2-Bravo', task: 'Survivor Sweep', battery: 93, alt: 21.4, speed: 5.1, rpm: 8550, status: 'Nominal', role: 'Thermal EO/IR' },
  { id: 3, name: 'D3-Charlie', task: 'Wildfire Perimeter', battery: 89, alt: 15.6, speed: 4.2, rpm: 8300, status: 'Nominal', role: 'Hazard Border' },
  { id: 4, name: 'D4-Delta', task: 'Structural Recon', battery: 95, alt: 19.8, speed: 4.9, rpm: 8480, status: 'Nominal', role: '3D LiDAR' },
  { id: 5, name: 'D5-Echo', task: 'Evac Corridor', battery: 91, alt: 23.5, speed: 5.3, rpm: 8600, status: 'Nominal', role: 'Route Scout' },
  { id: 6, name: 'D6-Foxtrot', task: 'Plume Tracking', battery: 96, alt: 17.1, speed: 4.7, rpm: 8390, status: 'Nominal', role: 'Air Quality' },
  { id: 7, name: 'D7-Golf', task: 'Ortho Mapping', battery: 86, alt: 22.0, speed: 4.4, rpm: 8250, status: 'Nominal', role: 'Photogrammetry' },
  { id: 8, name: 'D8-Hotel', task: 'Mesh Relay', battery: 98, alt: 13.4, speed: 3.9, rpm: 8120, status: 'Nominal', role: 'Comms Backhaul' },
];

const _targetVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _emPos = new THREE.Vector3(-24, 3.0, -10);

function createStudioTurntableTexture(maxAnisotropy = 8) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  bg.addColorStop(0, '#161e2e');
  bg.addColorStop(0.55, '#0d1320');
  bg.addColorStop(1, '#080c14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Calibrated precision degree ticks
  ctx.save();
  ctx.translate(cx, cy);
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const r0 = isMajor ? 428 : 444;
    const r1 = 466;
    ctx.strokeStyle = isMajor ? 'rgba(186, 230, 253, 0.45)' : 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = isMajor ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rad) * r0, Math.sin(rad) * r0);
    ctx.lineTo(Math.cos(rad) * r1, Math.sin(rad) * r1);
    ctx.stroke();
  }

  // Concentric technical reference circles
  [160, 290, 415, 474].forEach((r, idx) => {
    ctx.strokeStyle = idx === 3 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = idx === 3 ? 3 : 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Subtle crosshairs
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-410, 0);
  ctx.lineTo(410, 0);
  ctx.moveTo(0, -410);
  ctx.lineTo(0, 410);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSwarmAlpineRidge(maxAnisotropy = 8) {
  const geo = new THREE.PlaneGeometry(170, 170, 72, 72);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color(0x0b1220);
  const cMid = new THREE.Color(0x162235);
  const cHigh = new THREE.Color(0x283952);
  const cLine = new THREE.Color(0x38bdf8);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    const ridge =
      Math.sin(x * 0.055) * Math.cos(z * 0.05) * 4.2 +
      Math.cos(x * 0.025 + z * 0.03) * 3.1 +
      THREE.MathUtils.smoothstep(dist, 36, 82) * 14.0;
    const h = -6.5 + ridge;
    pos.setY(i, h);

    const t = THREE.MathUtils.clamp((h + 10) / 18, 0, 1);
    if (t < 0.5) tmp.lerpColors(cLow, cMid, t * 2);
    else tmp.lerpColors(cMid, cHigh, (t - 0.5) * 2);

    if (Math.abs(((h + 20) % 2.4) - 1.2) < 0.09) {
      tmp.lerp(cLine, 0.34);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.14,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  if (maxAnisotropy > 1) mesh.userData.anisotropy = maxAnisotropy;
  return mesh;
}

export default function AnimatedDroneHero({ onExploreCaseStudy }) {
  const mountRef = useRef(null);

  const [viewMode, setViewMode] = useState('STUDIO');
  const [cameraPreset, setCameraPreset] = useState('HERO');
  const [activeFormation, setActiveFormation] = useState('V_FORMATION');
  const [selectedDroneId, setSelectedDroneId] = useState(1);
  const [isRotating, setIsRotating] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [finish, setFinish] = useState('GRAPHITE');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [showLabels, setShowLabels] = useState(true);
  const [focusedComponentId, setFocusedComponentId] = useState('compute');
  const [throttle, setThrottle] = useState(0.85);
  const [gimbalPitch, setGimbalPitch] = useState(-15);
  const [activeFailure, setActiveFailure] = useState(null);
  const [webglLost, setWebglLost] = useState(false);

  const [fleetStats, setFleetStats] = useState({
    airborne: 8,
    completion: 46.2,
    avgBattery: 92.8,
    collisions: 0,
    targetsFound: 8,
  });

  const [dronesData, setDronesData] = useState(INITIAL_DRONES_DATA);

  const controlsRef = useRef({
    viewMode: 'STUDIO',
    isRotating: true,
    finish: 'GRAPHITE',
    explodeTarget: 0,
    explodeCurrent: 0,
    showLabels: true,
    throttle: 0.85,
    gimbalTarget: -15,
    gimbalCurrent: -15,
    formationCoords: FORMATION_PRESETS.V_FORMATION.coords,
    camTarget: { ...STUDIO_CAMERAS.HERO },
    camTransitioning: false,
  });

  const heroDroneRef = useRef(null);
  const swarmDronesRef = useRef([]);
  const calloutRefs = useRef({});

  useEffect(() => {
    controlsRef.current.viewMode = viewMode;
  }, [viewMode]);

  useEffect(() => {
    controlsRef.current.isRotating = isRotating;
  }, [isRotating]);

  useEffect(() => {
    controlsRef.current.finish = finish;
    if (heroDroneRef.current) heroDroneRef.current.setFinish(finish);
    swarmDronesRef.current.forEach((d) => d.model.setFinish(finish));
  }, [finish]);

  useEffect(() => {
    controlsRef.current.explodeTarget = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    controlsRef.current.showLabels = showLabels;
  }, [showLabels]);

  useEffect(() => {
    controlsRef.current.throttle = throttle;
  }, [throttle]);

  useEffect(() => {
    controlsRef.current.gimbalTarget = gimbalPitch;
  }, [gimbalPitch]);

  useEffect(() => {
    controlsRef.current.formationCoords = FORMATION_PRESETS[activeFormation].coords;
  }, [activeFormation]);

  const applyCameraPreset = (key) => {
    const preset = STUDIO_CAMERAS[key];
    if (!preset) return;
    setCameraPreset(key);
    controlsRef.current.camTarget = { ...preset };
    controlsRef.current.camTransitioning = true;
    if (key === 'GIMBAL' || key === 'TOP' || key === 'PROFILE') {
      setIsRotating(false);
    }
  };

  const handleToggleExplode = () => {
    if (explodeFactor < 0.5) {
      setExplodeFactor(1.0);
      setThrottle(0.0);
      setShowLabels(true);
      setCameraPreset('EXPLODED');
      controlsRef.current.camTarget = { ...STUDIO_CAMERAS.EXPLODED };
      controlsRef.current.camTransitioning = true;
    } else {
      setExplodeFactor(0.0);
      setThrottle(0.85);
      setCameraPreset('HERO');
      controlsRef.current.camTarget = { ...STUDIO_CAMERAS.HERO };
      controlsRef.current.camTransitioning = true;
    }
  };

  const handleFocusComponent = (comp) => {
    setFocusedComponentId(comp.id);
    if (explodeFactor < 0.7) {
      setExplodeFactor(0.95);
      setThrottle(0.0);
      setShowLabels(true);
    }
    setIsRotating(false);
    setCameraPreset('EXPLODED');
    controlsRef.current.camTarget = { ...comp.camera };
    controlsRef.current.camTransitioning = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a12);
    scene.fog = new THREE.FogExp2(0x09101d, 0.0046);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 650);
    camera.position.set(8.2, 4.9, 9.8);

    const renderer = createAerospaceRenderer(width, height, isSoftwareGl);
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    container.appendChild(renderer.domElement);

    const envTarget = applyStudioEnvironment(scene, renderer, 1.12);
    addAerospaceLighting(scene, {
      keyPosition: [24, 34, 22],
      shadowExtent: 34,
      shadowFar: 140,
      isSoftwareGl,
      studioSoftboxes: true,
    });

    // Atmospheric twilight studio cyclorama sky dome
    const skyDome = createAtmosphericSkyDome({
      radius: 420,
      zenithColor: 0x050811,
      horizonColor: 0x132036,
      glowColor: 0x26446b,
      bottomColor: 0x04060b,
    });
    scene.add(skyDome);

    // 1. STUDIO INSPECTION GROUP
    const studioGroup = new THREE.Group();
    scene.add(studioGroup);

    const heroModel = createAeroMindDrone({
      accentColor: 0x38bdf8,
      finish: controlsRef.current.finish,
      scale: 1.18,
      includeSensorCone: false,
      studioDetail: true,
      isSoftwareGl,
      maxAnisotropy,
    });
    heroModel.group.position.set(0, 2.3, 0);
    studioGroup.add(heroModel.group);
    heroDroneRef.current = heroModel;

    // Calibrated Metallic Studio Turntable Deck
    const turntableTex = createStudioTurntableTexture(maxAnisotropy);
    const turntableTop = new THREE.Mesh(
      new THREE.CylinderGeometry(6.0, 6.25, 0.26, 72),
      [
        new THREE.MeshStandardMaterial({ color: 0x161f2f, roughness: 0.35, metalness: 0.72 }),
        new THREE.MeshStandardMaterial({ map: turntableTex, roughness: 0.48, metalness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x080c14, roughness: 0.85, metalness: 0.1 }),
      ]
    );
    turntableTop.position.y = -0.15;
    turntableTop.receiveShadow = true;
    studioGroup.add(turntableTop);

    // Brushed outer bezel collar
    const bezelCollar = new THREE.Mesh(
      new THREE.TorusGeometry(6.06, 0.045, 12, 72),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.88 })
    );
    bezelCollar.rotation.x = Math.PI / 2;
    bezelCollar.position.y = -0.02;
    studioGroup.add(bezelCollar);

    const studioShadow = createContactShadow(4.9, 0.65);
    studioShadow.position.y = 0.008;
    studioGroup.add(studioShadow);

    // 2. SWARM FORMATION GROUP OVER SCULPTED ALPINE TERRAIN
    const swarmGroup = new THREE.Group();
    swarmGroup.visible = false;
    scene.add(swarmGroup);

    const alpineRidge = createSwarmAlpineRidge(maxAnisotropy);
    swarmGroup.add(alpineRidge);

    [18, 34].forEach((radius, rIdx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius, radius + 0.22, 72),
        new THREE.MeshBasicMaterial({
          color: rIdx === 0 ? 0x10b981 : 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -2.2;
      swarmGroup.add(ring);
    });

    // Survivor Beacon & Hazard Beacon
    const survivorBeacon = new THREE.Group();
    survivorBeacon.position.set(22, -3.2, 14);
    const survivorCore = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.5 })
    );
    survivorBeacon.add(survivorCore);
    swarmGroup.add(survivorBeacon);

    const hazardBeacon = new THREE.Group();
    hazardBeacon.position.set(-24, -3.2, -10);
    const hazardCore = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.8 })
    );
    hazardCore.position.y = 2.6;
    hazardBeacon.add(hazardCore);
    const hazardRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.3, 36),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false })
    );
    hazardRing.rotation.x = -Math.PI / 2;
    hazardRing.position.y = 0.2;
    hazardBeacon.add(hazardRing);
    swarmGroup.add(hazardBeacon);

    const droneObjects = [];
    FORMATION_PRESETS.V_FORMATION.coords.forEach((coord, i) => {
      const accentHex = i === 0 ? 0x38bdf8 : i === 2 ? 0xf59e0b : 0x10b981;
      const model = createAeroMindDrone({
        accentColor: accentHex,
        finish: controlsRef.current.finish,
        scale: 0.82,
        includeSensorCone: true,
        isSoftwareGl,
        maxAnisotropy,
      });
      model.group.position.set(coord.x, coord.y, coord.z);
      swarmGroup.add(model.group);

      const trailPoints = Array.from({ length: 24 }, () => new THREE.Vector3(coord.x, coord.y, coord.z));
      const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPoints);
      const trailLine = new THREE.Line(
        trailGeo,
        new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.36 })
      );
      swarmGroup.add(trailLine);

      droneObjects.push({
        id: coord.id,
        model,
        group: model.group,
        trailPoints,
        trailGeo,
        trailLine,
        prevPos: new THREE.Vector3(coord.x, coord.y, coord.z),
        isFailing: false,
      });
    });
    swarmDronesRef.current = droneObjects;

    const meshLinesGeo = new THREE.BufferGeometry();
    const meshLines = new THREE.LineSegments(
      meshLinesGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24 })
    );
    swarmGroup.add(meshLines);

    const interceptGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 12, 0),
      _emPos.clone(),
    ]);
    const interceptLine = new THREE.Line(
      interceptGeo,
      new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.72 })
    );
    swarmGroup.add(interceptLine);

    // 3. Smooth Damped Orbit Camera Controls
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const camState = {
      studioAzimuth: STUDIO_CAMERAS.HERO.azimuth,
      studioElevation: STUDIO_CAMERAS.HERO.elevation,
      studioRadius: STUDIO_CAMERAS.HERO.radius,
      studioLookY: STUDIO_CAMERAS.HERO.lookY,
      swarmAzimuth: 0.32,
      swarmElevation: 0.38,
      swarmRadius: 62,
      lookAtCurrent: new THREE.Vector3(0, 2.2, 0),
    };

    const onPointerDown = (e) => {
      isDragging = true;
      controlsRef.current.camTransitioning = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      if (controlsRef.current.viewMode === 'STUDIO') {
        camState.studioAzimuth -= dx * 0.007;
        camState.studioElevation = Math.max(-0.12, Math.min(1.42, camState.studioElevation + dy * 0.006));
      } else {
        camState.swarmAzimuth -= dx * 0.006;
        camState.swarmElevation = Math.max(0.14, Math.min(1.32, camState.swarmElevation + dy * 0.006));
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      controlsRef.current.camTransitioning = false;
      if (controlsRef.current.viewMode === 'STUDIO') {
        camState.studioRadius = Math.max(4.8, Math.min(19, camState.studioRadius + e.deltaY * 0.01));
      } else {
        camState.swarmRadius = Math.max(28, Math.min(108, camState.swarmRadius + e.deltaY * 0.05));
      }
    };

    const onContextLost = (e) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => setWebglLost(false);

    const domElement = renderer.domElement;
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });
    domElement.addEventListener('webglcontextlost', onContextLost);
    domElement.addEventListener('webglcontextrestored', onContextRestored);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameHandle = null;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += delta;

      const ctrl = controlsRef.current;
      const inStudio = ctrl.viewMode === 'STUDIO';
      studioGroup.visible = inStudio;
      swarmGroup.visible = !inStudio;

      if (inStudio) {
        if (ctrl.camTransitioning) {
          camState.studioAzimuth = THREE.MathUtils.damp(camState.studioAzimuth, ctrl.camTarget.azimuth, 5.5, delta);
          camState.studioElevation = THREE.MathUtils.damp(camState.studioElevation, ctrl.camTarget.elevation, 5.5, delta);
          camState.studioRadius = THREE.MathUtils.damp(camState.studioRadius, ctrl.camTarget.radius, 5.5, delta);
          camState.studioLookY = THREE.MathUtils.damp(camState.studioLookY, ctrl.camTarget.lookY, 5.5, delta);
          const err =
            Math.abs(camState.studioAzimuth - ctrl.camTarget.azimuth) +
            Math.abs(camState.studioElevation - ctrl.camTarget.elevation) +
            Math.abs(camState.studioRadius - ctrl.camTarget.radius);
          if (err < 0.015) ctrl.camTransitioning = false;
        } else if (ctrl.isRotating && !isDragging) {
          camState.studioAzimuth += delta * 0.24;
        }

        ctrl.explodeCurrent = THREE.MathUtils.damp(ctrl.explodeCurrent, ctrl.explodeTarget, 6.5, delta);
        ctrl.gimbalCurrent = THREE.MathUtils.damp(ctrl.gimbalCurrent, ctrl.gimbalTarget, 7.0, delta);

        heroModel.setExplodeFactor(ctrl.explodeCurrent);
        heroModel.setGimbalPitch(ctrl.gimbalCurrent);
        heroModel.updateRotors(delta, ctrl.throttle, elapsed);

        // Realistic subtle micro-hover stabilization when throttle > 0.15
        const hoverFactor = Math.min(1, ctrl.throttle) * (1 - ctrl.explodeCurrent * 0.85);
        heroModel.group.position.y = 2.3 + Math.sin(elapsed * 2.1) * 0.12 * hoverFactor;
        heroModel.group.rotation.z = Math.sin(elapsed * 1.4) * 0.022 * hoverFactor;
        heroModel.group.rotation.x = Math.cos(elapsed * 1.1) * 0.016 * hoverFactor;

        const targetX = Math.sin(camState.studioAzimuth) * Math.cos(camState.studioElevation) * camState.studioRadius;
        const targetY = camState.studioLookY + Math.sin(camState.studioElevation) * camState.studioRadius;
        const targetZ = Math.cos(camState.studioAzimuth) * Math.cos(camState.studioElevation) * camState.studioRadius;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 7.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 7.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 7.5, delta);

        camState.lookAtCurrent.x = THREE.MathUtils.damp(camState.lookAtCurrent.x, 0, 7.5, delta);
        camState.lookAtCurrent.y = THREE.MathUtils.damp(camState.lookAtCurrent.y, camState.studioLookY, 7.5, delta);
        camState.lookAtCurrent.z = THREE.MathUtils.damp(camState.lookAtCurrent.z, 0, 7.5, delta);
        camera.lookAt(camState.lookAtCurrent);

        // Zero-GC 3D-to-2D projection of live internal hardware callouts when exploded
        const showPins = ctrl.showLabels && ctrl.explodeCurrent > 0.22;
        if (showPins) {
          heroModel.group.updateMatrixWorld(true);
          camera.updateMatrixWorld();
          const vw = container.clientWidth || width;
          const vh = container.clientHeight || height;
          const pinOpacity = Math.min(1, (ctrl.explodeCurrent - 0.22) * 3.2);
          for (let i = 0; i < DRONE_COMPONENTS.length; i++) {
            const comp = DRONE_COMPONENTS[i];
            const el = calloutRefs.current[comp.id];
            if (!el) continue;
            heroModel.getComponentWorldAnchor(comp.id, _projVec);
            _projVec.project(camera);
            if (_projVec.z > 1) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
              continue;
            }
            const sx = (_projVec.x * 0.5 + 0.5) * vw;
            const sy = (-_projVec.y * 0.5 + 0.5) * vh;
            const inBounds = sx > 28 && sx < vw - 28 && sy > 54 && sy < vh - 120;
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
            el.style.opacity = inBounds ? pinOpacity.toFixed(2) : '0';
            el.style.pointerEvents = inBounds ? 'auto' : 'none';
          }
        } else {
          for (let i = 0; i < DRONE_COMPONENTS.length; i++) {
            const el = calloutRefs.current[DRONE_COMPONENTS[i].id];
            if (el && el.style.opacity !== '0') {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            }
          }
        }
      } else {
        for (let i = 0; i < DRONE_COMPONENTS.length; i++) {
          const el = calloutRefs.current[DRONE_COMPONENTS[i].id];
          if (el && el.style.opacity !== '0') {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          }
        }
        if (ctrl.isRotating && !isDragging) {
          camState.swarmAzimuth += delta * 0.14;
        }

        const rScale = 1 + Math.sin(elapsed * 3.0) * 0.14;
        hazardRing.scale.set(rScale, rScale, 1);

        const meshVerts = [];
        let nearestId = 1;
        let minDist = Infinity;

        droneObjects.forEach((d, idx) => {
          const target = ctrl.formationCoords[idx];
          d.prevPos.copy(d.group.position);

          if (d.isFailing) {
            d.group.position.y = THREE.MathUtils.damp(d.group.position.y, -2.0, 2.5, delta);
            d.group.rotation.z = THREE.MathUtils.damp(d.group.rotation.z, 0.35, 3.0, delta);
            d.model.updateRotors(delta, 0.06, elapsed);
          } else {
            _targetVec.set(
              target.x + Math.sin(elapsed * 0.9 + idx) * 1.35,
              target.y + Math.sin(elapsed * 1.9 + idx * 0.8) * 0.65,
              target.z + Math.cos(elapsed * 0.8 + idx) * 1.35
            );
            d.group.position.x = THREE.MathUtils.damp(d.group.position.x, _targetVec.x, 3.2, delta);
            d.group.position.y = THREE.MathUtils.damp(d.group.position.y, _targetVec.y, 3.2, delta);
            d.group.position.z = THREE.MathUtils.damp(d.group.position.z, _targetVec.z, 3.2, delta);

            const vx = (d.group.position.x - d.prevPos.x) / delta;
            const vz = (d.group.position.z - d.prevPos.z) / delta;
            d.group.rotation.z = THREE.MathUtils.damp(d.group.rotation.z, THREE.MathUtils.clamp(-vx * 0.028, -0.32, 0.32), 6.0, delta);
            d.group.rotation.x = THREE.MathUtils.damp(d.group.rotation.x, THREE.MathUtils.clamp(vz * 0.028, -0.32, 0.32), 6.0, delta);
            d.model.updateRotors(delta, 1.0, elapsed);
          }

          d.trailPoints.shift();
          d.trailPoints.push(d.group.position.clone());
          d.trailGeo.setFromPoints(d.trailPoints);

          const distToHazard = d.group.position.distanceTo(_emPos);
          if (!d.isFailing && distToHazard < minDist) {
            minDist = distToHazard;
            nearestId = d.id;
          }

          for (let j = idx + 1; j < droneObjects.length; j++) {
            const p = droneObjects[j];
            if (!d.isFailing && !p.isFailing && d.group.position.distanceTo(p.group.position) < 28) {
              meshVerts.push(
                d.group.position.x, d.group.position.y, d.group.position.z,
                p.group.position.x, p.group.position.y, p.group.position.z
              );
            }
          }
        });

        meshLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(meshVerts, 3));

        const interceptDrone = droneObjects.find((d) => d.id === nearestId);
        if (interceptDrone) {
          interceptGeo.setFromPoints([
            interceptDrone.group.position.clone(),
            new THREE.Vector3(-24, -0.6, -10),
          ]);
        }

        const targetX = Math.sin(camState.swarmAzimuth) * Math.cos(camState.swarmElevation) * camState.swarmRadius;
        const targetY = 10 + Math.sin(camState.swarmElevation) * camState.swarmRadius;
        const targetZ = Math.cos(camState.swarmAzimuth) * Math.cos(camState.swarmElevation) * camState.swarmRadius;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 6.0, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 6.0, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 6.0, delta);

        camState.lookAtCurrent.x = THREE.MathUtils.damp(camState.lookAtCurrent.x, 0, 6.0, delta);
        camState.lookAtCurrent.y = THREE.MathUtils.damp(camState.lookAtCurrent.y, 6, 6.0, delta);
        camState.lookAtCurrent.z = THREE.MathUtils.damp(camState.lookAtCurrent.z, -2, 6.0, delta);
        camera.lookAt(camState.lookAtCurrent);
      }

      renderer.render(scene, camera);
      scheduleFrame(renderer, isSoftwareGl, tick, (h) => {
        frameHandle = h;
      });
    };

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);

    const statsInterval = window.setInterval(() => {
      setFleetStats((prev) => ({
        ...prev,
        completion: Math.min(100, Number((prev.completion + 0.1).toFixed(1))),
        avgBattery: Math.max(78.0, Number((prev.avgBattery - 0.02).toFixed(1))),
      }));
    }, 2400);

    return () => {
      disposed = true;
      cancelScheduledFrame(frameHandle);
      window.clearInterval(statsInterval);
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
      domElement.removeEventListener('webglcontextlost', onContextLost);
      domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (envTarget) envTarget.dispose();
      renderer.dispose();
      if (container.contains(domElement)) container.removeChild(domElement);
    };
  }, []);

  const handleInjectFault = () => {
    setViewMode('SWARM');
    const targetId = selectedDroneId || 3;
    setActiveFailure(targetId);
    setDronesData((prev) =>
      prev.map((d) => (d.id === targetId ? { ...d, status: 'Offline', task: 'Reallocated to D4' } : d))
    );
    setFleetStats((prev) => ({ ...prev, airborne: 7 }));
    const found = swarmDronesRef.current.find((d) => d.id === targetId);
    if (found) {
      found.isFailing = true;
      found.model.setFailureState(true);
    }
  };

  const handleRestoreAll = () => {
    setActiveFailure(null);
    setDronesData(INITIAL_DRONES_DATA);
    setFleetStats((prev) => ({ ...prev, airborne: 8 }));
    swarmDronesRef.current.forEach((d) => {
      d.isFailing = false;
      d.model.setFailureState(false);
    });
  };

  const selectedDrone = dronesData.find((d) => d.id === selectedDroneId) || dronesData[0];
  const focusedComponent = DRONE_COMPONENTS.find((c) => c.id === focusedComponentId) || DRONE_COMPONENTS[2];
  const isExpanded = explodeFactor >= 0.5;

  return (
    <div className="w-full space-y-4">
      {/* Unobstructed 3D Viewport */}
      <div className="relative w-full h-[540px] sm:h-[600px] lg:h-[640px] rounded-xl overflow-hidden border border-white/[0.08] bg-[#060A12]">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Live 3D-Anchored Hardware Callout Pins (Visible only when Exploded Assembly > 22%) */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]">
          {DRONE_COMPONENTS.map((comp) => {
            const isActive = focusedComponentId === comp.id;
            return (
              <button
                key={comp.id}
                ref={(el) => {
                  calloutRefs.current[comp.id] = el;
                }}
                type="button"
                onClick={() => handleFocusComponent(comp)}
                style={{ opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
                className={`absolute top-0 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                    : 'bg-[#090D16]/95 text-slate-100 border-white/[0.2] hover:border-sky-400/70'
                }`}
              >
                <span className={isActive ? 'text-slate-900 font-bold' : 'text-sky-400'}>{comp.code}</span>
                <span className="font-sans font-medium">{comp.name.split('&')[0].trim()}</span>
              </button>
            );
          })}
        </div>

        {webglLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#060A12]/95 text-slate-200 text-sm">
            WebGL context interrupted. Reload to restore 3D viewport.
          </div>
        )}

        {/* Minimal Top-Left Mode Switcher (Zero Backdrop-Filter over WebGL) */}
        <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-[#090D16]/95 border border-white/[0.1]">
            <button
              type="button"
              onClick={() => setViewMode('STUDIO')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'STUDIO'
                  ? 'bg-slate-50 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Drone 3D Studio</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('SWARM')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'SWARM'
                  ? 'bg-slate-50 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>8-Drone Swarm</span>
            </button>
          </div>
        </div>

        {/* Minimal Top-Right Camera Hint */}
        <div className="hidden sm:flex absolute top-4 right-4 z-10 items-center gap-3 px-3 py-1.5 rounded-lg bg-[#090D16]/92 border border-white/[0.08] text-[11px] font-mono text-slate-400">
          <span>Drag to orbit · Scroll to zoom</span>
          {onExploreCaseStudy && (
            <button
              type="button"
              onClick={onExploreCaseStudy}
              className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer whitespace-nowrap pl-2 border-l border-white/[0.1]"
            >
              Open Mission Twin
            </button>
          )}
        </div>

        {/* Collapsible Bottom Control Dock */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(900px,calc(100%-2rem))] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="px-3.5 py-1 rounded-t-lg bg-[#090D16]/95 border border-b-0 border-white/[0.1] text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
          </button>

          {dockOpen && (
            <div className="w-full rounded-xl bg-[#090D16]/95 border border-white/[0.1] px-4 py-3 space-y-2.5">
              {viewMode === 'STUDIO' ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-white/[0.06]">
                    {/* Camera Presets */}
                    <div className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-slate-500 mr-0.5" />
                      {Object.entries(STUDIO_CAMERAS).map(([key, cam]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => applyCameraPreset(key)}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            cameraPreset === key
                              ? 'bg-sky-400/20 text-sky-300 border border-sky-400/40'
                              : 'text-slate-400 hover:text-slate-100 border border-transparent'
                          }`}
                        >
                          {cam.label}
                        </button>
                      ))}
                    </div>

                    {/* Finishes + Expand/Assemble + Labels + Rotate */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleExplode}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          isExpanded
                            ? 'bg-sky-400 text-slate-950'
                            : 'bg-sky-400/15 text-sky-300 border border-sky-400/40 hover:bg-sky-400/25'
                        }`}
                      >
                        {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                        <span>{isExpanded ? 'Assemble' : 'Expand Parts'}</span>
                      </button>

                      {explodeFactor > 0.2 && (
                        <button
                          type="button"
                          onClick={() => setShowLabels((s) => !s)}
                          className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                            showLabels
                              ? 'bg-white/[0.12] text-white border border-white/[0.18]'
                              : 'bg-white/[0.04] text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <Tag className="w-3 h-3" />
                          <span>Labels</span>
                        </button>
                      )}

                      <div className="flex items-center gap-1">
                        {Object.entries(DRONE_FINISHES).map(([key, spec]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setFinish(key)}
                            className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                              finish === key
                                ? 'bg-slate-50 text-slate-950 font-semibold'
                                : 'bg-white/[0.04] text-slate-400 hover:text-slate-100'
                            }`}
                          >
                            {spec.name.split(' ')[1]}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsRotating((r) => !r)}
                        className="px-2.5 py-1 rounded bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        {isRotating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        <span>{isRotating ? 'Pause' : 'Orbit'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Sliders Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Exploded Assembly</span>
                        <span className="font-mono text-sky-400 tabular">{Math.round(explodeFactor * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={explodeFactor}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setExplodeFactor(v);
                          if (v > 0.35 && throttle > 0.25) setThrottle(0);
                        }}
                      />
                    </label>

                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Rotor Throttle</span>
                        <span className="font-mono text-emerald-400 tabular">{Math.round(throttle * 8600)} RPM</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1.2"
                        step="0.02"
                        value={throttle}
                        onChange={(e) => setThrottle(parseFloat(e.target.value))}
                      />
                    </label>

                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">EO/IR Gimbal Pitch</span>
                        <span className="font-mono text-slate-200 tabular">{gimbalPitch}°</span>
                      </div>
                      <input
                        type="range"
                        min="-65"
                        max="15"
                        step="1"
                        value={gimbalPitch}
                        onChange={(e) => setGimbalPitch(parseInt(e.target.value, 10))}
                      />
                    </label>
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {Object.entries(FORMATION_PRESETS).map(([key, preset]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveFormation(key)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          activeFormation === key
                            ? 'bg-slate-50 text-slate-950 font-semibold'
                            : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                        }`}
                      >
                        {preset.shortLabel}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRotating((r) => !r)}
                      className="px-3 py-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {isRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isRotating ? 'Pause' : 'Orbit'}</span>
                    </button>
                    {activeFailure ? (
                      <button
                        type="button"
                        onClick={handleRestoreAll}
                        className="px-3 py-1.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore D{activeFailure}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleInjectFault}
                        className="px-3 py-1.5 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 hover:bg-rose-500/25 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Test Failover</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Internal Hardware Teardown Deck (Studio Mode) OR Fleet Strip (Swarm Mode) */}
      {viewMode === 'STUDIO' ? (
        <div className="space-y-3">
          <div className="panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[11px] text-sky-400">SUBSYSTEM {focusedComponent.code}</span>
                <span className="text-sm font-medium text-white">{focusedComponent.name}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                {focusedComponent.detail}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-500">Hardware Spec</div>
                <div className="font-mono text-xs text-slate-200 mt-0.5">{focusedComponent.spec}</div>
              </div>
              <button
                type="button"
                onClick={handleToggleExplode}
                className="px-3.5 py-2 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              >
                {isExpanded ? 'Reassemble Airframe' : 'Inspect All Internals'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DRONE_COMPONENTS.map((comp) => {
              const isSelected = focusedComponentId === comp.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => handleFocusComponent(comp)}
                  className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#121B2D] border-sky-400/60 text-white'
                      : 'bg-[#0B0F17] border-white/[0.07] text-slate-300 hover:border-white/[0.18] hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className={isSelected ? 'text-sky-400 font-semibold' : 'text-slate-500'}>{comp.code}</span>
                    <span className="text-[10px] text-slate-500 truncate ml-2">{comp.spec.split('·')[0].trim()}</span>
                  </div>
                  <div className="text-xs font-medium mt-1 truncate">{comp.name}</div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="panel p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">Airframe Architecture</span>
                <span className="font-mono text-[11px] text-sky-400">AeroMind X8</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                <div className="text-slate-500">Frame</div>
                <div className="text-right font-mono text-slate-200">3K Twill Carbon</div>
                <div className="text-slate-500">Optics</div>
                <div className="text-right font-mono text-slate-200">4K EO + FLIR IR</div>
                <div className="text-slate-500">Navigation</div>
                <div className="text-right font-mono text-slate-200">360° LiDAR + Dual RTK</div>
                <div className="text-slate-500">Compute</div>
                <div className="text-right font-mono text-slate-200">Jetson Orin INT8</div>
              </div>
            </div>

            <div className="panel p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">Selected Unit · {selectedDrone.name}</span>
                <span className={`font-mono text-[11px] ${selectedDrone.status === 'Nominal' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {selectedDrone.status}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs tabular">
                <div className="text-slate-500">Assignment</div>
                <div className="text-right font-mono text-slate-200 truncate">{selectedDrone.task}</div>
                <div className="text-slate-500">Altitude / Speed</div>
                <div className="text-right font-mono text-sky-400">{selectedDrone.alt} m · {selectedDrone.speed} m/s</div>
                <div className="text-slate-500">Rotor Speed</div>
                <div className="text-right font-mono text-slate-200">{selectedDrone.rpm.toLocaleString()} RPM</div>
                <div className="text-slate-500">Battery</div>
                <div className="text-right font-mono text-emerald-400">{selectedDrone.battery}%</div>
              </div>
            </div>

            <div className="panel p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">Swarm Readiness</span>
                <span className="font-mono text-[11px] text-slate-400">{FORMATION_PRESETS[activeFormation].shortLabel}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs tabular">
                <div className="text-slate-500">Fleet Airborne</div>
                <div className="text-right font-mono text-emerald-400">{fleetStats.airborne} / 8 Active</div>
                <div className="text-slate-500">Coverage</div>
                <div className="text-right font-mono text-sky-400">{fleetStats.completion}%</div>
                <div className="text-slate-500">Mean Battery</div>
                <div className="text-right font-mono text-slate-200">{fleetStats.avgBattery}%</div>
                <div className="text-slate-500">Collisions</div>
                <div className="text-right font-mono text-emerald-400">{fleetStats.collisions} Verified</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {dronesData.map((drone) => {
              const isSelected = selectedDroneId === drone.id;
              const isFailed = drone.status !== 'Nominal';
              return (
                <button
                  key={drone.id}
                  type="button"
                  onClick={() => setSelectedDroneId(drone.id)}
                  className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    isFailed
                      ? 'bg-rose-950/35 border-rose-500/45 text-rose-300'
                      : isSelected
                      ? 'bg-[#121B2D] border-sky-400/60 text-slate-50'
                      : 'bg-[#0B0F17] border-white/[0.07] text-slate-400 hover:border-white/[0.16] hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-xs tabular">
                    <span className="font-semibold">D{drone.id}</span>
                    <span className={isFailed ? 'text-rose-400' : 'text-emerald-400'}>{drone.battery}%</span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">{drone.role}</div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
