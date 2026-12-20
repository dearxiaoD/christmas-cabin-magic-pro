import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createSantaSleigh3D } from './sleigh3d.js';

// Feature-Film Miniature 3D Storybook Christmas Opening Diorama
// - Hero-first framing: the heirloom cotton-paper envelope commands dead center against a calm
//   starry twilight sky; sculpted snowy hills sit LOW (bottom ~16% of frame) with the detailed
//   snowman, bell-ringing caroler child, gingerbread cookie men & candy-bells tucked gracefully
//   at the bottom-right (balanced by a low petite decorated pine tree & gift accent far bottom-left).
// - True PBR craft: RoomEnvironment IBL, UnrealBloomPass, PCFSoftShadowMap, LatheGeometry bells/coats,
//   branched snow-dusted pine boughs, MeshPhysicalMaterial glazes/velvets, procedural bump/albedo maps.

function makeCanvasTex(w, h, draw, srgb = true, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  return t;
}

function makeGlowTex(inner = 'rgba(255,250,220,1)', mid = 'rgba(255,202,94,0.46)') {
  return makeCanvasTex(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, inner);
    g.addColorStop(0.32, mid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }, true);
}

function makeNoiseBump(w = 128, h = 128, base = 128, amp = 45, step = 2) {
  return makeCanvasTex(w, h, (ctx) => {
    ctx.fillStyle = `rgb(${base},${base},${base})`;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const v = Math.max(0, Math.min(255, Math.round(base + (Math.random() - 0.5) * amp * 2)));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, step, step);
      }
    }
  }, false, 2, 2);
}

function makeKnitBump() {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#505050'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        ctx.beginPath(); ctx.moveTo(x + 3, y + 2); ctx.lineTo(x + 8, y + 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 13, y + 2); ctx.lineTo(x + 8, y + 12); ctx.stroke();
      }
    }
  }, false, 3, 2);
}

function makeScarfAlbedo() {
  return makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#8e1824'; ctx.fillRect(0, 0, w, h);
    // Warm cream Scandinavian snowflake/chevron knit motif
    ctx.fillStyle = '#f8ecd4';
    for (let x = 16; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 26); ctx.lineTo(x + 10, 40); ctx.lineTo(x, 54); ctx.lineTo(x - 10, 40); ctx.closePath(); ctx.fill();
      ctx.fillRect(x - 3, 72, 6, 6);
      ctx.fillRect(x + 13, 86, 6, 6);
    }
    ctx.fillStyle = '#efd07a';
    ctx.fillRect(0, 8, w, 5); ctx.fillRect(0, 114, w, 5);
    ctx.fillStyle = 'rgba(30,4,6,0.22)';
    for (let x = 0; x < w; x += 8) ctx.fillRect(x, 0, 2, h);
  }, true, 2, 1);
}

function makeCandyTex() {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fffaf2'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c81c2c'; ctx.lineWidth = 22;
    for (let i = -h; i < w + h; i += 48) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
    }
    ctx.strokeStyle = '#247447'; ctx.lineWidth = 4;
    for (let i = -h; i < w + h; i += 48) {
      ctx.beginPath(); ctx.moveTo(i + 20, 0); ctx.lineTo(i + h + 20, h); ctx.stroke();
    }
  }, true, 3, 1);
}

function makeCookieTex() {
  const albedo = makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.65);
    g.addColorStop(0, '#cf8846');
    g.addColorStop(0.75, '#b66c2d');
    g.addColorStop(1, '#8c4c1b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      ctx.fillStyle = Math.random() < 0.55 ? 'rgba(72,34,8,0.18)' : 'rgba(244,190,124,0.16)';
      ctx.beginPath(); ctx.arc(x, y, 1 + Math.random() * 2.1, 0, Math.PI * 2); ctx.fill();
    }
  }, true);
  const bump = makeNoiseBump(128, 128, 128, 52, 2);
  return { albedo, bump };
}

function makePlaidTex(bg, stripe) {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe;
    for (let i = 0; i < w; i += 32) { ctx.fillRect(i, 0, 8, h); ctx.fillRect(0, i, w, 8); }
    ctx.strokeStyle = 'rgba(246,214,126,0.75)'; ctx.lineWidth = 2;
    for (let i = 16; i < w; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
  }, true);
}

function makeSnowSparkleBump() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const v = 90 + Math.random() * 75;
      ctx.fillStyle = `rgb(${v|0},${v|0},${v|0})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
    }
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, false, 6, 4);
}

function buildMaterials() {
  const glowGold = makeGlowTex('rgba(255,250,218,1)', 'rgba(255,204,96,0.48)');
  const glowIce = makeGlowTex('rgba(235,248,255,1)', 'rgba(154,220,255,0.44)');
  const knitBump = makeKnitBump();
  const snowBump = makeSnowSparkleBump();
  const feltBump = makeNoiseBump(128, 128, 128, 28, 2);
  const { albedo: cookieMap, bump: cookieBump } = makeCookieTex();

  return {
    glowGold,
    glowIce,
    snow: new THREE.MeshPhysicalMaterial({
      color: 0xe6f0ff, roughness: 0.84, metalness: 0.0, bumpMap: snowBump, bumpScale: 0.018,
      sheen: 0.55, sheenColor: new THREE.Color(0xcce4ff), sheenRoughness: 0.72,
      emissive: 0x102038, emissiveIntensity: 0.16
    }),
    snowPlush: new THREE.MeshPhysicalMaterial({
      color: 0xf4f8ff, roughness: 0.82, metalness: 0.0, bumpMap: snowBump, bumpScale: 0.012,
      sheen: 0.65, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.65,
      emissive: 0x182840, emissiveIntensity: 0.14
    }),
    pine: new THREE.MeshStandardMaterial({
      color: 0x1f5f42, roughness: 0.82, metalness: 0.02, bumpMap: feltBump, bumpScale: 0.016,
      emissive: 0x061910, emissiveIntensity: 0.2
    }),
    pineDeep: new THREE.MeshStandardMaterial({
      color: 0x14412c, roughness: 0.86, metalness: 0.02, bumpMap: feltBump, bumpScale: 0.018,
      emissive: 0x04120b, emissiveIntensity: 0.18
    }),
    pineDistant: new THREE.MeshStandardMaterial({
      color: 0x1a394c, roughness: 0.94, metalness: 0.0, emissive: 0x091a26, emissiveIntensity: 0.22
    }),
    bark: new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.9, bumpMap: feltBump, bumpScale: 0.025 }),
    woodFence: new THREE.MeshStandardMaterial({ color: 0x6f4d32, roughness: 0.88, bumpMap: feltBump, bumpScale: 0.02 }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xf5cb63, roughness: 0.2, metalness: 0.94,
      emissive: 0x5a3a08, emissiveIntensity: 0.28
    }),
    brassDark: new THREE.MeshStandardMaterial({ color: 0x2c1b10, roughness: 0.72, metalness: 0.3 }),
    goldBright: new THREE.MeshStandardMaterial({
      color: 0xffeb9e, roughness: 0.16, metalness: 0.86,
      emissive: 0xffc648, emissiveIntensity: 0.55
    }),
    velvetRed: new THREE.MeshPhysicalMaterial({
      color: 0xb81e2c, roughness: 0.68, metalness: 0.04, bumpMap: feltBump, bumpScale: 0.008,
      sheen: 0.9, sheenColor: new THREE.Color(0xff6b75), sheenRoughness: 0.55,
      emissive: 0x260508, emissiveIntensity: 0.18
    }),
    crimsonRibbon: new THREE.MeshPhysicalMaterial({
      color: 0xc82232, roughness: 0.32, metalness: 0.14, clearcoat: 0.45,
      emissive: 0x2b0509, emissiveIntensity: 0.16
    }),
    furCream: new THREE.MeshPhysicalMaterial({
      color: 0xfff6e8, roughness: 0.94, metalness: 0.0, bumpMap: feltBump, bumpScale: 0.024,
      sheen: 0.85, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.78,
      emissive: 0x2c2216, emissiveIntensity: 0.16
    }),
    scarfKnit: new THREE.MeshPhysicalMaterial({
      map: makeScarfAlbedo(), bumpMap: knitBump, bumpScale: 0.028, roughness: 0.92,
      sheen: 0.6, sheenColor: new THREE.Color(0xffd0c0)
    }),
    candy: new THREE.MeshPhysicalMaterial({
      map: makeCandyTex(), roughness: 0.14, metalness: 0.02, clearcoat: 1.0, clearcoatRoughness: 0.06
    }),
    cookie: new THREE.MeshStandardMaterial({
      map: cookieMap, bumpMap: cookieBump, bumpScale: 0.018, roughness: 0.82,
      emissive: 0x281304, emissiveIntensity: 0.14
    }),
    icing: new THREE.MeshPhysicalMaterial({
      color: 0xfffaf2, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.16,
      emissive: 0x2e261b, emissiveIntensity: 0.16
    }),
    gumdropRed: new THREE.MeshPhysicalMaterial({ color: 0xe22c3c, roughness: 0.18, clearcoat: 0.95 }),
    gumdropGold: new THREE.MeshPhysicalMaterial({ color: 0xf4c44e, roughness: 0.18, clearcoat: 0.95 }),
    baubleRed: new THREE.MeshPhysicalMaterial({ color: 0xd42232, roughness: 0.12, metalness: 0.55, clearcoat: 1.0 }),
    baubleGold: new THREE.MeshStandardMaterial({ color: 0xf6cf68, roughness: 0.14, metalness: 0.95 }),
    plaidRed: new THREE.MeshStandardMaterial({ map: makePlaidTex('#8f1a26', '#bf3040'), roughness: 0.64 }),
    plaidNavy: new THREE.MeshStandardMaterial({ map: makePlaidTex('#19385d', '#2b588e'), roughness: 0.64 }),
    plaidGold: new THREE.MeshStandardMaterial({ map: makePlaidTex('#c99430', '#e6b856'), roughness: 0.42, metalness: 0.35 }),
    coal: new THREE.MeshPhysicalMaterial({ color: 0x1a181e, roughness: 0.22, clearcoat: 0.8 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xffcfb2, roughness: 0.64, emissive: 0x26140e, emissiveIntensity: 0.12 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.72, bumpMap: feltBump, bumpScale: 0.015 }),
    blush: new THREE.MeshStandardMaterial({ color: 0xf08890, roughness: 0.86 }),
    carrot: new THREE.MeshStandardMaterial({ color: 0xee7424, roughness: 0.62, bumpMap: feltBump, bumpScale: 0.012 }),
    hatFelt: new THREE.MeshPhysicalMaterial({
      color: 0x262530, roughness: 0.86, bumpMap: feltBump, bumpScale: 0.012,
      sheen: 0.45, sheenColor: new THREE.Color(0x88849a)
    }),
    leather: new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.42, metalness: 0.08 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.38, metalness: 0.82 })
  };
}

function makeHalo(tex, size = 0.28, opacity = 0.85) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  sp.scale.set(size, size, 1);
  return sp;
}

function makeSpring(k = 18, d = 4.2) { return { a: 0, v: 0, k, d }; }
function tickSpring(s, dt) {
  s.v += (-s.k * s.a - s.d * s.v) * dt;
  s.a += s.v * dt;
  return s.a;
}

// Sculpted glossy dark eye with dual specular catchlights
function makeLivingEye(mats, r = 0.032) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mats.coal));
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 6, 6), dotMat);
  c1.position.set(-r * 0.3, r * 0.32, r * 0.82);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 6, 6), dotMat);
  c2.position.set(r * 0.24, -r * 0.18, r * 0.88);
  g.add(c1, c2);
  return g;
}

// Authentic Victorian LatheGeometry flared brass bell with recessed dark cup, eyelet & swinging clapper
function createVictorianBell(mats, scale = 1) {
  const pivot = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.048, -0.014),
    new THREE.Vector2(0.072, -0.068),
    new THREE.Vector2(0.088, -0.155),
    new THREE.Vector2(0.128, -0.245),
    new THREE.Vector2(0.178, -0.305),
    new THREE.Vector2(0.194, -0.322),
    new THREE.Vector2(0.182, -0.334),
    new THREE.Vector2(0.162, -0.312)
  ];
  const bellMat = mats.brass.clone();
  const shell = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), bellMat);
  shell.material.side = THREE.DoubleSide;
  shell.castShadow = true;

  // Eyelet crown loop & decorative waist rings
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 16), bellMat);
  ring.position.y = 0.022;
  const waist = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.010, 8, 24), bellMat);
  waist.rotation.x = Math.PI / 2; waist.position.y = -0.145;
  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(0.180, 0.012, 8, 26), bellMat);
  lowerLip.rotation.x = Math.PI / 2; lowerLip.position.y = -0.318;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.08, 20), mats.brassDark);
  cup.position.y = -0.26;

  // Swinging clapper stem + glowing bead
  const clapperPivot = new THREE.Group();
  clapperPivot.position.set(0, -0.18, 0);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.16, 6), bellMat);
  stem.position.y = -0.08;
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), mats.goldBright);
  bead.position.y = -0.17;
  clapperPivot.add(stem, bead);

  const halo = makeHalo(mats.glowGold, 0.62, 0.34);
  halo.position.y = -0.25;
  pivot.add(ring, shell, waist, lowerLip, cup, clapperPivot, halo);
  pivot.scale.setScalar(scale);
  return { pivot, clapperPivot, bellMat, halo };
}

// Sculpted 4-loop pinched satin ribbon bow (for gifts & bells)
function createSatinBow(mat, scale = 1) {
  const bow = new THREE.Group();
  [-1, 1].forEach((s) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.030, 10, 18), mat);
    loop.scale.set(1.32, 0.72, 0.62);
    loop.position.set(s * 0.105, 0.02, 0);
    loop.rotation.z = s * 0.28;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.24, 0.018), mat);
    tail.position.set(s * 0.075, -0.12, -0.012);
    tail.rotation.z = s * 0.34;
    bow.add(loop, tail);
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), mat);
  knot.scale.set(1.1, 0.9, 0.85);
  bow.add(knot);
  bow.scale.setScalar(scale);
  return bow;
}

// Serrated sculpted holly leaf sprig
function createHollySprig(mats, scale = 1) {
  const h = new THREE.Group();
  [-1, 1].forEach((s) => {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 6), mats.pine);
    leaf.scale.set(1.0, 1.0, 0.32);
    leaf.rotation.z = s * 1.1;
    leaf.position.set(s * 0.055, 0.01, 0);
    h.add(leaf);
  });
  [[-0.022, 0.018], [0.024, 0.016], [0, -0.018]].forEach(([bx, by]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), mats.baubleRed);
    b.position.set(bx, by, 0.026);
    h.add(b);
  });
  h.scale.setScalar(scale);
  return h;
}

// Lush branched pine corner garland with hanging Victorian brass bells & Edison bulbs
function createCornerGarland3D(mats, side = -1) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 6.0, 2.75, 0),
    new THREE.Vector3(side * 4.4, 2.15, 0.16),
    new THREE.Vector3(side * 2.85, 2.40, 0.10),
    new THREE.Vector3(side * 1.65, 3.05, 0.0)
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.075, 8, false), mats.bark));

  // Layered fluffy evergreen sprays + subtle snow tufts
  for (let i = 0; i < 36; i++) {
    const u = i / 35;
    const p = curve.getPoint(u);
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.48, 7), i % 2 === 0 ? mats.pine : mats.pineDeep);
    frond.scale.set(1.15, 1.0, 0.55);
    frond.position.set(p.x + (Math.random() - 0.5) * 0.10, p.y - 0.06, p.z + (Math.random() - 0.5) * 0.08);
    frond.rotation.z = side * (0.45 + Math.random() * 1.1) + Math.PI;
    frond.rotation.x = (Math.random() - 0.5) * 0.45;
    g.add(frond);
    if (i % 7 === 3) {
      const snowCap = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), mats.snowPlush);
      snowCap.scale.set(1.4, 0.45, 0.85);
      snowCap.position.set(p.x, p.y + 0.08, p.z + 0.08);
      g.add(snowCap);
    }
    if (i % 8 === 4) {
      const holly = createHollySprig(mats, 1.25);
      holly.position.set(p.x, p.y - 0.08, p.z + 0.18);
      g.add(holly);
    }
  }

  // Draped gold wire & glowing teardrop warm fairy bulbs
  const wirePts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const p = curve.getPoint(u);
    wirePts.push(new THREE.Vector3(p.x, p.y - 0.10 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.14, p.z + 0.14));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 36, 0.012, 5, false), mats.brass));

  const bulbs = [];
  [0.14, 0.34, 0.55, 0.77].forEach((u) => {
    const p = curve.getPoint(u);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe8a8 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mat);
    bulb.scale.set(0.85, 1.25, 0.85);
    bulb.position.set(p.x, p.y - 0.22, p.z + 0.16);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.055, 10), mats.brass);
    cap.position.y = 0.07;
    const halo = makeHalo(mats.glowGold, 0.58, 0.5);
    bulb.add(cap, halo);
    g.add(bulb);
    bulbs.push({ bulb, mat, halo, glow: 0.3 });
  });

  // Two genuine Victorian flared brass bells hanging from satin bows in each top corner!
  const bells = [];
  [0.25, 0.62].forEach((u, idx) => {
    const p = curve.getPoint(u);
    const cordLen = idx === 0 ? 0.26 : 0.18;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, cordLen, 6), mats.brass);
    cord.position.set(p.x, p.y - cordLen * 0.5, p.z + 0.16);
    const bow = createSatinBow(mats.crimsonRibbon, 0.78);
    bow.position.set(p.x, p.y - 0.04, p.z + 0.20);
    g.add(cord, bow);
    const b = createVictorianBell(mats, idx === 0 ? 1.16 : 0.96);
    b.pivot.position.set(p.x, p.y - cordLen, p.z + 0.16);
    g.add(b.pivot);
    bells.push({ ...b, spring: makeSpring(16, 2.7), glow: 0.28 });
  });
  return { group: g, bells, bulbs };
}

// Sculpted multi-frond branched Christmas tree (ZERO naked cones!)
function createLuxuryTree3D(mats) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.54, 14), mats.bark);
  trunk.position.y = 0.27; trunk.castShadow = true;
  tree.add(trunk);

  // Build 5 lush radial tiers made of 10-14 overlapping drooping pine branch fronds!
  const tierDefs = [
    { y: 0.52, r: 1.05, n: 14, len: 0.92, w: 0.34, pitch: 0.98 },
    { y: 0.94, r: 0.86, n: 13, len: 0.80, w: 0.30, pitch: 0.92 },
    { y: 1.34, r: 0.66, n: 11, len: 0.66, w: 0.26, pitch: 0.86 },
    { y: 1.72, r: 0.46, n: 9,  len: 0.52, w: 0.22, pitch: 0.78 },
    { y: 2.04, r: 0.26, n: 7,  len: 0.38, w: 0.18, pitch: 0.66 }
  ];
  tierDefs.forEach((td, ti) => {
    for (let i = 0; i < td.n; i++) {
      const a = (i / td.n) * Math.PI * 2 + ti * 0.42;
      const boughGrp = new THREE.Group();
      boughGrp.position.set(0, td.y, 0);
      boughGrp.rotation.y = a;
      const frond = new THREE.Mesh(
        new THREE.ConeGeometry(td.w, td.len, 7),
        (i + ti) % 2 === 0 ? mats.pine : mats.pineDeep
      );
      frond.scale.set(1.0, 1.0, 0.44);
      frond.rotation.x = -td.pitch;
      frond.position.set(0, 0, td.len * 0.46);
      frond.castShadow = true; frond.receiveShadow = true;
      boughGrp.add(frond);
      // Soft snow-dusted tip cushion resting gently on alternating outer boughs
      if (i % 2 === 0) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(td.w * 0.42, 8, 6), mats.snowPlush);
        cap.scale.set(1.3, 0.34, 1.1);
        cap.position.set(0, -0.02, td.len * 0.76);
        boughGrp.add(cap);
      }
      tree.add(boughGrp);
    }
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 8), mats.pine);
  tip.position.y = 2.34;
  tree.add(tip);

  // Spiral beaded golden garland (real tiny brass beads!)
  const beadPts = [];
  for (let i = 0; i <= 56; i++) {
    const u = i / 56;
    const ang = u * Math.PI * 6.5;
    const r = (1 - u * 0.80) * 1.02;
    beadPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.42 + u * 1.94, Math.sin(ang) * r));
  }
  const beadCurve = new THREE.CatmullRomCurve3(beadPts);
  tree.add(new THREE.Mesh(new THREE.TubeGeometry(beadCurve, 68, 0.016, 6, false), mats.brass));
  for (let i = 1; i < 42; i++) {
    const p = beadCurve.getPoint(i / 42);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mats.baubleGold);
    bead.position.copy(p);
    tree.add(bead);
  }

  // Glossy baubles with brass caps + 24 pulsing fairy bulbs
  const fairyLights = [];
  for (let i = 0; i < 24; i++) {
    const u = 0.08 + (i / 24) * 0.82;
    const ang = i * 2.399;
    const r = (1 - u * 0.80) * 1.0;
    const x = Math.cos(ang) * r, y = 0.46 + u * 1.90, z = Math.sin(ang) * r;
    if (i % 3 === 0) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), i % 6 === 0 ? mats.baubleRed : mats.baubleGold);
      orb.position.set(x, y, z);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.03, 8), mats.brass);
      cap.position.y = 0.07; orb.add(cap);
      tree.add(orb);
    }
    const isIce = i % 4 === 0;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), new THREE.MeshBasicMaterial({ color: isIce ? 0xdaf4ff : 0xffeaa2 }));
    dot.position.set(x * 1.04, y + 0.02, z * 1.04);
    const halo = makeHalo(isIce ? mats.glowIce : mats.glowGold, 0.28, 0.85);
    dot.add(halo);
    tree.add(dot);
    fairyLights.push({ halo, phase: i * 1.15, speed: 2.0 + (i % 5) * 0.5 });
  }

  // Beveled 3D faceted golden star topper
  const starGrp = new THREE.Group();
  starGrp.position.y = 2.66;
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.26 : 0.11;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const starMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.036, bevelSize: 0.02, bevelSegments: 3 }),
    mats.goldBright
  );
  starMesh.position.z = -0.03;
  const starHalo = makeHalo(mats.glowGold, 1.05, 0.9);
  starGrp.add(starMesh, starHalo);
  tree.add(starGrp);

  // 3 plaid wrapped gifts with real 4-loop satin bows
  const addGift = (gx, gz, w, h, d, bodyMat, ribMat, ry) => {
    const gf = new THREE.Group();
    gf.position.set(gx, h / 2, gz); gf.rotation.y = ry;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    box.castShadow = true; box.receiveShadow = true;
    gf.add(box);
    gf.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, h + 0.012, 0.056), ribMat));
    gf.add(new THREE.Mesh(new THREE.BoxGeometry(0.056, h + 0.012, d + 0.012), ribMat));
    const bow = createSatinBow(ribMat, 0.92);
    bow.position.y = h / 2 + 0.024; gf.add(bow);
    tree.add(gf);
  };
  addGift(-0.56, 0.62, 0.36, 0.30, 0.34, mats.plaidRed, mats.brass, 0.24);
  addGift(0.52, 0.56, 0.32, 0.28, 0.32, mats.plaidGold, mats.crimsonRibbon, -0.32);
  addGift(0.04, 0.78, 0.28, 0.24, 0.28, mats.plaidNavy, mats.goldBright, 0.16);

  return { group: tree, starGrp, starHalo, fairyLights, spring: makeSpring(12, 3.8) };
}

// Sculpted plush storybook Snowman
function createSnowman3D(mats) {
  const sm = new THREE.Group();
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.46, 26, 20), mats.snowPlush);
  base.position.y = 0.39; base.scale.set(1.08, 0.90, 1.02); base.castShadow = true; base.receiveShadow = true;
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.35, 26, 20), mats.snowPlush);
  torso.position.y = 0.91; torso.scale.set(1.05, 0.96, 0.98); torso.castShadow = true;
  [0.48, 0.84, 1.00].forEach((by, i) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), mats.coal);
    btn.position.set(0, by, i === 0 ? 0.45 : 0.34); sm.add(btn);
  });

  // Curved natural multi-forked twig arms
  const buildTwig = (s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.31, 0.97, 0);
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(s * 0.22, 0.12, 0.02),
      new THREE.Vector3(s * 0.44, 0.24, 0.06)
    ]);
    p.add(new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.024, 7, false), mats.bark));
    [[0.26, 0.15, 0.36, 0.30], [0.34, 0.20, 0.46, 0.16]].forEach(([x0, y0, x1, y1]) => {
      const f = new THREE.CatmullRomCurve3([new THREE.Vector3(s * x0, y0, 0.03), new THREE.Vector3(s * x1, y1, 0.06)]);
      p.add(new THREE.Mesh(new THREE.TubeGeometry(f, 8, 0.013, 6, false), mats.bark));
    });
    return p;
  };
  const leftArm = buildTwig(-1), rightArm = buildTwig(1);

  // Thick cable-knit patterned scarf + fluttering tail with golden fringe tassels!
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.082, 14, 28), mats.scarfKnit);
  scarfCollar.rotation.x = Math.PI / 2; scarfCollar.position.y = 1.21;
  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0.18, 1.18, 0.20);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -0.18, 0.06),
    new THREE.Vector3(0.15, -0.38, 0.08)
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.062, 8, false), mats.scarfKnit);
  tailMesh.scale.set(1.25, 1.0, 0.42);
  scarfTailPivot.add(tailMesh);
  [-0.04, 0, 0.04].forEach((fx) => {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 5), mats.furCream);
    f.position.set(0.15 + fx, -0.43, 0.04); scarfTailPivot.add(f);
  });

  // Expressive head with dual-catchlight coal eyes, ridged carrot nose & velvet top hat
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.26, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), mats.snowPlush);
  head.position.y = 0.18; head.castShadow = true;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.28, 12), mats.carrot);
  nose.rotation.x = Math.PI / 2 + 0.05; nose.position.set(0, 0.17, 0.30);
  headPivot.add(head, nose);
  [-0.09, 0.09].forEach((ex) => {
    const eye = makeLivingEye(mats, 0.032);
    eye.position.set(ex, 0.24, 0.232);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mats.blush);
    cheek.scale.set(1.25, 0.72, 0.35); cheek.position.set(ex * 1.55, 0.145, 0.22);
    headPivot.add(eye, cheek);
  });
  for (let i = -2; i <= 2; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), mats.coal);
    p.position.set(i * 0.048, 0.098 + Math.abs(i) * 0.016, 0.238 - Math.abs(i) * 0.012);
    headPivot.add(p);
  }
  const hatProfile = [
    new THREE.Vector2(0.0, 0.36), new THREE.Vector2(0.22, 0.36), new THREE.Vector2(0.235, 0.06),
    new THREE.Vector2(0.22, 0.02), new THREE.Vector2(0.35, 0.0), new THREE.Vector2(0.35, 0.035),
    new THREE.Vector2(0.22, 0.045)
  ];
  const topHat = new THREE.Mesh(new THREE.LatheGeometry(hatProfile, 28), mats.hatFelt);
  topHat.position.y = 0.36; topHat.castShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.232, 0.078, 26), mats.velvetRed);
  band.position.y = 0.445;
  const holly = createHollySprig(mats, 1.35);
  holly.position.set(0.18, 0.46, 0.18); holly.rotation.y = 0.6;
  headPivot.add(topHat, band, holly);
  headPivot.rotation.z = 0.05;

  sm.add(base, torso, leftArm, rightArm, scarfCollar, scarfTailPivot, headPivot);
  return { group: sm, headPivot, leftArm, rightArm, scarfTailPivot, spring: makeSpring(14, 4.2) };
}

// Sculpted adorable Caroler Child in LatheGeometry flared velvet coat, wavy hair & ringing Victorian brass bell!
function createCarolerChild3D(mats) {
  const ch = new THREE.Group();
  [-0.13, 0.13].forEach((bx) => {
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), mats.leather);
    boot.scale.set(0.84, 0.66, 1.35); boot.position.set(bx, 0.075, 0.04); boot.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.12, 14), mats.leather);
    cuff.position.set(bx, 0.14, 0);
    ch.add(boot, cuff);
  });

  // Flared A-line velvet winter coat (LatheGeometry silhouette!)
  const coatProfile = [
    new THREE.Vector2(0.0, 0.88),
    new THREE.Vector2(0.17, 0.84),
    new THREE.Vector2(0.21, 0.56),
    new THREE.Vector2(0.32, 0.30),
    new THREE.Vector2(0.39, 0.08),
    new THREE.Vector2(0.0, 0.08)
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatProfile, 26), mats.velvetRed);
  coat.position.y = 0.10; coat.castShadow = true;
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.074, 12, 26), mats.furCream);
  hemFur.rotation.x = Math.PI / 2; hemFur.position.y = 0.185;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.242, 0.075, 24), mats.leather);
  belt.position.y = 0.60;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.088, 0.04), mats.brass);
  buckle.position.set(0, 0.60, 0.235);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.72, 0.085), mats.furCream);
  placket.position.set(0, 0.56, 0.23); placket.rotation.x = -0.22;
  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.078, 12, 24), mats.furCream);
  collarFur.rotation.x = Math.PI / 2; collarFur.position.y = 0.96;
  ch.add(coat, hemFur, belt, buckle, placket, collarFur);

  // Left arm gently swinging
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.20, 0.85, 0.02);
  const laCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.14, -0.14, 0.03), new THREE.Vector3(-0.20, -0.29, 0.06)]);
  leftArm.add(new THREE.Mesh(new THREE.TubeGeometry(laCurve, 12, 0.078, 10, false), mats.velvetRed));
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.038, 10, 16), mats.furCream);
  lCuff.position.set(-0.19, -0.26, 0.05); lCuff.rotation.x = Math.PI / 2; lCuff.rotation.y = 0.45;
  const lMit = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), mats.furCream);
  lMit.position.set(-0.21, -0.34, 0.06);
  leftArm.add(lCuff, lMit);

  // Right arm RAISED gracefully ringing a genuine Victorian brass handbell!
  const bellArm = new THREE.Group();
  bellArm.position.set(0.19, 0.86, 0.04);
  const raCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.16, 0.14, 0.06), new THREE.Vector3(0.28, 0.34, 0.10)]);
  bellArm.add(new THREE.Mesh(new THREE.TubeGeometry(raCurve, 14, 0.076, 10, false), mats.velvetRed));
  const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.038, 10, 16), mats.furCream);
  rCuff.position.set(0.24, 0.27, 0.08); rCuff.rotation.x = Math.PI / 2; rCuff.rotation.y = 0.65;
  const rMit = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), mats.furCream);
  rMit.position.set(0.29, 0.35, 0.10);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.026, 0.18, 10), mats.bark);
  handle.position.set(0.32, 0.45, 0.11); handle.rotation.z = -0.26;
  const handbell = createVictorianBell(mats, 0.96);
  handbell.pivot.position.set(0.36, 0.56, 0.12);
  handbell.pivot.rotation.z = 0.24;
  bellArm.add(rCuff, rMit, handle, handbell.pivot);

  // Detailed joyful face + chestnut hair bangs + slouchy fur-trimmed Santa hat
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.04, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 24, 18), mats.skin);
  head.position.y = 0.18; head.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.blush);
  nose.scale.set(1.15, 0.85, 0.95); nose.position.set(0, 0.165, 0.245);
  // Sculpted warm chestnut hair crown & soft bangs framing cheeks
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.262, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.hair);
  hairBack.position.set(0, 0.21, -0.02); hairBack.rotation.x = -0.28;
  [-0.14, -0.06, 0.04, 0.13].forEach((bx, i) => {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mats.hair);
    lock.scale.set(0.95, 1.25, 0.65);
    lock.position.set(bx, 0.31 - (i % 2) * 0.02, 0.18);
    headPivot.add(lock);
  });
  [-0.088, 0.088].forEach((ex) => {
    const eye = makeLivingEye(mats, 0.030);
    eye.position.set(ex, 0.215, 0.222);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.blush);
    cheek.scale.set(1.25, 0.68, 0.35); cheek.position.set(ex * 1.52, 0.13, 0.205);
    headPivot.add(eye, cheek);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 8, 16, Math.PI), mats.crimsonRibbon);
  smile.position.set(0, 0.128, 0.236); smile.rotation.z = Math.PI;
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 12, 26), mats.furCream);
  hatBrim.rotation.x = Math.PI / 2; hatBrim.position.y = 0.365;
  const hatTailPivot = new THREE.Group();
  hatTailPivot.position.set(0, 0.38, 0);
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.22, -0.02),
    new THREE.Vector3(0.28, 0.28, -0.06),
    new THREE.Vector3(0.42, 0.10, -0.04)
  ]);
  hatTailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(hatCurve, 18, 0.165, 14, false), mats.velvetRed));
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), mats.furCream);
  pom.position.set(0.43, 0.09, -0.04);
  hatTailPivot.add(pom);
  headPivot.add(head, nose, hairBack, smile, hatBrim, hatTailPivot);

  ch.add(leftArm, bellArm, headPivot);
  return { group: ch, bellArm, leftArm, headPivot, hatTailPivot, handbell, spring: makeSpring(24, 5.0) };
}

// Detailed beveled Gingerbread Cookie Man with glossy icing, gumdrops & candy cane
function createGingerbread3D(mats, scale = 1, holdSide = 1) {
  const gb = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.32, 10, 18), mats.cookie);
  body.scale.set(1.0, 1.0, 0.44); body.position.y = 0.56; body.castShadow = true;
  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.096, 0.24, 8, 14), mats.cookie);
    leg.scale.set(1, 1, 0.46); leg.position.set(lx, 0.18, 0); leg.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.019, 8, 18), mats.icing);
    cuff.rotation.x = Math.PI / 2; cuff.position.set(lx, 0.10, 0);
    gb.add(leg, cuff);
  });
  [0.64, 0.50, 0.36].forEach((by, i) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), i % 2 === 0 ? mats.gumdropRed : mats.gumdropGold);
    btn.scale.set(1, 1, 0.6); btn.position.set(0, by, 0.116); gb.add(btn);
  });
  const bow = createSatinBow(mats.crimsonRibbon, 0.72);
  bow.position.set(0, 0.78, 0.125); gb.add(bow);

  const waveArm = new THREE.Group();
  waveArm.position.set(-holdSide * 0.22, 0.68, 0);
  const wa = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.24, 8, 12), mats.cookie);
  wa.scale.set(1, 1, 0.48); wa.position.set(-holdSide * 0.14, 0.12, 0); wa.rotation.z = holdSide * 0.92;
  const wCuff = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.019, 8, 14), mats.icing);
  wCuff.position.set(-holdSide * 0.22, 0.19, 0); wCuff.rotation.y = Math.PI / 2;
  waveArm.add(wa, wCuff);

  const caneArm = new THREE.Group();
  caneArm.position.set(holdSide * 0.22, 0.64, 0);
  const ca = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.22, 8, 12), mats.cookie);
  ca.scale.set(1, 1, 0.48); ca.position.set(holdSide * 0.14, 0.06, 0.02); ca.rotation.z = -holdSide * 1.15;
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(holdSide * 0.26, -0.18, 0.08),
    new THREE.Vector3(holdSide * 0.26, 0.36, 0.08),
    new THREE.Vector3(holdSide * 0.36, 0.48, 0.08),
    new THREE.Vector3(holdSide * 0.44, 0.35, 0.08)
  ]);
  caneArm.add(ca, new THREE.Mesh(new THREE.TubeGeometry(caneCurve, 24, 0.036, 12, false), mats.candy));

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.84, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 16), mats.cookie);
  head.scale.set(1.02, 0.98, 0.50); head.position.y = 0.18; head.castShadow = true;
  [-0.082, 0.082].forEach((ex) => {
    const icingRim = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.icing);
    icingRim.position.set(ex, 0.215, 0.102);
    const eye = makeLivingEye(mats, 0.022);
    eye.position.set(ex, 0.215, 0.118);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mats.blush);
    cheek.scale.set(1.2, 0.7, 0.35); cheek.position.set(ex * 1.5, 0.145, 0.105);
    headPivot.add(icingRim, eye, cheek);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.017, 8, 16, Math.PI), mats.icing);
  smile.position.set(0, 0.145, 0.112); smile.rotation.z = Math.PI;
  headPivot.add(head, smile);

  gb.add(body, waveArm, caneArm, headPivot);
  gb.scale.setScalar(scale);
  return { group: gb, waveArm, headPivot, spring: makeSpring(20, 4.6) };
}

function createCandyBellsCluster3D(mats, scale = 1) {
  const grp = new THREE.Group();
  [-1, 1].forEach((s) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * -0.22, -0.34, -0.06),
      new THREE.Vector3(s * 0.18, 0.42, -0.04),
      new THREE.Vector3(s * 0.34, 0.56, -0.04),
      new THREE.Vector3(s * 0.44, 0.40, -0.04)
    ]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.052, 12, false), mats.candy));
  });
  const bow = createSatinBow(mats.crimsonRibbon, 1.35);
  bow.position.set(0, 0.18, 0.06);
  grp.add(bow);
  const b1 = createVictorianBell(mats, 0.96);
  b1.pivot.position.set(-0.15, 0.16, 0.10); b1.pivot.rotation.z = -0.24;
  const b2 = createVictorianBell(mats, 0.96);
  b2.pivot.position.set(0.15, 0.16, 0.10); b2.pivot.rotation.z = 0.24;
  grp.add(b1.pivot, b2.pivot);
  grp.scale.setScalar(scale);
  return { group: grp, bells: [{ ...b1, spring: makeSpring(16, 2.8), glow: 0.2 }, { ...b2, spring: makeSpring(16, 2.8), glow: 0.2 }] };
}

// Cozy miniature Victorian snow-capped lamp post casting warm golden light onto Snowman & Caroler!
function createMiniLanternPost(mats) {
  const lp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.18, 12), mats.iron);
  base.position.y = 0.09;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, 1.56, 10), mats.iron);
  pole.position.y = 0.92;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.10, 0.26, 6), new THREE.MeshBasicMaterial({ color: 0xffeaa8 }));
  glass.position.y = 1.78;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 6), mats.iron);
  cap.position.y = 1.98;
  const snowHat = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.snowPlush);
  snowHat.scale.set(1.2, 0.4, 1.2); snowHat.position.y = 2.04;
  const halo = makeHalo(mats.glowGold, 0.95, 0.68);
  halo.position.y = 1.78;
  lp.add(base, pole, glass, cap, snowHat, halo);
  const pt = new THREE.PointLight(0xffcf78, 3.2, 5.2, 1.8);
  pt.position.set(0, 1.78, 0.22);
  lp.add(pt);
  return { group: lp, halo, light: pt };
}

function createFenceSegment(mats, x, y, z, ry) {
  const f = new THREE.Group();
  f.position.set(x, y, z); f.rotation.y = ry;
  [-0.7, 0, 0.7].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.09), mats.woodFence);
    post.position.set(px, 0.24, 0);
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), mats.snowPlush);
    sc.scale.set(1.1, 0.48, 1.0); sc.position.set(px, 0.49, 0);
    f.add(post, sc);
  });
  [0.20, 0.37].forEach((ryRail) => {
    f.add(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.055, 0.05), mats.woodFence).translateY(ryRail));
  });
  return f;
}

// ---------------- Main Opening 3D Diorama Factory ----------------
export function createOpeningScene3D(canvas) {
  if (!canvas) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x10253a, 0.036);

  // Real IBL environment reflections so gold brass bells, baubles & sugar glaze truly gleam!
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  // Hero-first framing: envelope sits dead center with vast calm twilight sky behind it;
  // snowfield horizon stays LOW (bottom ~16% of viewport)!
  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(0, 2.08, 11.4);
  const lookTarget = new THREE.Vector3(0, 2.08, 0);
  camera.lookAt(lookTarget);

  // Post-processing optical bloom (soft warm candlelight & fairy twinkle!)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.34, 0.58, 0.85);
  composer.addPass(bloomPass);

  // Warm-vs-cool studio diorama lighting + soft shadows
  const hemi = new THREE.HemisphereLight(0xaad4ff, 0x334866, 0.82);
  const key = new THREE.DirectionalLight(0xffe4bc, 1.55);
  key.position.set(5.5, 7.2, 7.0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -8; key.shadow.camera.right = 8;
  key.shadow.camera.top = 5; key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0012;
  const rim = new THREE.DirectionalLight(0x8ec8ff, 0.92);
  rim.position.set(-6.0, 4.5, -4.5);
  scene.add(hemi, key, rim);

  const mats = buildMaterials();

  // Twilight starry sky dome with gentle drifting aurora & twinkling stars
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform float uPulse; varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
      void main(){
        float h = clamp(vDir.y*0.5+0.5,0.0,1.0);
        vec3 col = mix(vec3(0.09,0.20,0.32), vec3(0.05,0.13,0.24), smoothstep(0.32,0.68,h));
        col = mix(col, vec3(0.03,0.07,0.15), smoothstep(0.68,0.98,h));
        float wave = sin(vDir.x*3.8 + uTime*0.24)*0.045 + 0.72;
        float band = exp(-pow((h-wave)*11.0,2.0));
        col += mix(vec3(0.14,0.30,0.40), vec3(0.40,0.32,0.14), 0.5+0.5*sin(vDir.x*2.6)) * band * (0.24 + uPulse*0.18);
        vec2 grid = floor(vec2(vDir.x*76.0, vDir.y*48.0));
        vec2 f = fract(vec2(vDir.x*76.0, vDir.y*48.0)) - 0.5;
        float r = hash(grid);
        if(r > 0.962 && h > 0.44){
          float tw = 0.35 + 0.65*sin(uTime*(1.8+fract(r*17.0)*2.8)+r*64.0);
          col += mix(vec3(0.98,0.92,0.76), vec3(0.76,0.92,1.0), fract(r*9.0)) * smoothstep(0.24,0.02,length(f)) * tw * 1.25;
        }
        gl_FragColor = vec4(col,1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(42, 24, 18), skyMat));

  // Glowing crescent moon tucked gracefully high upper-left
  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 0.52, 0.35, Math.PI * 2 - 0.35, false);
  moonShape.absarc(0.22, 0.08, 0.42, Math.PI * 2 - 0.55, 0.55, true);
  const moon = new THREE.Mesh(new THREE.ShapeGeometry(moonShape, 24), new THREE.MeshBasicMaterial({ color: 0xfff2c6 }));
  moon.position.set(-4.2, 4.95, -5.8);
  moon.add(makeHalo(mats.glowGold, 2.4, 0.44));
  scene.add(moon);

  // LOW sculpted rolling snowy hills ("小雪地" stays strictly along bottom ~16% of viewport!)
  const snowGeo = new THREE.PlaneGeometry(30, 14, 56, 24);
  snowGeo.rotateX(-Math.PI / 2);
  const sp = snowGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), z = sp.getZ(i);
    // Gentle valley right under the envelope, subtle rise strictly toward far outer corners
    const cornerLift = Math.pow(Math.min(1, Math.abs(x) / 7.5), 2.1) * 0.42;
    const ripple = Math.sin(x * 0.48) * 0.08 + Math.cos(z * 0.65) * 0.07;
    sp.setY(i, -1.62 + cornerLift + ripple);
  }
  snowGeo.computeVertexNormals();
  const snowGround = new THREE.Mesh(snowGeo, mats.snow);
  snowGround.position.set(0, 0, 0.5);
  snowGround.receiveShadow = true;
  scene.add(snowGround);

  // Low subtle distant misted horizon pines tucked well below envelope height
  [-7.2, -5.9, 5.8, 7.1].forEach((px, i) => {
    const h = 1.35 + (i % 2) * 0.3;
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.45, h, 8), mats.pineDistant);
    p.position.set(px, -1.1 + h * 0.38, -3.6);
    scene.add(p);
  });
  scene.add(createFenceSegment(mats, -3.35, -1.52, -0.55, 0.22));
  scene.add(createFenceSegment(mats, 3.10, -1.54, -0.65, -0.22));

  // Top-left & top-right lush 3D pine garlands + Victorian brass swinging bells
  const garlandL = createCornerGarland3D(mats, -1);
  const garlandR = createCornerGarland3D(mats, 1);
  garlandL.group.position.set(-0.55, 2.38, 2.4);
  garlandR.group.position.set(0.55, 2.38, 2.4);
  scene.add(garlandL.group, garlandR.group);

  // ---------------- LOW BOTTOM-LEFT MINIATURE ACCENT (far clear of center envelope!) ----------------
  const treeRig = createLuxuryTree3D(mats);
  treeRig.group.position.set(-4.95, -1.44, 0.15);
  treeRig.group.scale.setScalar(0.82);
  scene.add(treeRig.group);
  const treeLight = new THREE.PointLight(0xffcb6e, 2.6, 5.5, 1.8);
  treeLight.position.set(-4.75, -0.25, 1.15);
  scene.add(treeLight);

  const gingerL = createGingerbread3D(mats, 0.56, 1);
  gingerL.group.position.set(-3.65, -1.48, 1.25);
  gingerL.group.rotation.y = 0.38;
  scene.add(gingerL.group);

  const bellsL = createCandyBellsCluster3D(mats, 0.52);
  bellsL.group.position.set(-5.78, -1.18, 1.32);
  bellsL.group.rotation.y = 0.34;
  scene.add(bellsL.group);

  // ---------------- LOW BOTTOM-RIGHT HERO CAST (Snowman + Caroler + Gingerbread + Bells + Lantern!) ----------------
  const lampPost = createMiniLanternPost(mats);
  lampPost.group.position.set(5.15, -1.36, 0.10);
  lampPost.group.scale.setScalar(0.92);
  scene.add(lampPost.group);

  const snowman = createSnowman3D(mats);
  snowman.group.position.set(3.22, -1.46, 0.58);
  snowman.group.scale.setScalar(0.82);
  snowman.group.rotation.y = -0.34;
  scene.add(snowman.group);

  const caroler = createCarolerChild3D(mats);
  caroler.group.position.set(4.36, -1.46, 0.96);
  caroler.group.scale.setScalar(0.86);
  caroler.group.rotation.y = -0.36;
  scene.add(caroler.group);

  const gingerR = createGingerbread3D(mats, 0.58, -1);
  gingerR.group.position.set(5.26, -1.40, 1.48);
  gingerR.group.rotation.y = -0.52;
  scene.add(gingerR.group);

  const bellsR = createCandyBellsCluster3D(mats, 0.52);
  bellsR.group.position.set(2.34, -1.24, 1.56);
  bellsR.group.rotation.y = -0.28;
  scene.add(bellsR.group);

  // ---------------- Reused Feature-Film 3D Santa Sleigh & 4 Reindeer high ABOVE envelope ----------------
  const sleigh3D = createSantaSleigh3D();
  sleigh3D.root.scale.setScalar(0.74);
  scene.add(sleigh3D.root);
  let sleighProg = 0.30;

  // Volumetric 3D falling snow
  const snowCount = 280;
  const sGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(snowCount * 3);
  const sVel = new Float32Array(snowCount);
  const sPh = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 18;
    sPos[i * 3 + 1] = Math.random() * 9.5 - 2.0;
    sPos[i * 3 + 2] = (Math.random() - 0.5) * 8 + 1.0;
    sVel[i] = 0.34 + Math.random() * 0.5;
    sPh[i] = Math.random() * Math.PI * 2;
  }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({
    size: 0.11, map: mats.glowIce, transparent: true, opacity: 0.78,
    blending: THREE.AdditiveBlending, depthWrite: false
  })));

  // Soft 3D expanding chime rings emitted off the Caroler's brass handbell
  const chimeRings = [];
  const spawnChimeRing = (worldPos, colorHex = 0xffe49c) => {
    const rMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.12, 24), rMat);
    ring.position.copy(worldPos);
    scene.add(ring);
    chimeRings.push({ ring, mat: rMat, age: 0, life: 0.95 });
  };

  let mouseX = 0, mouseY = 0;
  const onPointerMove = (e) => {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointerMove);

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  let pulse = 0, peak = 0, lastSide = 1, active = true, lastNow = performance.now();
  const tmpPos = new THREE.Vector3();

  const animate = (now) => {
    requestAnimationFrame(animate);
    if (!active) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const t = now * 0.001;

    pulse = Math.max(0, pulse - dt * 2.0);
    peak = Math.max(0, peak - dt * 1.8);

    // Subtle cinematic camera parallax
    camera.position.x += ((mouseX * 0.34 + Math.sin(t * 0.28) * 0.07) - camera.position.x) * Math.min(1, dt * 2.8);
    camera.position.y += ((2.08 - mouseY * 0.14 + Math.cos(t * 0.24) * 0.04) - camera.position.y) * Math.min(1, dt * 2.8);
    camera.lookAt(lookTarget);

    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uPulse.value = pulse;

    // 3D sleigh soaring strictly LEFT -> RIGHT high above the envelope!
    sleighProg = (sleighProg + dt / 15.0) % 1;
    sleigh3D.update(sleighProg, t, 1);
    sleigh3D.root.position.set(
      -8.0 + sleighProg * 16.0,
      4.55 + Math.sin(sleighProg * Math.PI) * 0.45 + Math.sin(t * 1.9) * 0.06,
      -1.8
    );
    sleigh3D.root.rotation.y = Math.PI;
    sleigh3D.root.rotation.z = -Math.cos(sleighProg * Math.PI) * 0.07;

    // Tree twinkling lights & gentle topper pulse
    const ts = tickSpring(treeRig.spring, dt);
    treeRig.group.rotation.z = Math.sin(t * 0.8) * 0.009 + ts * 0.006;
    treeRig.starGrp.rotation.y = Math.sin(t * 0.85) * 0.24;
    treeRig.starHalo.scale.setScalar(0.95 + pulse * 0.40 + peak * 0.26);
    treeRig.fairyLights.forEach((fl) => {
      const b = 0.30 + 0.70 * (0.5 + 0.5 * Math.sin(t * fl.speed + fl.phase));
      fl.halo.scale.setScalar(0.18 + b * 0.15 + pulse * 0.07);
      fl.halo.material.opacity = 0.35 + b * 0.65;
    });
    treeLight.intensity = 2.4 + pulse * 1.2;
    lampPost.light.intensity = 3.0 + Math.sin(t * 5.2) * 0.18 + pulse * 0.8;
    lampPost.halo.scale.setScalar(0.90 + Math.sin(t * 5.2) * 0.05 + pulse * 0.2);

    // Snowman smooth articulated sway, twig waves & fluttering scarf
    const smA = tickSpring(snowman.spring, dt);
    snowman.group.rotation.z = Math.sin(t * 1.15) * 0.024 + smA * 0.02;
    snowman.headPivot.rotation.z = 0.05 + Math.sin(t * 1.4) * 0.045;
    snowman.headPivot.rotation.y = Math.sin(t * 0.85) * 0.14;
    snowman.leftArm.rotation.z = Math.sin(t * 1.9) * 0.14 + pulse * 0.15;
    snowman.rightArm.rotation.z = -Math.sin(t * 1.9 + 0.6) * 0.14 - pulse * 0.15;
    snowman.scarfTailPivot.rotation.z = 0.06 + Math.sin(t * 3.2) * 0.14;

    // Caroler articulated arm ringing brass handbell & bouncy hat pom-pom
    const chA = tickSpring(caroler.spring, dt);
    caroler.group.rotation.z = Math.sin(t * 1.4) * 0.02 + chA * 0.016;
    caroler.bellArm.rotation.z = Math.sin(t * 2.0) * 0.05 + chA * 0.16;
    caroler.handbell.clapperPivot.rotation.z = chA * 0.52;
    caroler.handbell.halo.scale.setScalar(0.46 + pulse * 0.52);
    caroler.headPivot.rotation.z = -0.04 + Math.sin(t * 1.65) * 0.05;
    caroler.hatTailPivot.rotation.z = Math.sin(t * 3.4) * 0.09;
    caroler.leftArm.rotation.z = Math.sin(t * 1.5) * 0.06;

    // Gingerbread cookie men waving & swaying peacefully
    const gl = tickSpring(gingerL.spring, dt);
    gingerL.group.rotation.z = Math.sin(t * 1.6) * 0.036 + gl * 0.03;
    gingerL.waveArm.rotation.z = Math.sin(t * 3.8) * 0.22 + gl * 0.14;
    gingerL.headPivot.rotation.z = Math.sin(t * 1.7) * 0.06;

    const gr = tickSpring(gingerR.spring, dt);
    gingerR.group.rotation.z = Math.sin(t * 1.7 + 1.5) * 0.036 + gr * 0.03;
    gingerR.waveArm.rotation.z = Math.sin(t * 3.8 + 1.2) * 0.22 + gr * 0.14;
    gingerR.headPivot.rotation.z = -Math.sin(t * 1.8) * 0.06;

    // Victorian brass bells swinging cleanly on real damped pendulums
    [...garlandL.bells, ...garlandR.bells, ...bellsL.bells, ...bellsR.bells].forEach((b, i) => {
      const a = tickSpring(b.spring, dt);
      b.glow = Math.max(0.18, b.glow - dt * 1.4);
      b.pivot.rotation.z = Math.sin(t * 1.05 + i) * 0.025 + a * 0.048;
      b.clapperPivot.rotation.z = -a * 0.09;
      b.bellMat.emissiveIntensity = 0.24 + b.glow * 1.45;
      b.halo.scale.setScalar(0.45 + b.glow * 0.62);
      b.halo.material.opacity = 0.20 + b.glow * 0.68;
    });
    [...garlandL.bulbs, ...garlandR.bulbs].forEach((lb, i) => {
      lb.glow = Math.max(0.24, lb.glow - dt * 1.5);
      const base = 0.22 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3));
      lb.halo.scale.setScalar(0.32 + (lb.glow + base) * 0.44);
      lb.halo.material.opacity = Math.min(1, base + lb.glow * 0.85);
    });

    // Update 3D volumetric snow
    const arr = sGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      arr[i * 3 + 1] -= sVel[i] * dt * (0.9 + pulse * 0.28);
      arr[i * 3] += Math.sin(t * 0.65 + sPh[i]) * 0.18 * dt;
      if (arr[i * 3 + 1] < -2.1) {
        arr[i * 3 + 1] = 7.2;
        arr[i * 3] = (Math.random() - 0.5) * 18;
      }
    }
    sGeo.attributes.position.needsUpdate = true;

    for (let i = chimeRings.length - 1; i >= 0; i--) {
      const cr = chimeRings[i];
      cr.age += dt;
      if (cr.age >= cr.life) {
        scene.remove(cr.ring); cr.ring.geometry.dispose(); cr.mat.dispose();
        chimeRings.splice(i, 1); continue;
      }
      const p = cr.age / cr.life;
      cr.ring.scale.setScalar(1 + p * 3.8);
      cr.mat.opacity = (1 - p) * 0.82;
    }

    composer.render();
  };
  requestAnimationFrame(animate);

  const allCornerBells = [...garlandL.bells, ...garlandR.bells];
  const allCornerBulbs = [...garlandL.bulbs, ...garlandR.bulbs];

  return {
    setActive(on) {
      active = !!on;
      if (active) lastNow = performance.now();
    },
    onNote(freq, durMs, strong, stepIdx) {
      if (!active) return;
      const isPeak = freq >= 780;
      pulse = Math.max(pulse, strong ? 1.0 : (isPeak ? 0.9 : 0.48));
      peak = Math.max(peak, isPeak ? 1.0 : (strong ? 0.36 : 0));

      const dir = (lastSide *= -1);
      const bIdx = isPeak ? -1 : stepIdx % allCornerBells.length;
      if (bIdx === -1) {
        allCornerBells.forEach((b, i) => { b.spring.v += (i % 2 === 0 ? 1 : -1) * 16; b.glow = 1.0; });
      } else if (allCornerBells[bIdx]) {
        allCornerBells[bIdx].spring.v += dir * 18;
        allCornerBells[bIdx].glow = 1.0;
      }
      const bulbIdx = stepIdx % allCornerBulbs.length;
      if (allCornerBulbs[bulbIdx]) allCornerBulbs[bulbIdx].glow = 1.0;
      if (strong) {
        const pair = (allCornerBulbs.length - 1) - bulbIdx;
        if (allCornerBulbs[pair]) allCornerBulbs[pair].glow = 0.88;
      }

      caroler.spring.v += dir * (strong ? 14 : 6);
      if (strong) {
        snowman.spring.v += -dir * 5;
        treeRig.spring.v += dir * 2.5;
        bellsL.bells.forEach((b) => { b.spring.v += dir * 14; b.glow = 0.9; });
        bellsR.bells.forEach((b) => { b.spring.v += -dir * 14; b.glow = 0.9; });
        caroler.handbell.pivot.getWorldPosition(tmpPos);
        spawnChimeRing(tmpPos, isPeak ? 0xc8f0ff : 0xffe49c);
      }
      if (stepIdx % 2 === 0) gingerL.spring.v += dir * 12;
      else gingerR.spring.v += -dir * 12;
    }
  };
}
