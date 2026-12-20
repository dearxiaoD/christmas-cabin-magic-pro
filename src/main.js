import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createMagicTree } from './magicTree.js';
import { CabinAudioEngine } from './audioEngine.js';
import { createHeartKeepsakeBox, initKeepsakeController } from './keepsake.js';
import { createSantaSleigh3D } from './sleigh3d.js';
import { buildPhysicalPopupBookRig } from './popupBook.js';

const audio = new CabinAudioEngine();

const WALL_PALETTES = {
  holly: { hex: 0x356054, emissive: 0x0f201b, label: '冬青绿' },
  clay:  { hex: 0xb67064, emissive: 0x3a1c17, label: '玫瑰陶土' },
  oat:   { hex: 0xdccaa6, emissive: 0x352c1e, label: '燕麦奶油' }
};
const wallMats = [];
let wallGrayMap = null;
function makeNeutralWallTex(origTex) {
  if (!origTex || !origTex.image) return null;
  try {
    const img = origTex.image;
    const w = img.width || img.naturalWidth || 256;
    const h = img.height || img.naturalHeight || 256;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    // Measure average luminance so we normalize dark emerald wallpaper up to neutral bright grain!
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) {
      sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }
    const avg = Math.max(12, sum / (d.length / 4));
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Preserve crisp wallpaper damask/plaster relief while neutralizing green hue completely
      const norm = Math.max(0.55, Math.min(1.0, 0.86 + ((lum - avg) / avg) * 0.45));
      const v = Math.round(norm * 255);
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(id, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = origTex.wrapS;
    tex.wrapT = origTex.wrapT;
    tex.repeat.copy(origTex.repeat);
    tex.offset.copy(origTex.offset);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}
function applyWallPalette(key) {
  const pal = WALL_PALETTES[key] || WALL_PALETTES.holly;
  const amb = wakeFactors ? wakeFactors.ambient : 1;
  wallMats.forEach((m) => {
    if (wallGrayMap) m.map = wallGrayMap;
    else m.map = null; // fallback solid color if texture image unreadable
    m.color.setHex(pal.hex);
    if (m.emissive) {
      m.emissive.setHex(pal.emissive);
      m.emissiveIntensity = 0.32 * amb;
    }
    const rec = wakeRec.ambient.find((r) => r.mat === m);
    if (rec) rec.base = 0.32;
    m.needsUpdate = true;
  });
}
const sleigh3D = createSantaSleigh3D();
let sleighT = -1; // < 0 means idle; 0..1 flies across the arched window sky
let popupBookRig = null;
let flameLevel = 0.72;
let heartBox3D = null;
let keepsakeCtrl = null;
const starRainDrops = [];
const cozyAnims = { bearL: 0, bearR: 0, snowman: 0, wreath: 0, lion: 0 };
const cookiesList = [];
let cookiesEaten = 0;

const MEMORIES = [
  { url: './photos/memory_1.jpg', cap: '雪夜木屋的暖光', date: 'Dec 24 · Winter at the Cabin' },
  { url: './photos/memory_2.jpg', cap: '壁炉旁的热可可与常青枝', date: 'Dec 24 · Fireside Cocoa' },
  { url: './photos/memory_3.jpg', cap: '灯火璀璨的圣诞市集', date: 'Dec 25 · Christmas Market' },
  { url: './photos/memory_4.jpg', cap: '金色铃铛与霜雪松针', date: 'Dec 25 · Golden Bells' }
];

const SKY_MOODS = [
  { label: '🌌 极光之夜', color: 0xffffff, emissive: 0x1a3f5c, emissiveIntensity: 0.35, light: 0x7aaeff, auroraA: 0x2cffb4, auroraB: 0x4a78ff },
  { label: '🌙 静谧蓝雪', color: 0xc8ddff, emissive: 0x0f1f48, emissiveIntensity: 0.25, light: 0x6b90ff, auroraA: 0x6ce0ff, auroraB: 0x9966ff },
  { label: '🌆 暖冬暮色', color: 0xffd2a8, emissive: 0x5c2618, emissiveIntensity: 0.32, light: 0xffaa70, auroraA: 0xffa65c, auroraB: 0xe85a98 }
];

const wrap = document.getElementById('canvas-wrap');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090604);
scene.fog = new THREE.FogExp2(0x100906, 0.026);

const IS_MOBILE_DEVICE = /Android|iPhone|iPad|iPod|Mobile|MicroMessenger|HarmonyOS|MQQBrowser|UCBrowser/i.test(navigator.userAgent)
  || window.matchMedia('(pointer: coarse)').matches
  || navigator.maxTouchPoints > 0;
const IS_MOBILE = IS_MOBILE_DEVICE && Math.min(window.innerWidth, window.innerHeight) <= 700;
const BLOOM_SCALE = IS_MOBILE ? 0.5 : 1;
const rotateMql = window.matchMedia('(orientation: portrait) and (max-width: 900px) and (pointer: coarse)');
let isPortraitBlocked = false;
let rotateDismissed = false;
let rotatePollTimer = 0;

function detectIsLandscape() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const ang = typeof screen.orientation?.angle === 'number'
    ? screen.orientation.angle
    : (typeof window.orientation === 'number' ? window.orientation : 0);
  const oType = screen.orientation?.type || '';
  const byScreenType = oType.startsWith('landscape');
  const byAngle = Math.abs(ang) === 90 || Math.abs(ang) === 270;
  const byRatio = w > h;
  const byVisualVp = window.visualViewport ? window.visualViewport.width > window.visualViewport.height : false;
  return byRatio || byVisualVp || byScreenType || byAngle;
}

function updateOrientationClasses() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const rootEl = document.documentElement;
  const isLand = detectIsLandscape();
  const portrait = IS_MOBILE_DEVICE && !isLand && !rotateDismissed && w <= 900;
  const landscape = IS_MOBILE_DEVICE && isLand;
  rootEl.classList.toggle('is-portrait-mobile', portrait);
  rootEl.classList.toggle('is-landscape-mobile', landscape);
  rootEl.classList.toggle('rotate-dismissed', rotateDismissed);
  isPortraitBlocked = portrait;
  // Light fallback watcher strictly while blocked so Android WebViews that swallow orientation events never stay stuck
  if (isPortraitBlocked && !rotatePollTimer) {
    rotatePollTimer = window.setInterval(() => {
      if (detectIsLandscape() || rotateDismissed) {
        updateOrientationClasses();
        if (typeof syncViewport === 'function') syncViewport();
      }
    }, 450);
  } else if (!isPortraitBlocked && rotatePollTimer) {
    clearInterval(rotatePollTimer);
    rotatePollTimer = 0;
  }
}
updateOrientationClasses();
let warmupFrames = 2;
let lastClockSec = -1;

const BASE_FOV = 48;
function getResponsiveFov(aspect) {
  if (aspect >= 1.15) return BASE_FOV;
  const targetTanH = Math.tan(THREE.MathUtils.degToRad(BASE_FOV * 0.5)) * 1.15;
  const vRad = Math.atan(targetTanH / Math.max(0.42, aspect));
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vRad) * 2, BASE_FOV, 74);
}
function getPixelRatioCap() {
  return Math.min(window.devicePixelRatio || 1, 2);
}

const camera = new THREE.PerspectiveCamera(getResponsiveFov(window.innerWidth / window.innerHeight), window.innerWidth / window.innerHeight, 0.05, 70);
camera.position.set(-0.08, 1.78, -3.72);

const renderer = new THREE.WebGLRenderer({ antialias: !IS_MOBILE, powerPreference: 'high-performance' });
renderer.setPixelRatio(getPixelRatioCap());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
wrap.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();

const loaderEl = document.getElementById('loader');
const loaderTextEl = document.getElementById('loader-text');
let cabinReady = false;
let pendingEnterAction = null;
let hdrUpgradeStarted = false;

// Baseline environment lighting (instant RoomEnvironment; 5.7 MB 2K HDR lazy-loads after cabin mounts)
let envBaseIntensity = 0.55;

function setFallbackEnv() {
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  envBaseIntensity = 0.55;
  if ('environmentIntensity' in scene) scene.environmentIntensity = envBaseIntensity;
}
setFallbackEnv();

function loadHdrUpgrade() {
  if (hdrUpgradeStarted) return;
  const conn = navigator.connection;
  if (conn && (conn.saveData || /^(slow-)?2g|3g$/i.test(conn.effectiveType || ''))) return;
  hdrUpgradeStarted = true;
  new RGBELoader().load(
    './hdr/warm_cabin_2k.hdr',
    (hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = pmrem.fromEquirectangular(hdr).texture;
      envBaseIntensity = 0.65;
      if ('environmentIntensity' in scene) scene.environmentIntensity = envBaseIntensity * (wakeFactors ? wakeFactors.ambient : 1);
      hdr.dispose();
    },
    undefined,
    () => {} // RoomEnvironment fallback is already active
  );
}

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth * BLOOM_SCALE)), Math.max(1, Math.floor(window.innerHeight * BLOOM_SCALE))),
  0.22, // refined subtle glow — no washed-out hearth rug
  0.45,
  0.92  // only true bright highlights (flames, fairy lights, tree stars) bloom
);
composer.addPass(bloomPass);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxDistance = 5.8;
controls.minDistance = 0.85;
controls.maxPolarAngle = Math.PI * 0.54;
controls.minPolarAngle = Math.PI * 0.20;
controls.target.set(0.0, 1.44, 1.55);
controls.update();

// Cinematic Lighting Rig (warm fire vs cool arched-window rim)
const hemiLight = new THREE.HemisphereLight(0xffdfba, 0x160e09, 0.36);
scene.add(hemiLight);

const fireLight = new THREE.PointLight(0xff7d2b, 11.5, 9.0, 2);
fireLight.position.set(-0.55, 0.68, 2.02);
fireLight.castShadow = true;
const fireShadowRes = IS_MOBILE ? 512 : 2048;
fireLight.shadow.mapSize.set(fireShadowRes, fireShadowRes);
fireLight.shadow.bias = -0.0006;
fireLight.shadow.radius = 3;
scene.add(fireLight);

const treeLight = new THREE.PointLight(0xffd073, 7.2, 7.2, 2);
treeLight.position.set(1.72, 2.08, 1.38);
scene.add(treeLight);

const windowRim = new THREE.PointLight(SKY_MOODS[0].light, 2.8, 8.5, 2);
windowRim.position.set(-2.35, 2.05, 1.85);
scene.add(windowRim);

const tableSpot = new THREE.SpotLight(0xffe2b0, 9.5, 7.5, Math.PI * 0.36, 0.68, 2);
tableSpot.position.set(-1.65, 2.65, -1.35);
tableSpot.target.position.set(-1.68, 0.56, -0.35);
scene.add(tableSpot, tableSpot.target);

// Subtle floating warm dust motes & hearth embers
function createAmbientDust() {
  const count = IS_MOBILE ? 100 : 220;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 6.5;
    pos[i * 3 + 1] = 0.25 + Math.random() * 3.1;
    pos[i * 3 + 2] = -2.2 + Math.random() * 5.0;
    vel[i] = 0.04 + Math.random() * 0.08;
    phase[i] = Math.random() * Math.PI * 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffe2a8,
    size: 0.022,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  return { pts, geo, vel, phase, count };
}
const dust = createAmbientDust();

// MAGIC CHRISTMAS Particle Tree on LEFT (+X), lifted +0.22m so gift boxes open freely underneath with zero clipping!
const TREE_POS = new THREE.Vector3(1.78, 0.22, 1.78);
const magicTree = createMagicTree(scene, TREE_POS, MEMORIES, { isMobile: IS_MOBILE });
magicTree.setViewportHalfH(window.innerHeight * renderer.getPixelRatio() * 0.5);
scene.add(sleigh3D.root);

// Shader material handles & fireplace sparks (declared before applyWake runs)
let skyShaderMat = null;
const fireShaderMats = [];
let hearthSparks = null;

// ============================================================================
// Slow awakening — after the door, the room starts lights-off and warms up
// in stages: embers → fire → tree fairy lights → lamps → full warm ambient.
// ============================================================================
const WAKE_DURATION_MS = 8600;
const wakeState = { phase: 'off', t0: 0, startAt: 0 };
const wakeShadeEl = document.getElementById('wake-shade');
const wakeCaptionEl = document.getElementById('wake-caption');

const wakeRec = { fire: [], tree: [], lamp: [], sky: [], ambient: [] };
const wakeSeenMats = new Set();
const wakeTree = { pointMats: [], basicMats: [], standardMats: [] };
let wakeFactors = null;
let wakeLevelValue = 0;

function wakeGroupForName(name = '') {
  if (/Flame|Ember|Candle/i.test(name)) return 'fire';
  if (/FairyLight|Star_Topper/i.test(name)) return 'tree';
  if (/Window|Frost|CrystalIce/i.test(name)) return 'sky';
  if (/Lamp|Bulb|Warm/i.test(name)) return 'lamp';
  return 'ambient';
}

function registerCabinWakeMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m || wakeSeenMats.has(m) || typeof m.emissiveIntensity !== 'number') continue;
      wakeSeenMats.add(m);
      wakeRec[wakeGroupForName(m.name)].push({ mat: m, base: m.emissiveIntensity });
    }
  });
}

(function collectMagicTreeWake() {
  magicTree.root.traverse((o) => {
    if (o === magicTree.hitCone || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (m.isPointsMaterial) wakeTree.pointMats.push({ mat: m, base: m.opacity });
      else if (m.isMeshBasicMaterial && m.map) wakeTree.basicMats.push({ mat: m, base: m.color.clone() });
      else if (typeof m.emissiveIntensity === 'number' && !m.isSpriteMaterial) wakeTree.standardMats.push({ mat: m, base: m.emissiveIntensity });
    }
  });
})();

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth01 = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const sstep = (a, b, x) => smooth01((x - a) / (b - a));

function wakeCurves(w) {
  return {
    fire: 0.035 + 0.965 * sstep(0.03, 0.42, w),
    tree: sstep(0.22, 0.82, w),
    lamp: sstep(0.42, 0.94, w),
    sky: 0.10 + 0.90 * sstep(0.08, 0.72, w),
    ambient: 0.02 + 0.98 * sstep(0.18, 0.95, w),
    bloom: 0.04 + 0.96 * sstep(0.10, 0.92, w),
    shade: 0.80 * (1 - sstep(0.02, 0.58, w)),
    caption: sstep(0.01, 0.07, w) * (1 - sstep(0.46, 0.60, w))
  };
}

function applyWake(w) {
  wakeLevelValue = w;
  const f = wakeCurves(w);
  wakeFactors = f;

  hemiLight.intensity = 0.36 * f.ambient;
  treeLight.intensity = 7.2 * f.tree;
  windowRim.intensity = 2.8 * f.sky;
  tableSpot.intensity = 9.5 * f.lamp;

  if ('environmentIntensity' in scene) scene.environmentIntensity = envBaseIntensity * f.ambient;
  bloomPass.strength = 0.22 * f.bloom;

  for (const g of ['fire', 'tree', 'lamp', 'sky', 'ambient']) {
    const k = f[g];
    for (const r of wakeRec[g]) r.mat.emissiveIntensity = r.base * k;
  }
  for (const r of wakeTree.standardMats) r.mat.emissiveIntensity = r.base * f.tree;
  for (const r of wakeTree.pointMats) r.mat.opacity = r.base * f.tree;
  for (const r of wakeTree.basicMats) r.mat.color.copy(r.base).multiplyScalar(f.ambient);

  dust.pts.material.opacity = 0.42 * f.ambient;
  if (hearthSparks && hearthSparks.mat) hearthSparks.mat.opacity = 0.85 * f.fire * Math.min(1, flameLevel * 1.15);
  if (skyShaderMat) skyShaderMat.uniforms.uBrightness.value = f.sky;
  for (const fm of fireShaderMats) {
    if (fm.uniforms.uBright) fm.uniforms.uBright.value = f.fire * flameLevel;
  }

  if (wakeShadeEl) wakeShadeEl.style.opacity = f.shade.toFixed(3);
  if (wakeCaptionEl) wakeCaptionEl.style.opacity = f.caption.toFixed(3);
}

function beginWake(delay = 380) {
  wakeState.phase = 'starting';
  wakeState.startAt = performance.now() + delay;
  document.body.dataset.wake = 'waiting';
  document.body.classList.add('waking');
  document.body.classList.remove('awake');
  applyWake(0);
}

function resetWake() {
  wakeState.phase = 'off';
  document.body.dataset.wake = 'off';
  document.body.classList.add('waking');
  document.body.classList.remove('awake');
  applyWake(0);
}

function updateWake() {
  if (wakeState.phase === 'starting' && performance.now() >= wakeState.startAt) {
    wakeState.phase = 'running';
    wakeState.t0 = performance.now();
    document.body.dataset.wake = 'running';
  }
  if (wakeState.phase === 'running') {
    const w = Math.min(1, (performance.now() - wakeState.t0) / WAKE_DURATION_MS);
    applyWake(w);
    if (w >= 1) {
      wakeState.phase = 'done';
      document.body.dataset.wake = 'done';
      document.body.classList.remove('waking');
      document.body.classList.add('awake');
    }
  }
}

document.body.dataset.wake = 'off';
applyWake(0);

// PBR texture upgrade helper for the fallback cabin_base.glb
const texLoader = new THREE.TextureLoader();
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function loadPBRSet(basePath, repeatX, repeatY) {
  const configure = (tex, isColor) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };
  return {
    map: configure(texLoader.load(`${basePath}/diff.jpg`), true),
    normalMap: configure(texLoader.load(`${basePath}/nor.jpg`), false),
    roughnessMap: configure(texLoader.load(`${basePath}/rough.jpg`), false)
  };
}

// Self-hosted Draco decoder (eliminates slow/blocked gstatic.com CDN dependency!)
const draco = new DRACOLoader();
draco.setDecoderPath('./draco/gltf/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(draco);

const nodes = {
  gifts: [],
  giftToys: [],
  stockings: [],
  flames: [],
  candleFlames: [],
  catHead: null,
  catTail: null,
  catBody: null,
  skyPlane: null,
  bearL: null,
  bearR: null,
  snowman: null,
  lion: null,
  wreath: null,
  nutcrackerArm: null,
  carouselSpin: null,
  bookCover: null,
  bookPopup: null,
  bookBackdropPivot: null,
  bookVillagePivot: null,
  bookPinePivots: [],
  jibCrank: null,
  jibLid: null,
  jibSpring: null,
  phonoDisc: null,
  clockHandH: null,
  clockHandM: null,
  baseRot: {}
};

function upgradeLivingWindowSky(skyMesh) {
  if (!skyMesh || !skyMesh.isMesh) return;
  const origMat = Array.isArray(skyMesh.material) ? skyMesh.material[0] : skyMesh.material;
  const mapTex = origMat && origMat.map ? origMat.map : null;

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const fragmentShader = `
    uniform sampler2D uMap;
    uniform float uHasMap;
    uniform float uTime;
    uniform float uBrightness;
    uniform float uAuroraOn;
    uniform vec3 uTint;
    uniform vec3 uAuroraA;
    uniform vec3 uAuroraB;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }

    // Layered softly falling winter snow outside the glass
    float snowLayer(vec2 uv, float scale, float speed, float wind, float seed) {
      vec2 p = uv * scale;
      p.y += uTime * speed;
      p.x += sin(uTime * 0.65 + p.y * 0.45 + seed) * wind + uTime * wind * 0.35;
      vec2 id = floor(p);
      vec2 gv = fract(p) - 0.5;
      float r = hash(id + seed);
      if (r < 0.72) return 0.0;
      vec2 offset = vec2(hash(id + seed + 13.7) - 0.5, hash(id + seed + 29.3) - 0.5) * 0.58;
      float d = length(gv - offset);
      float size = mix(0.06, 0.14, fract(r * 37.3));
      float flake = smoothstep(size, size * 0.15, d);
      float twinkle = 0.65 + 0.35 * sin(uTime * 3.0 + r * 40.0);
      return flake * twinkle;
    }

    void main() {
      vec2 uv = vUv;
      // Subtle atmospheric aurora drift warp on the upper sky region only (keeps mountain peaks & pines rock-steady!)
      float skyMask = smoothstep(0.30, 0.62, uv.y);
      vec2 driftUv = uv + vec2(sin(uTime * 0.28 + uv.y * 5.0) * 0.008 * skyMask, cos(uTime * 0.22 + uv.x * 4.0) * 0.004 * skyMask);

      vec3 baseCol = uHasMap > 0.5 ? texture2D(uMap, clamp(driftUv, 0.002, 0.998)).rgb : vec3(0.05, 0.10, 0.20);
      baseCol *= uTint;

      // Flowing emerald-teal-indigo aurora borealis curtains shimmering across the upper sky
      float wave1 = sin(uv.x * 4.5 + uTime * 0.48 + noise(vec2(uv.x * 2.5, uTime * 0.18)) * 3.4);
      float wave2 = cos(uv.x * 6.8 - uTime * 0.36 + noise(vec2(uv.x * 3.2 + 5.0, uTime * 0.15)) * 2.8);
      float ribbon1 = exp(-pow((uv.y - (0.64 + wave1 * 0.10)) * 5.2, 2.0));
      float ribbon2 = exp(-pow((uv.y - (0.76 + wave2 * 0.08)) * 6.4, 2.0));
      // Vertical shimmering rays inside the aurora curtain
      float rays = 0.55 + 0.45 * noise(vec2(uv.x * 18.0 + uTime * 0.55, uv.y * 2.2 - uTime * 0.22));
      float pulse = 0.72 + 0.28 * sin(uTime * 0.9 + uv.x * 3.0);

      vec3 auroraCol = (uAuroraA * ribbon1 + uAuroraB * ribbon2 * 0.82) * rays * pulse * skyMask * 0.58 * uAuroraOn;

      // Gentle starlight shimmer in upper night sky
      float starGrid = hash(floor(uv * vec2(75.0, 95.0)));
      float starMask = step(0.994, starGrid) * smoothstep(0.45, 0.78, uv.y);
      float starTwinkle = 0.45 + 0.55 * sin(uTime * 2.6 + starGrid * 90.0);
      vec3 stars = vec3(0.95, 0.98, 1.0) * starMask * starTwinkle * 0.75;

      // 3 depth-layered gently falling snowflakes drifting across the window pane
      float snow = 0.0;
      snow += snowLayer(uv, 11.0, 0.55, 0.45, 1.1) * 0.85;  // foreground large soft flakes
      snow += snowLayer(uv, 18.0, 0.36, 0.30, 4.7) * 0.60;  // mid-distance flakes
      snow += snowLayer(uv, 29.0, 0.22, 0.18, 9.3) * 0.40;  // distant fine snow dust

      vec3 finalCol = baseCol + auroraCol + stars + vec3(0.92, 0.96, 1.0) * snow * 0.78;
      gl_FragColor = vec4(finalCol * uBrightness, 1.0);
    }
  `;

  skyShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: mapTex },
      uHasMap: { value: mapTex ? 1.0 : 0.0 },
      uTime: { value: 0 },
      uBrightness: { value: wakeFactors ? wakeFactors.sky : 0.1 },
      uAuroraOn: { value: 1.0 },
      uTint: { value: new THREE.Color(SKY_MOODS[0].color) },
      uAuroraA: { value: new THREE.Color(SKY_MOODS[0].auroraA) },
      uAuroraB: { value: new THREE.Color(SKY_MOODS[0].auroraB) }
    },
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide
  });
  skyMesh.material = skyShaderMat;
}

// Cozy soft low-frequency purr sound (delegates to unified audio engine)
function playSoftPurr(dur = 1.9) {
  audio.playCatPurr(dur);
}

// Starburst full-room stardust rain (clicking tree star or 🌟 button)
function spawnStarRain() {
  audio.playSparkleChime(true);
  const count = 170;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const vel = new Float32Array(count);
  const phase = new Float32Array(count);
  const palette = [0xffe394, 0xfff8e2, 0x9ce2ff, 0xffc66e];
  const tmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 5.2;
    pos[i * 3 + 1] = 2.4 + Math.random() * 2.2;
    pos[i * 3 + 2] = -1.4 + Math.random() * 4.0;
    tmp.setHex(palette[i % palette.length]);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    vel[i] = 0.55 + Math.random() * 0.72;
    phase[i] = Math.random() * Math.PI * 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  starRainDrops.push({ pts, geo, mat, vel, phase, age: 0, life: 4.8 });
}

// Floating interactive particle bursts (hearts for cat, golden confetti/sparks for gifts & stockings)
const activeBursts = [];
const activeRibbons = [];
function spawnRibbonConfetti(worldPos, count = 16) {
  const colors = [0xd62839, 0x208556, 0xffd15c, 0xfff6e2, 0xff7b8a];
  const geo = new THREE.PlaneGeometry(0.022, 0.068);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colors[i % colors.length],
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(
      worldPos.x + (Math.random() - 0.5) * 0.14,
      worldPos.y + 0.04 + Math.random() * 0.06,
      worldPos.z + (Math.random() - 0.5) * 0.10
    );
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    const ang = Math.random() * Math.PI * 2;
    const spd = 0.28 + Math.random() * 0.52;
    scene.add(mesh);
    activeRibbons.push({
      mesh,
      mat,
      vel: new THREE.Vector3(Math.cos(ang) * spd, 0.72 + Math.random() * 0.68, Math.sin(ang) * spd * 0.6 - 0.18),
      rotVel: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10),
      phase: Math.random() * Math.PI * 2,
      age: 0,
      life: 2.1 + Math.random() * 0.5
    });
  }
}
function spawnBurst(worldPos, colors = [0xff7aa2, 0xffd1dc, 0xffe08a], count = 20, upward = 0.85, scale = 0.045) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const vel = [];
  const cTmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    pos[i * 3] = worldPos.x + (Math.random() - 0.5) * 0.14;
    pos[i * 3 + 1] = worldPos.y + Math.random() * 0.08;
    pos[i * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.14;
    cTmp.setHex(colors[i % colors.length]);
    col[i * 3] = cTmp.r;
    col[i * 3 + 1] = cTmp.g;
    col[i * 3 + 2] = cTmp.b;
    const ang = Math.random() * Math.PI * 2;
    const spd = 0.25 + Math.random() * 0.55;
    vel.push(new THREE.Vector3(Math.cos(ang) * spd, upward + Math.random() * 0.65, Math.sin(ang) * spd));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: scale,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  activeBursts.push({ pts, geo, mat, vel, age: 0, life: 1.55 });
}

function togglePhonograph(on) {
  state.phonoOn = on;
  audio.setMusicEnabled(on);
  const musicBtn = document.getElementById('btn-music');
  if (musicBtn) musicBtn.classList.toggle('active', on);
}

const GIFT_BASE_H = [0.224, 0.192, 0.256, 0.208, 0.272, 0.240];
const GIFT_TOY_NAMES = ['双环金星八音盒', '圣诞小屋水晶雪球', '迷你装饰圣诞树', '皇家双铃铛挂饰', '暖心星轨红宝石', '冰雪蓝钻皇冠'];

function buildGiftSurpriseToy(idx) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd25e, roughness: 0.16, metalness: 0.94, emissive: 0x7a4c08, emissiveIntensity: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc92232, roughness: 0.22, metalness: 0.55, emissive: 0x45060b, emissiveIntensity: 0.35 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1b6e4a, roughness: 0.68 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2511, roughness: 0.55 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.2, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.42, roughness: 0.06, metalness: 0.05 });

  // Common ornate velvet & gold pedestal cushion
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.028, 20), woodMat);
  const pedTrim = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.008, 8, 24), goldMat);
  pedTrim.rotation.x = Math.PI / 2;
  pedTrim.position.y = 0.012;
  g.add(ped, pedTrim);

  if (idx === 0) {
    // Double-ring golden music box star
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.095 : 0.042;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 });
    starGeo.center();
    const star = new THREE.Mesh(starGeo, goldMat);
    star.position.y = 0.12;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 10, 32), goldMat);
    r1.position.y = 0.12;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.006, 10, 32), redMat);
    r2.position.y = 0.12;
    r2.rotation.y = Math.PI / 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), redMat);
    gem.position.y = 0.12;
    g.add(star, r1, r2, gem);
  } else if (idx === 1) {
    // Detailed miniature winter cabin snow globe
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.092, 24, 18), glassMat);
    globe.position.y = 0.105;
    const snowFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.024, 20), snowMat);
    snowFloor.position.y = 0.036;
    const house = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.042, 0.045), woodMat);
    house.position.set(-0.01, 0.068, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.038, 4), snowMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.01, 0.105, 0);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.016), new THREE.MeshBasicMaterial({ color: 0xffd260 }));
    win.position.set(-0.01, 0.068, 0.0235);
    const miniPine = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 10), pineMat);
    miniPine.position.set(0.036, 0.078, -0.01);
    g.add(globe, snowFloor, house, roof, win, miniPine);
  } else if (idx === 2) {
    // Multi-tiered decorated miniature Christmas tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.045, 10), woodMat);
    trunk.position.y = 0.035;
    g.add(trunk);
    const tiers = [[0.09, 0.095, 0.085], [0.068, 0.085, 0.135], [0.045, 0.075, 0.18]];
    tiers.forEach(([r, h, y]) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), pineMat);
      c.position.y = y;
      g.add(c);
    });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = k % 2 === 0 ? 0.075 : 0.052;
      const y = k % 2 === 0 ? 0.072 : 0.128;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), k % 2 === 0 ? redMat : goldMat);
      b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      g.add(b);
    }
    const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), goldMat);
    top.position.y = 0.232;
    g.add(top);
  } else if (idx === 3) {
    // Royal twin jingle bells with crimson velvet bow
    [-0.042, 0.042].forEach((bx, bi) => {
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.048, 0.085, 16), goldMat);
      bell.position.set(bx, 0.09, 0);
      bell.rotation.z = bi === 0 ? 0.28 : -0.28;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 8, 18), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.042;
      bell.add(rim);
      g.add(bell);
    });
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.032, 0.01, 36, 8, 2, 3), redMat);
    bow.position.y = 0.148;
    const leaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), pineMat);
    leaf1.scale.set(1.5, 0.4, 0.7);
    leaf1.position.set(-0.038, 0.145, -0.012);
    const leaf2 = leaf1.clone();
    leaf2.position.x = 0.038;
    g.add(bow, leaf1, leaf2);
  } else if (idx === 4) {
    // Glowing ruby heart with twin golden orbital rings
    const hs = new THREE.Shape();
    hs.moveTo(0, -0.045);
    hs.bezierCurveTo(0.065, 0.005, 0.075, 0.075, 0.032, 0.075);
    hs.bezierCurveTo(0.012, 0.075, 0, 0.055, 0, 0.042);
    hs.bezierCurveTo(0, 0.055, -0.012, 0.075, -0.032, 0.075);
    hs.bezierCurveTo(-0.075, 0.075, -0.065, 0.005, 0, -0.045);
    const hGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3 });
    hGeo.center();
    const heart = new THREE.Mesh(hGeo, redMat);
    heart.position.y = 0.125;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.008, 10, 32), goldMat);
    halo.position.y = 0.125;
    halo.rotation.x = Math.PI * 0.35;
    const halo2 = halo.clone();
    halo2.rotation.x = -Math.PI * 0.35;
    halo2.rotation.y = Math.PI * 0.4;
    g.add(heart, halo, halo2);
  } else {
    // Ice sapphire royal crown with pearl rim
    const sapphireMat = new THREE.MeshStandardMaterial({ color: 0x76d6ff, emissive: 0x268cd6, emissiveIntensity: 0.72, roughness: 0.1, metalness: 0.35 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.055, 16, 1, true), goldMat);
    band.material.side = THREE.DoubleSide;
    band.position.y = 0.075;
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), redMat);
    cushion.scale.set(1, 0.65, 1);
    cushion.position.y = 0.078;
    g.add(band, cushion);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.058, 6), goldMat);
      spire.position.set(Math.cos(a) * 0.068, 0.125, Math.sin(a) * 0.068);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), pearlMat);
      pearl.position.set(Math.cos(a) * 0.068, 0.158, Math.sin(a) * 0.068);
      g.add(spire, pearl);
    }
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), sapphireMat);
    jewel.position.y = 0.148;
    g.add(jewel);
  }
  return g;
}

function createProceduralFireplaceFire(parent) {
  const fireGroup = new THREE.Group();
  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const fragmentShader = `
    uniform float uTime;
    uniform float uSeed;
    uniform float uBright;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.05;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = vUv;
      float x = (uv.x - 0.5) * 2.0;
      float y = uv.y;

      float sway = sin(uTime * 3.4 + y * 5.0 + uSeed) * 0.12 * y;
      float n = fbm(vec2((x + sway) * 2.6 + uSeed, y * 3.2 - uTime * 2.4));
      float shape = 1.0 - smoothstep(0.05, 0.88 - y * 0.68, abs(x + sway * 0.6));
      float vertical = smoothstep(0.0, 0.14, y) * (1.0 - smoothstep(0.45, 0.98, y));
      float flame = clamp(shape * vertical * (0.62 + n * 1.15), 0.0, 1.0);
      float intensity = smoothstep(0.18, 0.82, flame);

      vec3 outer = vec3(0.92, 0.22, 0.03);
      vec3 mid   = vec3(1.0, 0.56, 0.10);
      vec3 core  = vec3(1.0, 0.90, 0.52);

      vec3 col = mix(outer, mid, smoothstep(0.15, 0.55, flame));
      col = mix(col, core, smoothstep(0.58, 0.90, flame));

      gl_FragColor = vec4(col * 1.15, intensity * 0.92 * uBright);
    }
  `;

  const configs = [
    { x: 0.0, z: 0.0, w: 0.62, h: 0.56, ry: 0, seed: 0.0 },
    { x: -0.08, z: -0.04, w: 0.48, h: 0.48, ry: 0.38, seed: 3.1 },
    { x: 0.08, z: -0.03, w: 0.48, h: 0.46, ry: -0.35, seed: 7.4 }
  ];
  configs.forEach((cfg) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uSeed: { value: cfg.seed }, uBright: { value: wakeFactors ? wakeFactors.fire : 0.035 } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    fireShaderMats.push(mat);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), mat);
    plane.position.set(cfg.x, cfg.h * 0.42 - 0.03, cfg.z);
    plane.rotation.y = cfg.ry;
    fireGroup.add(plane);
  });

  // Rising glowing sparks inside the firebox
  const sCount = IS_MOBILE ? 24 : 36;
  const sGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(sCount * 3);
  const sVel = new Float32Array(sCount);
  const sPhase = new Float32Array(sCount);
  for (let i = 0; i < sCount; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 0.42;
    sPos[i * 3 + 1] = Math.random() * 0.55;
    sPos[i * 3 + 2] = (Math.random() - 0.5) * 0.16;
    sVel[i] = 0.25 + Math.random() * 0.35;
    sPhase[i] = Math.random() * Math.PI * 2;
  }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sparks = new THREE.Points(sGeo, new THREE.PointsMaterial({
    color: 0xffb347,
    size: 0.018,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  fireGroup.add(sparks);
  hearthSparks = { geo: sGeo, vel: sVel, phase: sPhase, count: sCount, mat: sparks.material };

  // Generous invisible drag handle over the entire firebox opening so users grab & drag vertically with ease
  const dragHit = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.96),
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  dragHit.position.set(0, 0.30, -0.06);
  dragHit.userData.interact = { kind: 'fire', label: '🔥 上下拖拽调节壁炉火势' };
  clickable.push(dragHit);
  fireGroup.add(dragHit);

  parent.add(fireGroup);
}

const clickable = [magicTree.hitCone, magicTree.hitStar];
const state = {
  expTarget: 0,
  exp: 0,
  memIdx: 0,
  giftsOpen: Array(6).fill(false),
  stockingVel: Array(4).fill(0),
  stockingAng: Array(4).fill(0),
  stockingGlow: Array(4).fill(0),
  catPurrTimer: 0,
  skyMoodIdx: 0,
  carouselOn: false,
  carouselSpeed: 0,
  bookOpen: false,
  bookAnim: 0,
  jibOpen: false,
  jibAnim: 0,
  nutcrackerTimer: 0,
  phonoOn: false,
  phonoSpeed: 0
};

function rememberBaseRot(key, obj) {
  if (obj && !nodes.baseRot[key]) {
    nodes.baseRot[key] = obj.rotation.clone();
  }
}

function tag(obj, meta) {
  if (!obj) return;
  obj.traverse((c) => {
    if (c.isMesh) {
      c.userData.interact = meta;
      clickable.push(c);
    }
  });
}

function mountCabin(gltf, isBaked = false) {
  const root = gltf.scene;
  root.scale.x = -1; // Un-mirror legacy base model; remove this line if built natively with Tree on +X

  const parquetPBR = isBaked ? null : loadPBRSet('./textures/parquet', 3.5, 3.5);
  const brickPBR = isBaked ? null : loadPBRSet('./textures/brick', 2.2, 2.2);

  root.traverse((o) => {
    if (o.isMesh) {
      const isEmissiveOnly = /Flame|Candle_Flame/i.test(o.name);
      o.castShadow = !isEmissiveOnly;
      o.receiveShadow = !isEmissiveOnly;

      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m) return;
        m.side = THREE.DoubleSide;
        m.envMapIntensity = (m.metalness > 0.5) ? 1.35 : 0.72;

        if (m.name === 'Wall_Emerald' || /Wall_Emerald/i.test(m.name || '')) {
          if (!wallMats.includes(m)) {
            wallMats.push(m);
            if (!wallGrayMap && m.map) wallGrayMap = makeNeutralWallTex(m.map);
          }
        }
        // Apply real Poly Haven 2K PBR maps to base floor & fireplace brick
        if (!isBaked && parquetPBR && m.name === 'Wood_OakFloor') {
          m.map = parquetPBR.map;
          m.normalMap = parquetPBR.normalMap;
          m.normalScale.set(0.85, 0.85);
          m.roughnessMap = parquetPBR.roughnessMap;
          m.roughness = 0.82;
          m.metalness = 0.04;
          m.color.setHex(0xd6b796);
          m.needsUpdate = true;
        }
        if (!isBaked && brickPBR && m.name === 'Brick_Fireplace') {
          m.map = brickPBR.map;
          m.normalMap = brickPBR.normalMap;
          m.normalScale.set(1.05, 1.05);
          m.roughnessMap = brickPBR.roughnessMap;
          m.roughness = 0.92;
          m.color.setHex(0xe8c7b0);
          m.needsUpdate = true;
        }
        // Soften bright hearth rug so it never blows out under bloom (baked & fallback!)
        if (m.name === 'Rug_HearthCream') {
          m.color.setHex(isBaked ? 0x9e8c76 : 0xcabaa4);
          m.roughness = 0.97;
          m.metalness = 0.0;
          m.emissiveIntensity = 0;
        }
      });
    }

    if (o.name === 'ChristmasTree' || o.name === 'Tree_FairyLights') o.visible = false;
    if (/^Flame_\d+$/.test(o.name)) {
      o.visible = false; // Replaced by procedural layered GLSL campfire shader
    }
    if (o.name === 'Fireplace_Flames') {
      createProceduralFireplaceFire(o);
    }
    if (o.name === 'Candle_Flame_L' || o.name === 'Candle_Flame_R') {
      nodes.candleFlames.push({ obj: o, baseScale: o.scale.clone(), phase: Math.random() * Math.PI * 2 });
    }
    if (o.name === 'SleepingCat_Head') { nodes.catHead = o; rememberBaseRot('catHead', o); }
    if (o.name === 'Cat_Tail') { nodes.catTail = o; rememberBaseRot('catTail', o); }
    if (o.name === 'Cat_Body') { nodes.catBody = o; nodes.catBasePos = o.position.clone(); rememberBaseRot('catBody', o); }
    if (o.name === 'Win_SkyPlane') nodes.skyPlane = o;
    if (o.name === 'Clock_HandH') { nodes.clockHandH = o; rememberBaseRot('clockHandH', o); }
    if (o.name === 'Clock_HandM') { nodes.clockHandM = o; rememberBaseRot('clockHandM', o); }
    if (o.name === 'Toy_Nutcracker_ArmR') { nodes.nutcrackerArm = o; rememberBaseRot('nutcrackerArm', o); }
    if (o.name === 'Toy_Carousel_Spin') nodes.carouselSpin = o;
    if (o.name === 'Toy_PopupBook_Cover') { nodes.bookCover = o; rememberBaseRot('bookCover', o); }
    if (o.name === 'Toy_PopupBook_Popup') { nodes.bookPopup = o; o.visible = false; }
    if (o.name === 'Toy_JackInTheBox_Crank') nodes.jibCrank = o;
    if (o.name === 'Toy_JackInTheBox_Lid') { nodes.jibLid = o; rememberBaseRot('jibLid', o); }
    if (o.name === 'Toy_JackInTheBox_Spring') { nodes.jibSpring = o; o.scale.y = 0.001; o.visible = false; }
    if (o.name === 'Phonograph_Disc') nodes.phonoDisc = o;
    if (o.name === 'TeddyBear_Left') { nodes.bearL = o; rememberBaseRot('bearL', o); }
    if (o.name === 'TeddyBear_Right') { nodes.bearR = o; rememberBaseRot('bearR', o); }
    if (o.name === 'Plush_Snowman') { nodes.snowman = o; rememberBaseRot('snowman', o); nodes.snowmanBaseY = o.position.y; }
    if (o.name === 'Plush_Lion') { nodes.lion = o; rememberBaseRot('lion', o); }
    if (o.name === 'Win_Wreath') { nodes.wreath = o; rememberBaseRot('wreath', o); }
  });

  // Mount procedural 3D Heart Keepsake Box cleanly in front of the PopupBook
  // (book unfolded occupies table local X ∈ [-0.26, 0.26], Z ∈ [-0.115, 0.315];
  // placing HeartBox at (-0.14, 0.548, -0.32) keeps >11 cm clear margin with both open!)
  const coffeeTable = root.getObjectByName('CoffeeTable_Group');
  if (coffeeTable) {
    heartBox3D = createHeartKeepsakeBox();
    heartBox3D.root.position.set(-0.14, 0.548, -0.32);
    heartBox3D.root.rotation.y = Math.PI - 0.14; // Point heart tip & gold clasp gracefully toward the viewer
    coffeeTable.add(heartBox3D.root);
    tag(heartBox3D.root, { kind: 'heartbox', label: '💌 打开茶几爱心密码盒（加密情书与合照）' });
    if (keepsakeCtrl && keepsakeCtrl.syncPhoto3D) keepsakeCtrl.syncPhoto3D();
  }

  // Collect clickable cookies on the coffee table plate
  const cookiesRoot = root.getObjectByName('Table_CookiesMilk');
  if (cookiesRoot) {
    cookiesRoot.children.forEach((c) => cookiesList.push(c));
    tag(cookiesRoot, { kind: 'cookies', label: '🍪 偷吃一口圣诞姜饼曲奇' });
  }

  // Bind all interactive nodes + attach pop-up surprise toys inside each GiftBox
  for (let i = 0; i < 6; i++) {
    const box = root.getObjectByName(`GiftBox_${i}`);
    const lid = root.getObjectByName(`GiftBox_${i}_Lid`);
    nodes.gifts[i] = lid;
    if (lid) rememberBaseRot(`gift_${i}`, lid);
    if (box) {
      const toy = buildGiftSurpriseToy(i);
      const baseH = GIFT_BASE_H[i] || 0.22;
      toy.position.set(0, baseH * 0.45, 0);
      toy.scale.setScalar(0.001);
      toy.visible = false;
      toy.userData.baseH = baseH;
      toy.userData.anim = 0;
      box.add(toy);
      nodes.giftToys[i] = toy;
    }
    tag(box, { kind: 'gift', idx: i, label: `🎁 点击打开礼物：${GIFT_TOY_NAMES[i]}` });
  }
  for (let i = 0; i < 4; i++) {
    const st = root.getObjectByName(`Stocking_${i}`);
    nodes.stockings[i] = st;
    if (st) {
      rememberBaseRot(`stocking_${i}`, st);
      // Clone materials per stocking so clicking one lights it up individually!
      const mats = [];
      st.traverse((c) => {
        if (c.isMesh && c.material && !Array.isArray(c.material)) {
          const cloned = c.material.clone();
          c.material = cloned;
          mats.push(cloned);
        }
      });
      st.userData.glowMats = mats;
    }
    tag(st, { kind: 'stocking', idx: i, label: '🧦 点亮并摇晃圣诞袜（冒火星与礼带）' });
  }

  tag(root.getObjectByName('SleepingCat'), { kind: 'cat', label: '🐱 抚摸壁炉边打盹的小橘猫' });
  tag(root.getObjectByName('Win_SkyPlane'), { kind: 'sky', label: '🌌 切换窗外冬夜天色' });
  tag(root.getObjectByName('Toy_Carousel'), { kind: 'carousel', label: '🎠 启动 / 暂停旋转木马' });
  tag(root.getObjectByName('Toy_PopupBook'), { kind: 'book', label: '📖 翻开 / 合上立体书' });
  tag(root.getObjectByName('Toy_JackInTheBox'), { kind: 'jib', label: '🐰 惊喜兔弹簧盒' });
  tag(root.getObjectByName('Toy_Nutcracker'), { kind: 'nutcracker', label: '💂 向胡桃夹子打招呼' });
  tag(root.getObjectByName('Vintage_Phonograph'), { kind: 'phonograph', label: '🎵 播放 / 暂停复古留声机' });
  tag(root.getObjectByName('TeddyBear_Left'), { kind: 'bearL', label: '🧸 拥抱左边的小熊' });
  tag(root.getObjectByName('TeddyBear_Right'), { kind: 'bearR', label: '🧸 拥抱右边的大熊' });
  tag(root.getObjectByName('Plush_Snowman'), { kind: 'snowman', label: '⛄ 和礼帽雪人打个招呼' });
  tag(root.getObjectByName('Plush_Lion'), { kind: 'lion', label: '🦁 摸摸圣诞树旁的小狮子' });
  tag(root.getObjectByName('Win_Wreath'), { kind: 'wreath', label: '🔔 轻晃拱窗花环听圣诞双铃' });

  // Build TRUE zero-clipping physical V-fold cardstock Pop-Up Book rig
  const bookRoot = root.getObjectByName('Toy_PopupBook');
  if (bookRoot && nodes.bookCover) {
    popupBookRig = buildPhysicalPopupBookRig(bookRoot, nodes.bookCover, nodes.bookPopup);
  }

  // Push Win_SkyPlane deeper behind the exterior window corridor (world z = 3.74)
  // and scale it up so Santa's 3D sleigh glides at z = 3.42 with ZERO clipping!
  if (nodes.skyPlane) {
    nodes.skyPlane.position.z = 0.72;
    nodes.skyPlane.scale.set(1.36, 1.32, 1.0);
    upgradeLivingWindowSky(nodes.skyPlane);
  }

  // Apply initial window sky tint if available
  applySkyMood(0, true);

  applyWallPalette(localStorage.getItem('xmas-cabin-wall-v1') || 'holly');
  registerCabinWakeMaterials(root);
  applyWake(wakeLevelValue);

  scene.add(root);
  warmupFrames = 2; // render newly mounted GLB once while behind the opening overlay
  cabinReady = true;
  loaderEl?.classList.add('hide');
  if (pendingEnterAction) {
    const fn = pendingEnterAction;
    pendingEnterAction = null;
    fn();
  }
  setTimeout(loadHdrUpgrade, 250);
}

function applySkyMood(idx, silent = false) {
  const mood = SKY_MOODS[idx % SKY_MOODS.length];
  windowRim.color.setHex(mood.light);
  if (skyShaderMat) {
    skyShaderMat.uniforms.uTint.value.setHex(mood.color);
    skyShaderMat.uniforms.uAuroraA.value.setHex(mood.auroraA);
    skyShaderMat.uniforms.uAuroraB.value.setHex(mood.auroraB);
  } else if (nodes.skyPlane && nodes.skyPlane.isMesh) {
    const mats = Array.isArray(nodes.skyPlane.material) ? nodes.skyPlane.material : [nodes.skyPlane.material];
    mats.forEach((m) => {
      if (!m) return;
      if (m.color) m.color.setHex(mood.color);
      if ('emissive' in m) {
        m.emissive.setHex(mood.emissive);
        m.emissiveIntensity = mood.emissiveIntensity;
      }
      m.needsUpdate = true;
    });
  }
  if (!silent) showToast(`窗外天色已切换为：${mood.label}`);
}

const onCabinProgress = (ev) => {
  if (!loaderTextEl || !ev || !ev.lengthComputable || ev.total <= 0) return;
  const pct = Math.min(99, Math.round((ev.loaded / ev.total) * 100));
  loaderTextEl.textContent = `正在加载 3D 圣诞小屋… ${pct}%`;
};
const finishCabinFallback = () => {
  cabinReady = true;
  loaderEl?.classList.add('hide');
  if (pendingEnterAction) {
    const fn = pendingEnterAction;
    pendingEnterAction = null;
    fn();
  }
};
gltfLoader.load(
  './models/cabin_baked.glb',
  (gltf) => mountCabin(gltf, true),
  onCabinProgress,
  () => {
    gltfLoader.load(
      './models/cabin_base.glb',
      (gltf) => mountCabin(gltf, false),
      onCabinProgress,
      finishCabinFallback
    );
  }
);

// Camera Presets & Tabletop Close-Up Sub-Views
const PRESETS = {
  wide:       { pos: new THREE.Vector3(-0.08, 1.78, -3.72), tgt: new THREE.Vector3(0.0, 1.56, 1.55) },
  // Focused hero framing on the Christmas tree, gifts, left bear & lion (keeps hearth/window/table clear)
  tree:       { pos: new THREE.Vector3(2.68, 1.86, -2.42),  tgt: new THREE.Vector3(2.12, 1.78, 1.55) },
  hearth:     { pos: new THREE.Vector3(-0.48, 1.05, -0.78), tgt: new THREE.Vector3(-0.42, 0.56, 2.20) },
  window:     { pos: new THREE.Vector3(-2.55, 2.38, -0.45), tgt: new THREE.Vector3(-2.65, 2.52, 3.45) },
  table:      { pos: new THREE.Vector3(-1.68, 1.38, -1.85), tgt: new THREE.Vector3(-1.68, 0.72, -0.32) },
  carousel:   { pos: new THREE.Vector3(-1.02, 1.10, -1.26), tgt: new THREE.Vector3(-1.04, 0.76, -0.36) },
  santabook:  { pos: new THREE.Vector3(-1.74, 1.18, -1.16), tgt: new THREE.Vector3(-1.74, 0.66, -0.25) },
  nutcracker: { pos: new THREE.Vector3(-2.36, 1.18, -1.12), tgt: new THREE.Vector3(-2.38, 0.78, -0.15) },
  heartbox:   { pos: new THREE.Vector3(-1.46, 1.02, -1.36), tgt: new THREE.Vector3(-1.54, 0.61, -0.67) },
  cookies:    { pos: new THREE.Vector3(-1.22, 1.12, -1.36), tgt: new THREE.Vector3(-1.24, 0.59, -0.68) }
};
const TABLE_VIEWS = new Set(['table', 'carousel', 'santabook', 'nutcracker', 'heartbox', 'cookies']);

const tableShelfEl = document.getElementById('table-shelf');
const hudBarEl = document.getElementById('hud-bar');
const tabMusicBtn = document.getElementById('btn-tab-music');
function setHudSection(sec) {
  if (hudBarEl) hudBarEl.dataset.section = sec;
  document.querySelectorAll('[data-cam]').forEach((b) => {
    b.classList.toggle('active', b.dataset.cam === sec);
  });
  tabMusicBtn?.classList.toggle('active', sec === 'musicbox');
}

let camAnim = null;
function flyTo(k) {
  const p = PRESETS[k]; if (!p) return;
  camAnim = {
    t: 0,
    fromPos: camera.position.clone(),
    toPos: p.pos.clone(),
    fromTgt: controls.target.clone(),
    toTgt: p.tgt.clone()
  };
  const isTableView = TABLE_VIEWS.has(k);
  setHudSection(isTableView ? 'table' : k);
  if (tableShelfEl) {
    tableShelfEl.hidden = !isTableView;
    tableShelfEl.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-current', btn.dataset.view === k ? 'true' : 'false');
    });
  }
}

tabMusicBtn?.addEventListener('click', () => {
  setHudSection('musicbox');
});
document.getElementById('btn-back-wide')?.addEventListener('click', () => {
  if (hudBarEl?.dataset.section === 'musicbox') {
    setHudSection('wide');
  } else {
    flyTo('wide');
  }
});

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function setExp(v) {
  state.expTarget = Math.max(0, Math.min(1, v));
}

document.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => flyTo(b.dataset.cam)));
document.getElementById('btn-expand').addEventListener('click', () => {
  const n = state.expTarget > 0.5 ? 0 : 1;
  setExp(n);
  if (n) flyTo('tree');
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key === '1') flyTo('wide');
  else if (e.key === '2') flyTo('tree');
  else if (e.key === '3') flyTo('hearth');
  else if (e.key === '4') flyTo('table');
  else if (e.key === '5') flyTo('window');
  else if (e.key === 'h' || e.key === 'H') toggleCleanMode();
  else if (e.key === ' ') {
    e.preventDefault();
    const n = state.expTarget > 0.5 ? 0 : 1;
    setExp(n);
  } else if (e.key === 'Escape') {
    if (memModal.classList.contains('open')) memModal.classList.remove('open');
    else if (keepsakeCtrl && keepsakeCtrl.isOpen) keepsakeCtrl.close();
    else if (eggDrawerEl && !eggDrawerEl.classList.contains('hidden')) eggDrawerEl.classList.add('hidden');
    else flyTo('wide');
  }
});

// ================= Easter Egg Discovery Tracker =================
const EGG_STORAGE_KEY = 'xmas-cabin-eggs-v1';
const discoveredEggs = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(EGG_STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) saved.forEach((id) => discoveredEggs.add(id));
} catch {}
const eggDrawerEl = document.getElementById('egg-drawer');
const eggCountEl = document.getElementById('egg-count');
const eggBadgeEl = document.getElementById('egg-badge');
const eggListItems = document.querySelectorAll('#egg-list li[data-egg]');
const EGG_TOTAL = eggListItems.length || 14;
const eggTotalEl = document.getElementById('egg-total');
if (eggTotalEl) eggTotalEl.textContent = String(EGG_TOTAL);

function syncEggUI() {
  if (eggCountEl) eggCountEl.textContent = String(discoveredEggs.size);
  if (eggBadgeEl) eggBadgeEl.textContent = `${discoveredEggs.size}/${EGG_TOTAL}`;
  eggListItems.forEach((li) => li.classList.toggle('found', discoveredEggs.has(li.dataset.egg)));
}
function discoverEgg(id) {
  if (!id || discoveredEggs.has(id)) return;
  discoveredEggs.add(id);
  try { localStorage.setItem(EGG_STORAGE_KEY, JSON.stringify([...discoveredEggs])); } catch {}
  syncEggUI();
}
syncEggUI();

document.getElementById('btn-eggs')?.addEventListener('click', () => {
  if (keepsakeCtrl && keepsakeCtrl.isOpen) keepsakeCtrl.close();
  eggDrawerEl?.classList.toggle('hidden');
});
document.getElementById('btn-close-drawer')?.addEventListener('click', () => {
  eggDrawerEl?.classList.add('hidden');
});
const EGG_FOCUS_MAP = {
  tree: 'tree', star: 'tree', gift: 'tree', fire: 'hearth', cat: 'hearth', stocking: 'hearth',
  carousel: 'carousel', santabook: 'santabook', jib: 'table', cookies: 'cookies',
  nutcracker: 'nutcracker', heartbox: 'heartbox', phonograph: 'wide', window: 'window'
};
eggListItems.forEach((li) => {
  li.addEventListener('click', () => {
    const id = li.dataset.egg;
    if (id === 'heartbox' && keepsakeCtrl) {
      flyTo('heartbox');
      keepsakeCtrl.open();
      eggDrawerEl?.classList.add('hidden');
    } else if (EGG_FOCUS_MAP[id]) {
      flyTo(EGG_FOCUS_MAP[id]);
    }
  });
});

// ================= Tabletop Sub-View Shelf =================
tableShelfEl?.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const v = btn.dataset.view;
    flyTo(v);
    if (v === 'heartbox' && keepsakeCtrl) keepsakeCtrl.open();
    if (v === 'santabook') { state.bookOpen = true; discoverEgg('santabook'); }
  });
});

// ================= Wall Color Palette =================
const wallRadios = document.querySelectorAll('#wall-palette input[name="paint"]');
const savedWallKey = localStorage.getItem('xmas-cabin-wall-v1') || 'holly';
wallRadios.forEach((r) => {
  r.checked = r.value === savedWallKey;
  r.addEventListener('change', () => {
    if (!r.checked) return;
    const pal = WALL_PALETTES[r.value];
    if (!pal) return;
    try { localStorage.setItem('xmas-cabin-wall-v1', r.value); } catch {}
    applyWallPalette(r.value);
    showToast(`墙色已切换为：${pal.label}`);
  });
});

// ================= Wallpaper Clock Overlay =================
const wpClockEl = document.getElementById('wallpaper-clock');
const wpDateEl = document.getElementById('clock-date');
const wpTimeEl = document.getElementById('clock-time');
const btnClockEl = document.getElementById('btn-clock');
let clockVisible = localStorage.getItem('xmas-cabin-clock-v1') !== '0';
function updateWallpaperClock() {
  const now = new Date();
  if (wpDateEl) {
    wpDateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }
  if (wpTimeEl) {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    wpTimeEl.textContent = `${hh}:${mm}`;
  }
}
function syncClockVisibility() {
  wpClockEl?.classList.toggle('hidden-clock', !clockVisible);
  btnClockEl?.classList.toggle('active', clockVisible);
}
updateWallpaperClock();
syncClockVisibility();
setInterval(updateWallpaperClock, 15000);
btnClockEl?.addEventListener('click', () => {
  clockVisible = !clockVisible;
  try { localStorage.setItem('xmas-cabin-clock-v1', clockVisible ? '1' : '0'); } catch {}
  syncClockVisibility();
});

// ================= Tree Toggle & 3 Light Modes =================
const btnTreeToggle = document.getElementById('btn-tree-toggle');
const treeBtnText = document.getElementById('tree-btn-text');
const btnTreeMode = document.getElementById('btn-tree-mode');
const treeModeText = document.getElementById('tree-mode-text');
btnTreeToggle?.addEventListener('click', () => {
  const next = !magicTree.lit;
  magicTree.setLit(next);
  btnTreeToggle.classList.toggle('active', next);
  if (treeBtnText) treeBtnText.textContent = next ? '已点亮' : '已熄灭';
  audio.playSparkleChime(next);
  discoverEgg('tree');
  showToast(next ? '🎄 圣诞树星光已点亮！' : '🎄 圣诞树灯光已柔和熄灭');
});
btnTreeMode?.addEventListener('click', () => {
  const m = magicTree.cycleMode();
  if (treeModeText) treeModeText.textContent = m.name;
  treeLight.color.setHex(m.light);
  audio.playSparkleChime(true);
  discoverEgg('tree');
  showToast(`✨ 圣诞树灯效切换为：${m.name}`);
});

// ================= Direct Fireplace Flame Level Control (drag directly on firebox) =================
function setFlameLevel(v, silent = false) {
  flameLevel = Math.max(0, Math.min(1, v));
  audio.setFlameIntensity(flameLevel);
  if (wakeFactors) {
    for (const fm of fireShaderMats) {
      if (fm.uniforms.uBright) fm.uniforms.uBright.value = wakeFactors.fire * flameLevel;
    }
    if (hearthSparks && hearthSparks.mat) {
      hearthSparks.mat.opacity = 0.85 * wakeFactors.fire * Math.min(1, flameLevel * 1.15);
    }
  }
  if (!silent) discoverEgg('fire');
}

// ================= Starburst, Aurora, Sleigh, Audio, Music =================
document.getElementById('btn-starburst')?.addEventListener('click', () => {
  spawnStarRain();
  discoverEgg('star');
  showToast('🌟 满屋星尘魔法雨降临啦！');
});
document.getElementById('btn-sleigh')?.addEventListener('click', () => {
  sleighT = 0;
  sleigh3D.root.visible = true;
  audio.playBellJingle();
  discoverEgg('window');
  showToast('🦌 圣诞老人驾着 3D 驯鹿雪橇飞过拱窗啦！');
});
const btnAudio = document.getElementById('btn-audio');
btnAudio?.addEventListener('click', () => {
  const next = !audio.ambienceOn;
  audio.setAmbienceEnabled(next);
  btnAudio.classList.toggle('active', next);
  showToast(next ? '🔊 已开启壁炉劈啪声与冬夜微风' : '🔇 已关闭壁炉环境音');
});
const btnMusic = document.getElementById('btn-music');
btnMusic?.addEventListener('click', () => {
  togglePhonograph(!state.phonoOn);
  discoverEgg('phonograph');
  showToast(state.phonoOn ? '🎵 八音盒缓缓奏响《平安夜》' : '🎵 八音盒已暂停');
});

// Dedicated "抚摸小猫" button inside 壁炉小猫 section
document.getElementById('btn-pet-cat')?.addEventListener('click', () => {
  state.catPurrTimer = 2.4;
  playSoftPurr(2.0);
  if (nodes.catBody) {
    const wp = new THREE.Vector3();
    nodes.catBody.getWorldPosition(wp);
    wp.y += 0.24;
    spawnBurst(wp, [0xff7aa2, 0xffd1dc, 0xffe08a], 18, 0.72, 0.042);
  }
  discoverEgg('cat');
  showToast('🐱 小橘猫蹭了蹭你的手，轻轻发出呼噜声…');
});

// Dedicated Background Music Player (Prev / Play-Pause / Next / Multi-File Import + Cabin Fade-In)
const btnBgm = document.getElementById('btn-bgm');
const btnBgmPrev = document.getElementById('btn-bgm-prev');
const btnBgmNext = document.getElementById('btn-bgm-next');
const bgmBtnText = document.getElementById('bgm-btn-text');
const btnBgmImport = document.getElementById('btn-bgm-import');
const bgmFileInput = document.getElementById('bgm-file');
let bgmClickTimer = null;

function openBgmPicker() {
  if (bgmClickTimer) { clearTimeout(bgmClickTimer); bgmClickTimer = null; }
  bgmFileInput?.click();
}
function syncBgmBtn() {
  btnBgm?.classList.toggle('active', audio.bgmOn);
  const count = audio.bgmPlaylist.length;
  if (btnBgmPrev) btnBgmPrev.classList.toggle('is-dim', count <= 1);
  if (btnBgmNext) btnBgmNext.classList.toggle('is-dim', count <= 1);
  if (bgmBtnText) {
    if (count > 0 && audio.customTrackName) {
      const short = audio.customTrackName.length > 8 ? audio.customTrackName.slice(0, 8) + '…' : audio.customTrackName;
      bgmBtnText.textContent = count > 1 ? `${audio.bgmTrackIdx + 1}/${count} ${short}` : short;
    } else {
      bgmBtnText.textContent = audio.bgmOn ? '播放中' : '背景音乐';
    }
  }
}
audio.onBgmChange = syncBgmBtn;
audio.loadBgmManifest();
syncBgmBtn();

btnBgmPrev?.addEventListener('click', () => {
  if (audio.bgmPlaylist.length <= 1) { showToast('当前仅 1 首曲目，可继续导入更多歌曲'); return; }
  const name = audio.prevBgmTrack();
  syncBgmBtn();
  showToast(`⏮ 上一首：${name}`);
});
btnBgmNext?.addEventListener('click', () => {
  if (audio.bgmPlaylist.length <= 1) { showToast('当前仅 1 首曲目，可继续导入更多歌曲'); return; }
  const name = audio.nextBgmTrack();
  syncBgmBtn();
  showToast(`⏭ 下一首：${name}`);
});
btnBgm?.addEventListener('click', () => {
  if (bgmClickTimer) clearTimeout(bgmClickTimer);
  bgmClickTimer = setTimeout(() => {
    bgmClickTimer = null;
    const next = !audio.bgmOn;
    audio.setBgmEnabled(next);
    syncBgmBtn();
    showToast(
      next
        ? (audio.customTrackName ? `🎶 正在播放：${audio.customTrackName}` : '🎶 已开启暖冬背景音乐（可点「导入音乐」添加多首歌）')
        : '🔇 背景音乐已暂停'
    );
  }, 240);
});
btnBgm?.addEventListener('dblclick', (e) => {
  e.preventDefault();
  openBgmPicker();
});
btnBgmImport?.addEventListener('click', openBgmPicker);
bgmFileInput?.addEventListener('change', (ev) => {
  const files = ev.target.files;
  if (!files || !files.length) return;
  const added = audio.addCustomBgmFiles(files, true);
  syncBgmBtn();
  if (added.length === 1) showToast(`🎶 已导入并播放：${added[0]}`);
  else if (added.length > 1) showToast(`🎶 已添加 ${added.length} 首歌曲到歌单，支持上下切歌`);
  ev.target.value = '';
});

// ================= Snapshot PNG & Pure Wallpaper Mode =================
document.getElementById('btn-snapshot')?.addEventListener('click', () => {
  try {
    composer.render();
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `christmas-cabin-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('📸 当前高清圣诞小屋壁纸已保存！');
  } catch {
    showToast('截图失败，请稍后再试');
  }
});

const btnRestoreUI = document.getElementById('btn-restore-ui');
function toggleCleanMode(force) {
  const on = typeof force === 'boolean' ? force : !document.body.classList.contains('clean-mode');
  document.body.classList.toggle('clean-mode', on);
  btnRestoreUI?.classList.toggle('hidden', !on);
  if (on) showToast('已进入纯净壁纸模式（按 H 或点击右下角恢复）');
}
document.getElementById('btn-clean')?.addEventListener('click', () => toggleCleanMode(true));
btnRestoreUI?.addEventListener('click', () => toggleCleanMode(false));
if (new URLSearchParams(window.location.search).get('wallpaper') === '1') {
  toggleCleanMode(true);
}

// ================= Heart Keepsake Password Box Controller =================
keepsakeCtrl = initKeepsakeController({
  getBox3D: () => heartBox3D,
  onToast: showToast,
  onDiscoverEgg: discoverEgg,
  onOpenChange: (open) => { if (open) eggDrawerEl?.classList.add('hidden'); }
});
// In case mountCabin finished before keepsakeCtrl initialized, attach box3D reference when ready
document.getElementById('btn-heartbox')?.addEventListener('click', () => {
  if (!keepsakeCtrl) return;
  if (!keepsakeCtrl.isOpen) flyTo('heartbox');
  keepsakeCtrl.toggle();
});

// ================= Opening "Jingle Bells" BGM + Melody-Synced Corner Bells & Lights =================
const garlandBells = Array.from(document.querySelectorAll('.opening-garland .og-bell'));
const garlandBulbs = Array.from(document.querySelectorAll('.opening-garland .og-bulb'));

function flashGarlandEl(el, holdMs, flipLeft = false) {
  if (!el) return;
  el.classList.remove('is-lit', 'sway-left');
  void el.getBoundingClientRect();
  if (flipLeft && el.classList.contains('og-bell')) el.classList.add('sway-left');
  el.classList.add('is-lit');
  setTimeout(() => el.classList.remove('is-lit'), holdMs);
}

const PITCH_BELL_MAP = [
  [392.00, 0], [440.00, 1], [493.88, 2], [523.25, 0],
  [587.33, 1], [659.25, 2], [698.46, 3], [783.99, -1], [880.00, -2]
];
let musicPulse = 0;
let musicBeat = 0;
let musicPeak = 0;
let musicPulseTimer = 0;

function onJingleBellsNote(freq, durMs, strong, stepIdx) {
  const ov = document.getElementById('opening-overlay');
  if (ov && ov.classList.contains('hidden-stage')) return;

  const isPeak = freq >= 780;
  musicPulse = Math.max(musicPulse, strong ? 1.0 : (isPeak ? 0.92 : 0.58));
  musicBeat = strong ? 1.0 : 0.42;
  musicPeak = isPeak ? 1.0 : (strong ? 0.45 : 0.08);
  if (ov) {
    ov.style.setProperty('--music-pulse', musicPulse.toFixed(3));
    ov.style.setProperty('--music-beat', musicBeat.toFixed(3));
    ov.style.setProperty('--music-peak', musicPeak.toFixed(3));
    clearTimeout(musicPulseTimer);
    musicPulseTimer = setTimeout(() => {
      musicPulse *= 0.25;
      musicBeat = 0;
      musicPeak *= 0.2;
      ov.style.setProperty('--music-pulse', musicPulse.toFixed(3));
      ov.style.setProperty('--music-beat', '0');
      ov.style.setProperty('--music-peak', musicPeak.toFixed(3));
    }, Math.min(480, Math.max(190, durMs * 0.72)));
  }

  const entry = PITCH_BELL_MAP.find(([f]) => Math.abs(f - freq) < 8);
  const bellIdx = entry ? entry[1] : (stepIdx % Math.max(1, garlandBells.length));
  const holdBell = Math.min(1150, Math.max(520, durMs * 1.4));
  const holdBulb = Math.min(900, Math.max(280, durMs * 1.05));

  if (bellIdx === -2) {
    garlandBells.forEach((b, i) => flashGarlandEl(b, holdBell, i % 2 === 0));
  } else if (bellIdx === -1) {
    if (garlandBells[1]) flashGarlandEl(garlandBells[1], holdBell, true);
    if (garlandBells[2]) flashGarlandEl(garlandBells[2], holdBell, false);
  } else if (garlandBells.length) {
    const b = garlandBells[(bellIdx + (strong ? 0 : stepIdx % 2)) % garlandBells.length];
    flashGarlandEl(b, holdBell, stepIdx % 2 === 0);
  }

  if (garlandBulbs.length) {
    const bIdx = stepIdx % garlandBulbs.length;
    flashGarlandEl(garlandBulbs[bIdx], holdBulb, false);
    if (strong) {
      const pairIdx = (garlandBulbs.length - 1) - bIdx;
      flashGarlandEl(garlandBulbs[pairIdx], holdBulb, false);
    }
  }
}

// Attempt instant autoplay on load; on mobile/strict autoplay browsers, unlock reliably on first gesture / WeChat bridge
const openingAudioHint = document.getElementById('opening-audio-hint');
const syncOpeningAudioHint = (state) => {
  if (!openingAudioHint) return;
  const locked = audio.openingActive && state !== 'running';
  openingAudioHint.classList.toggle('hidden', !locked);
};
audio.onStateChange = syncOpeningAudioHint;
audio.init();

const unlockOpts = { capture: true, passive: true };
const unlockEvents = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'];
const unlockOnce = () => {
  audio.unlockOpeningAudio();
  if (audio.ctx && audio.ctx.state === 'running') {
    syncOpeningAudioHint('running');
    unlockEvents.forEach((ev) => window.removeEventListener(ev, unlockOnce, unlockOpts));
  }
};
unlockEvents.forEach((ev) => window.addEventListener(ev, unlockOnce, unlockOpts));
document.addEventListener('WeixinJSBridgeReady', () => audio.unlockOpeningAudio(), false);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && audio.openingActive) {
    audio.unlockOpeningAudio();
  }
});

// Start visual + audio Jingle Bells melody sequence automatically right away
audio.startOpeningJingleBells(onJingleBellsNote);
syncOpeningAudioHint(audio.ctx ? audio.ctx.state : 'suspended');

// ================= Opening snowfall canvas (runs only while envelope overlay is visible) =================
const openSnowCanvas = document.getElementById('opening-snow');
if (openSnowCanvas) {
  const ctx = openSnowCanvas.getContext('2d');
  let sw = 0, sh = 0;
  const flakes = Array.from({ length: IS_MOBILE ? 42 : 82 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.0 + Math.random() * 2.8,
    vy: 0.00045 + Math.random() * 0.0012,
    sway: Math.random() * Math.PI * 2,
    gold: Math.random() < 0.22
  }));
  const resizeSnow = () => {
    sw = openSnowCanvas.width = window.innerWidth;
    sh = openSnowCanvas.height = window.innerHeight;
  };
  resizeSnow();
  window.addEventListener('resize', resizeSnow);
  window.addEventListener('orientationchange', () => setTimeout(resizeSnow, 160));
  document.addEventListener('fullscreenchange', () => setTimeout(resizeSnow, 160));
  window.visualViewport?.addEventListener('resize', resizeSnow);
  const drawOpenSnow = (now) => {
    requestAnimationFrame(drawOpenSnow);
    if (overlay.classList.contains('hidden-stage')) return;
    ctx.clearRect(0, 0, sw, sh);
    const beatBoost = 1 + musicPulse * 0.48;
    for (const p of flakes) {
      p.y += p.vy * beatBoost;
      p.x += Math.sin(now * 0.0008 + p.sway) * 0.00028;
      if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
      if (p.x > 1.02) p.x = -0.02;
      if (p.x < -0.02) p.x = 1.02;
      const alpha = p.gold
        ? Math.min(1, 0.36 + 0.34 * Math.sin(now * 0.003 + p.sway) + musicPulse * 0.26)
        : 0.72;
      if (p.gold) {
        ctx.fillStyle = `rgba(255, 224, 148, ${(alpha * 0.26).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(p.x * sw, p.y * sh, p.r * 2.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = p.gold
        ? `rgba(255, 230, 162, ${alpha.toFixed(2)})`
        : 'rgba(255, 250, 240, 0.74)';
      ctx.beginPath();
      ctx.arc(p.x * sw, p.y * sh, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  requestAnimationFrame(drawOpenSnow);
}

// ================= Envelope intro: cotton-paper envelope + tissue-pull letter =================
const overlay = document.getElementById('opening-overlay');
const openingScene = document.getElementById('opening-scene');
const envelopeStage = document.getElementById('envelope-stage');
const letterStage = document.getElementById('letter-stage');
const letterClip = document.getElementById('letter-clip');

const OPEN_T = {
  seal: 240,
  flapStart: 120, flapEnd: 1230,
  glowStart: 480, glowEnd: 1450,
  flapFadeStart: 1100, flapFadeEnd: 1540,
  pullStart: 1210, pullEnd: 3080,
  done: 3180
};

let openRaf = 0;
let openStartAt = 0;
let openPhase = 'closed'; // closed | opening | letter | room
let openGeom = null;

const clamp01Num = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

function measureOpening() {
  const wasHidden = letterStage.classList.contains('hidden');
  if (wasHidden) letterStage.classList.remove('hidden');
  openingScene.style.setProperty('--letter-y', '0px');
  openingScene.style.setProperty('--env-shift', '0px');
  const sr = openingScene.getBoundingClientRect();
  const er = envelopeStage.getBoundingClientRect();
  const lr = letterStage.getBoundingClientRect();
  const geom = {
    sceneH: sr.height,
    mouthY: er.top - sr.top,
    restTop: lr.top - sr.top,
    letterH: lr.height
  };
  geom.peek = Math.min(46, geom.letterH * 0.2);
  geom.startTop = geom.mouthY - geom.peek;
  geom.shiftMax = geom.restTop + geom.letterH + 18 - geom.mouthY;
  if (wasHidden) letterStage.classList.add('hidden');
  openGeom = geom;
  return geom;
}

function applyOpeningFrame(ms) {
  const g = openGeom;
  if (!g) return;
  const seal = easeOutCubic(clamp01Num(ms / OPEN_T.seal));
  const fRaw = clamp01Num((ms - OPEN_T.flapStart) / (OPEN_T.flapEnd - OPEN_T.flapStart));
  const flap = easeInOutCubic(fRaw);
  const tilt = -Math.sin(Math.PI * fRaw) * 1.25; // a breath of a twist while the lid lifts
  const glow = smooth01((ms - OPEN_T.glowStart) / (OPEN_T.glowEnd - OPEN_T.glowStart));
  const flapGone = smooth01((ms - OPEN_T.flapFadeStart) / (OPEN_T.flapFadeEnd - OPEN_T.flapFadeStart));
  const pull = clamp01Num((ms - OPEN_T.pullStart) / (OPEN_T.pullEnd - OPEN_T.pullStart));
  const ep = easeInOutCubic(pull);

  const letterTop = g.startTop + (g.restTop - g.startTop) * ep;
  const shift = g.shiftMax * ep;
  const clipBottom = ms < OPEN_T.pullStart ? g.sceneH : Math.max(0, g.sceneH - (g.mouthY + shift));
  const envFade = 1 - smooth01((pull - 0.56) / 0.38);

  const s = openingScene.style;
  s.setProperty('--seal-gone', seal.toFixed(4));
  s.setProperty('--flap-angle', (flap * 172).toFixed(2) + 'deg');
  s.setProperty('--flap-tilt', tilt.toFixed(3) + 'deg');
  s.setProperty('--flap-gone', flapGone.toFixed(4));
  s.setProperty('--glow', glow.toFixed(4));
  s.setProperty('--env-shift', shift.toFixed(2) + 'px');
  s.setProperty('--env-fade', Math.max(0, envFade).toFixed(4));
  s.setProperty('--letter-y', (letterTop - g.restTop).toFixed(2) + 'px');
  s.setProperty('--clip-bottom', clipBottom.toFixed(2) + 'px');
}

function finishOpening() {
  openRaf = 0;
  openPhase = 'letter';
  overlay.dataset.step = 'letter';
  letterStage.classList.remove('hidden');
  letterClip.style.clipPath = 'none';
  openingScene.style.setProperty('--clip-bottom', '0px');
  openingScene.style.setProperty('--env-fade', '0');
  openingScene.style.setProperty('--letter-y', '0px');
  openingScene.style.setProperty('--flap-gone', '1');
  openingScene.style.setProperty('--seal-gone', '1');
  envelopeStage.setAttribute('aria-hidden', 'true');
}

function openEnvelope() {
  if (openPhase !== 'closed' || overlay.classList.contains('hidden-stage')) return;
  stopToEditing();
  audio.playEnvelopeOpen();
  openPhase = 'opening';
  overlay.dataset.step = 'opening';
  const g = measureOpening();
  letterStage.classList.remove('hidden');
  openingScene.style.setProperty('--letter-y', (g.startTop - g.restTop).toFixed(2) + 'px');
  openingScene.style.setProperty('--clip-bottom', g.sceneH.toFixed(2) + 'px');
  openingScene.style.setProperty('--env-fade', '1');
  openStartAt = performance.now();
  const tick = (now) => {
    const ms = now - openStartAt;
    applyOpeningFrame(ms);
    if (ms >= OPEN_T.done) { finishOpening(); return; }
    openRaf = requestAnimationFrame(tick);
  };
  openRaf = requestAnimationFrame(tick);
}

function resetOpening() {
  if (openRaf) cancelAnimationFrame(openRaf);
  openRaf = 0;
  openPhase = 'closed';
  overlay.dataset.step = 'closed';
  overlay.classList.remove('is-entering');
  letterStage.classList.add('hidden');
  letterClip.style.clipPath = '';
  envelopeStage.removeAttribute('aria-hidden');
  document.getElementById('btn-enter-room')?.classList.remove('is-pressing');
  document.getElementById('door-flash')?.classList.remove('sweep');
  const s = openingScene.style;
  ['--flap-angle', '--flap-tilt', '--flap-gone', '--seal-gone', '--glow', '--env-shift', '--env-fade', '--letter-y', '--clip-bottom']
    .forEach((k) => s.removeProperty(k));
  stopLetterEditing();
  stopToEditing();
  audio.startOpeningJingleBells(onJingleBellsNote);
  audio.unlockOpeningAudio();
}

const doorFlashEl = document.getElementById('door-flash');
const btnEnterRoom = document.getElementById('btn-enter-room');
function playDoorPushIn(startDistZ = -4.20, dur = 2.4) {
  const wide = PRESETS.wide;
  camera.position.set(wide.pos.x, wide.pos.y + 0.16, startDistZ);
  controls.target.copy(wide.tgt);
  camAnim = {
    t: 0,
    dur,
    fromPos: camera.position.clone(),
    toPos: wide.pos.clone(),
    fromTgt: controls.target.clone(),
    toTgt: wide.tgt.clone()
  };
}

envelopeStage.addEventListener('click', openEnvelope);
const runEnterCabin = () => {
  if (openPhase !== 'letter') return;
  openPhase = 'entering';
  btnEnterRoom.classList.add('is-pressing');
  audio.stopOpeningJingleBells(0.95);
  audio.enterCabinBgm(3600); // Smoothly crossfade from opening Jingle Bells -> cabin BGM (soft -> full in 3.6s, < 5s)
  audio.playSparkleChime(true);

  // Brief tactile button dip before the card lifts into the warm doorway light sweep
  setTimeout(() => {
    btnEnterRoom.classList.remove('is-pressing');
    overlay.classList.add('is-entering');
    if (doorFlashEl) {
      doorFlashEl.classList.remove('sweep');
      void doorFlashEl.offsetWidth; // restart keyframe reliably on replay
      doorFlashEl.classList.add('sweep');
    }
    playDoorPushIn(-4.20, 2.5);
    beginWake(320);

    setTimeout(() => {
      if (openPhase !== 'entering') return;
      openPhase = 'room';
      overlay.classList.add('hidden-stage');
      overlay.classList.remove('is-entering');
    }, 980);
  }, 170);
};
btnEnterRoom.addEventListener('click', () => {
  if (openPhase !== 'letter') return;
  if (!cabinReady) {
    loaderEl?.classList.remove('hide');
    pendingEnterAction = runEnterCabin;
    return;
  }
  runEnterCabin();
});
const runSkipEnvelope = () => {
  if (openRaf) cancelAnimationFrame(openRaf);
  openRaf = 0;
  openPhase = 'room';
  audio.stopOpeningJingleBells(0.5);
  audio.enterCabinBgm(3000);
  overlay.classList.remove('is-entering');
  overlay.classList.add('hidden-stage');
  playDoorPushIn(-4.25, 1.4);
  beginWake(220);
};
document.getElementById('btn-skip-envelope').addEventListener('click', () => {
  if (!cabinReady) {
    loaderEl?.classList.remove('hide');
    pendingEnterAction = runSkipEnvelope;
    return;
  }
  runSkipEnvelope();
});
document.getElementById('btn-replay').addEventListener('click', () => {
  audio.fadeOutBgm(0.6);
  resetOpening();
  overlay.classList.remove('hidden-stage');
  resetWake();
});

window.__cabinIntro = {
  get phase() { return openPhase; },
  get wake() { return wakeState.phase; },
  get wakeLevel() { return wakeLevelValue; }
};

// Editable recipient name on the envelope ("To · 小D") synced with the letter salutation
const RECIPIENT_STORAGE_KEY = 'xmas-cabin-recipient-v1';
const envToRow = document.querySelector('.env-to-row');
const envToText = document.getElementById('env-to-text');
const envToEditorWrap = document.getElementById('env-to-editor-wrap');
const envToInput = document.getElementById('env-to-input');
const letterSalutation = letterStage.querySelector('.letter-salutation');
let recipientName = '小D';
try {
  const savedName = localStorage.getItem(RECIPIENT_STORAGE_KEY);
  if (savedName && savedName.trim()) recipientName = savedName.trim();
} catch {}
function applyRecipient(name) {
  recipientName = (name || '小D').trim();
  if (envToText) envToText.textContent = `To · ${recipientName}`;
  if (letterSalutation) letterSalutation.textContent = `${recipientName}：`;
}
applyRecipient(recipientName);

function stopToEditing() {
  envToRow?.classList.remove('hidden');
  envToEditorWrap?.classList.add('hidden');
}
function startToEditing() {
  if (!envToInput || !envToEditorWrap) return;
  envToInput.value = recipientName;
  envToRow?.classList.add('hidden');
  envToEditorWrap.classList.remove('hidden');
  envToInput.focus();
  envToInput.select();
}
function saveToEditing() {
  const val = (envToInput?.value || '').trim();
  if (!val) { showToast('收信人昵称不能为空'); envToInput?.focus(); return; }
  applyRecipient(val);
  try { localStorage.setItem(RECIPIENT_STORAGE_KEY, val); } catch {}
  stopToEditing();
  showToast(`已更新收信人：${val}`);
}

// Stop clicks/presses on the inline editor from bubbling up to openEnvelope()
['btn-edit-to', 'env-to-editor-wrap', 'env-to-input', 'btn-save-to', 'btn-cancel-to'].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('click', (e) => e.stopPropagation());
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
});
document.getElementById('btn-edit-to')?.addEventListener('click', startToEditing);
document.getElementById('btn-save-to')?.addEventListener('click', saveToEditing);
document.getElementById('btn-cancel-to')?.addEventListener('click', stopToEditing);
envToInput?.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') saveToEditing();
  else if (e.key === 'Escape') stopToEditing();
});

// Editable letter copy & sender signature (both edited inside the single top-right "✎ 编辑文案" mode)
const SENDER_STORAGE_KEY = 'xmas-cabin-sender-v1';
const letterSignText = document.getElementById('letter-sign-text');
const letterSignEditorWrap = document.getElementById('letter-sign-editor-wrap');
const letterSignInput = document.getElementById('letter-sign-input');
let senderName = '达文西';
try {
  const savedSender = localStorage.getItem(SENDER_STORAGE_KEY);
  if (savedSender && savedSender.trim()) senderName = savedSender.trim();
} catch {}
function applySender(name) {
  senderName = (name || '达文西').trim();
  if (letterSignText) letterSignText.textContent = `—— ${senderName}`;
}
applySender(senderName);

const letterBody = letterStage.querySelector('.letter-body');
const letterEditor = document.getElementById('letter-editor');
const letterEditorActions = document.getElementById('letter-editor-actions');
const editLetterBtn = document.getElementById('btn-edit-letter');
const LETTER_STORAGE_KEY = 'xmas-cabin-letter-text-v1';
try {
  const savedLetter = localStorage.getItem(LETTER_STORAGE_KEY);
  if (savedLetter) letterBody.textContent = savedLetter;
} catch (e) { /* storage unavailable: editing still works for this session */ }

function stopLetterEditing() {
  letterStage.classList.remove('is-editing');
  letterEditor.classList.add('hidden');
  letterSignEditorWrap?.classList.add('hidden');
  letterEditorActions.classList.add('hidden');
  editLetterBtn.textContent = '✎ 编辑文案';
}
function startLetterEditing() {
  letterEditor.value = letterBody.textContent.trim();
  if (letterSignInput) letterSignInput.value = senderName;
  letterStage.classList.add('is-editing');
  letterEditor.classList.remove('hidden');
  letterSignEditorWrap?.classList.remove('hidden');
  letterEditorActions.classList.remove('hidden');
  editLetterBtn.textContent = '✎ 正在编辑';
  letterEditor.focus();
}
editLetterBtn.addEventListener('click', () => {
  if (letterStage.classList.contains('is-editing')) stopLetterEditing();
  else startLetterEditing();
});
document.getElementById('btn-save-letter').addEventListener('click', () => {
  const text = letterEditor.value.trim();
  if (!text) { showToast('文案不能为空'); letterEditor.focus(); return; }
  const signVal = (letterSignInput?.value || '').trim();
  if (!signVal) { showToast('落款署名不能为空'); letterSignInput?.focus(); return; }
  letterBody.textContent = text;
  applySender(signVal);
  try {
    localStorage.setItem(LETTER_STORAGE_KEY, text);
    localStorage.setItem(SENDER_STORAGE_KEY, signVal);
  } catch (e) { /* ignore */ }
  stopLetterEditing();
  showToast('信纸文案与署名已保存');
});
letterSignInput?.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') document.getElementById('btn-save-letter')?.click();
  else if (e.key === 'Escape') stopLetterEditing();
});
document.getElementById('btn-cancel-letter').addEventListener('click', stopLetterEditing);

// Postcard Modal & Upload
const memModal = document.getElementById('memory-modal');
function renderMem() {
  const m = MEMORIES[state.memIdx % MEMORIES.length];
  document.getElementById('pc-img').src = m.url;
  document.getElementById('pc-cap').textContent = m.cap;
  document.getElementById('pc-date').textContent = m.date;
  document.getElementById('pc-counter').textContent = `${state.memIdx + 1} / ${MEMORIES.length}`;
}
document.getElementById('btn-memory').addEventListener('click', () => { renderMem(); memModal.classList.add('open'); });
document.getElementById('pc-prev').addEventListener('click', () => { state.memIdx = (state.memIdx - 1 + MEMORIES.length) % MEMORIES.length; renderMem(); });
document.getElementById('pc-next').addEventListener('click', () => { state.memIdx = (state.memIdx + 1) % MEMORIES.length; renderMem(); });
document.getElementById('pc-close').addEventListener('click', () => memModal.classList.remove('open'));
memModal.addEventListener('click', (e) => { if (e.target === memModal) memModal.classList.remove('open'); });

document.getElementById('btn-upload').addEventListener('click', () => document.getElementById('file-upload').click());
document.getElementById('file-upload').addEventListener('change', (ev) => {
  const files = Array.from(ev.target.files || []);
  const tl = new THREE.TextureLoader();
  files.slice(0, magicTree.cards.length).forEach((f, i) => {
    const r = new FileReader();
    r.onload = (e) => {
      MEMORIES[i].url = e.target.result;
      MEMORIES[i].cap = f.name.replace(/\.[^.]+$/, '');
      const t = tl.load(e.target.result);
      t.colorSpace = THREE.SRGBColorSpace;
      magicTree.cards[i].userData.photoMat.map = t;
      magicTree.cards[i].userData.photoMat.needsUpdate = true;
    };
    r.readAsDataURL(f);
  });
  setExp(0.85);
  flyTo('tree');
  showToast('已替换圣诞树回忆照片！');
});

// Raycasting
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
const tip = document.getElementById('hover-tip');
let down = null;
let draggingFire = false;
let firePointerId = null;
let fireDragStartY = 0;
let fireDragStartLevel = 0.72;
// Strict per-section interactive allowlist so entering 圣诞树 / 壁炉小猫 / 茶几玩具
// only exposes that section's own interactions (no stray tooltips or clicks from other zones!)
const SECTION_KINDS = {
  tree:   new Set(['tree', 'treeStar', 'memoryCard', 'gift', 'bearL', 'lion']),
  hearth: new Set(['fire', 'cat', 'stocking', 'snowman']),
  window: new Set(['sky', 'wreath']),
  table:  new Set(['carousel', 'book', 'jib', 'nutcracker', 'heartbox', 'cookies', 'bearR'])
};
function allowInteractInSection(kind) {
  const sec = hudBarEl?.dataset.section || 'wide';
  const allow = SECTION_KINDS[sec];
  return allow ? allow.has(kind) : true; // wide & musicbox keep whole-room interactivity
}

function hitTest(x, y) {
  ptr.x = (x / window.innerWidth) * 2 - 1;
  ptr.y = -(y / window.innerHeight) * 2 + 1;
  ray.setFromCamera(ptr, camera);
  if (allowInteractInSection('memoryCard')) {
    const ch = ray.intersectObjects(magicTree.cards, true);
    if (ch.length) {
      let p = ch[0].object;
      while (p && p.userData.type !== 'memoryCard') p = p.parent;
      if (p) return { kind: 'memoryCard', idx: p.userData.index, label: `🖼️ ${MEMORIES[p.userData.index].cap}` };
    }
  }
  const hits = ray.intersectObjects(clickable, false);
  for (const hit of hits) {
    const meta = hit.object.userData.interact;
    if (meta && allowInteractInSection(meta.kind)) return meta;
  }
  return null;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  if (draggingFire) {
    if (firePointerId !== null && e.pointerId !== firePointerId) return;
    const dy = fireDragStartY - e.clientY;
    setFlameLevel(fireDragStartLevel + dy / 180);
    const pct = Math.round(flameLevel * 100);
    renderer.domElement.style.cursor = 'ns-resize';
    tip.textContent = `🔥 火势 ${pct}%（继续上下拖拽）`;
    tip.classList.add('is-dragging');
    tip.style.left = e.clientX + 'px';
    tip.style.top = e.clientY + 'px';
    tip.style.opacity = '1';
    return;
  }
  if (e.pointerType === 'touch') return; // skip passive hover raycast & sticky tooltips on touch screens
  const h = hitTest(e.clientX, e.clientY);
  tip.style.opacity = h ? '1' : '0';
  renderer.domElement.style.cursor = h ? (h.kind === 'fire' ? 'ns-resize' : 'pointer') : 'grab';
  if (h) {
    tip.textContent = h.kind === 'fire'
      ? `🔥 上下拖拽调节壁炉火势（当前 ${Math.round(flameLevel * 100)}%）`
      : h.label;
    tip.style.left = e.clientX + 'px';
    tip.style.top = e.clientY + 'px';
  }
});
renderer.domElement.addEventListener('pointerdown', (e) => {
  down = [e.clientX, e.clientY];
  const h = hitTest(e.clientX, e.clientY);
  if (h && h.kind === 'fire') {
    draggingFire = true;
    firePointerId = e.pointerId;
    fireDragStartY = e.clientY;
    fireDragStartLevel = flameLevel;
    controls.enabled = false;
    tip.classList.add('is-dragging');
    try { renderer.domElement.setPointerCapture(e.pointerId); } catch {}
  }
});
const endFireDrag = (e) => {
  if (!draggingFire) return;
  if (e && firePointerId !== null && e.pointerId !== firePointerId) return;
  draggingFire = false;
  firePointerId = null;
  controls.enabled = true;
  tip.classList.remove('is-dragging');
  tip.style.opacity = '0';
};
window.addEventListener('pointerup', endFireDrag);
window.addEventListener('pointercancel', endFireDrag);
renderer.domElement.addEventListener('pointerup', (e) => {
  if (draggingFire) return;
  const maxTapSlop = e.pointerType === 'touch' ? 14 : 7;
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > maxTapSlop) return;
  const h = hitTest(e.clientX, e.clientY);
  if (!h) return;

  if (h.kind === 'memoryCard') {
    state.memIdx = h.idx; renderMem(); memModal.classList.add('open');
  } else if (h.kind === 'tree') {
    setExp(state.expTarget > 0.5 ? 0 : 1);
    discoverEgg('tree');
  } else if (h.kind === 'treeStar') {
    spawnStarRain();
    discoverEgg('star');
    showToast('⭐ 树顶星洒下了满屋璀璨星尘雨！');
  } else if (h.kind === 'gift') {
    state.giftsOpen[h.idx] = !state.giftsOpen[h.idx];
    if (state.giftsOpen[h.idx]) {
      audio.playSparkleChime(true);
      const box = nodes.gifts[h.idx] && nodes.gifts[h.idx].parent;
      if (box) {
        const wp = new THREE.Vector3();
        box.getWorldPosition(wp);
        wp.y += 0.28;
        spawnBurst(wp, [0xffd86b, 0xff5a6e, 0xffffff], 22, 1.0, 0.038);
      }
    }
    discoverEgg('gift');
    showToast(state.giftsOpen[h.idx] ? `🎁 礼物盒已打开：${GIFT_TOY_NAMES[h.idx]}` : `🎁 礼物盒 ${h.idx + 1} 已合上`);
  } else if (h.kind === 'stocking') {
    state.stockingVel[h.idx] += (Math.random() > 0.5 ? 1 : -1) * 3.4;
    state.stockingGlow[h.idx] = 1.0; // light up warmly and fade slowly
    const st = nodes.stockings[h.idx];
    if (st) {
      const wp = new THREE.Vector3();
      st.getWorldPosition(wp);
      wp.y += 0.02;
      // Burst warm golden sparks + colorful fluttering ribbon streamers right from the cuff mouth!
      spawnBurst(wp, [0xffd86b, 0xff9a36, 0xfff3b8, 0xff6230], 26, 1.05, 0.036);
      spawnRibbonConfetti(wp, 16);
    }
    audio.playBellJingle();
    discoverEgg('stocking');
    showToast('🧦 圣诞袜点亮摇晃，喷出金色火星和彩带啦～');
  } else if (h.kind === 'cat') {
    state.catPurrTimer = 2.4;
    playSoftPurr(2.0);
    discoverEgg('cat');
    showToast('🐱 小橘猫蹭了蹭你的手，轻轻发出呼噜声…');
  } else if (h.kind === 'sky') {
    state.skyMoodIdx = (state.skyMoodIdx + 1) % SKY_MOODS.length;
    applySkyMood(state.skyMoodIdx);
    discoverEgg('window');
  } else if (h.kind === 'wreath') {
    cozyAnims.wreath = 1.4;
    audio.playWindowBell();
    discoverEgg('window');
    showToast('🔔 拱窗黄铜双铃一低一高地响了起来…');
  } else if (h.kind === 'carousel') {
    state.carouselOn = !state.carouselOn;
    if (state.carouselOn) audio.playSparkleChime(true);
    discoverEgg('carousel');
    showToast(state.carouselOn ? '🎠 旋转木马启动' : '🎠 旋转木马已暂停');
  } else if (h.kind === 'book') {
    state.bookOpen = !state.bookOpen;
    discoverEgg('santabook');
    showToast(state.bookOpen ? '📖 立体书已缓缓展开' : '📖 立体书已合上');
  } else if (h.kind === 'jib') {
    state.jibOpen = !state.jibOpen;
    if (state.jibOpen) audio.playBellJingle();
    discoverEgg('jib');
    showToast(state.jibOpen ? '🐰 惊喜小兔弹出！' : '🐰 惊喜小兔已收起');
  } else if (h.kind === 'nutcracker') {
    state.nutcrackerTimer = 2.2;
    audio.playBellJingle();
    discoverEgg('nutcracker');
    showToast('💂 胡桃夹子向你行了个圣诞礼！');
  } else if (h.kind === 'phonograph') {
    togglePhonograph(!state.phonoOn);
    discoverEgg('phonograph');
    showToast(state.phonoOn ? '🎵 复古留声机缓缓响起圣诞旋律…' : '🎵 留声机已暂停');
  } else if (h.kind === 'heartbox') {
    flyTo('heartbox');
    keepsakeCtrl?.open();
  } else if (h.kind === 'cookies') {
    discoverEgg('cookies');
    audio.playSoftPuff();
    if (cookiesList.length) {
      if (cookiesEaten < cookiesList.length) {
        cookiesList[cookiesEaten].visible = false;
        cookiesEaten++;
        showToast(`🍪 偷吃了一口姜饼曲奇（还剩 ${cookiesList.length - cookiesEaten} 块）`);
      } else {
        cookiesList.forEach((c) => { c.visible = true; });
        cookiesEaten = 0;
        audio.playSparkleChime(true);
        showToast('🍪 圣诞老人又为你端出了刚烤好的一盘新曲奇！');
      }
    }
  } else if (h.kind === 'bearL') {
    cozyAnims.bearL = 1.6;
    audio.playSoftPuff();
    showToast('🧸 左边的小熊张开手臂抱抱你！');
  } else if (h.kind === 'bearR') {
    cozyAnims.bearR = 1.6;
    audio.playSoftPuff();
    showToast('🧸 右边的大熊轻轻点了点头！');
  } else if (h.kind === 'snowman') {
    cozyAnims.snowman = 2.0;
    audio.playBellJingle();
    showToast('⛄ 礼帽雪人坐在沙发上开心地晃了晃身体！');
  } else if (h.kind === 'lion') {
    cozyAnims.lion = 1.6;
    audio.playSoftPuff();
    showToast('🦁 小狮子甩了甩蓬松鬃毛向你打招呼！');
  }
});

// Animation Loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Pause 3D render/simulation while completely occluded by opening envelope or rotate-to-landscape gate
  const openingCovering = overlay && !overlay.classList.contains('hidden-stage') && openPhase !== 'entering';
  if (openingCovering || isPortraitBlocked) {
    if (warmupFrames > 0) {
      warmupFrames--;
      composer.render();
    }
    return;
  }

  updateWake();

  if (camAnim) {
    camAnim.t += dt / (camAnim.dur || 1.0);
    const k = Math.min(1, camAnim.t);
    const ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
    controls.target.lerpVectors(camAnim.fromTgt, camAnim.toTgt, ease);
    if (k >= 1) camAnim = null;
  }
  controls.update();

  // Magic Particle Tree
  state.exp += (state.expTarget - state.exp) * Math.min(1, dt * 3.8);
  magicTree.update(dt, t, state.exp, wakeFactors.tree);
  treeLight.intensity = 7.2 * wakeFactors.tree * (0.12 + 0.88 * magicTree.litLevel);

  // Organic hearth fire flicker + flame slider intensity + GLSL aurora toggle + flying sleigh
  const flicker = Math.sin(t * 8.7) * 0.9 + Math.sin(t * 17.3) * 0.45 + Math.cos(t * 5.2) * 0.35;
  fireLight.intensity = Math.max(0, (11.2 + flicker) * wakeFactors.fire * flameLevel);
  for (let i = 0; i < fireShaderMats.length; i++) {
    fireShaderMats[i].uniforms.uTime.value = t;
    if (fireShaderMats[i].uniforms.uBright) fireShaderMats[i].uniforms.uBright.value = wakeFactors.fire * flameLevel;
  }
  if (skyShaderMat) {
    skyShaderMat.uniforms.uTime.value = t;
  }
  if (sleighT >= 0) {
    sleighT += dt / 8.2;
    if (sleighT >= 1) {
      sleighT = -1;
      sleigh3D.update(-1, t, wakeFactors.sky);
    } else {
      sleigh3D.update(sleighT, t, wakeFactors.sky);
    }
  }
  // Starburst falling stardust rain
  for (let i = starRainDrops.length - 1; i >= 0; i--) {
    const r = starRainDrops[i];
    r.age += dt;
    if (r.age >= r.life) {
      scene.remove(r.pts);
      r.geo.dispose();
      r.mat.dispose();
      starRainDrops.splice(i, 1);
      continue;
    }
    const pa = r.geo.attributes.position.array;
    for (let k = 0; k < r.vel.length; k++) {
      pa[k * 3 + 1] -= r.vel[k] * dt;
      pa[k * 3] += Math.sin(t * 2.8 + r.phase[k]) * 0.004;
    }
    r.geo.attributes.position.needsUpdate = true;
    r.mat.opacity = Math.max(0, 1 - r.age / r.life);
  }
  // Heart Keepsake Box gentle gem pulse & lid opening when panel is active
  if (heartBox3D) {
    const targetLid = (keepsakeCtrl && keepsakeCtrl.isOpen) ? -1.12 : 0;
    heartBox3D.lidPivot.rotation.x += (targetLid - heartBox3D.lidPivot.rotation.x) * Math.min(1, dt * 5.0);
    if (heartBox3D.gem) {
      heartBox3D.gem.material.emissiveIntensity = 0.55 + Math.sin(t * 2.8) * 0.35;
    }
  }
  // Cozy plushies & wreath bell sway reactions
  if (cozyAnims.bearL > 0) {
    cozyAnims.bearL = Math.max(0, cozyAnims.bearL - dt);
    if (nodes.bearL && nodes.baseRot.bearL) nodes.bearL.rotation.z = nodes.baseRot.bearL.z + Math.sin(t * 9) * 0.08 * cozyAnims.bearL;
  }
  if (cozyAnims.bearR > 0) {
    cozyAnims.bearR = Math.max(0, cozyAnims.bearR - dt);
    if (nodes.bearR && nodes.baseRot.bearR) nodes.bearR.rotation.x = nodes.baseRot.bearR.x + Math.sin(t * 8) * 0.07 * cozyAnims.bearR;
  }
  if (cozyAnims.snowman > 0) {
    cozyAnims.snowman = Math.max(0, cozyAnims.snowman - dt);
    if (nodes.snowman && nodes.baseRot.snowman) {
      // Smoothly rock side-to-side + playful twist & nod while staying FIRMLY seated (ZERO hopping!)
      const env = Math.sin((cozyAnims.snowman / 2.0) * Math.PI);
      nodes.snowman.rotation.z = nodes.baseRot.snowman.z + Math.sin(t * 7.2) * 0.11 * env;
      nodes.snowman.rotation.y = nodes.baseRot.snowman.y + Math.sin(t * 3.6) * 0.18 * env;
      nodes.snowman.rotation.x = nodes.baseRot.snowman.x + Math.sin(t * 5.4) * 0.055 * env;
      if (nodes.snowmanBaseY !== undefined) nodes.snowman.position.y = nodes.snowmanBaseY;
    }
  } else if (nodes.snowman && nodes.baseRot.snowman) {
    nodes.snowman.rotation.copy(nodes.baseRot.snowman);
    if (nodes.snowmanBaseY !== undefined) nodes.snowman.position.y = nodes.snowmanBaseY;
  }
  if (cozyAnims.lion > 0) {
    cozyAnims.lion = Math.max(0, cozyAnims.lion - dt);
    if (nodes.lion && nodes.baseRot.lion) {
      const env = Math.sin((cozyAnims.lion / 1.6) * Math.PI);
      nodes.lion.rotation.y = nodes.baseRot.lion.y + Math.sin(t * 6.5) * 0.16 * env;
      nodes.lion.rotation.z = nodes.baseRot.lion.z + Math.sin(t * 9.0) * 0.06 * env;
    }
  }
  if (cozyAnims.wreath > 0) {
    cozyAnims.wreath = Math.max(0, cozyAnims.wreath - dt);
    if (nodes.wreath && nodes.baseRot.wreath) nodes.wreath.rotation.z = nodes.baseRot.wreath.z + Math.sin(t * 9) * 0.08 * cozyAnims.wreath;
  }
  if (hearthSparks) {
    const sa = hearthSparks.geo.attributes.position.array;
    const spdScale = 0.25 + flameLevel * 1.15;
    for (let i = 0; i < hearthSparks.count; i++) {
      sa[i * 3 + 1] += hearthSparks.vel[i] * spdScale * dt;
      sa[i * 3] += Math.sin(t * 4.5 + hearthSparks.phase[i]) * 0.0014;
      if (sa[i * 3 + 1] > 0.62) {
        sa[i * 3 + 1] = 0.02;
        sa[i * 3] = (Math.random() - 0.5) * 0.36;
      }
    }
    hearthSparks.geo.attributes.position.needsUpdate = true;
  }
  nodes.candleFlames.forEach((f) => {
    const s = 0.9 + Math.sin(t * 10.2 + f.phase) * 0.1;
    f.obj.scale.set(f.baseScale.x, f.baseScale.y * s, f.baseScale.z);
  });

  // Floating dust motes
  const dArr = dust.geo.attributes.position.array;
  for (let i = 0; i < dust.count; i++) {
    dArr[i * 3 + 1] += dust.vel[i] * dt;
    dArr[i * 3] += Math.sin(t * 0.7 + dust.phase[i]) * 0.0008;
    if (dArr[i * 3 + 1] > 3.4) dArr[i * 3 + 1] = 0.25;
  }
  dust.geo.attributes.position.needsUpdate = true;

  // Real-time mantel clock (update once per second instead of allocating Date every frame)
  const curSec = Math.floor(t);
  if (nodes.clockHandH && nodes.clockHandM && curSec !== lastClockSec) {
    lastClockSec = curSec;
    const now = new Date();
    const m = now.getMinutes() + now.getSeconds() / 60;
    const h = (now.getHours() % 12) + m / 60;
    nodes.clockHandM.rotation.z = nodes.baseRot.clockHandM.z + (m / 60) * Math.PI * 2;
    nodes.clockHandH.rotation.z = nodes.baseRot.clockHandH.z + (h / 12) * Math.PI * 2;
  }

  // Realistic calm sleeping cat behavior: gentle breathing, head nuzzle & slow tail swish
  if (state.catPurrTimer > 0) state.catPurrTimer = Math.max(0, state.catPurrTimer - dt);
  const purrAmt = state.catPurrTimer > 0 ? Math.sin((1 - state.catPurrTimer / 2.4) * Math.PI) : 0;
  if (nodes.catHead && nodes.baseRot.catHead) {
    const nuzzleX = Math.sin(t * 2.2) * 0.10 * purrAmt + Math.sin(t * 0.9) * 0.018;
    const nuzzleZ = Math.cos(t * 1.6) * 0.09 * purrAmt;
    nodes.catHead.rotation.x = nodes.baseRot.catHead.x + nuzzleX;
    nodes.catHead.rotation.z = nodes.baseRot.catHead.z + nuzzleZ;
  }
  if (nodes.catTail && nodes.baseRot.catTail) {
    const tailAmp = 0.035 + purrAmt * 0.20;
    const tailSpd = 1.1 + purrAmt * 2.2;
    nodes.catTail.rotation.z = nodes.baseRot.catTail.z + Math.sin(t * tailSpd) * tailAmp;
  }
  if (nodes.catBody && nodes.catBasePos) {
    // Stay calmly seated flush on the cushion — zero hopping or floating!
    nodes.catBody.position.y = nodes.catBasePos.y;
  }

  // Update interactive floating bursts (hearts / gift confetti)
  for (let i = activeBursts.length - 1; i >= 0; i--) {
    const b = activeBursts[i];
    b.age += dt;
    if (b.age >= b.life) {
      scene.remove(b.pts);
      b.geo.dispose();
      b.mat.dispose();
      activeBursts.splice(i, 1);
      continue;
    }
    const pa = b.geo.attributes.position.array;
    for (let k = 0; k < b.vel.length; k++) {
      b.vel[k].y -= 1.35 * dt;
      pa[k * 3] += b.vel[k].x * dt;
      pa[k * 3 + 1] += b.vel[k].y * dt;
      pa[k * 3 + 2] += b.vel[k].z * dt;
    }
    b.geo.attributes.position.needsUpdate = true;
    b.mat.opacity = 1 - (b.age / b.life);
  }

  // Update fluttering festive ribbon confetti strips from stockings
  for (let i = activeRibbons.length - 1; i >= 0; i--) {
    const r = activeRibbons[i];
    r.age += dt;
    if (r.age >= r.life) {
      scene.remove(r.mesh);
      r.mat.dispose();
      activeRibbons.splice(i, 1);
      continue;
    }
    // Gentle air drag & soft fluttering lateral sway
    r.vel.y -= 1.05 * dt;
    r.vel.x *= Math.pow(0.45, dt);
    r.vel.z *= Math.pow(0.45, dt);
    r.mesh.position.x += (r.vel.x + Math.sin(t * 7.0 + r.phase) * 0.22) * dt;
    r.mesh.position.y += r.vel.y * dt;
    r.mesh.position.z += r.vel.z * dt;
    r.mesh.rotation.x += r.rotVel.x * dt;
    r.mesh.rotation.y += r.rotVel.y * dt;
    r.mesh.rotation.z += r.rotVel.z * dt;
    r.mat.opacity = Math.max(0, 1 - Math.pow(r.age / r.life, 1.8));
  }

  // Stockings pendulum swing + top-ring wobble + warm glowing pulse
  for (let i = 0; i < 4; i++) {
    const st = nodes.stockings[i];
    if (!st || !nodes.baseRot[`stocking_${i}`]) continue;
    const k = -11.5 * state.stockingAng[i];
    state.stockingVel[i] += k * dt;
    state.stockingVel[i] *= Math.pow(0.32, dt);
    state.stockingAng[i] += state.stockingVel[i] * dt;
    const ambient = Math.sin(t * 1.1 + i * 1.3) * 0.012;
    st.rotation.z = nodes.baseRot[`stocking_${i}`].z + state.stockingAng[i] + ambient;
    st.rotation.y = nodes.baseRot[`stocking_${i}`].y + state.stockingAng[i] * 0.35;

    if (state.stockingGlow[i] > 0.001) {
      state.stockingGlow[i] = Math.max(0, state.stockingGlow[i] - dt * 0.32);
      const pulse = state.stockingGlow[i] * (0.72 + 0.28 * Math.sin(t * 14 + i));
      const gMats = st.userData.glowMats || [];
      gMats.forEach((m) => {
        if (!m.emissive) return;
        m.emissive.setHex(0xffa63d);
        m.emissiveIntensity = pulse * 0.95;
      });
    } else if (st.userData.glowMats && st.userData.glowMats.length && st.userData.glowMats[0].emissiveIntensity > 0) {
      st.userData.glowMats.forEach((m) => { m.emissiveIntensity = 0; });
    }
  }

  // Gift boxes smooth lid hinge + pop-up surprise toys
  for (let i = 0; i < 6; i++) {
    const lid = nodes.gifts[i];
    if (lid && nodes.baseRot[`gift_${i}`]) {
      const target = nodes.baseRot[`gift_${i}`].x + (state.giftsOpen[i] ? 1.42 : 0);
      lid.rotation.x += (target - lid.rotation.x) * Math.min(1, dt * 7);
    }
    const toy = nodes.giftToys[i];
    if (toy) {
      toy.userData.anim += ((state.giftsOpen[i] ? 1 : 0) - toy.userData.anim) * Math.min(1, dt * 6.5);
      const a = toy.userData.anim;
      toy.visible = a > 0.02;
      if (toy.visible) {
        const bounce = Math.sin(t * 4.2 + i) * 0.028 * a;
        toy.position.y = toy.userData.baseH * 0.45 + a * (toy.userData.baseH * 0.55 + 0.22) + bounce;
        toy.scale.setScalar(Math.max(0.001, a * (1.0 + Math.sin(Math.min(1, a) * Math.PI) * 0.18)));
        toy.rotation.y += dt * 1.45;
      }
    }
  }

  // Carousel smooth acceleration / deceleration
  const targetSpeed = state.carouselOn ? 1.15 : 0;
  state.carouselSpeed += (targetSpeed - state.carouselSpeed) * Math.min(1, dt * 3.2);
  if (nodes.carouselSpin && state.carouselSpeed > 0.001) {
    nodes.carouselSpin.rotation.y += dt * state.carouselSpeed;
  }

  // Authentic Zero-Clipping Physical Flat-Fold Cardstock Pop-Up Book unfolding!
  state.bookAnim += ((state.bookOpen ? 1 : 0) - state.bookAnim) * Math.min(1, dt * 3.0);
  if (popupBookRig) {
    popupBookRig.update(state.bookAnim);
  }

  // Jack-in-the-box crank, lid pop (+X lifts UP matching GiftBox hinge) & spring bunny bounce
  state.jibAnim += ((state.jibOpen ? 1 : 0) - state.jibAnim) * Math.min(1, dt * 6.5);
  if (nodes.jibCrank && state.jibOpen && state.jibAnim < 0.98) {
    nodes.jibCrank.rotation.x += dt * 10;
  }
  if (nodes.jibLid && nodes.baseRot.jibLid) {
    nodes.jibLid.rotation.x = nodes.baseRot.jibLid.x + state.jibAnim * 1.75;
  }
  if (nodes.jibSpring) {
    const bounce = state.jibOpen ? state.jibAnim * (1 + Math.sin(t * 9.0) * 0.08 * Math.min(1, state.jibAnim)) : state.jibAnim;
    nodes.jibSpring.visible = bounce > 0.02;
    nodes.jibSpring.scale.y = Math.max(0.001, bounce);
  }

  // Nutcracker salute (+X swings hanging arm UP & FORWARD toward viewer)
  if (state.nutcrackerTimer > 0) state.nutcrackerTimer = Math.max(0, state.nutcrackerTimer - dt);
  if (nodes.nutcrackerArm && nodes.baseRot.nutcrackerArm) {
    const wave = state.nutcrackerTimer > 0 ? 1.65 + Math.sin(t * 7.5) * 0.42 : 0;
    const target = nodes.baseRot.nutcrackerArm.x + wave;
    nodes.nutcrackerArm.rotation.x += (target - nodes.nutcrackerArm.rotation.x) * Math.min(1, dt * 8);
  }

  // Vintage Phonograph spinning vinyl record
  state.phonoSpeed += ((state.phonoOn ? 2.6 : 0) - state.phonoSpeed) * Math.min(1, dt * 3.5);
  if (nodes.phonoDisc && state.phonoSpeed > 0.001) {
    nodes.phonoDisc.rotation.y += dt * state.phonoSpeed;
  }

  composer.render();
}
animate();

// Mobile Portrait -> Landscape Orientation Lock Attempt (Android Chrome/Edge + WebView fallback)
document.getElementById('btn-lock-landscape')?.addEventListener('click', async () => {
  audio.unlockOpeningAudio(); // prime Web Audio immediately inside this mobile user gesture
  const docEl = document.documentElement;
  let locked = false;
  try {
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen({ navigationUI: 'hide' }).catch(() => docEl.requestFullscreen());
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen();
      }
    }
    if (screen.orientation?.lock) {
      await screen.orientation.lock('landscape');
      locked = true;
    } else if (screen.lockOrientation) {
      locked = !!screen.lockOrientation('landscape');
    } else if (screen.webkitLockOrientation) {
      locked = !!screen.webkitLockOrientation('landscape');
    }
  } catch {}
  syncViewport();
  setTimeout(syncViewport, 250);
  if (!locked) {
    showToast('请关闭手机「方向锁定 / 竖屏锁定」后，将手机横放即可进入');
  }
});

function syncViewport() {
  updateOrientationClasses();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  camera.aspect = aspect;
  camera.fov = getResponsiveFov(aspect);
  camera.updateProjectionMatrix();
  const dpr = getPixelRatioCap();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  bloomPass.setSize(Math.max(1, Math.floor(w * BLOOM_SCALE)), Math.max(1, Math.floor(h * BLOOM_SCALE)));
  const dbSize = new THREE.Vector2();
  renderer.getDrawingBufferSize(dbSize);
  magicTree.setViewportHalfH(dbSize.y * 0.5);
}
document.getElementById('btn-dismiss-rotate')?.addEventListener('click', () => {
  audio.unlockOpeningAudio();
  rotateDismissed = true;
  updateOrientationClasses();
  syncViewport();
  setTimeout(syncViewport, 160);
});

const syncTimers = [];
const scheduleSyncViewport = () => {
  while (syncTimers.length) clearTimeout(syncTimers.pop());
  syncViewport();
  syncTimers.push(setTimeout(syncViewport, 120), setTimeout(syncViewport, 400));
};
window.addEventListener('resize', scheduleSyncViewport);
window.addEventListener('orientationchange', scheduleSyncViewport);
screen.orientation?.addEventListener?.('change', scheduleSyncViewport);
if (rotateMql.addEventListener) rotateMql.addEventListener('change', scheduleSyncViewport);
else if (rotateMql.addListener) rotateMql.addListener(scheduleSyncViewport);
document.addEventListener('fullscreenchange', scheduleSyncViewport);
document.addEventListener('webkitfullscreenchange', scheduleSyncViewport);
window.visualViewport?.addEventListener('resize', scheduleSyncViewport);
