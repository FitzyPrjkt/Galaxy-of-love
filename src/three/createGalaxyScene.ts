import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AppStage, CameraPresetId, GalaxyGiftConfig, MemoryCardData } from '../types';
import {
  computeOrbitPosition,
  createSeededRng,
  generateAccretionSpiralCloud,
  generateHeartPointCloud,
  getCameraPreset,
} from '../utils/galaxyMath';
import {
  createGlowSpriteTexture,
  createMemoryCardTexture,
  createPhraseTexture,
} from './illustrations';

// Pre-allocated scratch vectors to avoid GC churn in the render loop
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _pointer = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createExtrudedMiniHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const s = 0.022;
  shape.moveTo(0, -10 * s);
  shape.bezierCurveTo(2 * s, -10 * s, 14 * s, -2 * s, 14 * s, 7 * s);
  shape.bezierCurveTo(14 * s, 14 * s, 5 * s, 16 * s, 0, 9 * s);
  shape.bezierCurveTo(-5 * s, 16 * s, -14 * s, 14 * s, -14 * s, 7 * s);
  shape.bezierCurveTo(-14 * s, -2 * s, -2 * s, -10 * s, 0, -10 * s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

export interface GalaxySceneCallbacks {
  onSelectMemory: (memoryId: string) => void;
  onEnterComplete: () => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
}

export interface GalaxySceneController {
  setStage: (stage: AppStage) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setAutoOrbit: (enabled: boolean) => void;
  setOrbitSpeed: (multiplier: number) => void;
  updateConfig: (config: GalaxyGiftConfig) => void;
  focusMemory: (memoryId: string | null) => void;
  dispose: () => void;
}

interface OrbitingHeartItem {
  mesh: THREE.Mesh;
  radius: number;
  angle: number;
  speed: number;
  yOffset: number;
  bobPhase: number;
  spinX: number;
  spinY: number;
}

interface OrbitingMemoryItem {
  id: string;
  sprite: THREE.Sprite;
  hitMesh: THREE.Mesh;
  material: THREE.SpriteMaterial;
  angle: number;
  radius: number;
  yOffset: number;
  bobPhase: number;
  currentScale: number;
}

interface OrbitingPhraseItem {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  angle: number;
  radius: number;
  yOffset: number;
  speed: number;
}

export function createGalaxyScene(
  container: HTMLElement,
  initialConfig: GalaxyGiftConfig,
  initialStage: AppStage,
  callbacks: GalaxySceneCallbacks
): GalaxySceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.setClearColor(0x050208, 1);
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050208);
  scene.fog = new THREE.FogExp2(0x050208, 0.0115);

  // Studio reflection environment so glossy 3D hearts & metallic trim gleam naturally
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRenderTarget.texture;
  pmremGenerator.dispose();

  // Warm/cool 3-point lighting rig
  const hemiLight = new THREE.HemisphereLight(0xc8d8ff, 0x3a1428, 0.9);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffd7e5, 2.2);
  keyLight.position.set(12, 16, 14);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xff5ea3, 1.8);
  rimLight.position.set(-14, 6, -12);
  scene.add(rimLight);

  const coreGlowLight = new THREE.PointLight(0xff4f97, 2.4, 24, 1.5);
  coreGlowLight.position.set(0, 3.8, 0);
  scene.add(coreGlowLight);

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 240);
  const defaultPreset = getCameraPreset('default');

  function getResponsivePresetPosition(presetId: CameraPresetId): [number, number, number] {
    const base = getCameraPreset(presetId).position;
    const aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1);
    if (aspect < 0.85) {
      // Pull camera back gracefully on portrait phones so the full heart & disk fit cleanly
      const pull = Math.min(1.85, 0.96 / Math.max(0.45, aspect));
      return [base[0] * pull, base[1] * (0.92 + (pull - 1) * 0.35), base[2] * pull];
    }
    return base;
  }

  let stage: AppStage = initialStage;
  let autoOrbit = true;
  let orbitSpeed = 1;
  let focusedMemoryId: string | null = null;
  let hoveredMemoryId: string | null = null;

  if (stage === 'intro') {
    camera.position.set(0, 3.2, 34);
  } else {
    camera.position.set(...getResponsivePresetPosition('default'));
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 7.5;
  controls.maxDistance = 56;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.minPolarAngle = 0.12;
  controls.target.set(...defaultPreset.target);
  controls.update();

  let cameraTransitionActive = false;
  const desiredCameraPos = new THREE.Vector3(...getResponsivePresetPosition('default'));
  const desiredCameraTarget = new THREE.Vector3(...defaultPreset.target);

  controls.addEventListener('start', () => {
    cameraTransitionActive = false;
  });

  // Track disposables cleanly
  const glowTexture = createGlowSpriteTexture();

  // --- 1. Deep Starfield Background ---
  const starCount = 2600;
  const starRng = createSeededRng(777123);
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 34 + starRng() * 72;
    const theta = starRng() * Math.PI * 2;
    const phi = Math.acos(2 * starRng() - 1);
    const idx = i * 3;
    starPositions[idx] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[idx + 1] = r * Math.cos(phi);
    starPositions[idx + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = starRng();
    if (tint > 0.72) {
      starColors[idx] = 1.0;
      starColors[idx + 1] = 0.74;
      starColors[idx + 2] = 0.88;
    } else if (tint > 0.45) {
      starColors[idx] = 0.88;
      starColors[idx + 1] = 0.92;
      starColors[idx + 2] = 1.0;
    } else {
      starColors[idx] = 1.0;
      starColors[idx + 1] = 0.96;
      starColors[idx + 2] = 0.92;
    }
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.42,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  scene.add(starPoints);

  // --- 2. Central Galaxy Group ---
  const galaxyGroup = new THREE.Group();
  galaxyGroup.visible = stage !== 'intro';
  galaxyGroup.scale.setScalar(stage === 'intro' ? 0.01 : 1);
  scene.add(galaxyGroup);

  // 2a. Event Horizon Black Hole Sphere
  const blackHoleGeo = new THREE.SphereGeometry(1.48, 32, 32);
  const blackHoleMat = new THREE.MeshBasicMaterial({ color: 0x020104 });
  const blackHoleMesh = new THREE.Mesh(blackHoleGeo, blackHoleMat);
  blackHoleMesh.position.y = 0.02;
  galaxyGroup.add(blackHoleMesh);

  // 2b. Glowing Photon Ring Fresnel Shell (refined sleek halo around horizon)
  const photonRingGeo = new THREE.SphereGeometry(1.66, 32, 32);
  const photonRingMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorInner: { value: new THREE.Color(0xfff4f8) },
      uColorOuter: { value: new THREE.Color(0xff3890) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorInner;
      uniform vec3 uColorOuter;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float ndv = max(0.0, dot(vNormal, vViewDir));
        float fresnel = pow(1.0 - ndv, 4.2);
        float pulse = 0.9 + 0.1 * sin(uTime * 2.2);
        vec3 col = mix(uColorOuter, uColorInner, fresnel * 0.85);
        gl_FragColor = vec4(col * 1.5, fresnel * 0.85 * pulse);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const photonRingMesh = new THREE.Mesh(photonRingGeo, photonRingMat);
  galaxyGroup.add(photonRingMesh);

  // 2c. Swirling Logarithmic Spiral Accretion Disk Shader
  const diskGeo = new THREE.RingGeometry(1.38, 12.8, 96, 8);
  diskGeo.rotateX(-Math.PI / 2);
  const diskMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vLocalPos;
      void main() {
        vLocalPos = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vLocalPos;

      void main() {
        float r = length(vLocalPos);
        float normR = clamp((r - 1.38) / (12.8 - 1.38), 0.0, 1.0);
        float angle = atan(vLocalPos.y, vLocalPos.x);

        // Swirling multi-arm logarithmic vortex pattern
        float swirlA = sin(angle * 4.0 - r * 1.45 + uTime * 0.75);
        float swirlB = cos(angle * 2.0 - r * 0.9 + uTime * 0.48);
        float arms = smoothstep(-0.35, 0.92, swirlA * 0.65 + swirlB * 0.45);

        // Intense hot inner rim fading gracefully into space
        float innerGlow = exp(-normR * 7.2);
        float outerFade = smoothstep(1.0, 0.14, normR);
        float innerHole = smoothstep(0.0, 0.08, normR);

        vec3 hotWhite = vec3(1.0, 0.94, 0.97);
        vec3 magenta = vec3(1.0, 0.2, 0.56);
        vec3 violet = vec3(0.45, 0.09, 0.36);

        vec3 color = mix(violet, magenta, arms * 0.78 + innerGlow * 0.55);
        color = mix(color, hotWhite, innerGlow * 0.85 + pow(arms, 4.0) * (1.0 - normR) * 0.35);

        float alpha = (arms * 0.52 + innerGlow * 0.95) * outerFade * innerHole;
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const diskMesh = new THREE.Mesh(diskGeo, diskMat);
  galaxyGroup.add(diskMesh);

  // 2d. Swirling Accretion Spiral Particle Field
  const spiralCloud = generateAccretionSpiralCloud(3400, {
    innerRadius: 1.55,
    outerRadius: 13.8,
    arms: 5,
    spin: 1.4,
    seed: 202612,
  });
  const spiralGeo = new THREE.BufferGeometry();
  spiralGeo.setAttribute('position', new THREE.BufferAttribute(spiralCloud.positions, 3));
  spiralGeo.setAttribute('color', new THREE.BufferAttribute(spiralCloud.colors, 3));
  const spiralMat = new THREE.PointsMaterial({
    size: 0.24,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const spiralPoints = new THREE.Points(spiralGeo, spiralMat);
  galaxyGroup.add(spiralPoints);

  // --- 3. Hero Volumetric 3D Particle Heart Above Vortex ---
  const heartGroup = new THREE.Group();
  galaxyGroup.add(heartGroup);

  const heartCloud = generateHeartPointCloud(4200, {
    scale: 0.235,
    centerY: 4.95,
    depth: 1.45,
    seed: 20260214,
  });
  const heartGeo = new THREE.BufferGeometry();
  heartGeo.setAttribute('position', new THREE.BufferAttribute(heartCloud.positions, 3));
  heartGeo.setAttribute('color', new THREE.BufferAttribute(heartCloud.colors, 3));
  heartGeo.setAttribute('aSize', new THREE.BufferAttribute(heartCloud.sizes, 1));
  heartGeo.setAttribute('aPhase', new THREE.BufferAttribute(heartCloud.phases, 1));

  const heartShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTexture: { value: glowTexture },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 color;
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vColor = color;
        float twinkle = 0.68 + 0.32 * sin(uTime * 3.1 + aPhase * 6.2831);
        vTwinkle = twinkle;

        vec3 pos = position;
        // Subtle organic heartbeat wave anchored around the heart center
        vec3 center = vec3(0.0, 4.95, 0.0);
        vec3 rel = pos - center;
        float beat = 1.0 + 0.032 * sin(uTime * 3.0) + 0.016 * sin(uTime * 6.0);
        pos = center + rel * beat;
        pos.y += sin(uTime * 1.4) * 0.16;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (115.0 / max(1.0, -mvPosition.z));
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        float alpha = tex.a * vTwinkle;
        if (alpha < 0.04) discard;
        gl_FragColor = vec4(vColor * (0.95 + 0.35 * vTwinkle), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const heartPoints = new THREE.Points(heartGeo, heartShaderMat);
  heartGroup.add(heartPoints);

  // Subtle vertical light beam connecting the event horizon to the heart tip
  const beamGeo = new THREE.CylinderGeometry(0.16, 1.1, 3.2, 24, 1, true);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.4, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float shimmer = 0.78 + 0.22 * sin(uTime * 2.6 + vUv.y * 10.0);
        vec3 col = mix(vec3(1.0, 0.25, 0.6), vec3(1.0, 0.85, 0.93), 1.0 - vUv.y);
        gl_FragColor = vec4(col, fade * 0.28 * shimmer);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.y = 1.65;
  galaxyGroup.add(beamMesh);

  // --- 4. Floating Orbiting 3D Mini Hearts (inspired directly by the TikTok code!) ---
  const miniHeartGeo = createExtrudedMiniHeartGeometry();
  const miniHeartMaterials = [
    new THREE.MeshPhysicalMaterial({
      color: 0xff4b91,
      emissive: 0x6e0a34,
      emissiveIntensity: 0.7,
      roughness: 0.22,
      metalness: 0.28,
      clearcoat: 0.8,
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0xff8fbd,
      emissive: 0x5c1130,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.7,
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0xffcfa0,
      emissive: 0x663010,
      emissiveIntensity: 0.5,
      roughness: 0.18,
      metalness: 0.82,
      clearcoat: 0.6,
    }),
  ];

  const floatingHeartsGroup = new THREE.Group();
  galaxyGroup.add(floatingHeartsGroup);
  const orbitingHearts: OrbitingHeartItem[] = [];
  const heartRng = createSeededRng(449911);

  for (let i = 0; i < 30; i++) {
    const mat = miniHeartMaterials[i % miniHeartMaterials.length];
    const mesh = new THREE.Mesh(miniHeartGeo, mat);
    const scale = 0.56 + heartRng() * 0.62;
    mesh.scale.setScalar(scale);

    // Keep inner clearance wide so mini hearts frame the hero heart & black hole cleanly
    const radius = 7.4 + heartRng() * 10.5;
    const angle = heartRng() * Math.PI * 2;
    const yOffset = (heartRng() - 0.35) * 6.4;
    const speed = 0.08 + heartRng() * 0.13;

    const p = computeOrbitPosition(angle, radius, yOffset, 0.94);
    mesh.position.set(p.x, p.y, p.z);
    floatingHeartsGroup.add(mesh);

    orbitingHearts.push({
      mesh,
      radius,
      angle,
      speed,
      yOffset,
      bobPhase: heartRng() * Math.PI * 2,
      spinX: (heartRng() - 0.5) * 0.8,
      spinY: 0.5 + heartRng() * 0.9,
    });
  }

  // --- 5. Orbiting Romantic Phrase Sprites ---
  const phrasesGroup = new THREE.Group();
  galaxyGroup.add(phrasesGroup);
  let phraseItems: OrbitingPhraseItem[] = [];

  function rebuildPhrases(phrases: string[]) {
    for (const item of phraseItems) {
      phrasesGroup.remove(item.sprite);
      item.material.map?.dispose();
      item.material.dispose();
    }
    phraseItems = [];

    const safePhrases = phrases.length > 0 ? phrases : ['I Love You'];
    const variants: Array<'rose' | 'white' | 'gold'> = ['white', 'rose', 'gold'];

    safePhrases.forEach((phrase, i) => {
      const ringIndex = i % 2;
      const texture = createPhraseTexture(
        phrase,
        maxAnisotropy,
        variants[i % variants.length]
      );
      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        opacity: 0.94,
      });
      const sprite = new THREE.Sprite(material);
      const scaleW = ringIndex === 0 ? 4.3 : 3.9;
      sprite.scale.set(scaleW, scaleW * (112 / 512), 1);

      const angle = (i / safePhrases.length) * Math.PI * 2;
      const radius = ringIndex === 0 ? 9.6 : 13.0;
      const yOffset = ringIndex === 0 ? 0.55 + Math.sin(i * 1.9) * 0.65 : -0.35 + Math.cos(i * 1.7) * 0.9;
      const pos = computeOrbitPosition(angle, radius, yOffset, 0.96);
      sprite.position.set(pos.x, pos.y, pos.z);
      phrasesGroup.add(sprite);

      phraseItems.push({
        sprite,
        material,
        angle,
        radius,
        yOffset,
        speed: ringIndex === 0 ? 0.085 : 0.058,
      });
    });
  }

  // --- 6. Orbiting Clickable Memory Cards ---
  const memoriesGroup = new THREE.Group();
  galaxyGroup.add(memoriesGroup);
  const hitMeshGeo = new THREE.PlaneGeometry(2.55, 2.55);
  const hitMeshMat = new THREE.MeshBasicMaterial({
    visible: false,
    side: THREE.DoubleSide,
  });
  let memoryItems: OrbitingMemoryItem[] = [];
  let memoryHitTargets: THREE.Object3D[] = [];

  function rebuildMemories(memories: MemoryCardData[]) {
    for (const item of memoryItems) {
      memoriesGroup.remove(item.sprite);
      memoriesGroup.remove(item.hitMesh);
      item.material.map?.dispose();
      item.material.dispose();
    }
    memoryItems = [];
    memoryHitTargets = [];

    const count = memories.length;
    memories.forEach((mem, i) => {
      const texture = createMemoryCardTexture(mem.illustration, maxAnisotropy);
      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.scale.set(2.05, 2.05, 1);

      // If the user uploaded a custom photo, swap in the loaded image once ready
      if (mem.customImageUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const customTex = createMemoryCardTexture(
            mem.illustration,
            maxAnisotropy,
            img
          );
          material.map?.dispose();
          material.map = customTex;
          material.needsUpdate = true;
        };
        img.src = mem.customImageUrl;
      }

      const hitMesh = new THREE.Mesh(hitMeshGeo, hitMeshMat);
      hitMesh.userData.memoryId = mem.id;

      const angle = (i / Math.max(1, count)) * Math.PI * 2 + 0.35;
      const radius = 8.6 + (i % 2) * 2.1;
      const yOffset = 1.65 + (i % 3) * 0.72 - 0.55;
      const pos = computeOrbitPosition(angle, radius, yOffset, 0.94);

      sprite.position.set(pos.x, pos.y, pos.z);
      hitMesh.position.copy(sprite.position);
      memoriesGroup.add(sprite);
      memoriesGroup.add(hitMesh);
      memoryHitTargets.push(hitMesh);

      memoryItems.push({
        id: mem.id,
        sprite,
        hitMesh,
        material,
        angle,
        radius,
        yOffset,
        bobPhase: i * 1.15,
        currentScale: 2.05,
      });
    });
  }

  rebuildPhrases(initialConfig.orbitPhrases);
  rebuildMemories(initialConfig.memories);

  // --- 7. Warp Tunnel Streak Effect (plays when entering galaxy) ---
  const warpCount = 360;
  const warpRng = createSeededRng(331122);
  const warpPositions = new Float32Array(warpCount * 3);
  const warpColors = new Float32Array(warpCount * 3);
  for (let i = 0; i < warpCount; i++) {
    const r = 1.8 + warpRng() * 14;
    const a = warpRng() * Math.PI * 2;
    const z = (warpRng() - 0.5) * 44;
    const idx = i * 3;
    warpPositions[idx] = Math.cos(a) * r;
    warpPositions[idx + 1] = 2.6 + Math.sin(a) * r;
    warpPositions[idx + 2] = z;

    warpColors[idx] = 1.0;
    warpColors[idx + 1] = 0.55 + warpRng() * 0.4;
    warpColors[idx + 2] = 0.8 + warpRng() * 0.2;
  }
  const warpGeo = new THREE.BufferGeometry();
  warpGeo.setAttribute('position', new THREE.BufferAttribute(warpPositions, 3));
  warpGeo.setAttribute('color', new THREE.BufferAttribute(warpColors, 3));
  const warpMat = new THREE.PointsMaterial({
    size: 0.62,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const warpPoints = new THREE.Points(warpGeo, warpMat);
  scene.add(warpPoints);

  // Slight cosmic tilt to match the dramatic perspective in the video
  galaxyGroup.rotation.z = -0.06;
  galaxyGroup.rotation.x = 0.04;

  // --- Raycasting for interactive memory cards ---
  const raycaster = new THREE.Raycaster();
  let lastHoverCheck = 0;
  let pointerDownX = 0;
  let pointerDownY = 0;

  function updatePointerCoords(event: PointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function handlePointerDown(event: PointerEvent) {
    pointerDownX = event.clientX;
    pointerDownY = event.clientY;
  }

  function handlePointerMove(event: PointerEvent) {
    if (stage !== 'galaxy') return;
    const now = performance.now();
    if (now - lastHoverCheck < 50) return;
    lastHoverCheck = now;

    updatePointerCoords(event);
    raycaster.setFromCamera(_pointer, camera);
    const hits = raycaster.intersectObjects(memoryHitTargets, false);
    if (hits.length > 0) {
      hoveredMemoryId = String(hits[0].object.userData.memoryId || '');
      renderer.domElement.style.cursor = 'pointer';
    } else {
      hoveredMemoryId = null;
      renderer.domElement.style.cursor = 'grab';
    }
  }

  function handlePointerUp(event: PointerEvent) {
    if (stage !== 'galaxy') return;
    const moveDist = Math.hypot(
      event.clientX - pointerDownX,
      event.clientY - pointerDownY
    );
    if (moveDist > 8) return;

    updatePointerCoords(event);
    raycaster.setFromCamera(_pointer, camera);
    const hits = raycaster.intersectObjects(memoryHitTargets, false);
    if (hits.length > 0) {
      const memId = String(hits[0].object.userData.memoryId || '');
      if (memId) {
        callbacks.onSelectMemory(memId);
      }
    }
  }

  function handleContextLost(e: Event) {
    e.preventDefault();
    callbacks.onWebGLContextLost?.();
  }

  function handleContextRestored() {
    callbacks.onWebGLContextRestored?.();
  }

  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  renderer.domElement.addEventListener('pointermove', handlePointerMove);
  renderer.domElement.addEventListener('pointerup', handlePointerUp);
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  function handleResize() {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    const pr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    heartShaderMat.uniforms.uPixelRatio.value = pr;
  }
  window.addEventListener('resize', handleResize);

  // --- Animation loop with proper software-WebGL pacing (`afterDraw`) ---
  let disposed = false;
  let frameId = 0;
  let enteringProgress = 0;
  let elapsed = 0;
  let lastNow = performance.now();

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 6);
  }

  function tick() {
    if (disposed) return;

    const now = performance.now();
    const delta = Math.min(0.08, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    elapsed += delta;

    // Update shaders
    photonRingMat.uniforms.uTime.value = elapsed;
    diskMat.uniforms.uTime.value = elapsed;
    heartShaderMat.uniforms.uTime.value = elapsed;
    beamMat.uniforms.uTime.value = elapsed;

    // Subtle galaxy breathing & swirl
    const activeSpeed = autoOrbit ? orbitSpeed : 0.14;
    spiralPoints.rotation.y += delta * 0.22 * activeSpeed;
    starPoints.rotation.y += delta * 0.015;
    heartGroup.rotation.y = Math.sin(elapsed * 0.36) * 0.22;

    // Update orbiting 3D mini hearts
    for (let i = 0; i < orbitingHearts.length; i++) {
      const h = orbitingHearts[i];
      h.angle += delta * h.speed * activeSpeed;
      const bobY = h.yOffset + Math.sin(elapsed * 1.35 + h.bobPhase) * 0.45;
      const p = computeOrbitPosition(h.angle, h.radius, bobY, 0.94);
      h.mesh.position.set(p.x, p.y, p.z);
      h.mesh.rotation.y += delta * h.spinY;
      h.mesh.rotation.x += delta * h.spinX;
    }

    // Update orbiting romantic phrase sprites
    for (let i = 0; i < phraseItems.length; i++) {
      const item = phraseItems[i];
      item.angle += delta * item.speed * activeSpeed;
      const p = computeOrbitPosition(item.angle, item.radius, item.yOffset, 0.96);
      item.sprite.position.set(p.x, p.y, p.z);
    }

    // Update orbiting clickable memory cards & keep proxy hit meshes aligned
    for (let i = 0; i < memoryItems.length; i++) {
      const m = memoryItems[i];
      if (!focusedMemoryId) {
        m.angle += delta * 0.072 * activeSpeed;
      }
      const bobY = m.yOffset + Math.sin(elapsed * 1.1 + m.bobPhase) * 0.3;
      const p = computeOrbitPosition(m.angle, m.radius, bobY, 0.94);
      m.sprite.position.set(p.x, p.y, p.z);
      m.hitMesh.position.copy(m.sprite.position);
      m.hitMesh.quaternion.copy(camera.quaternion);

      const targetScale =
        m.id === focusedMemoryId ? 2.75 : m.id === hoveredMemoryId ? 2.45 : 2.05;
      m.currentScale = THREE.MathUtils.damp(m.currentScale, targetScale, 8, delta);
      m.sprite.scale.set(m.currentScale, m.currentScale, 1);
    }

    // Stage-driven camera motion & warp transition
    if (stage === 'intro') {
      galaxyGroup.visible = false;
      _targetPos.set(Math.sin(elapsed * 0.16) * 2.2, 3.2, 34);
      _targetLook.set(0, 2.2, 0);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 1.8, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 1.8, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 1.8, delta);
      controls.target.lerp(_targetLook, Math.min(1, delta * 2.5));
      warpMat.opacity = THREE.MathUtils.damp(warpMat.opacity, 0, 5, delta);
    } else if (stage === 'entering') {
      galaxyGroup.visible = true;
      enteringProgress = Math.min(1, enteringProgress + delta * 0.36);
      const ease = 1 - Math.pow(1 - enteringProgress, 3);
      galaxyGroup.scale.setScalar(0.08 + ease * 0.92);

      // Rush warp streak particles smoothly outward past camera
      const bell = Math.sin(enteringProgress * Math.PI);
      warpMat.opacity = bell * 0.92;
      warpPoints.position.z = enteringProgress * 32;
      warpPoints.rotation.z += delta * 0.9;

      const respPos = getResponsivePresetPosition('default');
      _targetPos.set(...respPos);
      _targetLook.set(...defaultPreset.target);
      camera.position.set(
        THREE.MathUtils.lerp(0, _targetPos.x, ease),
        THREE.MathUtils.lerp(3.2, _targetPos.y, ease),
        THREE.MathUtils.lerp(36, _targetPos.z, ease)
      );
      controls.target.lerp(_targetLook, Math.min(1, ease * 1.2));

      if (enteringProgress >= 1) {
        stage = 'galaxy';
        galaxyGroup.scale.setScalar(1);
        warpMat.opacity = 0;
        warpPoints.position.z = 0;
        callbacks.onEnterComplete();
      }
    } else {
      galaxyGroup.visible = true;
      galaxyGroup.scale.setScalar(1);
      warpMat.opacity = THREE.MathUtils.damp(warpMat.opacity, 0, 6, delta);
      if (cameraTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          desiredCameraPos.x,
          4.2,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          desiredCameraPos.y,
          4.2,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          desiredCameraPos.z,
          4.2,
          delta
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          desiredCameraTarget.x,
          4.2,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          desiredCameraTarget.y,
          4.2,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          desiredCameraTarget.z,
          4.2,
          delta
        );

        if (
          camera.position.distanceToSquared(desiredCameraPos) < 0.01 &&
          controls.target.distanceToSquared(desiredCameraTarget) < 0.01
        ) {
          cameraTransitionActive = false;
        }
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    setStage(nextStage: AppStage) {
      if (nextStage === 'entering' && stage === 'intro') {
        enteringProgress = 0;
        warpPoints.position.z = 0;
        cameraTransitionActive = false;
      }
      if (nextStage === 'galaxy' && stage === 'intro') {
        const preset = getCameraPreset('default');
        camera.position.set(...getResponsivePresetPosition('default'));
        controls.target.set(...preset.target);
        controls.update();
      }
      stage = nextStage;
    },

    setCameraPreset(presetId: CameraPresetId) {
      const preset = getCameraPreset(presetId);
      desiredCameraPos.set(...getResponsivePresetPosition(presetId));
      desiredCameraTarget.set(...preset.target);
      cameraTransitionActive = true;
    },

    setAutoOrbit(enabled: boolean) {
      autoOrbit = enabled;
    },

    setOrbitSpeed(multiplier: number) {
      orbitSpeed = Math.max(0.25, Math.min(2.5, multiplier));
    },

    updateConfig(config: GalaxyGiftConfig) {
      rebuildPhrases(config.orbitPhrases);
      rebuildMemories(config.memories);
    },

    focusMemory(memoryId: string | null) {
      focusedMemoryId = memoryId;
    },

    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      starGeo.dispose();
      starMat.dispose();
      blackHoleGeo.dispose();
      blackHoleMat.dispose();
      photonRingGeo.dispose();
      photonRingMat.dispose();
      diskGeo.dispose();
      diskMat.dispose();
      spiralGeo.dispose();
      spiralMat.dispose();
      heartGeo.dispose();
      heartShaderMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      miniHeartGeo.dispose();
      miniHeartMaterials.forEach((m) => m.dispose());
      warpGeo.dispose();
      warpMat.dispose();
      hitMeshGeo.dispose();
      hitMeshMat.dispose();
      glowTexture.dispose();
      envRenderTarget.dispose();

      phraseItems.forEach((p) => {
        p.material.map?.dispose();
        p.material.dispose();
      });
      memoryItems.forEach((m) => {
        m.material.map?.dispose();
        m.material.dispose();
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
