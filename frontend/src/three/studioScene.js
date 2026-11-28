import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

let rectAreaInitialized = false;

/**
 * Detect software WebGL rasterizers (SwiftShader, llvmpipe, WARP) from the
 * WebGL renderer string so rendering cost adapts without altering scene content.
 */
export function detectSoftwareWebGL() {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Physically-based Three.js WebGLRenderer with ACES Filmic tone mapping.
 */
export function createAerospaceRenderer(width, height, isSoftwareGl) {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

/**
 * Populate scene.environment with a procedural RoomEnvironment studio IBL map.
 */
export function applyStudioEnvironment(scene, renderer, intensity = 1.05) {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = intensity;
  pmremGenerator.dispose();
  return envTarget;
}

/**
 * Calibrated aerospace 3-point warm/cool lighting rig + optional RectAreaLight studio softboxes.
 */
export function addAerospaceLighting(scene, {
  keyPosition = [24, 34, 22],
  shadowExtent = 28,
  shadowFar = 120,
  isSoftwareGl = false,
  studioSoftboxes = false,
} = {}) {
  const hemi = new THREE.HemisphereLight(0xc8deff, 0x0a0f1c, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1df, 2.55);
  keyLight.position.set(keyPosition[0], keyPosition[1], keyPosition[2]);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = shadowFar;
    keyLight.shadow.camera.left = -shadowExtent;
    keyLight.shadow.camera.right = shadowExtent;
    keyLight.shadow.camera.top = shadowExtent;
    keyLight.shadow.camera.bottom = -shadowExtent;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.45);
  rimLight.position.set(-keyPosition[0] * 0.95, keyPosition[1] * 0.65, -keyPosition[2] * 0.9);
  scene.add(rimLight);

  const warmEdgeLight = new THREE.DirectionalLight(0xfbbf24, 0.42);
  warmEdgeLight.position.set(keyPosition[0] * 0.7, 6, -keyPosition[2] * 0.85);
  scene.add(warmEdgeLight);

  if (studioSoftboxes && !isSoftwareGl) {
    if (!rectAreaInitialized) {
      RectAreaLightUniformsLib.init();
      rectAreaInitialized = true;
    }
    const overheadSoftbox = new THREE.RectAreaLight(0xe0f2fe, 3.4, 14, 5);
    overheadSoftbox.position.set(0, 10.5, 2.5);
    overheadSoftbox.lookAt(0, 2.0, 0);
    scene.add(overheadSoftbox);

    const sideSoftbox = new THREE.RectAreaLight(0xfff4e6, 2.2, 10, 4);
    sideSoftbox.position.set(10, 4.5, 6);
    sideSoftbox.lookAt(0, 2.2, 0);
    scene.add(sideSoftbox);
  }

  return { hemi, keyLight, rimLight, warmEdgeLight };
}

/**
 * Procedural atmospheric blue-hour / architectural studio sky dome shader.
 */
export function createAtmosphericSkyDome({
  radius = 420,
  zenithColor = 0x050914,
  horizonColor = 0x16243d,
  glowColor = 0x263f63,
  bottomColor = 0x04060b,
} = {}) {
  const geo = new THREE.SphereGeometry(radius, 36, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(zenithColor) },
      uHorizon: { value: new THREE.Color(horizonColor) },
      uGlow: { value: new THREE.Color(glowColor) },
      uBottom: { value: new THREE.Color(bottomColor) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      uniform vec3 uBottom;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y;
        vec3 sky = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.58));
        float horizonBand = exp(-abs(h) * 7.5);
        sky += uGlow * horizonBand * 0.42;
        vec3 col = h < 0.0 ? mix(uHorizon, uBottom, clamp(-h * 4.5, 0.0, 1.0)) : sky;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Smooth volumetric Fresnel + animated scan-ring LiDAR / optical cone shader.
 * Replaces raw wireframe cones with authentic aerospace optics.
 */
export function createVolumetricScanCone({
  radius = 2.4,
  height = 9.0,
  color = 0x38bdf8,
  opacity = 0.28,
} = {}) {
  const geo = new THREE.ConeGeometry(radius, height, 32, 1, true);
  // Pivot at cone apex (top) pointing downward along -Y
  geo.translate(0, -height / 2, 0);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(-vViewPos);
        float edge = 1.0 - abs(dot(viewDir, vNormalView));
        float fresnel = pow(clamp(edge, 0.0, 1.0), 1.5);
        // vUv.y: 1.0 at apex, 0.0 at ground skirt
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float pulse = smoothstep(0.08, 0.0, abs(fract(vUv.y * 1.4 + uTime * 0.55) - 0.5));
        float alpha = (verticalFade * (0.28 + fresnel * 0.85) + pulse * 0.35 * verticalFade) * uOpacity;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.85));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return { mesh, material: mat };
}

/**
 * Deterministic alpine valley elevation function for the 200x200 mission theater.
 * Keeps the base helipad at (20, 20) flat while rising naturally toward outer mountain ridges.
 */
export function getMissionTerrainHeight(x, z) {
  const dxPad = x - 20;
  const dzPad = z - 20;
  const padDist = Math.hypot(dxPad, dzPad);
  const padFlatten = THREE.MathUtils.smoothstep(padDist, 14, 34);

  // Rolling valley topography inside mission zone
  const rolling =
    Math.sin(x * 0.032) * Math.cos(z * 0.028) * 3.8 +
    Math.sin(x * 0.075 + z * 0.055) * 1.45 +
    Math.cos(x * 0.018 - z * 0.022) * 2.6;

  // Dramatic outer alpine ridge rim beyond 100..195 so terrain never ends as a flat rectangle in a void
  const edgeDist = Math.max(Math.abs(x - 100), Math.abs(z - 100));
  const rimFactor = THREE.MathUtils.smoothstep(edgeDist, 88, 170);
  const mountainNoise =
    (Math.sin(x * 0.048 + 1.2) * Math.cos(z * 0.042 - 0.7) * 0.5 + 0.5) * 26.0 +
    (Math.sin(x * 0.11 - z * 0.09) * 0.5 + 0.5) * 9.0;

  return Math.max(0, (rolling + 3.2) * padFlatten + rimFactor * (14.0 + mountainNoise));
}

/**
 * Procedural topographic tactical texture (subtle contour grid + alpine stone grain).
 */
function createTopographicTexture(maxAnisotropy = 8) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#111826';
  ctx.fillRect(0, 0, size, size);

  // Subtle mineral surface grain
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(148,163,184,0.035)' : 'rgba(2,6,23,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Fine tactical survey grid lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major sector crosshairs
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Build sculpted 3D alpine valley terrain mesh with vertex-colored elevation bands
 * and topographic contour lines.
 */
export function createDisasterTerrain(maxAnisotropy = 8) {
  const size = 380;
  const segs = 110;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cLow = new THREE.Color(0x0c131f);
  const cMid = new THREE.Color(0x162133);
  const cHigh = new THREE.Color(0x273549);
  const cPeak = new THREE.Color(0x475569);
  const cContour = new THREE.Color(0x38bdf8);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const worldX = posAttr.getX(i) + 100;
    const worldZ = posAttr.getZ(i) + 100;
    const h = getMissionTerrainHeight(worldX, worldZ);
    posAttr.setY(i, h);

    if (h < 5.5) {
      tmpColor.lerpColors(cLow, cMid, h / 5.5);
    } else if (h < 18.0) {
      tmpColor.lerpColors(cMid, cHigh, (h - 5.5) / 12.5);
    } else {
      tmpColor.lerpColors(cHigh, cPeak, Math.min(1, (h - 18.0) / 22.0));
    }

    // Subtle elevation contour highlight every 4.5 meters inside active theater
    const inTheater = Math.abs(worldX - 100) < 102 && Math.abs(worldZ - 100) < 102;
    if (inTheater) {
      const band = Math.abs((h % 4.5) - 2.25);
      if (band < 0.14) {
        tmpColor.lerp(cContour, 0.28);
      }
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const topoTex = createTopographicTexture(maxAnisotropy);
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: topoTex,
    roughness: 0.88,
    metalness: 0.12,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(100, 0, 100);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Instanced alpine pine forest & basalt boulder outcrops seated flush on terrain.
 */
export function createAlpineEnvironmentProps(obstaclesData = [], isSoftwareGl = false) {
  const group = new THREE.Group();

  // Deterministic pseudo-random placement avoiding base pad and buildings
  const treePositions = [];
  const rockPositions = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 240; i++) {
    const x = -45 + rand() * 290;
    const z = -45 + rand() * 290;
    if (Math.hypot(x - 20, z - 20) < 26) continue;
    let blocked = false;
    for (let j = 0; j < obstaclesData.length; j++) {
      if (Math.hypot(x - obstaclesData[j].x, z - obstaclesData[j].z) < obstaclesData[j].r + 7) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    const y = getMissionTerrainHeight(x, z);
    if (y > 24) continue;
    treePositions.push({ x, y, z, s: 0.72 + rand() * 0.65, rot: rand() * Math.PI * 2 });
  }

  for (let i = 0; i < 95; i++) {
    const x = -30 + rand() * 260;
    const z = -30 + rand() * 260;
    if (Math.hypot(x - 20, z - 20) < 22) continue;
    const y = getMissionTerrainHeight(x, z);
    rockPositions.push({ x, y, z, s: 0.9 + rand() * 2.2, rot: rand() * Math.PI * 2 });
  }

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  // Trunks
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 2.2, 6);
  trunkGeo.translate(0, 1.1, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.94, metalness: 0.02 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);

  // Lower pine crown
  const crown1Geo = new THREE.ConeGeometry(1.75, 4.4, 7);
  crown1Geo.translate(0, 3.8, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x162b26, roughness: 0.86, metalness: 0.04 });
  const crowns1 = new THREE.InstancedMesh(crown1Geo, crownMat, treePositions.length);
  crowns1.castShadow = !isSoftwareGl;
  crowns1.receiveShadow = true;

  // Upper pine spire
  const crown2Geo = new THREE.ConeGeometry(1.15, 3.6, 7);
  crown2Geo.translate(0, 6.1, 0);
  const crowns2 = new THREE.InstancedMesh(crown2Geo, crownMat, treePositions.length);

  treePositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y - 0.15, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    crowns1.setMatrixAt(idx, dummy.matrix);
    crowns2.setMatrixAt(idx, dummy.matrix);

    const shade = 0.84 + (idx % 7) * 0.045;
    tint.setRGB(0.09 * shade, 0.2 * shade, 0.17 * shade);
    crowns1.setColorAt(idx, tint);
    crowns2.setColorAt(idx, tint);
  });

  trunks.instanceMatrix.needsUpdate = true;
  crowns1.instanceMatrix.needsUpdate = true;
  crowns2.instanceMatrix.needsUpdate = true;
  if (crowns1.instanceColor) crowns1.instanceColor.needsUpdate = true;
  if (crowns2.instanceColor) crowns2.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns1.computeBoundingSphere();
  crowns2.computeBoundingSphere();
  group.add(trunks, crowns1, crowns2);

  // Basalt rocks
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.9, metalness: 0.1 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockPositions.length);
  rockPositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + p.s * 0.35, p.z);
    dummy.rotation.set(p.rot * 0.5, p.rot, p.rot * 0.3);
    dummy.scale.set(p.s * 1.25, p.s * 0.72, p.s);
    dummy.updateMatrix();
    rocks.setMatrixAt(idx, dummy.matrix);
  });
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  group.add(rocks);

  return group;
}

/**
 * Create a precision canvas-textured aerospace helipad deck (no Z-fighting).
 */
export function createHelipadTexture(maxAnisotropy = 8) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f1624';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete panel joints
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, size - 32, size - 32);

  // Outer dashed safety ring
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 188, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
  ctx.setLineDash([18, 14]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 164, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp aviation H emblem
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.fillRect(-66, -84, 24, 168);
  ctx.fillRect(42, -84, 24, 168);
  ctx.fillRect(-46, -12, 92, 24);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Soft additive glow particle texture for wildfires, embers, and beacons.
 */
let cachedSoftSprite = null;
export function getSoftGlowSprite() {
  if (cachedSoftSprite) return cachedSoftSprite;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.25, 'rgba(255, 220, 150, 0.78)');
  grad.addColorStop(0.6, 'rgba(249, 115, 22, 0.25)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSoftSprite = tex;
  return tex;
}

/**
 * Schedule next animation tick safely on software WebGL via WebGL2 fenceSync.
 */
export function scheduleFrame(renderer, isSoftwareGl, callback, setHandle) {
  if (!isSoftwareGl) {
    const id = requestAnimationFrame(callback);
    setHandle({ type: 'raf', id });
    return;
  }
  const gl = renderer.getContext();
  if (gl && typeof gl.fenceSync === 'function') {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        const id = window.setTimeout(poll, 5);
        setHandle({ type: 'timeout', id });
      } else {
        if (sync) gl.deleteSync(sync);
        const id = window.setTimeout(callback, 16);
        setHandle({ type: 'timeout', id });
      }
    };
    const id = window.setTimeout(poll, 4);
    setHandle({ type: 'timeout', id });
  } else {
    const id = window.setTimeout(callback, 24);
    setHandle({ type: 'timeout', id });
  }
}

export function cancelScheduledFrame(handle) {
  if (!handle) return;
  if (handle.type === 'raf') cancelAnimationFrame(handle.id);
  else if (handle.type === 'timeout') clearTimeout(handle.id);
}

/**
 * Soft radial contact shadow plane for studio grounding.
 */
export function createContactShadow(radius = 8, opacity = 0.58) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
  grad.addColorStop(0.42, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
