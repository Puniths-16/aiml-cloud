import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  Play, Pause, RotateCcw, AlertTriangle, Crosshair, Zap, ChevronDown, ChevronUp
} from 'lucide-react';
import { createAeroMindDrone } from '../three/createDroneModel';
import {
  detectSoftwareWebGL,
  createAerospaceRenderer,
  applyStudioEnvironment,
  addAerospaceLighting,
  createAtmosphericSkyDome,
  createDisasterTerrain,
  createAlpineEnvironmentProps,
  createHelipadTexture,
  createVolumetricScanCone,
  getMissionTerrainHeight,
  getSoftGlowSprite,
  scheduleFrame,
  cancelScheduledFrame,
} from '../three/studioScene';

const OBSTACLES_DATA = [
  { x: 60, z: 80, h: 30, w: 15, d: 15 },
  { x: 132, z: 72, h: 24, w: 18, d: 14 },
  { x: 92, z: 142, h: 34, w: 16, d: 16 },
  { x: 154, z: 146, h: 22, w: 17, d: 14 },
];

const RESTRICTED_ZONE = { x: 105, z: 105, r: 18 };

// Precomputed 3D collision boxes for all urban structures (including penthouse & mast)
const BUILDING_BOUNDS = OBSTACLES_DATA.map((obs) => {
  const baseH = getMissionTerrainHeight(obs.x, obs.z);
  return {
    x: obs.x,
    z: obs.z,
    halfW: obs.w / 2,
    halfD: obs.d / 2,
    topY: baseH - 1.0 + obs.h * 1.2 + 4.5,
  };
});

/**
 * Push any (x, z) spawn coordinate strictly outside every building avoidance buffer,
 * the restricted toxic zone buffer, and the command helipad.
 * Guarantees target clearance (19m) > building avoidance buffer (11m) + scan orbit (3.5m),
 * so no drone can ever be repelled away from its own target or get stuck.
 */
function sanitizeGroundCoord(rawX, rawZ, buildingMargin = 19, toxicMargin = 13) {
  let x = Math.max(26, Math.min(174, rawX));
  let z = Math.max(26, Math.min(174, rawZ));

  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < BUILDING_BOUNDS.length; i++) {
      const b = BUILDING_BOUNDS[i];
      const padW = b.halfW + buildingMargin;
      const padD = b.halfD + buildingMargin;
      const dx = x - b.x;
      const dz = z - b.z;
      if (Math.abs(dx) < padW && Math.abs(dz) < padD) {
        const penX = padW - Math.abs(dx);
        const penZ = padD - Math.abs(dz);
        if (penX < penZ) {
          x = b.x + (dx >= 0 ? padW : -padW);
        } else {
          z = b.z + (dz >= 0 ? padD : -padD);
        }
      }
    }

    const rdx = x - RESTRICTED_ZONE.x;
    const rdz = z - RESTRICTED_ZONE.z;
    const rd = Math.hypot(rdx, rdz);
    const minR = RESTRICTED_ZONE.r + toxicMargin;
    if (rd < minR) {
      const ang = rd > 0.01 ? Math.atan2(rdz, rdx) : 0.7;
      x = RESTRICTED_ZONE.x + Math.cos(ang) * minR;
      z = RESTRICTED_ZONE.z + Math.sin(ang) * minR;
    }

    const pdx = x - 20;
    const pdz = z - 20;
    const pd = Math.hypot(pdx, pdz);
    if (pd < 28) {
      const ang = pd > 0.01 ? Math.atan2(pdz, pdx) : 0.78;
      x = 20 + Math.cos(ang) * 28;
      z = 20 + Math.sin(ang) * 28;
    }

    x = Math.max(26, Math.min(174, x));
    z = Math.max(26, Math.min(174, z));
  }

  return [Math.round(x), Math.round(z)];
}

function createBuildingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#182233';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 18; y < 490; y += 34) {
    for (let x = 18; x < 238; x += 36) {
      const lit = ((x * 7 + y * 13) % 11) === 0;
      ctx.fillStyle = lit ? 'rgba(251, 191, 36, 0.36)' : 'rgba(9, 14, 24, 0.85)';
      ctx.fillRect(x, y, 22, 16);
    }
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.fillRect(0, y + 22, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TRAIL_LEN = 42;

export default function DroneSimulator3D({
  activeAlgorithm = 'MAPPO',
  onAlgorithmChange,
  onTelemetryUpdate,
  selectedDroneId: controlledDroneId,
  onSelectDrone,
}) {
  const mountRef = useRef(null);
  const [isRunning, setIsRunning] = useState(true);
  const [cameraMode, setCameraMode] = useState('ORBIT');
  const [dockOpen, setDockOpen] = useState(true);
  const [internalDroneId, setInternalDroneId] = useState(1);
  const selectedDroneId = controlledDroneId ?? internalDroneId;
  const setSelectedDroneId = (id) => {
    setInternalDroneId(id);
    if (onSelectDrone) onSelectDrone(id);
  };

  const [activeFailure, setActiveFailure] = useState(null);
  const [emergencyAlertToast, setEmergencyAlertToast] = useState(null);
  const [activeControlTab, setActiveControlTab] = useState('RED_ALERT');

  const [telemetry, setTelemetry] = useState({
    step: 0,
    activeDrones: 8,
    completionPct: 0.0,
    batteryAvg: 100.0,
    collisions: 0,
    targetsCompleted: 0,
    totalTargets: 20,
    totalDistance: 0,
    edgeLatency: 6.8,
  });

  const [emergencyTarget, setEmergencyTarget] = useState({
    pos: [152, 110, 4.0],
    assignedDroneId: 2,
    assignedDist: 18.4,
    assignedEta: 2.5,
    status: 'Intercepting',
    containmentProgress: 0,
    boostActive: false,
    droneDistances: [
      { id: 2, name: 'D2', dist: 18.4, eta: 2.5, battery: 99, isAssigned: true },
      { id: 1, name: 'D1', dist: 34.2, eta: 4.6, battery: 99, isAssigned: false },
      { id: 4, name: 'D4', dist: 41.0, eta: 5.5, battery: 99, isAssigned: false },
      { id: 6, name: 'D6', dist: 52.8, eta: 7.0, battery: 99, isAssigned: false },
    ],
  });

  const dronesRef = useRef([]);
  const trailsRef = useRef([]);
  const targetMeshesRef = useRef([]);
  const groundMeshRef = useRef(null);
  const emergencyMeshRef = useRef(null);
  const relocateEmergencyRef = useRef(null);
  const onTelemetryUpdateRef = useRef(onTelemetryUpdate);

  useEffect(() => {
    onTelemetryUpdateRef.current = onTelemetryUpdate;
  }, [onTelemetryUpdate]);

  const stateRef = useRef({
    step: 0,
    isRunning: true,
    cameraMode: 'ORBIT',
    algorithm: activeAlgorithm,
    selectedDroneId: 1,
    drones: [],
    targets: [],
    collisions: 0,
    totalDistance: 0,
    emergency: {
      pos: [152, 110, 4.0],
      assignedDroneId: null,
      assignedDist: 0,
      assignedEta: 0,
      status: 'Intercepting',
      containmentProgress: 0,
      boostActive: false,
      droneDistances: [],
    },
  });

  const relocateEmergency = useCallback((targetX, targetZ) => {
    const [safeX, safeZ] = sanitizeGroundCoord(targetX, targetZ, 19, 13);
    const groundY = getMissionTerrainHeight(safeX, safeZ);
    if (emergencyMeshRef.current?.group) {
      emergencyMeshRef.current.group.position.set(safeX, groundY, safeZ);
    }
    const state = stateRef.current;
    state.emergency.pos = [safeX, safeZ, groundY + 4.0];
    state.emergency.status = 'Intercepting';
    state.emergency.containmentProgress = 0;
    state.emergency.assignedDroneId = null;

    setEmergencyAlertToast(`Distress beacon relocated to X: ${safeX} m, Z: ${safeZ} m`);
    window.setTimeout(() => setEmergencyAlertToast(null), 3000);
  }, []);

  useEffect(() => {
    relocateEmergencyRef.current = relocateEmergency;
  }, [relocateEmergency]);

  useEffect(() => {
    stateRef.current.algorithm = activeAlgorithm;
  }, [activeAlgorithm]);

  useEffect(() => {
    stateRef.current.isRunning = isRunning;
  }, [isRunning]);

  useEffect(() => {
    stateRef.current.cameraMode = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    stateRef.current.selectedDroneId = selectedDroneId;
  }, [selectedDroneId]);

  const handleRandomEmergency = () => {
    relocateEmergency(32 + Math.random() * 136, 32 + Math.random() * 136);
  };

  const handleToggleSpeedBoost = () => {
    const state = stateRef.current;
    state.emergency.boostActive = !state.emergency.boostActive;
    setEmergencyTarget((prev) => ({ ...prev, boostActive: state.emergency.boostActive }));
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09111f);
    scene.fog = new THREE.FogExp2(0x0b1526, 0.0022);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 1100);
    camera.position.set(100, 115, 222);
    camera.lookAt(100, 12, 100);

    const renderer = createAerospaceRenderer(width, height, isSoftwareGl);
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    container.appendChild(renderer.domElement);

    const envTarget = applyStudioEnvironment(scene, renderer, 1.05);
    addAerospaceLighting(scene, {
      keyPosition: [145, 185, 85],
      shadowExtent: 140,
      shadowFar: 440,
      isSoftwareGl,
    });

    // Atmospheric twilight sky dome
    const skyDome = createAtmosphericSkyDome({
      radius: 520,
      zenithColor: 0x050914,
      horizonColor: 0x162844,
      glowColor: 0x2d4e78,
      bottomColor: 0x050810,
    });
    skyDome.position.set(100, 0, 100);
    scene.add(skyDome);

    // Sculpted 3D Alpine Valley Terrain with Elevation Contours
    const terrainMesh = createDisasterTerrain(maxAnisotropy);
    scene.add(terrainMesh);
    groundMeshRef.current = terrainMesh;

    // Instanced Pine Forest & Basalt Boulders seated flush on terrain
    const envProps = createAlpineEnvironmentProps(
      OBSTACLES_DATA.map((o) => ({ x: o.x, z: o.z, r: Math.max(o.w, o.d) * 0.7 })),
      isSoftwareGl
    );
    scene.add(envProps);

    // Command Base Helipad at (20, 20)
    const padY = getMissionTerrainHeight(20, 20);
    const padTex = createHelipadTexture(maxAnisotropy);
    const baseDeck = new THREE.Mesh(
      new THREE.BoxGeometry(24, 1.2, 24),
      [
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.3 }),
        new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.62, metalness: 0.25 }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.3 }),
      ]
    );
    baseDeck.position.set(20, padY + 0.45, 20);
    baseDeck.receiveShadow = true;
    scene.add(baseDeck);

    // 4 Corner Helipad Strobe Lights
    [[-10.5, -10.5], [10.5, -10.5], [-10.5, 10.5], [10.5, 10.5]].forEach(([cx, cz]) => {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      lamp.position.set(20 + cx, padY + 1.25, 20 + cz);
      scene.add(lamp);
    });

    // Architectural Multi-Story Urban Structures
    const bldgTex = createBuildingTexture();
    const bldgMat = new THREE.MeshStandardMaterial({
      map: bldgTex,
      roughness: 0.74,
      metalness: 0.26,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x101826, roughness: 0.85, metalness: 0.2 });
    const obstructionLightMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    OBSTACLES_DATA.forEach((obs) => {
      const baseH = getMissionTerrainHeight(obs.x, obs.z);
      const bGroup = new THREE.Group();
      bGroup.position.set(obs.x, baseH - 1.0, obs.z);

      const mainTower = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.h, obs.d),
        [bldgMat, bldgMat, roofMat, roofMat, bldgMat, bldgMat]
      );
      mainTower.position.y = obs.h / 2;
      mainTower.castShadow = !isSoftwareGl;
      mainTower.receiveShadow = true;
      bGroup.add(mainTower);

      const penthouse = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w * 0.56, obs.h * 0.2, obs.d * 0.56),
        roofMat
      );
      penthouse.position.y = obs.h + obs.h * 0.1;
      bGroup.add(penthouse);

      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 4.2, 8),
        roofMat
      );
      mast.position.y = obs.h + obs.h * 0.2 + 2.0;
      bGroup.add(mast);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), obstructionLightMat);
      beacon.position.y = obs.h + obs.h * 0.2 + 4.2;
      bGroup.add(beacon);

      scene.add(bGroup);
    });

    // Restricted Toxic Plume Airspace Boundary
    const rzY = getMissionTerrainHeight(RESTRICTED_ZONE.x, RESTRICTED_ZONE.z);
    const rzCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(RESTRICTED_ZONE.r, RESTRICTED_ZONE.r, 36, 36, 1, true),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(0xf43f5e) } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float fade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
            float stripes = smoothstep(0.45, 0.55, fract(vUv.y * 10.0));
            gl_FragColor = vec4(uColor, fade * (0.08 + stripes * 0.08));
          }
        `,
      })
    );
    rzCylinder.position.set(RESTRICTED_ZONE.x, rzY + 18, RESTRICTED_ZONE.z);
    scene.add(rzCylinder);

    // Persistent Volumetric Emergency Distress Beacon (strictly outside all avoidance buffers)
    const [initEmX, initEmZ] = sanitizeGroundCoord(152, 110, 19, 13);
    const emY = getMissionTerrainHeight(initEmX, initEmZ);
    stateRef.current.emergency.pos = [initEmX, initEmZ, emY + 4.0];

    const emGroup = new THREE.Group();
    emGroup.position.set(initEmX, emY, initEmZ);

    const emCore = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 20, 20),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      })
    );
    emCore.position.y = 2.6;
    emGroup.add(emCore);

    const emShaft = createVolumetricScanCone({
      radius: 4.5,
      height: 55,
      color: 0xf43f5e,
      opacity: 0.34,
    });
    emShaft.mesh.rotation.x = Math.PI;
    emShaft.mesh.position.y = 0.5;
    emGroup.add(emShaft.mesh);

    const ring1Mesh = new THREE.Mesh(
      new THREE.RingGeometry(3.0, 3.9, 40),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
    );
    ring1Mesh.rotation.x = -Math.PI / 2;
    ring1Mesh.position.y = 0.35;
    emGroup.add(ring1Mesh);

    const emLight = new THREE.PointLight(0xf43f5e, 18, 45);
    emLight.position.set(0, 6, 0);
    emGroup.add(emLight);

    scene.add(emGroup);
    emergencyMeshRef.current = { group: emGroup, core: emCore, shaftMat: emShaft.material, ring1: ring1Mesh };

    // Pre-allocated zero-GC laser & telemetry rays buffers
    const laserBuf = new Float32Array(2 * 3);
    const laserGeo = new THREE.BufferGeometry();
    laserGeo.setAttribute('position', new THREE.BufferAttribute(laserBuf, 3));
    const laserLine = new THREE.Line(
      laserGeo,
      new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.85 })
    );
    laserLine.frustumCulled = false;
    scene.add(laserLine);

    const raysBuf = new Float32Array(8 * 2 * 3);
    const raysGeo = new THREE.BufferGeometry();
    raysGeo.setAttribute('position', new THREE.BufferAttribute(raysBuf, 3));
    const raysLine = new THREE.LineSegments(
      raysGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14 })
    );
    raysLine.frustumCulled = false;
    scene.add(raysLine);

    // 20 Grounded Disaster Targets (evenly distributed & verified outside every building/toxic buffer)
    const targets = [];
    const targetMeshes = [];
    const fireEmberCenters = [];
    const targetDefs = [
      { type: 'PERSON', label: 'Survivor Beacon', color: 0x10b981, priority: 90 },
      { type: 'FIRE', label: 'Wildfire Hotspot', color: 0xf97316, priority: 95 },
      { type: 'BUILDING', label: 'Damaged Structure', color: 0xf59e0b, priority: 70 },
      { type: 'ROAD_BLOCK', label: 'Blocked Route', color: 0x38bdf8, priority: 60 },
    ];

    const seedCoords = [
      [34, 62], [38, 118], [36, 162], [68, 34], [96, 44],
      [130, 34], [168, 38], [168, 86], [170, 122], [172, 170],
      [126, 172], [64, 170], [42, 142], [86, 108], [62, 118],
      [124, 116], [100, 74], [160, 62], [44, 92], [140, 172],
    ];

    for (let i = 1; i <= 20; i++) {
      const def = targetDefs[(i - 1) % targetDefs.length];
      const [rawX, rawZ] = seedCoords[i - 1];
      const [tx, tz] = sanitizeGroundCoord(rawX, rawZ, 19, 13);
      const groundH = getMissionTerrainHeight(tx, tz);
      const ty = groundH + 2.2;

      const group = new THREE.Group();
      group.position.set(tx, groundH, tz);

      const markerMesh = new THREE.Mesh(
        def.type === 'PERSON'
          ? new THREE.CylinderGeometry(0.45, 0.75, 2.8, 12)
          : def.type === 'FIRE'
          ? new THREE.SphereGeometry(1.6, 12, 12)
          : new THREE.OctahedronGeometry(1.5, 0),
        new THREE.MeshStandardMaterial({
          color: def.color,
          emissive: def.color,
          emissiveIntensity: def.type === 'FIRE' ? 1.8 : 0.9,
          roughness: 0.25,
        })
      );
      markerMesh.position.y = 1.6;
      group.add(markerMesh);

      const groundRing = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 3.2, 24),
        new THREE.MeshBasicMaterial({ color: def.color, side: THREE.DoubleSide, transparent: true, opacity: 0.62, depthWrite: false })
      );
      groundRing.rotation.x = -Math.PI / 2;
      groundRing.position.y = 0.3;
      group.add(groundRing);

      if (def.type === 'FIRE') {
        fireEmberCenters.push({ x: tx, y: groundH + 1.2, z: tz });
      }

      scene.add(group);
      targetMeshes.push({
        group,
        markerMesh,
        groundRing,
        type: def.type,
        baseColor: def.color,
        baseEmissiveIntensity: def.type === 'FIRE' ? 1.8 : 0.9,
      });
      targets.push({
        id: i,
        type: def.type,
        pos: [tx, tz, ty + 8],
        completed: false,
        priority: def.priority,
        inspectedTime: 0,
        requiredTime: 2.0,
        assignedDrone: null,
      });
    }
    stateRef.current.targets = targets;
    targetMeshesRef.current = targetMeshes;

    // Rising Additive Ember / Wildfire Glow Particle Field
    const emberCount = fireEmberCenters.length * 14;
    const emberPos = new Float32Array(emberCount * 3);
    const emberMeta = [];
    for (let i = 0; i < emberCount; i++) {
      const center = fireEmberCenters[i % fireEmberCenters.length];
      const phase = Math.random();
      const angle = Math.random() * Math.PI * 2;
      const rad = Math.random() * 2.8;
      emberMeta.push({ center, phase, angle, rad, speed: 0.35 + Math.random() * 0.45 });
      emberPos[i * 3] = center.x + Math.cos(angle) * rad;
      emberPos[i * 3 + 1] = center.y + phase * 11;
      emberPos[i * 3 + 2] = center.z + Math.sin(angle) * rad;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const emberPoints = new THREE.Points(
      emberGeo,
      new THREE.PointsMaterial({
        map: getSoftGlowSprite(),
        color: 0xff8a2b,
        size: 3.4,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(emberPoints);

    // 8 High-Fidelity Procedural Aerospace Quadcopters with Pre-Allocated Zero-GC Trails
    const drones = [];
    const droneMeshes = [];
    const trails = [];

    for (let i = 1; i <= 8; i++) {
      const model = createAeroMindDrone({
        accentColor: i === 1 ? 0x38bdf8 : 0x0ea5e9,
        finish: i % 3 === 0 ? 'ARCTIC' : 'GRAPHITE',
        scale: 1.08,
        includeSensorCone: true,
        isSoftwareGl,
        maxAnisotropy,
      });

      const angle = ((i - 1) / 8) * Math.PI * 2;
      const spawnX = 24 + Math.cos(angle) * 9.5;
      const spawnZ = 24 + Math.sin(angle) * 9.5;
      const spawnY = padY + 14 + ((i - 1) % 4) * 3.5;
      model.group.position.set(spawnX, spawnY, spawnZ);
      scene.add(model.group);

      droneMeshes.push(model);
      drones.push({
        id: i,
        name: `D${i}`,
        spawn: [spawnX, spawnZ, spawnY],
        pos: [spawnX, spawnZ, spawnY],
        vel: [0, 0, 0], // [vx, vz, vy]
        heading: 0,
        targetPos: [50 + i * 12, 50 + i * 10, 22],
        assignedTargetId: null,
        battery: 100,
        status: 'SEARCHING',
        distanceFlown: 0,
        collisionCooldown: 0,
        // Latched obstacle bypass direction (+1 or -1) so drones NEVER oscillate left-right at walls
        bypassSide: i % 2 === 0 ? 1 : -1,
        targetTimer: 0,
      });

      const trailBuf = new Float32Array(TRAIL_LEN * 3);
      for (let k = 0; k < TRAIL_LEN; k++) {
        trailBuf[k * 3] = spawnX;
        trailBuf[k * 3 + 1] = spawnY;
        trailBuf[k * 3 + 2] = spawnZ;
      }
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailBuf, 3));
      const trailLine = new THREE.Line(
        trailGeo,
        new THREE.LineBasicMaterial({
          color: i === 1 ? 0x38bdf8 : 0x64748b,
          transparent: true,
          opacity: 0.45,
        })
      );
      trailLine.frustumCulled = false;
      scene.add(trailLine);
      trails.push({ buf: trailBuf, geo: trailGeo });
    }

    stateRef.current.drones = drones;
    dronesRef.current = droneMeshes;
    trailsRef.current = trails;

    // Orbit + Terrain-Click Raycast Controls
    let isMouseDown = false;
    let prevX = 0;
    let prevY = 0;
    let downX = 0;
    let downY = 0;
    let orbitAzimuth = Math.PI / 4;
    let orbitPolar = Math.PI / 3.3;
    let orbitRadius = 210;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerDown = (e) => {
      isMouseDown = true;
      prevX = e.clientX;
      prevY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (!isMouseDown) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      orbitAzimuth -= dx * 0.005;
      orbitPolar = Math.max(0.18, Math.min(Math.PI / 2.15, orbitPolar - dy * 0.005));
    };

    const onPointerUp = (e) => {
      if (!isMouseDown) return;
      isMouseDown = false;
      const dragDist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dragDist < 6 && groundMeshRef.current) {
        const rect = domElement.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          pointerNdc.set(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1
          );
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObject(groundMeshRef.current);
          if (hits.length > 0 && relocateEmergencyRef.current) {
            const pt = hits[0].point;
            if (pt.x >= 20 && pt.x <= 180 && pt.z >= 20 && pt.z <= 180) {
              relocateEmergencyRef.current(pt.x, pt.z);
            }
          }
        }
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      orbitRadius = Math.max(70, Math.min(340, orbitRadius + e.deltaY * 0.14));
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });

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
      const delta = Math.min(0.04, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += delta;

      const state = stateRef.current;

      // Animate wildfire embers rising into twilight air
      const posArr = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        const m = emberMeta[i];
        m.phase = (m.phase + delta * m.speed) % 1.0;
        const drift = Math.sin(elapsed * 2.0 + m.angle) * 1.1 * m.phase;
        posArr[i * 3] = m.center.x + Math.cos(m.angle) * m.rad * (1 - m.phase * 0.4) + drift;
        posArr[i * 3 + 1] = m.center.y + m.phase * 12.5;
        posArr[i * 3 + 2] = m.center.z + Math.sin(m.angle) * m.rad * (1 - m.phase * 0.4);
      }
      emberGeo.attributes.position.needsUpdate = true;

      if (emergencyMeshRef.current) {
        const em = emergencyMeshRef.current;
        if (em.shaftMat?.uniforms?.uTime) em.shaftMat.uniforms.uTime.value = elapsed;
        const s = 1 + ((elapsed * 1.1) % 1.8) * 1.4;
        em.ring1.scale.set(s, s, 1);
        em.ring1.material.opacity = Math.max(0, 0.8 - (s - 1) * 0.34);
      }

      if (state.isRunning) {
        state.step += 1;

        const emPos = state.emergency.pos;
        const emGroundY = getMissionTerrainHeight(emPos[0], emPos[1]);
        const distList = [];

        // Evaluate distances to distress beacon
        state.drones.forEach((d) => {
          if (d.status === 'FAILED') return;
          const dist = Math.hypot(d.pos[0] - emPos[0], d.pos[1] - emPos[1]);
          const speedMps = state.emergency.boostActive ? 14.5 : 9.0;
          distList.push({
            id: d.id,
            name: d.name,
            dist: Number(dist.toFixed(1)),
            eta: Number((dist / speedMps).toFixed(1)),
            battery: Number(d.battery.toFixed(0)),
            isAssigned: false,
            ref: d,
          });
        });

        distList.sort((a, b) => a.dist - b.dist);

        // Hysteresis-locked responder selection (prevents responder ping-pong!)
        let currentResp = state.drones.find(
          (d) => d.id === state.emergency.assignedDroneId && d.status !== 'FAILED' && d.status !== 'RETURNING' && d.battery > 22
        );
        const closestHealthy = distList.find((x) => x.ref.battery > 22 && x.ref.status !== 'RETURNING');
        if (!currentResp && closestHealthy) {
          currentResp = closestHealthy.ref;
        } else if (currentResp && closestHealthy && closestHealthy.id !== currentResp.id) {
          const curDist = Math.hypot(currentResp.pos[0] - emPos[0], currentResp.pos[1] - emPos[1]);
          // Only swap if another drone is strictly 22m closer
          if (closestHealthy.dist + 22 < curDist) {
            currentResp = closestHealthy.ref;
          }
        }

        if (currentResp) {
          // Release any target the emergency responder was holding so another drone takes it
          if (currentResp.assignedTargetId) {
            const heldT = state.targets.find((t) => t.id === currentResp.assignedTargetId);
            if (heldT && heldT.assignedDrone === currentResp.id) heldT.assignedDrone = null;
            currentResp.assignedTargetId = null;
          }
          const respDist = Math.hypot(currentResp.pos[0] - emPos[0], currentResp.pos[1] - emPos[1]);
          state.emergency.assignedDroneId = currentResp.id;
          state.emergency.assignedDist = Number(respDist.toFixed(1));
          const speedMps = state.emergency.boostActive ? 14.5 : 9.0;
          state.emergency.assignedEta = Number((respDist / speedMps).toFixed(1));
          const matched = distList.find((x) => x.id === currentResp.id);
          if (matched) matched.isAssigned = true;

          if (respDist < 14.0) {
            state.emergency.status = 'Stabilizing';
            state.emergency.containmentProgress = Math.min(100, state.emergency.containmentProgress + delta * 14);
          } else {
            state.emergency.status = 'Intercepting';
          }

          // Update pre-allocated laser line buffer in place
          laserBuf[0] = currentResp.pos[0];
          laserBuf[1] = currentResp.pos[2];
          laserBuf[2] = currentResp.pos[1];
          laserBuf[3] = emPos[0];
          laserBuf[4] = emGroundY + 3.0;
          laserBuf[5] = emPos[1];
          laserGeo.attributes.position.needsUpdate = true;
          laserLine.visible = true;
        } else {
          laserLine.visible = false;
        }

        state.emergency.droneDistances = distList.slice(0, 4).map(({ id, name, dist, eta, battery, isAssigned }) => ({
          id,
          name,
          dist,
          eta,
          battery,
          isAssigned,
        }));

        // Update pre-allocated telemetry rays buffer in place (zero GC)
        let rayVertexCount = 0;
        for (let i = 0; i < state.drones.length; i++) {
          const d = state.drones[i];
          if (d.status === 'FAILED') continue;
          const base = rayVertexCount * 3;
          raysBuf[base] = d.pos[0];
          raysBuf[base + 1] = d.pos[2];
          raysBuf[base + 2] = d.pos[1];
          raysBuf[base + 3] = emPos[0];
          raysBuf[base + 4] = emGroundY + 3.0;
          raysBuf[base + 5] = emPos[1];
          rayVertexCount += 2;
        }
        raysGeo.setDrawRange(0, rayVertexCount);
        raysGeo.attributes.position.needsUpdate = true;

        const useSmartAvoidance = state.algorithm === 'MAPPO' || state.algorithm === 'GREEDY';

        // Swarm navigation & physics step
        state.drones.forEach((d, idx) => {
          const model = droneMeshes[idx];
          if (d.collisionCooldown > 0) d.collisionCooldown -= delta;

          if (d.status === 'FAILED') {
            const gY = getMissionTerrainHeight(d.pos[0], d.pos[1]);
            d.pos[2] = Math.max(gY + 1.4, d.pos[2] - 12 * delta);
            d.vel[0] = THREE.MathUtils.damp(d.vel[0], 0, 5, delta);
            d.vel[1] = THREE.MathUtils.damp(d.vel[1], 0, 5, delta);
            d.vel[2] = 0;
            model.group.position.set(d.pos[0], d.pos[2], d.pos[1]);
            model.group.rotation.z = THREE.MathUtils.damp(model.group.rotation.z, 0.42, 4, delta);
            model.updateRotors(delta, 0.05, elapsed);
            return;
          }

          if (d.battery < 18 && d.status !== 'RETURNING') {
            d.status = 'RETURNING';
            if (d.assignedTargetId) {
              const prevT = state.targets.find((t) => t.id === d.assignedTargetId);
              if (prevT && prevT.assignedDrone === d.id) prevT.assignedDrone = null;
            }
            d.assignedTargetId = null;
          }

          const isEmergencyResponder = currentResp && currentResp.id === d.id;
          let goalX = d.targetPos[0];
          let goalZ = d.targetPos[1];
          let goalY = d.targetPos[2];
          // Distinct altitude layer per drone prevents peer-to-peer horizontal deadlocks
          const altitudeLayer = 16.5 + (idx % 4) * 3.4;

          if (isEmergencyResponder) {
            d.status = 'EMERGENCY';
            const orbitAng = elapsed * 0.85 + d.id;
            const orbitRad = 6.5;
            goalX = emPos[0] + Math.cos(orbitAng) * orbitRad;
            goalZ = emPos[1] + Math.sin(orbitAng) * orbitRad;
            goalY = emGroundY + 18.0;
            model.setAccentColor(0xf43f5e);
          } else if (d.status === 'RETURNING') {
            const padAng = ((d.id - 1) / 8) * Math.PI * 2;
            goalX = 20 + Math.cos(padAng) * 6.5;
            goalZ = 20 + Math.sin(padAng) * 6.5;
            goalY = padY + 9.0 + (idx % 2) * 2.5;
            if (Math.hypot(d.pos[0] - 20, d.pos[1] - 20) < 11.5) {
              d.battery = Math.min(100, d.battery + 35 * delta);
              if (d.battery >= 95) d.status = 'SEARCHING';
            }
          } else {
            d.status = 'SEARCHING';
            model.setAccentColor(d.id === state.selectedDroneId ? 0x38bdf8 : 0x10b981);

            let targetObj = state.targets.find((t) => t.id === d.assignedTargetId && !t.completed);
            if (!targetObj) {
              d.targetTimer = 0;
              const available = state.targets.filter(
                (t) => !t.completed && (t.assignedDrone === null || t.assignedDrone === d.id)
              );
              if (available.length > 0) {
                if (state.algorithm === 'RANDOM') {
                  targetObj = available[Math.floor(Math.random() * available.length)];
                } else {
                  let best = null;
                  let bestScore = -Infinity;
                  available.forEach((t) => {
                    const dist = Math.hypot(t.pos[0] - d.pos[0], t.pos[1] - d.pos[1]);
                    let score = -dist;
                    if (state.algorithm === 'MAPPO') {
                      score = t.priority * 1.4 - dist * 0.85 - (100 - d.battery) * 0.45;
                    } else if (state.algorithm === 'GREEDY') {
                      score = t.priority - dist * 0.6;
                    }
                    if (score > bestScore) {
                      bestScore = score;
                      best = t;
                    }
                  });
                  targetObj = best;
                }
                if (targetObj) {
                  d.assignedTargetId = targetObj.id;
                  targetObj.assignedDrone = d.id;
                }
              }
            }

            if (targetObj) {
              d.targetTimer += delta;
              const tGround = getMissionTerrainHeight(targetObj.pos[0], targetObj.pos[1]);
              const distToTarget = Math.hypot(targetObj.pos[0] - d.pos[0], targetObj.pos[1] - d.pos[1]);
              if (distToTarget < 10.5) {
                // Smooth compact overhead inspection orbit (3.5m radius, strictly clear of all buildings)
                const scanAng = elapsed * 1.2 + d.id * 1.1;
                goalX = targetObj.pos[0] + Math.cos(scanAng) * 3.5;
                goalZ = targetObj.pos[1] + Math.sin(scanAng) * 3.5;
                goalY = tGround + altitudeLayer;
              } else {
                goalX = targetObj.pos[0];
                goalZ = targetObj.pos[1];
                // If transit takes > 8s, climb over tall urban rooftops cleanly
                goalY = d.targetTimer > 8.0 ? 48.0 : tGround + altitudeLayer;
              }
            } else {
              // All 20 targets completed -> graceful high-altitude perimeter patrol
              const ang = elapsed * 0.3 + idx * (Math.PI / 4);
              const rx = 100 + Math.cos(ang) * 72;
              const rz = 100 + Math.sin(ang) * 72;
              goalX = rx;
              goalZ = rz;
              goalY = getMissionTerrainHeight(rx, rz) + 32 + (idx % 3) * 3.5;
            }
          }

          d.targetPos = [goalX, goalZ, goalY];

          // 1. Desired Seek Velocity with Smooth Arrival Deceleration
          const dx = goalX - d.pos[0];
          const dz = goalZ - d.pos[1];
          const dy = goalY - d.pos[2];
          const horizDist = Math.hypot(dx, dz);
          const cruiseSpeed = isEmergencyResponder && state.emergency.boostActive ? 34 : 23;
          const arrivalScale = Math.min(1.0, horizDist / 10.0);
          const targetSpeed = cruiseSpeed * arrivalScale;

          let desVx = horizDist > 0.05 ? (dx / horizDist) * targetSpeed : 0;
          let desVz = horizDist > 0.05 ? (dz / horizDist) * targetSpeed : 0;
          let desVy = THREE.MathUtils.clamp(dy * 1.8, -14, 16);

          // 2. Smooth 3D Building Avoidance (Buffer 11m < Target Clearance 19m, with latched bypass side)
          const avoidBuffer = useSmartAvoidance ? 11.0 : 6.8;
          for (let bi = 0; bi < BUILDING_BOUNDS.length; bi++) {
            const b = BUILDING_BOUNDS[bi];
            if (d.pos[2] > b.topY + 4.0) continue; // Cleanly above roof

            const clampedX = Math.max(b.x - b.halfW, Math.min(b.x + b.halfW, d.pos[0]));
            const clampedZ = Math.max(b.z - b.halfD, Math.min(b.z + b.halfD, d.pos[1]));
            let nx = d.pos[0] - clampedX;
            let nz = d.pos[1] - clampedZ;
            let wallDist = Math.hypot(nx, nz);

            if (wallDist < avoidBuffer) {
              if (wallDist < 0.001) {
                nx = d.pos[0] - b.x;
                nz = d.pos[1] - b.z;
                const centerDist = Math.hypot(nx, nz) || 1;
                nx /= centerDist;
                nz /= centerDist;
                wallDist = 0.01;
              } else {
                nx /= wallDist;
                nz /= wallDist;
              }

              const ratio = (avoidBuffer - wallDist) / avoidBuffer;
              const repel = ratio * ratio * (useSmartAvoidance ? 38 : 20);
              desVx += nx * repel;
              desVz += nz * repel;

              // Deterministic latched tangent bypass (NEVER flips sign frame-to-frame!)
              const tx = -nz * d.bypassSide;
              const tz = nx * d.bypassSide;
              const tangentSpeed = ratio * (useSmartAvoidance ? 26 : 16);
              desVx += tx * tangentSpeed;
              desVz += tz * tangentSpeed;

              // Smooth vertical climb assist to effortlessly clear shorter towers
              desVy += ratio * 10;
            }
          }

          // 3. Restricted Toxic Airspace Avoidance (rSafe = 24m < Target Clearance 31m)
          if (useSmartAvoidance) {
            const rdx = d.pos[0] - RESTRICTED_ZONE.x;
            const rdz = d.pos[1] - RESTRICTED_ZONE.z;
            const rDist = Math.hypot(rdx, rdz);
            const rSafe = RESTRICTED_ZONE.r + 6.0;
            if (rDist < rSafe && rDist > 0.01) {
              const rnx = rdx / rDist;
              const rnz = rdz / rDist;
              const rRatio = (rSafe - rDist) / rSafe;
              desVx += rnx * rRatio * 30;
              desVz += rnz * rRatio * 30;
              desVx += -rnz * d.bypassSide * rRatio * 22;
              desVz += rnx * d.bypassSide * rRatio * 22;
            }
          }

          // 4. Compact 3D Inter-Drone Separation (8.5m radius)
          state.drones.forEach((peer) => {
            if (peer.id === d.id || peer.status === 'FAILED') return;
            const pdx = d.pos[0] - peer.pos[0];
            const pdz = d.pos[1] - peer.pos[1];
            const pdy = d.pos[2] - peer.pos[2];
            const pDist = Math.hypot(pdx, pdz, pdy);

            if (pDist < 4.5 && d.collisionCooldown <= 0 && !useSmartAvoidance) {
              state.collisions += 1;
              d.collisionCooldown = 2.5;
            }

            if (useSmartAvoidance && pDist < 8.5 && pDist > 0.05) {
              const push = ((8.5 - pDist) / 8.5) * 20.0;
              desVx += (pdx / pDist) * push;
              desVz += (pdz / pDist) * push;
              desVy += (pdy / pDist) * (push * 0.5);
            }
          });

          // Clamp desired horizontal speed to physical quadcopter flight envelope
          const maxSpd = isEmergencyResponder && state.emergency.boostActive ? 36 : 25;
          const desHorizSpd = Math.hypot(desVx, desVz);
          if (desHorizSpd > maxSpd) {
            desVx = (desVx / desHorizSpd) * maxSpd;
            desVz = (desVz / desHorizSpd) * maxSpd;
          }

          // 5. Inertial Velocity Damping (buttery-smooth flight curves)
          d.vel[0] = THREE.MathUtils.damp(d.vel[0], desVx, 4.5, delta);
          d.vel[1] = THREE.MathUtils.damp(d.vel[1], desVz, 4.5, delta);
          d.vel[2] = THREE.MathUtils.damp(d.vel[2], desVy, 4.5, delta);

          // Integrate position
          d.pos[0] = Math.max(10, Math.min(190, d.pos[0] + d.vel[0] * delta));
          d.pos[1] = Math.max(10, Math.min(190, d.pos[1] + d.vel[1] * delta));
          d.pos[2] = Math.max(8, Math.min(62, d.pos[2] + d.vel[2] * delta));

          // 6. Hard Physical Building Wall Projection (impossible to ever enter any building)
          const rotorClearance = 4.2;
          for (let bi = 0; bi < BUILDING_BOUNDS.length; bi++) {
            const b = BUILDING_BOUNDS[bi];
            const limW = b.halfW + rotorClearance;
            const limD = b.halfD + rotorClearance;
            const bdx = d.pos[0] - b.x;
            const bdz = d.pos[1] - b.z;
            if (Math.abs(bdx) < limW && Math.abs(bdz) < limD && d.pos[2] < b.topY + 2.8) {
              const penX = limW - Math.abs(bdx);
              const penZ = limD - Math.abs(bdz);
              const penY = (b.topY + 2.8) - d.pos[2];

              if (penY < penX && penY < penZ) {
                d.pos[2] = b.topY + 2.8;
                if (d.vel[2] < 0) d.vel[2] = 0;
              } else if (penX < penZ) {
                const sign = bdx >= 0 ? 1 : -1;
                d.pos[0] = b.x + sign * limW;
                if (d.vel[0] * sign < 0) d.vel[0] = 0;
              } else {
                const sign = bdz >= 0 ? 1 : -1;
                d.pos[1] = b.z + sign * limD;
                if (d.vel[1] * sign < 0) d.vel[1] = 0;
              }

              if (!useSmartAvoidance && d.collisionCooldown <= 0) {
                state.collisions += 1;
                d.collisionCooldown = 2.5;
              }
            }
          }

          // Terrain elevation floor clearance
          const groundHere = getMissionTerrainHeight(d.pos[0], d.pos[1]);
          if (d.pos[2] < groundHere + 9.5) {
            d.pos[2] = THREE.MathUtils.damp(d.pos[2], groundHere + 10.5, 6.0, delta);
          }

          const moved = Math.hypot(d.vel[0] * delta, d.vel[1] * delta);
          d.distanceFlown += moved;
          state.totalDistance += moved;
          d.battery = Math.max(10, d.battery - moved * 0.012);

          // 7. Target Inspection & Visual Progress Ring Update
          if (d.assignedTargetId && !isEmergencyResponder) {
            const targetObj = state.targets.find((t) => t.id === d.assignedTargetId);
            if (targetObj && !targetObj.completed) {
              const td = Math.hypot(d.pos[0] - targetObj.pos[0], d.pos[1] - targetObj.pos[1]);
              const tm = targetMeshes[targetObj.id - 1];
              if (td < 12.0) {
                targetObj.inspectedTime += delta;
                if (tm) {
                  const pct = Math.min(1, targetObj.inspectedTime / targetObj.requiredTime);
                  const pulse = 1.0 + pct * 0.65 + Math.sin(elapsed * 8) * 0.08;
                  tm.groundRing.scale.set(pulse, pulse, 1);
                }
                if (targetObj.inspectedTime >= targetObj.requiredTime) {
                  targetObj.completed = true;
                  d.assignedTargetId = null;
                  d.targetTimer = 0;
                  if (tm) {
                    tm.markerMesh.material.color.setHex(0x334155);
                    tm.markerMesh.material.emissive.setHex(0x10b981);
                    tm.markerMesh.material.emissiveIntensity = 0.14;
                    tm.groundRing.scale.set(1, 1, 1);
                    tm.groundRing.material.color.setHex(0x10b981);
                    tm.groundRing.material.opacity = 0.24;
                  }
                }
              }
            }
          }

          // 8. Smooth Shortest-Angle Heading & Aerodynamic Banking
          model.group.position.set(d.pos[0], d.pos[2], d.pos[1]);
          const horizSpeed = Math.hypot(d.vel[0], d.vel[1]);
          let yawDelta = 0;
          if (horizSpeed > 1.8) {
            const desiredHeading = Math.atan2(d.vel[0], d.vel[1]);
            yawDelta = desiredHeading - d.heading;
            while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
            while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
            d.heading += yawDelta * (1 - Math.exp(-5.0 * delta));
          }
          model.group.rotation.y = d.heading;

          const forwardTilt = THREE.MathUtils.clamp(horizSpeed * 0.011, 0, 0.24);
          const bankRoll = THREE.MathUtils.clamp(-yawDelta * 0.35, -0.26, 0.26);
          model.group.rotation.x = THREE.MathUtils.damp(model.group.rotation.x, forwardTilt, 5.5, delta);
          model.group.rotation.z = THREE.MathUtils.damp(model.group.rotation.z, bankRoll, 5.5, delta);
          model.updateRotors(delta, isEmergencyResponder && state.emergency.boostActive ? 1.3 : 1.0, elapsed);

          // Update pre-allocated trail buffer in place (zero GC)
          const trail = trails[idx];
          trail.buf.copyWithin(0, 3);
          const lastBase = (TRAIL_LEN - 1) * 3;
          trail.buf[lastBase] = d.pos[0];
          trail.buf[lastBase + 1] = d.pos[2];
          trail.buf[lastBase + 2] = d.pos[1];
          trail.geo.attributes.position.needsUpdate = true;
        });

        // Throttled React HUD updates (~5 Hz)
        if (state.step % 12 === 0) {
          const completed = state.targets.filter((t) => t.completed).length;
          const activeList = state.drones.filter((d) => d.status !== 'FAILED');
          const avgBatt = activeList.reduce((acc, d) => acc + d.battery, 0) / Math.max(1, activeList.length);
          const snap = {
            step: state.step,
            activeDrones: activeList.length,
            completionPct: Number(((completed / state.targets.length) * 100).toFixed(1)),
            batteryAvg: Number(avgBatt.toFixed(1)),
            collisions: state.collisions,
            targetsCompleted: completed,
            totalTargets: state.targets.length,
            totalDistance: Number(state.totalDistance.toFixed(0)),
            edgeLatency: state.algorithm === 'MAPPO' ? 6.8 : 4.2,
          };
          setTelemetry(snap);
          setEmergencyTarget({ ...state.emergency });
          if (onTelemetryUpdateRef.current) onTelemetryUpdateRef.current(snap);
        }
      }

      // Smooth damped camera tracking
      if (state.cameraMode === 'ORBIT') {
        const cx = 100 + orbitRadius * Math.sin(orbitPolar) * Math.cos(orbitAzimuth);
        const cy = 18 + orbitRadius * Math.cos(orbitPolar);
        const cz = 100 + orbitRadius * Math.sin(orbitPolar) * Math.sin(orbitAzimuth);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, cx, 7, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, cy, 7, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, cz, 7, delta);
        camera.lookAt(100, 10, 100);
      } else if (state.cameraMode === 'CHASE') {
        const tracked = state.drones.find((d) => d.id === state.selectedDroneId) || state.drones[0];
        if (tracked) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, tracked.pos[0] - 24, 5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, tracked.pos[2] + 15, 5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, tracked.pos[1] + 26, 5, delta);
          camera.lookAt(tracked.pos[0], tracked.pos[2], tracked.pos[1]);
        }
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, 100, 6, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 240, 6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, 100.1, 6, delta);
        camera.lookAt(100, 0, 100);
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

    return () => {
      disposed = true;
      cancelScheduledFrame(frameHandle);
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
      if (envTarget) envTarget.dispose();
      renderer.dispose();
      if (container.contains(domElement)) container.removeChild(domElement);
    };
  }, []);

  const handleReset = () => {
    const state = stateRef.current;
    state.step = 0;
    state.totalDistance = 0;
    state.collisions = 0;
    state.emergency.containmentProgress = 0;
    state.emergency.status = 'Intercepting';
    state.emergency.assignedDroneId = null;

    state.targets.forEach((t, idx) => {
      t.completed = false;
      t.inspectedTime = 0;
      t.assignedDrone = null;
      const tm = targetMeshesRef.current[idx];
      if (tm) {
        tm.markerMesh.material.color.setHex(tm.baseColor);
        tm.markerMesh.material.emissive.setHex(tm.baseColor);
        tm.markerMesh.material.emissiveIntensity = tm.baseEmissiveIntensity;
        tm.groundRing.material.color.setHex(tm.baseColor);
        tm.groundRing.material.opacity = 0.62;
        tm.groundRing.scale.set(1, 1, 1);
      }
    });

    state.drones.forEach((d, idx) => {
      d.pos = [...d.spawn];
      d.vel = [0, 0, 0];
      d.heading = 0;
      d.battery = 100;
      d.status = 'SEARCHING';
      d.assignedTargetId = null;
      d.distanceFlown = 0;
      d.collisionCooldown = 0;
      d.targetTimer = 0;
      const model = dronesRef.current[idx];
      if (model) {
        model.setFailureState(false);
        model.group.position.set(d.spawn[0], d.spawn[2], d.spawn[1]);
        model.group.rotation.set(0, 0, 0);
      }
      const trail = trailsRef.current[idx];
      if (trail) {
        for (let k = 0; k < TRAIL_LEN; k++) {
          trail.buf[k * 3] = d.spawn[0];
          trail.buf[k * 3 + 1] = d.spawn[2];
          trail.buf[k * 3 + 2] = d.spawn[1];
        }
        trail.geo.attributes.position.needsUpdate = true;
      }
    });
    setActiveFailure(null);
    setTelemetry({
      step: 0,
      activeDrones: 8,
      completionPct: 0.0,
      batteryAvg: 100.0,
      collisions: 0,
      targetsCompleted: 0,
      totalTargets: 20,
      totalDistance: 0,
      edgeLatency: state.algorithm === 'MAPPO' ? 6.8 : 4.2,
    });
  };

  const handleInjectFailure = (id) => {
    const state = stateRef.current;
    const d = state.drones.find((x) => x.id === id);
    if (!d) return;
    if (d.assignedTargetId) {
      const prevT = state.targets.find((t) => t.id === d.assignedTargetId);
      if (prevT && prevT.assignedDrone === d.id) prevT.assignedDrone = null;
    }
    d.status = 'FAILED';
    d.assignedTargetId = null;
    const model = dronesRef.current[id - 1];
    if (model) model.setFailureState(true);
    setActiveFailure(id);
  };

  const handleRestoreAll = () => {
    stateRef.current.drones.forEach((d, idx) => {
      if (d.status === 'FAILED') {
        d.status = 'SEARCHING';
        d.battery = 85;
      }
      const model = dronesRef.current[idx];
      if (model) model.setFailureState(false);
    });
    setActiveFailure(null);
  };

  return (
    <div className="space-y-4">
      {/* Unobstructed Full-Width 3D Alpine Mission Theater */}
      <div className="relative w-full h-[520px] sm:h-[580px] rounded-xl overflow-hidden border border-white/[0.08] bg-[#060A12]">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Subtle Top-Left Context Label */}
        <div className="absolute top-4 left-4 z-10 px-3 py-1.5 rounded-lg bg-[#090D16]/92 border border-white/[0.08] text-[11px] font-mono text-zinc-300">
          Alpine Sector 04 · Click terrain to move distress beacon
        </div>

        {/* Transient Relocation Notification */}
        {emergencyAlertToast && (
          <div className="absolute top-4 right-4 z-10 px-3.5 py-2 rounded-lg bg-rose-950/95 border border-rose-500/45 text-xs font-mono text-rose-200">
            {emergencyAlertToast}
          </div>
        )}

        {/* Collapsible Bottom Control Dock (Zero Viewport Clutter) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(860px,calc(100%-2rem))] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="px-3.5 py-1 rounded-t-lg bg-[#090D16]/95 border border-b-0 border-white/[0.1] text-[11px] font-medium text-zinc-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
          </button>

          {dockOpen && (
            <div className="w-full rounded-xl bg-[#090D16]/95 border border-white/[0.1] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              {/* Camera Modes */}
              <div className="flex items-center gap-1">
                {['ORBIT', 'CHASE', 'RADAR'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCameraMode(mode)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      cameraMode === mode
                        ? 'bg-white text-black font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {mode === 'ORBIT' ? 'Orbit' : mode === 'CHASE' ? `Chase D${selectedDroneId}` : 'Top Radar'}
                  </button>
                ))}
              </div>

              {/* Algorithm Switcher */}
              {onAlgorithmChange && (
                <div className="flex items-center gap-1">
                  {['MAPPO', 'NEAREST', 'GREEDY', 'RANDOM'].map((algo) => (
                    <button
                      key={algo}
                      type="button"
                      onClick={() => onAlgorithmChange(algo)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono whitespace-nowrap transition-colors cursor-pointer ${
                        activeAlgorithm === algo
                          ? 'bg-sky-400/20 text-sky-300 border border-sky-400/40 font-semibold'
                          : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                      }`}
                    >
                      {algo}
                    </button>
                  ))}
                </div>
              )}

              {/* Playback */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className="px-3 py-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-zinc-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isRunning ? 'Pause' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-2.5 py-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.1] text-zinc-300 text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  aria-label="Reset simulation"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Telemetry Readout Strip Below Viewport */}
      <div className="panel grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07] overflow-hidden">
        {[
          { label: 'Active Fleet', value: `${telemetry.activeDrones} / 8`, tone: 'text-emerald-400' },
          { label: 'Targets Inspected', value: `${telemetry.targetsCompleted} / ${telemetry.totalTargets}`, tone: 'text-sky-400' },
          { label: 'Mean Battery', value: `${telemetry.batteryAvg}%`, tone: 'text-white' },
          { label: 'Distance Flown', value: `${telemetry.totalDistance} m`, tone: 'text-white' },
          { label: 'Collisions', value: `${telemetry.collisions}`, tone: telemetry.collisions === 0 ? 'text-emerald-400' : 'text-rose-400' },
        ].map((item) => (
          <div key={item.label} className="px-4 py-3.5">
            <div className="text-[11px] text-zinc-500">{item.label}</div>
            <div className={`font-mono text-base font-medium tabular mt-0.5 ${item.tone}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Emergency Intercept & Fault Injection Deck */}
      <div className="panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#05070B] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setActiveControlTab('RED_ALERT')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                activeControlTab === 'RED_ALERT'
                  ? 'bg-white text-black font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Emergency Intercept Matrix
            </button>
            <button
              type="button"
              onClick={() => setActiveControlTab('FAULT')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                activeControlTab === 'FAULT'
                  ? 'bg-white text-black font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Fault Injection &amp; Tracking
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRandomEmergency}
              className="px-3 py-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-rose-400" />
              <span>Relocate Distress Beacon</span>
            </button>
            <button
              type="button"
              onClick={handleToggleSpeedBoost}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                emergencyTarget.boostActive
                  ? 'bg-amber-400 text-black font-semibold'
                  : 'bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{emergencyTarget.boostActive ? 'Interceptor Boost On' : 'Enable Intercept Boost'}</span>
            </button>
          </div>
        </div>

        {activeControlTab === 'RED_ALERT' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Assigned Responder</span>
                <span className="font-mono text-rose-400 font-semibold">
                  Drone {emergencyTarget.assignedDroneId || 2} · {emergencyTarget.status}
                </span>
              </div>
              <div className="flex items-center justify-between font-mono tabular">
                <span className="text-zinc-400 font-sans">Beacon Coordinates</span>
                <span className="text-zinc-200">
                  X {emergencyTarget.pos[0]} m · Z {emergencyTarget.pos[1]} m
                </span>
              </div>
              <div className="flex items-center justify-between font-mono tabular">
                <span className="text-zinc-400 font-sans">Intercept Range / ETA</span>
                <span className="text-sky-400">
                  {emergencyTarget.assignedDist} m · {emergencyTarget.assignedEta} s
                </span>
              </div>
              <div className="pt-1 space-y-1">
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>Containment Stabilization</span>
                  <span className="font-mono tabular text-zinc-200">
                    {Math.round(emergencyTarget.containmentProgress)}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-rose-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, emergencyTarget.containmentProgress)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular">
              {emergencyTarget.droneDistances.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedDroneId(item.id)}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    item.isAssigned
                      ? 'bg-rose-500/10 border-rose-500/40 text-white'
                      : 'bg-[#05070B] border-white/[0.07] text-zinc-300 hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{item.name}</span>
                    <span className={item.isAssigned ? 'text-rose-400' : 'text-zinc-500'}>
                      {item.isAssigned ? 'Intercept' : 'Standby'}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    {item.dist} m · {item.eta}s · {item.battery}%
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((id) => {
                const isSelected = selectedDroneId === id;
                const isFailed = activeFailure === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedDroneId(id)}
                    className={`px-3 py-1.5 rounded-lg border font-mono text-xs tabular transition-colors cursor-pointer ${
                      isFailed
                        ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                        : isSelected
                        ? 'bg-white text-black border-white font-semibold'
                        : 'bg-[#05070B] border-white/[0.08] text-zinc-300 hover:border-white/[0.18]'
                    }`}
                  >
                    D{id}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleInjectFailure(selectedDroneId)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Inject Motor Fault on D{selectedDroneId}</span>
              </button>
              {activeFailure && (
                <button
                  type="button"
                  onClick={handleRestoreAll}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Restore All Units
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
