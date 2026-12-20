import * as THREE from 'three';

function makeStarTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,248,220,0.88)');
  g.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeStarTopperMesh() {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  const spikes = 5;
  const outerR = 0.24;
  const innerR = 0.105;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3
  });
  geo.center();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd76a,
    emissive: 0xffb830,
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.92
  });
  const star = new THREE.Mesh(geo, mat);
  group.add(star);

  // Soft golden halo sprite behind the star
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeStarTex(),
    color: 0xffe08a,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  halo.scale.set(0.95, 0.95, 1);
  group.add(halo);

  return { group, star, halo };
}

export function createMagicTree(scene, treePos, memories, opts = {}) {
  const isMobile = !!opts.isMobile;
  const root = new THREE.Group();
  root.position.copy(treePos);
  scene.add(root);

  const hitCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.22, 3.65, 18),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitCone.position.set(0, 2.02, 0);
  hitCone.userData.interact = { kind: 'tree', label: '🎄 点击圣诞树展开 / 收拢星云与回忆' };
  root.add(hitCone);

  const hitStar = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitStar.position.set(0, 3.74, 0);
  hitStar.userData.interact = { kind: 'treeStar', label: '⭐ 点击树顶星，召唤满屋星尘魔法雨' };
  root.add(hitStar);

  const starTex = makeStarTex();
  const COUNT = isMobile ? 12000 : 32000;
  const pGeo = new THREE.BufferGeometry();
  const pCompact = new Float32Array(COUNT * 3);
  const pGalaxy = new Float32Array(COUNT * 3);
  const pCol = new Float32Array(COUNT * 3);
  const pPhase = new Float32Array(COUNT);

  const cCore = new THREE.Color(0x0b3324);
  const cMid  = new THREE.Color(0x247a56);
  const cGold = new THREE.Color(0xffd97d);
  const cFrost = new THREE.Color(0xf6fff6);
  const tmp = new THREE.Color();

  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    const u = Math.pow(Math.random(), 0.78);
    const hY = 0.28 + (1 - u) * 3.36;
    const maxR = (0.05 + u * 1.16) * (1 + 0.14 * Math.sin(u * Math.PI * 13));
    const ang = Math.random() * Math.PI * 2;
    const roll = Math.random();
    let r;
    if (roll < 0.35) { r = maxR * (0.2 + 0.56 * Math.sqrt(Math.random())); tmp.copy(cCore); }
    else if (roll < 0.85) { r = maxR * (0.64 + 0.36 * Math.random()); tmp.copy(cMid); }
    else { r = maxR * (0.88 + 0.16 * Math.random()); tmp.copy(Math.random() < 0.65 ? cGold : cFrost); }

    pCompact[i3] = Math.cos(ang) * r;
    pCompact[i3 + 1] = hY + (Math.random() - 0.5) * 0.06;
    pCompact[i3 + 2] = Math.sin(ang) * r;

    const gAng = ang + u * 5.2;
    const gRad = 1.05 + Math.pow(Math.random(), 0.65) * 1.95;
    pGalaxy[i3] = Math.cos(gAng) * gRad;
    pGalaxy[i3 + 1] = Math.max(0.35, Math.min(3.85, 1.88 + (Math.random() - 0.5) * 1.85));
    pGalaxy[i3 + 2] = Math.sin(gAng) * gRad;

    pCol[i3] = tmp.r; pCol[i3 + 1] = tmp.g; pCol[i3 + 2] = tmp.b;
    pPhase[i] = Math.random() * Math.PI * 2;
  }

  const TREE_MODES = [
    { name: '暖金星芒', bulbs: [0xffe08a, 0xffaa60, 0xfff7dc], star: 0xffd76a, starEm: 0xffb830, halo: 0xffe08a, gold: 0xffd97d, frost: 0xf6fff6, light: 0xffd073 },
    { name: '缤纷霓虹', bulbs: [0xff5a6e, 0x5ae6a0, 0x62b8ff, 0xffd85a], star: 0xffe27a, starEm: 0xff9a38, halo: 0xffc070, gold: 0xffcf70, frost: 0x9deeff, light: 0xffc292 },
    { name: '冰雪月光', bulbs: [0xdcf6ff, 0x7fd4ff, 0xe8e4ff], star: 0xdef6ff, starEm: 0x76c8ff, halo: 0x9de0ff, gold: 0x9be2ff, frost: 0xffffff, light: 0x9ad8ff }
  ];
  let modeIdx = 0;
  let litTarget = 1;
  let litLevel = 1;

  // GPU-driven morph & twinkle shader (zero per-frame CPU loop or buffer upload!)
  const pMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: starTex },
      uOpacity: { value: 0.94 },
      uExp: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: isMobile ? 0.056 : 0.048 },
      uViewportHalfH: { value: Math.max(120, window.innerHeight * 0.5) }
    },
    vertexShader: /* glsl */`
      attribute vec3 aGalaxy;
      attribute vec3 aColor;
      attribute float aPhase;
      uniform float uExp;
      uniform float uTime;
      uniform float uSize;
      uniform float uViewportHalfH;
      varying vec3 vColor;
      void main() {
        vec3 pos = mix(position, aGalaxy, uExp);
        pos.x += sin(uTime * 2.2 + aPhase) * (0.006 + uExp * 0.03);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(0.25, -mvPos.z);
        // Match Three.js PointsMaterial exact formula: gl_PointSize = size * (viewportHalfH / -mvPos.z)
        gl_PointSize = clamp(uSize * (uViewportHalfH / dist), 1.0, 28.0);
        vColor = aColor;
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap;
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float a = tex.a * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor * tex.rgb, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  pGeo.setAttribute('position', new THREE.BufferAttribute(pCompact, 3));
  pGeo.setAttribute('aGalaxy', new THREE.BufferAttribute(pGalaxy, 3));
  pGeo.setAttribute('aColor', new THREE.BufferAttribute(pCol, 3));
  pGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhase, 1));
  root.add(new THREE.Points(pGeo, pMat));

  // Radiant 3D Golden Star Topper
  const topper = makeStarTopperMesh();
  topper.group.position.set(0, 3.74, 0);
  root.add(topper.group);

  // Gleaming Metallic Ornament Baubles (orbit outward in Galaxy Mode!)
  const baubleGeo = new THREE.SphereGeometry(0.056, isMobile ? 12 : 18, isMobile ? 9 : 14);
  const baubleMats = [
    new THREE.MeshStandardMaterial({ color: 0xc81e2c, roughness: 0.14, metalness: 0.88, emissive: 0x3b060a, emissiveIntensity: 0.35 }),
    new THREE.MeshStandardMaterial({ color: 0xf2c663, roughness: 0.12, metalness: 0.94, emissive: 0x5c3e08, emissiveIntensity: 0.3 }),
    new THREE.MeshStandardMaterial({ color: 0xfaf0dc, roughness: 0.18, metalness: 0.72, emissive: 0x423828, emissiveIntensity: 0.25 }),
    new THREE.MeshStandardMaterial({ color: 0x1b6b4d, roughness: 0.16, metalness: 0.86, emissive: 0x062419, emissiveIntensity: 0.3 })
  ];
  const baubles = [];
  const BAUBLE_COUNT = 38;
  for (let i = 0; i < BAUBLE_COUNT; i++) {
    const f = 0.08 + (i / BAUBLE_COUNT) * 0.86;
    const u = 1 - f;
    const angle = i * 2.39996; // golden angle
    const compR = 0.09 + u * 1.12;
    const compY = 0.42 + f * 3.0;
    const galR = 1.25 + (i % 5) * 0.38;
    const galY = 0.85 + ((i * 0.71) % 1) * 2.75;
    const mesh = new THREE.Mesh(baubleGeo, baubleMats[i % baubleMats.length]);
    mesh.scale.setScalar(0.75 + (i % 4) * 0.16);
    mesh.userData = { angle, compR, compY, galR, galY, phase: i * 0.9 };
    root.add(mesh);
    baubles.push(mesh);
  }

  // Twinkling Warm Fairy-Light Bulbs along a spiral
  const bulbGeo = new THREE.SphereGeometry(0.024, isMobile ? 7 : 10, isMobile ? 5 : 8);
  const bulbColors = [0xffe08a, 0xffaa60, 0xfff7dc];
  const bulbs = [];
  const BULB_COUNT = 72;
  for (let i = 0; i < BULB_COUNT; i++) {
    const f = i / (BULB_COUNT - 1);
    const u = 1 - f;
    const angle = f * Math.PI * 2 * 6.5;
    const compR = 0.11 + u * 1.16;
    const compY = 0.38 + f * 3.16;
    const galR = 1.45 + Math.sin(f * Math.PI * 2) * 0.75;
    const galY = 0.9 + f * 2.65;
    const mat = new THREE.MeshBasicMaterial({ color: bulbColors[i % bulbColors.length] });
    const mesh = new THREE.Mesh(bulbGeo, mat);
    mesh.userData = { angle, compR, compY, galR, galY, phase: Math.random() * Math.PI * 2 };
    root.add(mesh);
    bulbs.push(mesh);
  }

  // Dual Satin Ribbons
  function makeRibbon(hex, offset, y0, y1, turns, w) {
    const segs = isMobile ? 120 : 220;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segs + 1) * 6), 3));
    const idx = [];
    for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a+1, a+2, a+1, a+3, a+2); }
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: hex, roughness: 0.22, metalness: 0.78, emissive: hex, emissiveIntensity: 0.14, side: THREE.DoubleSide
    }));
    mesh.userData = { segs, offset, y0, y1, turns, w };
    return mesh;
  }
  const goldRibbon = makeRibbon(0xebc46c, 0, 0.36, 3.45, 5.2, 0.058);
  const redRibbon  = makeRibbon(0xa61626, Math.PI, 0.48, 3.38, 4.8, 0.046);
  root.add(goldRibbon, redRibbon);

  function updateRibbon(mesh, exp, t) {
    const { segs, offset, y0, y1, turns, w } = mesh.userData;
    const arr = mesh.geometry.attributes.position.array;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs, u = 1 - f;
      const a0 = f * Math.PI * 2 * turns + offset, r0 = 0.08 + u * 1.19, yy0 = y0 + f * (y1 - y0);
      const a1 = f * Math.PI * 2 * 2.2 + offset + t * 0.09, r1 = 1.48 + Math.sin(f * Math.PI) * 0.92, yy1 = 1.85 + Math.sin(f * Math.PI * 2 + offset) * 0.62;
      const a = a0 + (a1 - a0) * exp, r = r0 + (r1 - r0) * exp, y = yy0 + (yy1 - yy0) * exp;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r, hw = w * (0.55 + 0.45 * (1 - f * 0.4));
      arr[i*6] = cx; arr[i*6+1] = y - hw; arr[i*6+2] = cz;
      arr[i*6+3] = cx; arr[i*6+4] = y + hw; arr[i*6+5] = cz;
    }
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  // Memory Photo Cards
  const loader = new THREE.TextureLoader();
  const cards = memories.map((mem, idx) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.016), new THREE.MeshStandardMaterial({ color: 0xfbf5e8, roughness: 0.45 })));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.374, 0.434, 0.011), new THREE.MeshStandardMaterial({ color: 0xd9a84c, roughness: 0.25, metalness: 0.85 })));
    const tex = loader.load(mem.url);
    tex.colorSpace = THREE.SRGBColorSpace;
    const pMat = new THREE.MeshBasicMaterial({ map: tex });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.26), pMat); f.position.set(0, 0.042, 0.01);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.26), pMat); b.position.set(0, 0.042, -0.01); b.rotation.y = Math.PI;
    g.add(f, b);
    const u = 0.24 + (idx / memories.length) * 0.58;
    // Place cards comfortably outside both particle tips (maxR * 1.14) and dual ribbons!
    const treeOuterAtU = (0.05 + u * 1.16) * 1.14;
    const ribbonAtU = 0.08 + u * 1.19;
    g.userData = {
      type: 'memoryCard', index: idx, photoMat: pMat,
      baseAngle: (idx / memories.length) * Math.PI * 2 + 0.45,
      compactR: Math.max(treeOuterAtU, ribbonAtU) + 0.20,
      compactY: 0.72 + (1 - u) * 2.45,
      galaxyR: idx % 2 === 0 ? 1.78 : 1.52,
      galaxyY: idx % 2 === 0 ? 1.55 : 2.38
    };
    root.add(g);
    return g;
  });

  // Precompute particle accent flags so lighting modes tint stars/accents cleanly
  const pAccent = new Uint8Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const r = pCol[i * 3], g = pCol[i * 3 + 1], b = pCol[i * 3 + 2];
    if (r > 0.85 && g > 0.72 && b < 0.7) pAccent[i] = 1; // gold spark
    else if (r > 0.85 && g > 0.85 && b > 0.85) pAccent[i] = 2; // frost spark
  }

  function applyTreeMode(idx) {
    modeIdx = ((idx % TREE_MODES.length) + TREE_MODES.length) % TREE_MODES.length;
    const m = TREE_MODES[modeIdx];
    bulbs.forEach((b, i) => {
      b.material.color.setHex(m.bulbs[i % m.bulbs.length]);
    });
    topper.star.material.color.setHex(m.star);
    topper.star.material.emissive.setHex(m.starEm);
    topper.halo.material.color.setHex(m.halo);

    const gCol = new THREE.Color(m.gold);
    const fCol = new THREE.Color(m.frost);
    const cArr = pGeo.attributes.aColor.array;
    for (let i = 0; i < COUNT; i++) {
      if (pAccent[i] === 1) {
        cArr[i * 3] = gCol.r; cArr[i * 3 + 1] = gCol.g; cArr[i * 3 + 2] = gCol.b;
      } else if (pAccent[i] === 2) {
        cArr[i * 3] = fCol.r; cArr[i * 3 + 1] = fCol.g; cArr[i * 3 + 2] = fCol.b;
      }
    }
    pGeo.attributes.aColor.needsUpdate = true;
    return m;
  }

  let lastRibbonExp = -1;

  return {
    root, hitCone, hitStar, cards,
    modes: TREE_MODES,
    get modeIdx() { return modeIdx; },
    get lit() { return litTarget > 0.5; },
    get litLevel() { return litLevel; },
    setLit(on) { litTarget = on ? 1 : 0; },
    setMode(idx) { return applyTreeMode(idx); },
    cycleMode() { return applyTreeMode(modeIdx + 1); },
    setViewportHalfH(halfH) { pMat.uniforms.uViewportHalfH.value = Math.max(120, halfH); },
    update(dt, t, exp, wake = 1) {
      litLevel += (litTarget - litLevel) * Math.min(1, dt * 4.2);
      const lum = wake * (0.08 + 0.92 * litLevel);
      pMat.uniforms.uOpacity.value = 0.94 * (0.28 + 0.72 * litLevel) * wake;
      pMat.uniforms.uExp.value = exp;
      pMat.uniforms.uTime.value = t;
      root.rotation.y += dt * (0.22 + exp * 0.10);

      // Animate golden star topper
      const starY = 3.74 + exp * 0.16 + Math.sin(t * 2.0) * 0.035;
      topper.group.position.y = starY;
      hitStar.position.y = starY;
      topper.star.rotation.y = t * (0.85 + exp * 0.4);
      topper.star.material.emissiveIntensity = 1.45 * lum;
      topper.halo.material.opacity = (0.62 + Math.sin(t * 3.5) * 0.18) * wake * litLevel;
      topper.halo.scale.setScalar(0.92 + exp * 0.42 + Math.sin(t * 3.0) * 0.08);

      // Animate ornament baubles
      for (let i = 0; i < baubles.length; i++) {
        const b = baubles[i];
        const u = b.userData;
        const a = u.angle + t * exp * 0.14;
        const r = u.compR + (u.galR - u.compR) * exp;
        const y = u.compY + (u.galY - u.compY) * exp + Math.sin(t * 1.8 + u.phase) * (0.008 + exp * 0.07);
        b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      }

      // Animate twinkling fairy lights (per-mode shimmer + lit on/off fade)
      const twSpd = modeIdx === 1 ? 6.2 : modeIdx === 2 ? 3.4 : 4.5;
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        const u = b.userData;
        const a = u.angle - t * exp * 0.11;
        const r = u.compR + (u.galR - u.compR) * exp;
        const y = u.compY + (u.galY - u.compY) * exp + Math.sin(t * 2.4 + u.phase) * (0.005 + exp * 0.06);
        b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        const tw = 0.68 + Math.sin(t * twSpd + u.phase) * 0.42;
        const f = i / (bulbs.length - 1);
        const wakeOn = Math.max(0, Math.min(1, (wake - (0.03 + f * 0.66)) / 0.16));
        const wakeScale = wakeOn * wakeOn * (3 - 2 * wakeOn);
        const litOn = Math.max(0, Math.min(1, (litLevel - f * 0.35) / 0.65));
        b.scale.setScalar(tw * wakeScale * litOn);
      }

      if (exp > 0.001 || Math.abs(exp - lastRibbonExp) > 0.0005) {
        updateRibbon(goldRibbon, exp, t);
        updateRibbon(redRibbon, exp, t);
        lastRibbonExp = exp;
      }
      cards.forEach((c, i) => {
        const u = c.userData;
        const a = u.baseAngle + t * (0.04 + exp * 0.08);
        const r = u.compactR + (u.galaxyR - u.compactR) * exp;
        const y = u.compactY + (u.galaxyY - u.compactY) * exp + Math.sin(t * 1.5 + i) * (0.015 + exp * 0.06);
        c.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        c.scale.setScalar(0.68 + exp * 0.42);
        // Face radially outward in world space (avoiding card corners rotating inward through branches)
        const wx = treePos.x + c.position.x;
        const wz = treePos.z + c.position.z;
        c.lookAt(wx + Math.cos(a + root.rotation.y) * 2.0, y, wz + Math.sin(a + root.rotation.y) * 2.0);
      });
    }
  };
}
