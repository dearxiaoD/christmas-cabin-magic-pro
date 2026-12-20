import * as THREE from 'three';

// Feature-Film Miniature 3D Victorian Santa's Sleigh & 4-Reindeer Flying Team
// Mounted directly in WORLD coordinates inside the deep exterior sky corridor:
//   back wall & mullions <= z = 3.08
//   sleigh corridor         z = 3.42 (scaled 0.65 -> z ∈ [3.29, 3.55])
//   Win_SkyPlane            z = 3.74
// Nose points strictly along local -X -> flies HEAD-FIRST left -> right with dynamic aerial flight physics!

// ---------------- Crisp Procedural Diorama Textures ----------------
function makeSleighPanelTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#7c0f1c');
  g.addColorStop(0.45, '#b81d2d');
  g.addColorStop(0.72, '#961523');
  g.addColorStop(1, '#520810');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Fine lacquered mahogany sheen streaks
  ctx.strokeStyle = 'rgba(255,220,175,0.065)';
  ctx.lineWidth = 2;
  for (let y = 6; y < 256; y += 10) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y + 2); ctx.stroke();
  }
  // Double antique gold pinstripe borders & corner filigree rosettes
  ctx.strokeStyle = '#f6ce68'; ctx.lineWidth = 5; ctx.strokeRect(12, 12, 488, 232);
  ctx.lineWidth = 2; ctx.strokeRect(23, 23, 466, 210);
  [[32, 32], [480, 32], [32, 224], [480, 224]].forEach(([x, y]) => {
    ctx.fillStyle = '#ffe28e';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  });

  // Symmetrical golden Victorian scroll flourishes & holly leaves
  [1, -1].forEach((dir) => {
    ctx.save();
    ctx.translate(256, 128);
    ctx.scale(dir, 1);
    ctx.strokeStyle = '#ffd978'; ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.bezierCurveTo(96, -58, 172, -62, 204, -14);
    ctx.bezierCurveTo(216, 8, 192, 30, 174, 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.bezierCurveTo(96, 58, 172, 62, 204, 14);
    ctx.stroke();
    // Delicate green holly accent leaves & crimson berries
    ctx.fillStyle = '#205e3b';
    ctx.beginPath(); ctx.ellipse(122, -46, 16, 7, -0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(122, 46, 16, 7, 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63a47';
    ctx.beginPath(); ctx.arc(106, -42, 4.5, 0, Math.PI * 2); ctx.arc(110, -34, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(106, 42, 4.5, 0, Math.PI * 2); ctx.arc(110, 34, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });

  // Central gilded 8-point North Star medallion
  ctx.save();
  ctx.translate(256, 128);
  ctx.fillStyle = '#ffe082';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 48 : 15;
    const a = (i / 16) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#996c1b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#981422';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff5cc';
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCandyCaneTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fffaf4'; ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#d12432'; ctx.lineWidth = 10;
  for (let i = -64; i < 128; i += 24) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 64, 64); ctx.stroke();
  }
  ctx.strokeStyle = '#257c4b'; ctx.lineWidth = 3;
  for (let i = -52; i < 140; i += 24) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 64, 64); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlaidTexture(bgHex, stripeHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = stripeHex;
  for (let i = 0; i < 128; i += 32) {
    ctx.fillRect(i, 0, 9, 128); ctx.fillRect(0, i, 128, 9);
  }
  ctx.strokeStyle = 'rgba(255,222,126,0.7)'; ctx.lineWidth = 2;
  for (let i = 16; i < 128; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBurlapTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9a6e42'; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 5) {
    ctx.fillStyle = y % 10 === 0 ? 'rgba(60,38,16,0.24)' : 'rgba(224,188,136,0.18)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 5) {
    ctx.fillStyle = x % 10 === 0 ? 'rgba(60,38,16,0.20)' : 'rgba(224,188,136,0.14)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStarGlowTex(inner, mid) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, inner);
  g.addColorStop(0.32, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeGlowSprite(inner, mid, size = 0.2) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeStarGlowTex(inner, mid),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sp.scale.set(size, size, 1);
  return sp;
}

// ---------------- Sculpted Organic Antlers & Thoroughbred Flying Reindeer ----------------
function makeAntlerBranch(antlerMat, sgn = 1) {
  const ant = new THREE.Group();
  const beam = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.014, 0.052, sgn * 0.024),
    new THREE.Vector3(0.036, 0.118, sgn * 0.050),
    new THREE.Vector3(-0.004, 0.180, sgn * 0.058),
    new THREE.Vector3(-0.034, 0.222, sgn * 0.044)
  ]);
  ant.add(new THREE.Mesh(new THREE.TubeGeometry(beam, 16, 0.0056, 6, false), antlerMat));

  // 5 graceful curved tines (incl. forward brow tine!)
  [
    [[0.010, 0.040, sgn * 0.018], [-0.040, 0.056, sgn * 0.026], [-0.072, 0.076, sgn * 0.020]],
    [[0.022, 0.088, sgn * 0.040], [-0.020, 0.122, sgn * 0.062], [-0.042, 0.154, sgn * 0.064]],
    [[0.026, 0.112, sgn * 0.048], [ 0.056, 0.154, sgn * 0.062]],
    [[0.004, 0.158, sgn * 0.056], [ 0.030, 0.200, sgn * 0.066]],
    [[-0.014, 0.184, sgn * 0.056], [-0.048, 0.208, sgn * 0.070]]
  ].forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    ant.add(new THREE.Mesh(new THREE.TubeGeometry(c, 10, 0.0036, 5, false), antlerMat));
  });
  return ant;
}

function makeReindeer(mats, isRudolph = false) {
  const deer = new THREE.Group();
  const { deerBody, deerDark, deerBelly, antler, noseDark, harness, gold, redVelvet, earInner } = mats;

  // Muscular athletic barrel chest, tapered waist, sculpted haunch & plush chest ruff
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), deerBody);
  chest.position.set(-0.088, 0.006, 0); chest.scale.set(1.20, 1.02, 0.85);
  const waist = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.165, 10, 16), deerBody);
  waist.rotation.z = Math.PI / 2; waist.position.set(0.005, 0.002, 0); waist.scale.set(0.95, 1.0, 0.80);
  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.069, 18, 14), deerDark);
  haunch.position.set(0.108, 0.012, 0); haunch.scale.set(1.14, 0.98, 0.85);
  const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.059, 16, 12), deerBelly);
  ruff.position.set(-0.130, 0.008, 0); ruff.scale.set(0.94, 1.18, 0.72);
  deer.add(chest, waist, haunch, ruff);

  // Articulated neck + head pivot so every leap gracefully lifts & nods the stag's head!
  const neckPivot = new THREE.Group();
  neckPivot.position.set(-0.105, 0.025, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.040, 0.072, 0),
    new THREE.Vector3(-0.075, 0.142, 0)
  ]);
  neckPivot.add(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 14, 0.044, 12, false), deerBody));

  const headGrp = new THREE.Group();
  headGrp.position.set(-0.092, 0.152, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.049, 18, 14), deerBody);
  skull.scale.set(1.30, 0.90, 0.78);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.092, 12), deerBody);
  snout.rotation.z = Math.PI / 2 + 0.18; snout.position.set(-0.070, -0.018, 0);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), deerBelly);
  chin.position.set(-0.068, -0.036, 0); chin.scale.set(1.32, 0.65, 0.80);
  headGrp.add(skull, snout, chin);

  [-0.031, 0.031].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0098, 10, 8), noseDark);
    eye.position.set(-0.030, 0.008, ez);
    const catchDot = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    catchDot.position.set(-0.036, 0.012, ez + (ez > 0 ? 0.004 : -0.004));
    headGrp.add(eye, catchDot);
  });

  // Glowing Rudolph ruby nose or glossy wet stag nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(isRudolph ? 0.023 : 0.0145, 14, 10),
    isRudolph ? new THREE.MeshBasicMaterial({ color: 0xff3b3b }) : noseDark
  );
  nose.position.set(-0.118, -0.024, 0);
  let rudolphGlow = null;
  if (isRudolph) {
    rudolphGlow = makeGlowSprite('rgba(255,105,105,1)', 'rgba(255,48,48,0.72)', 0.28);
    nose.add(rudolphGlow);
  }
  headGrp.add(nose);

  // Sculpted ears with recessed soft inner cup + sweeping 5-tine antlers
  [-1, 1].forEach((sgn) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.0175, 0.062, 10), deerBody);
    ear.position.set(0.024, 0.042, sgn * 0.036);
    ear.rotation.set(sgn * 0.58, 0, -0.58);
    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.042, 8), earInner);
    earIn.position.set(0.018, 0.040, sgn * 0.037);
    earIn.rotation.set(sgn * 0.58, 0, -0.58);
    headGrp.add(ear, earIn);

    const ant = makeAntlerBranch(antler, sgn);
    ant.position.set(0.016, 0.040, sgn * 0.016);
    headGrp.add(ant);
  });

  // Leather bridle & tiny cheek brass rings
  const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 14), harness);
  bridle.position.set(-0.052, -0.012, 0); bridle.rotation.y = Math.PI / 2; bridle.rotation.x = 0.18;
  headGrp.add(bridle);
  [-0.028, 0.028].forEach((z) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0022, 6, 10), gold);
    ring.position.set(-0.052, -0.018, z);
    headGrp.add(ring);
  });

  neckPivot.add(headGrp);
  deer.add(neckPivot);

  // Fluffy bob tail + leather crupper strap
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.023, 0.062, 10), deerBelly);
  tail.position.set(0.178, 0.034, 0); tail.rotation.z = -1.18;
  deer.add(tail);

  // Royal velvet saddle blanket trimmed in gold fringe + 4 dangling golden tassels + 6-bell collar!
  const blanket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064, 0.068, 0.140, 18, 1, false, -Math.PI * 0.15, Math.PI * 1.3),
    redVelvet
  );
  blanket.rotation.z = Math.PI / 2; blanket.rotation.x = Math.PI; blanket.position.set(0.012, 0.015, 0);
  const bTrimA = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0065, 6, 18), gold);
  bTrimA.rotation.y = Math.PI / 2; bTrimA.position.set(-0.058, 0.013, 0);
  const bTrimB = bTrimA.clone(); bTrimB.position.x = 0.082;
  deer.add(blanket, bTrimA, bTrimB);
  [[-0.058, -0.056], [-0.058, 0.056], [0.082, -0.056], [0.082, 0.056]].forEach(([tx, tz]) => {
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.028, 6), gold);
    tassel.position.set(tx, -0.046, tz);
    deer.add(tassel);
  });

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.011, 8, 20), harness);
  collar.position.set(-0.125, 0.045, 0); collar.rotation.y = Math.PI / 2; collar.rotation.x = 0.36;
  deer.add(collar);
  for (let bi = 0; bi < 6; bi++) {
    const a = -1.15 + (bi / 5) * 2.3;
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 8, 8), gold);
    bell.position.set(-0.165, -0.004 + (1 - Math.cos(a)) * 0.052, Math.sin(a) * 0.056);
    deer.add(bell);
  }

  // 3-segment graceful flying legs (thigh/shoulder -> knee -> shin -> fetlock + hoof + magic stardust puff!)
  const legs = [];
  [
    { x: -0.095, y: -0.028, z: -0.040, front: true, side: -1 },
    { x: -0.095, y: -0.028, z:  0.040, front: true, side:  1 },
    { x:  0.105, y: -0.022, z: -0.040, front: false, side: -1 },
    { x:  0.105, y: -0.022, z:  0.040, front: false, side:  1 }
  ].forEach((sp) => {
    const hip = new THREE.Group();
    hip.position.set(sp.x, sp.y, sp.z);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.068, 6, 10), sp.front ? deerBody : deerDark);
    thigh.position.y = -0.040;
    const knee = new THREE.Group();
    knee.position.set(0, -0.086, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.0075, 0.092, 8), deerBody);
    shin.position.y = -0.044;
    const fetlock = new THREE.Group();
    fetlock.position.set(0, -0.092, 0);
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), deerBelly);
    tuft.position.set(0.005, 0.004, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0135, 0.019, 8), noseDark);
    hoof.position.y = -0.008;
    const spark = makeGlowSprite('rgba(255,244,196,0.78)', 'rgba(255,204,108,0.28)', 0.11);
    spark.position.y = -0.016;
    fetlock.add(tuft, hoof, spark);
    knee.add(shin, fetlock);
    hip.add(thigh, knee);
    hip.userData = { front: sp.front, side: sp.side, knee, fetlock, spark };
    deer.add(hip);
    legs.push(hip);
  });

  deer.userData = { legs, neckPivot, headGrp, rudolphGlow, tail };
  return deer;
}

// ---------------- Main Diorama Builder ----------------
export function createSantaSleigh3D() {
  const root = new THREE.Group();
  root.name = 'SantaSleigh_3D';

  const panelTex = makeSleighPanelTexture();
  const caneTex = makeCandyCaneTexture();
  const burlapTex = makeBurlapTexture();
  const plaidGreen = makePlaidTexture('#1a5f40', '#2b885b');
  const plaidRed = makePlaidTexture('#961b28', '#c62f3e');
  const plaidNavy = makePlaidTexture('#18365c', '#2a5890');

  const mats = {
    gold:       new THREE.MeshStandardMaterial({ color: 0xf6ce64, roughness: 0.14, metalness: 0.94, emissive: 0x6b470c, emissiveIntensity: 0.48 }),
    brassDark:  new THREE.MeshStandardMaterial({ color: 0xb6822b, roughness: 0.28, metalness: 0.88 }),
    redLacquer: new THREE.MeshStandardMaterial({ color: 0xa41625, roughness: 0.22, metalness: 0.24, emissive: 0x3b060a, emissiveIntensity: 0.36 }),
    redPanel:   new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.26, metalness: 0.24, emissive: 0x2c070a, emissiveIntensity: 0.34 }),
    redVelvet:  new THREE.MeshStandardMaterial({ color: 0x7c101b, roughness: 0.72, metalness: 0.06, emissive: 0x260508, emissiveIntensity: 0.26 }),
    darkWood:   new THREE.MeshStandardMaterial({ color: 0x4b2214, roughness: 0.42, metalness: 0.08 }),
    furWhite:   new THREE.MeshStandardMaterial({ color: 0xfff8ef, roughness: 0.92, emissive: 0x40382e, emissiveIntensity: 0.24 }),
    skin:       new THREE.MeshStandardMaterial({ color: 0xffd0b4, roughness: 0.60, emissive: 0x2e1a12, emissiveIntensity: 0.15 }),
    blush:      new THREE.MeshStandardMaterial({ color: 0xef8580, roughness: 0.85 }),
    burlap:     new THREE.MeshStandardMaterial({ map: burlapTex, roughness: 0.90 }),
    deerBody:   new THREE.MeshStandardMaterial({ color: 0x824f29, roughness: 0.70, emissive: 0x2a1608, emissiveIntensity: 0.32 }),
    deerDark:   new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.72, emissive: 0x1d0e05, emissiveIntensity: 0.28 }),
    deerBelly:  new THREE.MeshStandardMaterial({ color: 0xe4cda9, roughness: 0.88, emissive: 0x2a2012, emissiveIntensity: 0.18 }),
    earInner:   new THREE.MeshStandardMaterial({ color: 0xc9967e, roughness: 0.82 }),
    antler:     new THREE.MeshStandardMaterial({ color: 0xe8d4b2, roughness: 0.60, emissive: 0x2c2010, emissiveIntensity: 0.26 }),
    noseDark:   new THREE.MeshStandardMaterial({ color: 0x1b110c, roughness: 0.20 }),
    harness:    new THREE.MeshStandardMaterial({ color: 0x9b1824, roughness: 0.36, metalness: 0.18 }),
    lanternGlow:new THREE.MeshBasicMaterial({ color: 0xffeaa8 }),
    candyCane:  new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.20 }),
    giftGreen:  new THREE.MeshStandardMaterial({ map: plaidGreen, roughness: 0.42 }),
    giftRed:    new THREE.MeshStandardMaterial({ map: plaidRed, roughness: 0.42 }),
    giftNavy:   new THREE.MeshStandardMaterial({ map: plaidNavy, roughness: 0.40 })
  };

  // Warm key fill light traveling with the sleigh so filigree, beard & antlers gleam!
  const sleighLight = new THREE.PointLight(0xffdfb0, 2.5, 3.0, 2);
  sleighLight.position.set(0.05, 0.42, -0.38);
  root.add(sleighLight);

  // ---------------- Victorian Royal Sleigh ----------------
  const sleigh = new THREE.Group();
  sleigh.position.set(0.58, 0, 0);
  const lanternGlowSprites = [];

  [-0.148, 0.148].forEach((zOff) => {
    // Double-curved S-scroll swan-neck gilded runner + curled volute tips
    const runCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.15, zOff),
      new THREE.Vector3(-0.44, 0.04, zOff),
      new THREE.Vector3(-0.35, -0.09, zOff),
      new THREE.Vector3( 0.00, -0.108, zOff),
      new THREE.Vector3( 0.29, -0.108, zOff),
      new THREE.Vector3( 0.39, -0.02, zOff)
    ]);
    sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(runCurve, 40, 0.0125, 8, false), mats.gold));
    const frontVolute = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0078, 6, 16), mats.gold);
    frontVolute.position.set(-0.335, 0.168, zOff);
    const tailVolute = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0065, 6, 12), mats.gold);
    tailVolute.position.set(0.398, 0.004, zOff);
    sleigh.add(frontVolute, tailVolute);

    // Double-tier curved scrollwork undercarriage arches
    [-0.20, 0.18].forEach((bx) => {
      const arch = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx - 0.045, -0.102, zOff),
        new THREE.Vector3(bx, -0.036, zOff),
        new THREE.Vector3(bx + 0.045, 0.014, zOff)
      ]);
      sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(arch, 14, 0.0075, 6, false), mats.gold));
    });
    const centerScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12, -0.102, zOff),
      new THREE.Vector3(-0.04, -0.016, zOff),
      new THREE.Vector3( 0.04, -0.016, zOff),
      new THREE.Vector3( 0.12, -0.102, zOff)
    ]);
    sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(centerScroll, 18, 0.0068, 6, false), mats.brassDark));

    // Painted filigree crimson lacquer side panel
    const sh = new THREE.Shape();
    sh.moveTo(-0.24, 0);
    sh.lineTo(0.26, 0);
    sh.quadraticCurveTo(0.32, 0.16, 0.21, 0.27);
    sh.quadraticCurveTo(0.11, 0.20, 0.03, 0.12);
    sh.lineTo(-0.14, 0.12);
    sh.quadraticCurveTo(-0.25, 0.16, -0.28, 0.23);
    sh.quadraticCurveTo(-0.32, 0.10, -0.24, 0);
    const wGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.0055, bevelSize: 0.0045, bevelSegments: 2 });
    const wMesh = new THREE.Mesh(wGeo, mats.redPanel);
    wMesh.position.set(0, 0.01, zOff - 0.0125);
    sleigh.add(wMesh);

    // Sweeping continuous gold brass rim molding
    const lipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.285, 0.24, zOff),
      new THREE.Vector3(-0.18, 0.16, zOff),
      new THREE.Vector3(-0.04, 0.13, zOff),
      new THREE.Vector3( 0.10, 0.17, zOff),
      new THREE.Vector3( 0.21, 0.28, zOff)
    ]);
    sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(lipCurve, 28, 0.010, 8, false), mats.gold));

    // Fluted 4-rib Victorian brass coach lantern on curved S-bracket with flickering warm flame!
    const brk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0.16, zOff),
      new THREE.Vector3(-0.30, 0.195, zOff),
      new THREE.Vector3(-0.265, 0.23, zOff)
    ]);
    sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(brk, 10, 0.0048, 6, false), mats.gold));
    const lGroup = new THREE.Group();
    lGroup.position.set(-0.265, 0.258, zOff);
    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.014, 0.044, 6), mats.lanternGlow);
    const lGlow = makeGlowSprite('rgba(255,246,196,0.96)', 'rgba(255,190,72,0.52)', 0.24);
    lanternGlowSprites.push(lGlow);
    lGlass.add(lGlow);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.046, 5), mats.gold);
      rib.position.set(Math.cos(a) * 0.018, 0, Math.sin(a) * 0.018);
      lGroup.add(rib);
    }
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.026, 6), mats.gold); lCap.position.y = 0.032;
    const lFinial = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), mats.gold); lFinial.position.y = 0.048;
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.010, 0.014, 6), mats.gold); lBase.position.y = -0.026;
    lGroup.add(lGlass, lCap, lFinial, lBase);
    sleigh.add(lGroup);

    // Golden sleigh-bell garland draped gracefully along the side rim
    for (let bi = 0; bi < 5; bi++) {
      const t = bi / 4;
      const gBell = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 8, 8), mats.gold);
      gBell.position.set(-0.15 + t * 0.26, 0.12 - Math.sin(t * Math.PI) * 0.028, zOff + (zOff > 0 ? 0.020 : -0.020));
      sleigh.add(gBell);
    }
  });

  // Golden prow star figurehead ornament
  const prowStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), mats.gold);
  prowStar.scale.set(0.7, 1.15, 0.35);
  prowStar.position.set(-0.32, 0.22, 0);
  sleigh.add(prowStar);

  // Structural crossbars, whiffletree, mahogany floor, tufted bench & rolled crest backrest
  [-0.20, 0.0, 0.20].forEach((sx) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.295, 8), mats.gold);
    bar.rotation.x = Math.PI / 2; bar.position.set(sx, -0.088, 0);
    sleigh.add(bar);
  });
  const whiffle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.35, 8), mats.gold);
  whiffle.rotation.x = Math.PI / 2; whiffle.position.set(-0.38, 0.06, 0);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.044, 0.29), mats.darkWood);
  floor.position.set(0.02, 0.015, 0);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.058, 0.255), mats.redVelvet);
  bench.position.set(-0.04, 0.068, 0);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.265, 0.28), mats.redLacquer);
  backrest.position.set(0.23, 0.148, 0); backrest.rotation.z = -0.28;
  const crestRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.305, 14), mats.gold);
  crestRoll.rotation.x = Math.PI / 2; crestRoll.position.set(0.27, 0.278, 0);
  sleigh.add(whiffle, floor, bench, backrest, crestRoll);

  // ---------------- Expressive Animated Santa Claus ----------------
  const santa = new THREE.Group();
  santa.position.set(-0.045, 0.142, 0);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.098, 22, 16), mats.redVelvet);
  torso.scale.set(0.96, 1.10, 1.0);
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.020, 8, 22), mats.furWhite);
  hemFur.rotation.x = Math.PI / 2; hemFur.position.y = -0.072;
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.156, 0.032), mats.furWhite);
  placket.position.set(-0.088, 0.004, 0);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.098, 0.026, 20), mats.noseDark);
  belt.position.y = -0.010;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.034, 0.040), mats.gold);
  buckle.position.set(-0.091, -0.010, 0);
  const cape = new THREE.Mesh(new THREE.SphereGeometry(0.090, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.redLacquer);
  cape.position.y = 0.028;
  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.021, 8, 22), mats.furWhite);
  collarFur.rotation.x = Math.PI / 2; collarFur.position.y = 0.082;
  santa.add(torso, hemFur, placket, belt, buckle, cape, collarFur);

  // Far arm (z = +0.085) steadily holding reins
  const leftArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.015, 0.068, 0.085),
    new THREE.Vector3(-0.082, 0.038, 0.096),
    new THREE.Vector3(-0.158, 0.056, 0.078)
  ]);
  santa.add(new THREE.Mesh(new THREE.TubeGeometry(leftArmCurve, 12, 0.027, 10, false), mats.redVelvet));
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.010, 6, 14), mats.furWhite);
  lCuff.rotation.y = Math.PI / 2; lCuff.position.set(-0.145, 0.053, 0.080);
  const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), mats.noseDark);
  lGlove.position.set(-0.168, 0.058, 0.076);
  santa.add(lCuff, lGlove);

  // Viewer-facing arm (z = -0.085) waves merrily toward the cabin window!
  const waveArmPivot = new THREE.Group();
  waveArmPivot.position.set(-0.015, 0.074, -0.088);
  const wArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.022, 0.055, -0.032),
    new THREE.Vector3(-0.038, 0.125, -0.044)
  ]);
  waveArmPivot.add(new THREE.Mesh(new THREE.TubeGeometry(wArmCurve, 12, 0.026, 10, false), mats.redVelvet));
  const wCuff = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.010, 6, 14), mats.furWhite);
  wCuff.position.set(-0.035, 0.112, -0.042); wCuff.rotation.x = Math.PI / 2 - 0.25;
  const wGlove = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), mats.noseDark);
  wGlove.position.set(-0.042, 0.138, -0.046);
  waveArmPivot.add(wCuff, wGlove);
  santa.add(waveArmPivot);

  // Expressive head group (turns slightly toward viewer/sky & bobs joyfully!)
  const santaHead = new THREE.Group();
  santaHead.position.set(-0.008, 0.144, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 16), mats.skin);
  const sNose = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 10, 8), mats.blush);
  sNose.position.set(-0.056, -0.001, 0);
  santaHead.add(headMesh, sNose);
  [-0.022, 0.022].forEach((cz) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 10, 8), mats.blush);
    cheek.position.set(-0.042, -0.009, cz * 1.35);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 8, 6), mats.noseDark);
    eye.position.set(-0.050, 0.012, cz);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.013, 4, 6), mats.furWhite);
    brow.rotation.x = Math.PI / 2; brow.position.set(-0.051, 0.024, cz);
    const spec = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0022, 6, 14), mats.gold);
    spec.rotation.y = Math.PI / 2; spec.position.set(-0.054, 0.012, cz);
    const stache = new THREE.Mesh(new THREE.SphereGeometry(0.0195, 10, 8), mats.furWhite);
    stache.position.set(-0.050, -0.016, cz * 0.96); stache.scale.set(0.76, 0.56, 1.35);
    santaHead.add(cheek, eye, brow, spec, stache);
  });
  // 6 overlapping soft wavy beard curls
  [
    [-0.036, -0.030,  0.000, 0.038, 0.050, 0.042],
    [-0.042, -0.048, -0.028, 0.026, 0.040, 0.027],
    [-0.042, -0.048,  0.028, 0.026, 0.040, 0.027],
    [-0.048, -0.068, -0.012, 0.022, 0.028, 0.024],
    [-0.048, -0.068,  0.012, 0.022, 0.028, 0.024],
    [-0.044, -0.082,  0.000, 0.018, 0.024, 0.020]
  ].forEach(([bx, by, bz, sx, sy, sz]) => {
    const t = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mats.furWhite);
    t.position.set(bx, by, bz); t.scale.set(sx, sy, sz);
    santaHead.add(t);
  });

  // Animated wind-fluttering velvet Santa hat tail + pom-pom
  const hatPivot = new THREE.Group();
  hatPivot.position.set(0, 0.034, 0);
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.016, 8, 22), mats.furWhite);
  hatBrim.rotation.x = Math.PI / 2;
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.006, 0),
    new THREE.Vector3(0.028, 0.062, 0),
    new THREE.Vector3(0.088, 0.084, 0.008),
    new THREE.Vector3(0.132, 0.044, 0.014)
  ]);
  const hatMesh = new THREE.Mesh(new THREE.TubeGeometry(hatCurve, 18, 0.032, 12, false), mats.redVelvet);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), mats.furWhite);
  pom.position.set(0.138, 0.038, 0.014);
  hatPivot.add(hatBrim, hatMesh, pom);
  santaHead.add(hatPivot);
  santa.add(santaHead);
  sleigh.add(santa);

  // ---------------- Rich Overflowing Toy Sack (Drum, 3 Gifts, Candy Cane, Mini Bear) ----------------
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.124, 20, 16), mats.burlap);
  sack.position.set(0.145, 0.156, 0); sack.scale.set(0.95, 1.20, 1.0);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.010, 6, 18), mats.gold);
  cord.rotation.x = Math.PI / 2; cord.position.set(0.145, 0.236, 0);
  sleigh.add(sack, cord);

  const addWrappedGift = (x, y, z, sz, mat, ry, rz) => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), mat);
    g.position.set(x, y, z); g.rotation.set(0.22, ry, rz);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(sz + 0.004, sz + 0.004, 0.013), mats.gold));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.013, sz + 0.004, sz + 0.004), mats.gold));
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.014, 0.004, 20, 6, 2, 3), mats.gold);
    bow.position.y = sz * 0.56;
    g.add(bow);
    sleigh.add(g);
  };
  addWrappedGift(0.155, 0.272, -0.048, 0.076, mats.giftGreen, 0.42, -0.18);
  addWrappedGift(0.100, 0.282,  0.048, 0.068, mats.giftRed,  -0.35,  0.26);
  addWrappedGift(0.206, 0.258,  0.022, 0.056, mats.giftNavy,  0.60,  0.14);

  // Miniature vintage toy drum peeking at rear
  const drum = new THREE.Group();
  drum.position.set(0.168, 0.285, 0.002);
  drum.rotation.set(0.35, 0.2, -0.45);
  drum.add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.040, 14), mats.redLacquer));
  const drumTop = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.006, 14), mats.furWhite);
  drumTop.position.y = 0.021;
  const drumRim = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.004, 6, 16), mats.gold);
  drumRim.rotation.x = Math.PI / 2; drumRim.position.y = 0.020;
  drum.add(drumTop, drumRim);
  sleigh.add(drum);

  // Peppermint-striped candy cane
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.22, -0.012),
    new THREE.Vector3(0.194, 0.34, -0.008),
    new THREE.Vector3(0.224, 0.362, -0.008),
    new THREE.Vector3(0.236, 0.330, -0.008)
  ]);
  sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(caneCurve, 20, 0.0095, 8, false), mats.candyCane));

  // Cute peeking plush mini teddy bear
  const miniBear = new THREE.Group();
  miniBear.position.set(0.112, 0.270, -0.004);
  miniBear.rotation.set(0.12, -0.32, -0.18);
  const mbHead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), mats.deerBody);
  const mbE1 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), mats.deerBody); mbE1.position.set(0, 0.028, -0.022);
  const mbE2 = mbE1.clone(); mbE2.position.z = 0.022;
  const mbSnout = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), mats.deerBelly); mbSnout.position.set(-0.024, -0.006, 0);
  const mbNose = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), mats.noseDark); mbNose.position.set(-0.036, -0.004, 0);
  miniBear.add(mbHead, mbE1, mbE2, mbSnout, mbNose);
  sleigh.add(miniBear);

  root.add(sleigh);

  // ---------------- 4 Sculpted Thoroughbred Flying Reindeer ----------------
  const deers = [];
  const formation = [
    { x: -0.12, y: 0.04, z:  0.122, rudolph: false, phaseOff: 0.00 },
    { x: -0.18, y: 0.06, z: -0.122, rudolph: false, phaseOff: 0.42 },
    { x: -0.64, y: 0.10, z:  0.098, rudolph: false, phaseOff: 1.65 },
    { x: -0.72, y: 0.12, z: -0.098, rudolph: true,  phaseOff: 2.08 } // Rudolph leads!
  ];
  formation.forEach((dp) => {
    const d = makeReindeer(mats, dp.rudolph);
    d.position.set(dp.x, dp.y, dp.z);
    d.userData.baseX = dp.x;
    d.userData.baseY = dp.y;
    d.userData.baseZ = dp.z;
    d.userData.phaseOff = dp.phaseOff;
    root.add(d);
    deers.push(d);
  });

  // Dynamic billowing golden reins (rebuild geometry vertices cleanly per frame? Gentle curve sway group!)
  const reinGroup = new THREE.Group();
  [-0.098, 0.098].forEach((zOff) => {
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.36, 0.20, zOff * 0.8),
      new THREE.Vector3(0.08, 0.11, zOff * 1.15),
      new THREE.Vector3(-0.26, 0.12, zOff * 1.2),
      new THREE.Vector3(-0.68, 0.17, zOff),
      new THREE.Vector3(-0.96, 0.28, zOff)
    ]);
    reinGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 28, 0.0052, 6, false), mats.gold));
    const traceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 0.06, zOff * 1.45),
      new THREE.Vector3(-0.22, 0.06, zOff * 1.2),
      new THREE.Vector3(-0.74, 0.11, zOff)
    ]);
    reinGroup.add(new THREE.Mesh(new THREE.TubeGeometry(traceCurve, 22, 0.0042, 5, false), mats.brassDark));
  });
  root.add(reinGroup);

  // ---------------- Living Flowing Stardust & Frost Wind Comet Wake ----------------
  const tCount = 110;
  const tGeo = new THREE.BufferGeometry();
  const tPos = new Float32Array(tCount * 3);
  const tCol = new Float32Array(tCount * 3);
  const tAge = new Float32Array(tCount);
  const tSpreadY = new Float32Array(tCount);
  const tSpreadZ = new Float32Array(tCount);
  const tSpeed = new Float32Array(tCount);
  const cGold = new THREE.Color(0xffe49c);
  const cIce = new THREE.Color(0xd2f2ff);
  const cTmp = new THREE.Color();
  for (let i = 0; i < tCount; i++) {
    tAge[i] = Math.random();
    tSpreadY[i] = (Math.random() - 0.5) * 0.24;
    tSpreadZ[i] = (Math.random() - 0.5) * 0.28;
    tSpeed[i] = 0.72 + Math.random() * 0.65;
    cTmp.copy(Math.random() < 0.72 ? cGold : cIce);
    tCol[i * 3] = cTmp.r; tCol[i * 3 + 1] = cTmp.g; tCol[i * 3 + 2] = cTmp.b;
  }
  tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  const tMat = new THREE.PointsMaterial({
    size: 0.068,
    map: makeStarGlowTex('rgba(255,255,255,1)', 'rgba(255,232,162,0.45)'),
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  root.add(new THREE.Points(tGeo, tMat));

  root.scale.setScalar(0.65);
  root.visible = false;

  // Smooth soaring curve helper (entry updraft -> serene glide -> joyous upward lift-off!)
  const samplePathY = (p) => {
    const baseArc = 2.74 + Math.sin(p * Math.PI) * 0.42;
    const updraft = p * 0.26; // gentle majestic skyward climb as they leave the frame!
    const swell = Math.sin(p * Math.PI * 3.0) * 0.065;
    return baseArc + updraft + swell;
  };
  const samplePathX = (p) => {
    // Smooth eased speed (slightly brisker sweep in/out, graceful slow-motion poise in mid-window)
    const eased = p + Math.sin(p * Math.PI * 2.0) * 0.032;
    return -0.82 - eased * 3.85;
  };

  let lastT = 0;
  return {
    root,
    update(progress, t, wakeSky = 1) {
      if (progress < 0 || progress >= 1) {
        root.visible = false;
        lastT = t;
        return;
      }
      const dt = Math.max(0.001, Math.min(0.05, t - lastT || 0.016));
      lastT = t;
      root.visible = true;

      // Exact velocity tangent for true aerial banking & climb pitch!
      const eps = 0.008;
      const x0 = samplePathX(progress);
      const y0 = samplePathY(progress);
      const x1 = samplePathX(Math.min(1, progress + eps));
      const y1 = samplePathY(Math.min(1, progress + eps));
      const pitch = Math.atan2(y1 - y0, Math.abs(x1 - x0)); // positive = nose climbing UP!

      root.position.set(x0, y0 + Math.sin(t * 2.4) * 0.032, 3.42);
      // Since local forward = -X, negative rotation.z pitches nose UP into the climb!
      root.rotation.z = -pitch * 0.72 + Math.sin(t * 2.0) * 0.035;
      // Subtle graceful airborne banking roll into the winter wind!
      root.rotation.x = Math.sin(progress * Math.PI * 2.0) * 0.095 + Math.cos(t * 1.8) * 0.03;

      // Sleigh subtle cozy suspension float independent of the galloping deer
      sleigh.position.y = Math.sin(t * 2.6 + 0.8) * 0.018;
      sleigh.rotation.z = Math.cos(t * 2.6 + 0.8) * 0.025;

      // Santa's joyful airborne animations: waving hand, nodding head, wind-fluttering hat!
      waveArmPivot.rotation.z = 0.25 + Math.sin(t * 5.8) * 0.42;
      waveArmPivot.rotation.x = -0.18 + Math.cos(t * 3.1) * 0.14;
      santaHead.rotation.y = Math.sin(t * 1.9) * 0.24 - 0.18; // glances warmly toward cabin window!
      santaHead.rotation.z = Math.sin(t * 2.7) * 0.06;
      hatPivot.rotation.z = -0.08 + Math.sin(t * 7.8) * 0.10;
      hatPivot.rotation.x = Math.cos(t * 6.2) * 0.06;

      // Warm coach lantern flicker
      lanternGlowSprites.forEach((sp, i) => {
        const s = 0.23 + Math.sin(t * 11.5 + i * 2.1) * 0.035;
        sp.scale.set(s, s, 1);
      });

      // Gentle rein ripple connecting Santa to leaping team
      reinGroup.position.y = Math.sin(t * 3.8) * 0.012;
      reinGroup.rotation.z = Math.cos(t * 3.8) * 0.018;

      // Alive asynchronous 4-reindeer airborne bounding / stotting gallop!
      deers.forEach((d) => {
        const p = t * 9.2 + d.userData.phaseOff;
        // Buoyant leaping arc (higher float than stiff sine!)
        const bound = Math.sin(p);
        d.position.y = d.userData.baseY + bound * 0.048;
        d.position.x = d.userData.baseX + Math.cos(p) * 0.022;
        d.rotation.z = -Math.cos(p) * 0.16; // noses surge UP on leap, level on glide!
        d.rotation.y = Math.sin(p * 0.5) * 0.06; // subtle graceful aerial weave

        // Neck & head gracefully extend forward/upward during each sky leap
        d.userData.neckPivot.rotation.z = Math.cos(p - 0.4) * 0.15;
        d.userData.headGrp.rotation.z = -Math.cos(p - 0.6) * 0.11;
        d.userData.tail.rotation.z = -1.18 + Math.sin(p * 1.1) * 0.22;

        if (d.userData.rudolphGlow) {
          const rs = 0.26 + Math.sin(t * 7.5) * 0.06;
          d.userData.rudolphGlow.scale.set(rs, rs, 1);
        }

        // True 3-joint flying-leap leg articulation (front legs sweep up & fold, hind sweep long behind!)
        d.userData.legs.forEach((hip) => {
          const s = Math.sin(p + (hip.userData.front ? 0.5 : -1.2) + (hip.userData.side * 0.14));
          if (hip.userData.front) {
            hip.rotation.z = 0.28 + s * 0.68; // proud forward flying reach
            hip.userData.knee.rotation.z = -0.35 - Math.max(0, -s) * 0.95; // tuck knee gracefully!
            hip.userData.fetlock.rotation.z = Math.max(0, -s) * 0.42;
          } else {
            hip.rotation.z = -0.32 + s * 0.64; // powerful sweeping rear push!
            hip.userData.knee.rotation.z = 0.25 + Math.max(0, s) * 0.62;
            hip.userData.fetlock.rotation.z = -0.18;
          }
          const glow = 0.09 + Math.max(0, s) * 0.06;
          hip.userData.spark.scale.set(glow, glow, 1);
        });
      });

      // Continuously streaming, swirling golden stardust comet wake behind the runners & team!
      const arr = tGeo.attributes.position.array;
      for (let i = 0; i < tCount; i++) {
        tAge[i] += dt * tSpeed[i] * 0.72;
        if (tAge[i] >= 1) tAge[i] -= 1;
        const age = tAge[i];
        arr[i * 3]     = 0.72 + age * 2.15;
        arr[i * 3 + 1] = tSpreadY[i] * (0.35 + age * 1.65) + Math.sin(t * 4.2 + age * 9.0 + i) * (0.04 + age * 0.12);
        arr[i * 3 + 2] = tSpreadZ[i] * (0.4 + age * 1.35) + Math.cos(t * 3.1 + age * 7.0 + i) * 0.06;
      }
      tGeo.attributes.position.needsUpdate = true;
      tMat.opacity = Math.min(1, Math.sin(progress * Math.PI) * 1.7) * 0.92 * wakeSky;
    }
  };
}
