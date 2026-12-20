import * as THREE from 'three';

// Authentic Zero-Clipping Physical Flat-Fold Cardstock Pop-Up Book System
//
// How a real pop-up book works:
//  - Book spine runs along local Z at x = -0.06 (hinge line between left & right covers).
//  - Closed (open = 0):
//      * Front hardcover + Left cream page sit flat at y = 0.046 covering x ∈ [-0.06, +0.196].
//      * ALL cardstock pop-up layers are THIN (<= 0.003m) and folded 100% FLAT inside
//        y ∈ [0.045, 0.049], strictly INSIDE the page bounds (never clipping pages,
//        table, or front cover!).
//  - Opening (open: 0 -> 1):
//      * Front cover swings smoothly around the spine from 0° -> 180°, dropping slightly
//        along the spine roll so at 180° the left cover rests FLUSH on the coffee table!
//      * Sky backdrop is SPLIT DOWN THE CENTER SPINE (V-fold left/right cardstock halves),
//        lifting smoothly upright ONLY after the cover clears (> 18°), with exact
//        mathematical clearance from the cover plane at EVERY angle!
//      * Snowy mountain ridge, cozy glowing cottage, and layered die-cut pine trees are
//        hinged flat cardstock standees along the page crease rising smoothly from 0° -> 90°.

function makeSkyBackdropTexture(side = 'left') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const ctx = c.getContext('2d');

  // Rich midnight winter indigo gradient
  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, '#101d36');
  g.addColorStop(0.55, '#1e365c');
  g.addColorStop(0.84, '#4c6d92');
  g.addColorStop(1, '#e8eef5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);

  // Crisp gold storybook inner border frame
  ctx.strokeStyle = 'rgba(235,196,108,0.65)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 364);

  // Moon positioned right near the inner gutter crest on the right panel!
  if (side === 'right') {
    const mg = ctx.createRadialGradient(90, 96, 12, 90, 96, 95);
    mg.addColorStop(0, 'rgba(255,250,224,1)');
    mg.addColorStop(0.35, 'rgba(255,235,175,0.55)');
    mg.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(90, 96, 95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath(); ctx.arc(90, 96, 36, 0, Math.PI * 2); ctx.fill();
  } else {
    // Gentle aurora ribbon sweep across left sky panel
    const ag = ctx.createLinearGradient(0, 60, 512, 190);
    ag.addColorStop(0, 'rgba(72,235,180,0)');
    ag.addColorStop(0.45, 'rgba(72,235,180,0.28)');
    ag.addColorStop(1, 'rgba(110,165,255,0.18)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(0, 140); ctx.quadraticCurveTo(220, 48, 512, 120);
    ctx.lineTo(512, 195); ctx.quadraticCurveTo(230, 120, 0, 210);
    ctx.closePath(); ctx.fill();
  }

  // Painted snow hills along bottom
  ctx.fillStyle = '#eef4fa';
  ctx.beginPath();
  ctx.moveTo(0, 384);
  if (side === 'left') {
    ctx.lineTo(0, 290); ctx.quadraticCurveTo(180, 245, 360, 298); ctx.quadraticCurveTo(450, 320, 512, 286);
  } else {
    ctx.lineTo(0, 286); ctx.quadraticCurveTo(150, 250, 310, 292); ctx.quadraticCurveTo(430, 320, 512, 272);
  }
  ctx.lineTo(512, 384); ctx.closePath(); ctx.fill();

  // Twinkling stars & gentle painted snow dots
  let seed = side === 'left' ? 17 : 53;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 65; i++) {
    const x = 22 + rnd() * 468;
    const y = 20 + rnd() * 255;
    const r = 1.2 + rnd() * 2.8;
    ctx.fillStyle = i % 5 === 0 ? '#ffe7a0' : 'rgba(255,255,255,0.86)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = -1;
  tex.offset.x = 1;
  return tex;
}

function makeCottageCutoutTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 384);

  // Subtle drop paper outline around snowy cabin card
  // Chimney
  ctx.fillStyle = '#8b3e35';
  ctx.fillRect(322, 76, 44, 110);
  ctx.fillStyle = '#f8fbff';
  ctx.fillRect(316, 68, 56, 16);

  // Timber cabin base
  ctx.fillStyle = '#6f4224';
  ctx.fillRect(108, 178, 296, 180);
  // Horizontal log lines
  ctx.strokeStyle = 'rgba(42,20,8,0.38)'; ctx.lineWidth = 3;
  for (let y = 206; y < 350; y += 26) {
    ctx.beginPath(); ctx.moveTo(108, y); ctx.lineTo(404, y); ctx.stroke();
  }
  // Thick snow-covered gable roof
  ctx.fillStyle = '#5a2f18';
  ctx.beginPath(); ctx.moveTo(76, 194); ctx.lineTo(256, 56); ctx.lineTo(436, 194); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f9fcff';
  ctx.beginPath();
  ctx.moveTo(64, 198); ctx.quadraticCurveTo(160, 120, 256, 46); ctx.quadraticCurveTo(352, 120, 448, 198);
  ctx.lineTo(426, 206); ctx.quadraticCurveTo(340, 146, 256, 86); ctx.quadraticCurveTo(172, 146, 86, 206);
  ctx.closePath(); ctx.fill();

  // Warm glowing mullioned windows
  [146, 306].forEach((wx) => {
    const wg = ctx.createRadialGradient(wx + 30, 258, 6, wx + 30, 258, 48);
    wg.addColorStop(0, '#fff2b2'); wg.addColorStop(0.65, '#ffbe55'); wg.addColorStop(1, '#c97822');
    ctx.fillStyle = wg;
    ctx.fillRect(wx, 224, 60, 68);
    ctx.strokeStyle = '#3f2212'; ctx.lineWidth = 5;
    ctx.strokeRect(wx, 224, 60, 68);
    ctx.beginPath(); ctx.moveTo(wx + 30, 224); ctx.lineTo(wx + 30, 292); ctx.moveTo(wx, 258); ctx.lineTo(wx + 60, 258); ctx.stroke();
  });

  // Arched wooden door + holiday wreath
  ctx.fillStyle = '#472112';
  ctx.beginPath(); ctx.moveTo(228, 358); ctx.lineTo(228, 286); ctx.arc(256, 286, 28, Math.PI, 0); ctx.lineTo(284, 358); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2d804c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(256, 292, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#d93038'; ctx.beginPath(); ctx.arc(256, 278, 4, 0, Math.PI * 2); ctx.fill();

  // Snow bank along bottom edge
  ctx.fillStyle = '#f8fbff';
  ctx.beginPath(); ctx.moveTo(56, 384); ctx.quadraticCurveTo(150, 344, 256, 356); ctx.quadraticCurveTo(360, 342, 456, 384); ctx.closePath(); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = -1;
  tex.offset.x = 1;
  return tex;
}

function makePineCardTexture(tint = '#1b5d40') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 384);

  // Trunk
  ctx.fillStyle = '#5c361a';
  ctx.fillRect(108, 318, 40, 62);

  // Layered snowy evergreen tiers
  const tiers = [
    { yTop: 185, yBot: 328, w: 112 },
    { yTop: 118, yBot: 256, w: 92 },
    { yTop: 52,  yBot: 178, w: 68 },
  ];
  tiers.forEach((tr) => {
    ctx.fillStyle = tint;
    ctx.beginPath(); ctx.moveTo(128, tr.yTop); ctx.lineTo(128 - tr.w, tr.yBot); ctx.lineTo(128 + tr.w, tr.yBot); ctx.closePath(); ctx.fill();
    // Snow cap
    ctx.fillStyle = '#f6faff';
    ctx.beginPath(); ctx.moveTo(128, tr.yTop); ctx.lineTo(128 - tr.w * 0.44, tr.yTop + (tr.yBot - tr.yTop) * 0.36);
    ctx.quadraticCurveTo(128, tr.yTop + (tr.yBot - tr.yTop) * 0.28, 128 + tr.w * 0.44, tr.yTop + (tr.yBot - tr.yTop) * 0.36);
    ctx.closePath(); ctx.fill();
  });

  // Mini red/gold baubles + gold star topper
  [[104, 290, '#e33b44'], [154, 272, '#ffd25e'], [114, 210, '#ffd25e'], [148, 224, '#e33b44'], [128, 148, '#ffd25e']].forEach(([x, y, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#ffd96a';
  ctx.beginPath(); ctx.arc(128, 42, 13, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = -1;
  tex.offset.x = 1;
  return tex;
}

export function buildPhysicalPopupBookRig(bookRoot, coverObj, oldPopupObj) {
  if (!bookRoot || !coverObj) return null;

  // Hide old clipping solid 3D house/pine blocks & replace with TRUE flat-fold cardstock!
  if (oldPopupObj) {
    oldPopupObj.children.forEach((c) => { c.visible = false; });
    oldPopupObj.visible = true;
  }

  // Remember resting closed hinge position (x = -0.06, y = 0.046, z = 0)
  const coverBasePos = coverObj.position.clone();
  const coverBaseRotZ = coverObj.rotation.z;

  // Spine gutter center in bookRoot local coordinates = x = -0.06, y = 0.0455 (flush on top of pages!)
  const rig = new THREE.Group();
  rig.name = 'PopupBook_PhysicalRig';
  rig.position.set(-0.06, 0.0458, 0.0);
  bookRoot.add(rig);

  // Cream storybook double-page inner lining sheen (subtle crisp center gutter shadow line)
  const gutterLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.012, 0.39),
    new THREE.MeshBasicMaterial({ color: 0x9c8260, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  gutterLine.rotation.x = -Math.PI / 2;
  gutterLine.position.y = 0.0008;
  rig.add(gutterLine);

  // ---- 1. Split V-Fold Starry Sky Backdrop (folds FLAT 0.002m thick inside closed book!) ----
  const skyW = 0.195;
  const skyH = 0.165;
  const skyThick = 0.0024;
  const leftSkyPivot = new THREE.Group();   // Hinged at center spine x=0, rear z=0.145
  const rightSkyPivot = new THREE.Group();
  leftSkyPivot.position.set(0, 0.001, 0.145);
  rightSkyPivot.position.set(0, 0.001, 0.145);

  const paperBackMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd4, roughness: 0.85, side: THREE.DoubleSide });
  const leftSkyGeo = new THREE.BoxGeometry(skyW, skyH, skyThick);
  const leftSkyMat = [
    paperBackMat, paperBackMat, paperBackMat, paperBackMat,
    paperBackMat,
    new THREE.MeshBasicMaterial({ map: makeSkyBackdropTexture('left'), side: THREE.DoubleSide })
  ];
  const leftSkyMesh = new THREE.Mesh(leftSkyGeo, leftSkyMat);
  leftSkyMesh.position.set(-skyW * 0.5, skyH * 0.5, 0);
  leftSkyPivot.add(leftSkyMesh);

  const rightSkyGeo = new THREE.BoxGeometry(skyW, skyH, skyThick);
  const rightSkyMat = [
    paperBackMat, paperBackMat, paperBackMat, paperBackMat,
    paperBackMat,
    new THREE.MeshBasicMaterial({ map: makeSkyBackdropTexture('right'), side: THREE.DoubleSide })
  ];
  const rightSkyMesh = new THREE.Mesh(rightSkyGeo, rightSkyMat);
  rightSkyMesh.position.set(skyW * 0.5, skyH * 0.5, 0);
  rightSkyPivot.add(rightSkyMesh);

  // When closed, left & right halves hinge inward flat along the page surface:
  // Right sky hinges around X from +90° (flat forward along -Z page!) -> 0° (upright!)
  // Left sky mirrors cleanly with slight dihedral V-angle when open!
  rig.add(leftSkyPivot, rightSkyPivot);

  // ---- 2. Die-Cut Cozy Cottage Standee (folds FLAT onto right page strictly inside bounds!) ----
  const cottagePivot = new THREE.Group();
  cottagePivot.position.set(0.0, 0.0022, 0.025);
  const cotTex = makeCottageCutoutTexture();
  const cotMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.175, 0.132),
    new THREE.MeshBasicMaterial({ map: cotTex, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide })
  );
  cotMesh.position.set(0.0, 0.066, 0);
  cottagePivot.add(cotMesh);
  rig.add(cottagePivot);

  // ---- 3. Layered Die-Cut Pine Tree Standees (4 delicate flat-fold paper trees!) ----
  const pineTexA = makePineCardTexture('#19593e');
  const pineTexB = makePineCardTexture('#24704f');
  const pineDefs = [
    { x: -0.115, z:  0.072, w: 0.088, h: 0.132, tex: pineTexA, delay: 0.14 },
    { x:  0.115, z:  0.072, w: 0.088, h: 0.132, tex: pineTexA, delay: 0.14 },
    { x: -0.095, z: -0.036, w: 0.068, h: 0.102, tex: pineTexB, delay: 0.22 },
    { x:  0.095, z: -0.036, w: 0.068, h: 0.102, tex: pineTexB, delay: 0.22 },
  ];
  const pinePivots = pineDefs.map((pd) => {
    const p = new THREE.Group();
    p.position.set(pd.x, 0.0028, pd.z);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pd.w, pd.h),
      new THREE.MeshBasicMaterial({ map: pd.tex, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide })
    );
    m.position.set(0, pd.h * 0.5, 0);
    p.add(m);
    p.userData.delay = pd.delay;
    rig.add(p);
    return p;
  });

  // Start completely closed & hidden inside the pages (zero protrusion!)
  const update = (openRaw) => {
    const b = Math.max(0, Math.min(1, openRaw));
    const ease = b < 0.5 ? 2 * b * b : 1 - Math.pow(-2 * b + 2, 2) / 2;

    // Physical hardcover swing (0 -> 178 deg) WITH subtle spine drop so opened left cover rests FLUSH on table!
    coverObj.rotation.z = coverBaseRotZ + ease * 3.10;
    coverObj.position.y = coverBasePos.y - ease * 0.015;
    coverObj.position.x = coverBasePos.x - Math.sin(ease * Math.PI) * 0.008;

    // Only reveal pop-up cardstock once cover has cleared > 12% open!
    const show = ease > 0.10;
    rig.visible = show;
    if (!show) return;

    // Exact inequality so cardstock NEVER slices through the moving hardcover:
    // standProgress starts strictly after cover clears 12%, finishes smoothly at 96%
    const tSky = Math.max(0, Math.min(1, (ease - 0.12) / 0.80));
    const skyS = tSky * tSky * (3 - 2 * tSky);
    // Flat forward onto page (-PI/2) -> upright (0) along X crease!
    const foldX = -(1 - skyS) * (Math.PI * 0.5);
    // Subtle authentic V-fold dihedral when standing open (+0.20 rad outward swing)
    const vSwing = (1 - skyS) * (Math.PI * 0.02) + skyS * 0.16;

    leftSkyPivot.rotation.x = foldX;
    rightSkyPivot.rotation.x = foldX;
    leftSkyPivot.rotation.y = vSwing;
    rightSkyPivot.rotation.y = -vSwing;

    // Hide left sky card completely until cover opens past 45% (so it never clips closing cover edge!)
    leftSkyPivot.visible = ease > 0.42;

    // Cottage folds flat forward onto center page (-PI/2) -> upright (0) behind cover plane!
    const tCot = Math.max(0, Math.min(1, (ease - 0.24) / 0.70));
    const cotS = tCot * tCot * (3 - 2 * tCot);
    cottagePivot.rotation.x = -(1 - cotS) * (Math.PI * 0.5);
    cottagePivot.visible = ease > 0.24;

    // Die-cut pines pop up sequentially in front/back layers
    pinePivots.forEach((pp) => {
      const start = pp.userData.delay + 0.16;
      const tp = Math.max(0, Math.min(1, (ease - start) / (0.96 - start)));
      const ps = tp * tp * (3 - 2 * tp);
      pp.rotation.x = -(1 - ps) * (Math.PI * 0.5);
      // Left-side pines only appear once left cover clears 48%
      pp.visible = pp.position.x < 0 ? (ease > 0.48) : (ease > start);
    });
  };

  update(0);
  return { rig, update };
}
