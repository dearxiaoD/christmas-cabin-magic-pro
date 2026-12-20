import * as THREE from 'three';

const IDB_NAME = 'christmas-cabin-keepsake-v1';
const IDB_STORE = 'keepsakes';
const IDB_KEY = 'heart-box';
const PAYLOAD_ID = 'winter-parlour-letter-v1';
const PBKDF2_ITERS = 310000;

const DEFAULT_LETTER = `窗外的雪还在下。等木马再转一圈，就把今年最喜欢的那张合照放进来吧。

圣诞快乐，我最想见的人。`;

// ---------------- 3D Heart Keepsake Box on the Coffee Table ----------------
export function createHeartKeepsakeBox() {
  const root = new THREE.Group();
  root.name = 'HeartBox_Prop';

  const makeHeartPath = (s = 1, isPath = false) => {
    const sh = isPath ? new THREE.Path() : new THREE.Shape();
    sh.moveTo(0, -0.056 * s);
    sh.bezierCurveTo(0.068 * s, -0.008 * s, 0.088 * s, 0.056 * s, 0.042 * s, 0.068 * s);
    sh.bezierCurveTo(0.015 * s, 0.074 * s, 0, 0.052 * s, 0, 0.036 * s);
    sh.bezierCurveTo(0, 0.052 * s, -0.015 * s, 0.074 * s, -0.042 * s, 0.068 * s);
    sh.bezierCurveTo(-0.088 * s, 0.056 * s, -0.068 * s, -0.008 * s, 0, -0.056 * s);
    return sh;
  };
  const makeHeartShape = (s = 1) => makeHeartPath(s, false);

  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x7b1d2b,
    roughness: 0.72,
    metalness: 0.08,
    emissive: 0x26060a,
    emissiveIntensity: 0.22
  });
  const linerMat = new THREE.MeshStandardMaterial({
    color: 0xf8eed9, // warm cream-white velvet inner lining
    roughness: 0.84,
    metalness: 0.02,
    emissive: 0x453520,
    emissiveIntensity: 0.14
  });
  const satinCushionMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    roughness: 0.72,
    metalness: 0.05,
    emissive: 0x3b2d1b,
    emissiveIntensity: 0.10
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xebc46c,
    roughness: 0.2,
    metalness: 0.92,
    emissive: 0x4d3408,
    emissiveIntensity: 0.22
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xa81d2d,
    roughness: 0.36,
    metalness: 0.22
  });
  const parchmentMat = new THREE.MeshStandardMaterial({
    color: 0xfaf0dc,
    roughness: 0.65,
    metalness: 0.02
  });

  // 1. Solid outer bottom floor
  const floorGeo = new THREE.ExtrudeGeometry(makeHeartShape(1.0), {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 24
  });
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, velvetMat);
  floorMesh.position.y = 0.003;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 2. TRUE HOLLOW outer velvet wall shell (heart shape with inner cavity hole!)
  const wallShape = makeHeartShape(1.0);
  wallShape.holes.push(makeHeartPath(0.84, true));
  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 24
  });
  wallGeo.rotateX(-Math.PI / 2);
  const wallMesh = new THREE.Mesh(wallGeo, velvetMat);
  wallMesh.position.y = 0.012;
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  root.add(wallMesh);

  // 3. Warm-white cream velvet inner wall liner (clearly visible when lid opens!)
  const innerWallShape = makeHeartShape(0.855);
  innerWallShape.holes.push(makeHeartPath(0.79, true));
  const innerWallGeo = new THREE.ExtrudeGeometry(innerWallShape, {
    depth: 0.041,
    bevelEnabled: false,
    curveSegments: 24
  });
  innerWallGeo.rotateX(-Math.PI / 2);
  const innerWallMesh = new THREE.Mesh(innerWallGeo, linerMat);
  innerWallMesh.position.y = 0.014;
  innerWallMesh.receiveShadow = true;
  root.add(innerWallMesh);

  // 4. Plush warm-white cream velvet floor cushion inside the cavity
  const cushionGeo = new THREE.ExtrudeGeometry(makeHeartShape(0.81), {
    depth: 0.019,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 3,
    curveSegments: 20
  });
  cushionGeo.rotateX(-Math.PI / 2);
  const cushion = new THREE.Mesh(cushionGeo, satinCushionMat);
  cushion.position.y = 0.015;
  cushion.receiveShadow = true;
  root.add(cushion);

  // 5. Delicate inner antique-gold rim bezel framing the cream velvet opening
  const innerRimShape = makeHeartShape(0.88);
  innerRimShape.holes.push(makeHeartPath(0.815, true));
  const innerRimGeo = new THREE.ExtrudeGeometry(innerRimShape, {
    depth: 0.0035,
    bevelEnabled: false,
    curveSegments: 24
  });
  innerRimGeo.rotateX(-Math.PI / 2);
  const innerRim = new THREE.Mesh(innerRimGeo, goldMat);
  innerRim.position.y = 0.0565;
  root.add(innerRim);

  // 6. Gold lower outer rim trim
  const rimGeo = new THREE.ExtrudeGeometry(makeHeartShape(1.04), {
    depth: 0.007,
    bevelEnabled: false,
    curveSegments: 24
  });
  rimGeo.rotateX(-Math.PI / 2);
  const lowerRim = new THREE.Mesh(rimGeo, goldMat);
  lowerRim.position.y = 0.002;
  root.add(lowerRim);

  // 7. Miniature keepsake contents resting gracefully inside the cream velvet bed!
  const contents = new THREE.Group();
  contents.position.set(0, 0.041, 0.004);

  // Folded cream parchment love letter tied with crimson satin ribbon & gold wax seal
  const miniLetter = new THREE.Group();
  miniLetter.rotation.set(0.06, -0.22, 0.05);
  const envBody = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.008, 0.046), parchmentMat);
  envBody.castShadow = true;
  const envBandX = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.0095, 0.0085), ribbonMat);
  const envBandZ = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.0095, 0.048), ribbonMat);
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0105, 0.004, 16), new THREE.MeshStandardMaterial({
    color: 0x9b1a28, roughness: 0.32, metalness: 0.18
  }));
  waxSeal.position.set(0, 0.006, 0);
  const waxDot = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.0048, 12), goldMat);
  waxDot.position.set(0, 0.0064, 0);
  miniLetter.add(envBody, envBandX, envBandZ, waxSeal, waxDot);
  miniLetter.position.set(-0.006, 0.004, 0.004);
  contents.add(miniLetter);

  // Tiny gold heart ring/charm nestled beside the folded letter
  const charmGeo = new THREE.ExtrudeGeometry(makeHeartShape(0.24), {
    depth: 0.0045, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.001, bevelSegments: 2, curveSegments: 14
  });
  charmGeo.rotateX(-Math.PI / 2);
  const heartCharm = new THREE.Mesh(charmGeo, goldMat);
  heartCharm.position.set(0.026, 0.002, -0.024);
  heartCharm.rotation.set(0.08, 0.45, -0.06);
  contents.add(heartCharm);

  // Tiny velvet pearl stud resting near the charm
  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.0065, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.14, metalness: 0.35 })
  );
  pearl.position.set(-0.028, 0.004, -0.022);
  contents.add(pearl);
  root.add(contents);

  // 8. Two delicate brass rear hinges connecting base & lid
  [-0.028, 0.028].forEach((hx) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.018, 12), goldMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(hx, 0.058, -0.044);
    root.add(hinge);
  });

  // 9. Hinged lid pivot at rear heart crest
  const lidPivot = new THREE.Group();
  lidPivot.name = 'HeartBox_Lid';
  lidPivot.position.set(0, 0.059, -0.044);

  const lidGeo = new THREE.ExtrudeGeometry(makeHeartShape(1.03), {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.0055,
    bevelSize: 0.0045,
    bevelSegments: 3,
    curveSegments: 24
  });
  lidGeo.rotateX(-Math.PI / 2);
  const lidMesh = new THREE.Mesh(lidGeo, velvetMat);
  lidMesh.position.set(0, 0.002, 0.044);
  lidMesh.castShadow = true;
  lidPivot.add(lidMesh);

  // Warm cream velvet inner liner on underside of the open lid!
  const lidLinerGeo = new THREE.ExtrudeGeometry(makeHeartShape(0.86), {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
    curveSegments: 20
  });
  lidLinerGeo.rotateX(-Math.PI / 2);
  const lidLiner = new THREE.Mesh(lidLinerGeo, linerMat);
  lidLiner.position.set(0, -0.001, 0.044);
  lidPivot.add(lidLiner);

  // Gold filigree inner border framing the cream lid liner
  const lidInnerTrim = new THREE.Mesh(innerRimGeo, goldMat);
  lidInnerTrim.position.set(0, -0.0025, 0.044);
  lidPivot.add(lidInnerTrim);

  // Outer gold rim & crest medallion on lid top
  const lidRim = new THREE.Mesh(rimGeo, goldMat);
  lidRim.position.set(0, 0.0, 0.044);
  lidPivot.add(lidRim);

  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.007, 18), goldMat);
  seal.position.set(0, 0.028, 0.048);
  lidPivot.add(seal);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.009, 0),
    new THREE.MeshStandardMaterial({ color: 0xffd896, emissive: 0xffb84d, emissiveIntensity: 0.85, roughness: 0.1, metalness: 0.5 })
  );
  gem.position.set(0, 0.034, 0.048);
  lidPivot.add(gem);

  // Gold front clasp on heart tip
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.008), goldMat);
  clasp.position.set(0, 0.048, 0.059);
  root.add(clasp);

  // Mini photo frame tucked inside the cream velvet lid liner
  const photoMat = new THREE.MeshBasicMaterial({ color: 0xfff5e0 });
  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.050), photoMat);
  photoPlane.rotation.x = Math.PI / 2;
  photoPlane.position.set(0, -0.0038, 0.048);
  photoPlane.visible = false;
  lidPivot.add(photoPlane);

  root.add(lidPivot);
  root.scale.setScalar(1.22);

  return {
    root,
    lidPivot,
    photoMat,
    photoPlane,
    gem,
    contents,
    setPhoto(dataUrl) {
      if (!dataUrl) { photoPlane.visible = false; return; }
      const tex = new THREE.TextureLoader().load(dataUrl, () => {
        tex.colorSpace = THREE.SRGBColorSpace;
        photoMat.map = tex;
        photoMat.needsUpdate = true;
        photoPlane.visible = true;
      });
    }
  };
}

// ---------------- IndexedDB Draft Storage ----------------
let dbPromise = null;
function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => { db.close(); dbPromise = null; };
        resolve(db);
      };
      req.onerror = () => reject(req.error);
    }).catch((err) => { dbPromise = null; throw err; });
  }
  return dbPromise;
}
async function loadDraft() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      tx.oncomplete = () => resolve(req.result || null);
      tx.onabort = () => reject(tx.error);
    });
  } catch { return null; }
}
async function saveDraft(val) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } catch { /* ignore storage errors */ }
}

// ---------------- Web Crypto (PBKDF2 + AES-GCM) ----------------
function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 16384) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 16384));
  }
  return btoa(bin);
}
function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function deriveKey(passphrase, salt) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}
async function encryptPayload(payloadObj, passphrase) {
  if (!window.crypto || !crypto.subtle) {
    throw new Error('当前环境不支持加密 API，请在 localhost 或 HTTPS 页面使用。');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const plain = new TextEncoder().encode(JSON.stringify(payloadObj));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  return {
    version: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(cipher)
  };
}
async function decryptPayload(box, passphrase) {
  const salt = base64ToBytes(box.salt);
  const iv = base64ToBytes(box.iv);
  const cipher = base64ToBytes(box.ciphertext);
  const key = await deriveKey(passphrase, salt);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return JSON.parse(new TextDecoder().decode(plain));
}

// ---------------- Image Resize Helper ----------------
function resizePhotoToDataUrl(file, maxEdge = 1080, quality = 0.86) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('无法读取该图片文件。'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('读取文件失败。'));
    reader.readAsDataURL(file);
  });
}

// ---------------- Parchment Letter Canvas Renderer & Multi-page ZIP ----------------
const CARD_W = 1000;
const CARD_H = 1400;
const PAD_L = 128;
const PAD_R = 872;
const TEXT_Y = 382;
const LINE_H = 64;
const LINES_PER_PAGE = 12;
const CARD_FONT = '42px Georgia, "Songti SC", "STSong", "SimSun", "Noto Serif CJK SC", serif';
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

function splitGraphemes(str) {
  if (segmenter) return Array.from(segmenter.segment(str), (s) => s.segment);
  return Array.from(str);
}
function paginateLetter(text) {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = CARD_FONT;
  const maxW = PAD_R - PAD_L;
  const lines = [];
  for (const para of (text || '').replace(/\r\n?/g, '\n').split('\n')) {
    let cur = '';
    const tokens = [];
    for (const ch of splitGraphemes(para)) {
      if (/^[a-zA-Z0-9'’\-]$/.test(ch) && tokens.length && /^[a-zA-Z0-9'’\-]+$/.test(tokens[tokens.length - 1])) {
        tokens[tokens.length - 1] += ch;
      } else tokens.push(ch);
    }
    for (const tok of tokens) {
      if (ctx.measureText(cur + tok).width <= maxW) { cur += tok; continue; }
      if (cur) { lines.push(cur); cur = ''; }
      if (ctx.measureText(tok).width <= maxW) { cur = tok; continue; }
      for (const ch of splitGraphemes(tok)) {
        if (cur && ctx.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ''; }
        cur += ch;
      }
    }
    lines.push(cur);
  }
  const pages = [];
  for (let i = 0; i < lines.length; i += LINES_PER_PAGE) pages.push(lines.slice(i, i + LINES_PER_PAGE));
  return pages.length ? pages : [['']];
}

function drawParchmentPage(canvas, lines, meta, pageNum, totalPages, photoImg = null) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  // Warm parchment background
  const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, '#fbf0da');
  bg.addColorStop(0.55, '#f2dfbf');
  bg.addColorStop(1, '#e6caa0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle double gilt border
  ctx.strokeStyle = 'rgba(138, 96, 56, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, CARD_W - 92, CARD_H - 92);
  ctx.strokeStyle = 'rgba(138, 96, 56, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, CARD_W - 120, CARD_H - 120);

  // Header ornament
  ctx.fillStyle = '#7e333c';
  ctx.font = '600 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦  MERRY CHRISTMAS · KEEPSAKE  ✦', CARD_W / 2, 136);

  if (pageNum === 1 && meta.to) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5d2d30';
    ctx.font = '600 44px Georgia, "Songti SC", "SimSun", serif';
    ctx.fillText(`To · ${meta.to}`, PAD_L, 268);
    ctx.fillStyle = 'rgba(138, 96, 56, 0.38)';
    ctx.fillRect(PAD_L, 294, 220, 2);
  }

  ctx.save();
  if (photoImg) {
    const scale = Math.min(640 / photoImg.naturalWidth, 620 / photoImg.naturalHeight);
    const pw = photoImg.naturalWidth * scale;
    const ph = photoImg.naturalHeight * scale;
    ctx.translate(CARD_W / 2, CARD_H * 0.51);
    ctx.rotate(-0.028);
    ctx.fillStyle = '#fff9ec';
    ctx.shadowColor = 'rgba(65, 38, 22, 0.35)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 9;
    ctx.fillRect(-pw / 2 - 18, -ph / 2 - 18, pw + 36, ph + 72);
    ctx.shadowColor = 'transparent';
    ctx.drawImage(photoImg, -pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = '#6c4f41';
    ctx.font = 'italic 30px Georgia, "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(meta.from ? `With love, ${meta.from}` : 'Winter Memories', 0, ph / 2 + 34);
  } else {
    ctx.font = CARD_FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#402a25';
    lines.forEach((ln, i) => ctx.fillText(ln, PAD_L, TEXT_Y + i * LINE_H));

    // Signature on last text page
    const isLastText = pageNum === totalPages || (meta.hasPhoto && pageNum === totalPages - 1);
    if (isLastText && meta.from) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6d3538';
      ctx.font = 'italic 38px Georgia, "Songti SC", serif';
      ctx.fillText(`—— ${meta.from}`, PAD_R, 1210);
    }
  }
  ctx.restore();

  // Footer page indicator
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(110, 76, 52, 0.72)';
  ctx.font = '26px Georgia, serif';
  ctx.fillText(`${pageNum} / ${totalPages}`, CARD_W / 2, 1306);
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  return c;
});
async function zipFiles(files) {
  if (files.length === 1) return files[0];
  const localParts = [];
  const centralParts = [];
  const enc = new TextEncoder();
  let offset = 0;
  let centralSize = 0;
  const header = (size, sig) => {
    const b = new Uint8Array(size);
    const v = new DataView(b.buffer);
    v.setUint32(0, sig, true);
    return { b, u16: (i, x) => v.setUint16(i, x, true), u32: (i, x) => v.setUint32(i, x, true) };
  };
  for (const f of files) {
    const data = new Uint8Array(await f.arrayBuffer());
    const name = enc.encode(f.name);
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ data[i]) & 0xff];
    crc = (crc ^ 0xffffffff) >>> 0;

    const l = header(30, 0x04034b50);
    l.u16(4, 20); l.u16(6, 0x0800); l.u32(14, crc);
    l.u32(18, data.length); l.u32(22, data.length); l.u16(26, name.length);
    localParts.push(l.b, name, f);

    const c = header(46, 0x02014b50);
    c.u16(4, 20); c.u16(6, 20); c.u16(8, 0x0800); c.u32(16, crc);
    c.u32(20, data.length); c.u32(24, data.length); c.u16(28, name.length); c.u32(42, offset);
    centralParts.push(c.b, name);

    offset += 30 + name.length + data.length;
    centralSize += 46 + name.length;
  }
  const eocd = header(22, 0x06054b50);
  eocd.u16(8, files.length); eocd.u16(10, files.length);
  eocd.u32(12, centralSize); eocd.u32(16, offset);
  return new File([...localParts, ...centralParts, eocd.b], '冬夜情书信笺.zip', { type: 'application/zip' });
}

function downloadBlob(file, name) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name || file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---------------- Standalone Offline Gift HTML Packer ----------------
function buildStandaloneGiftHtml(encryptedBox, hintText) {
  const safeJson = JSON.stringify(encryptedBox).replace(/<\//g, '<\\/');
  const safeHint = String(hintText || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>送给你的圣诞爱心密码盒</title>
<script id="${PAYLOAD_ID}" type="application/json">${safeJson}<\/script>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:grid;place-items:center;padding:24px;overflow-x:hidden;
    background:radial-gradient(ellipse at 50% 18%,#3a1f1b,#180e0c 58%,#0b0706);
    color:#f6ead2;font-family:"PingFang SC","Microsoft YaHei",Georgia,serif}
  canvas#snow{position:fixed;inset:0;pointer-events:none;z-index:0}
  .card{position:relative;z-index:2;width:min(460px,94vw);padding:26px 26px 22px;border-radius:16px;
    background:linear-gradient(150deg,#fbefd8,#f2dec0 78%,#e7cda8);color:#3a2722;
    border:1px solid #d7b286;box-shadow:inset 0 0 0 5px #faecd6,inset 0 0 0 6px #a981564a,0 24px 64px rgba(0,0,0,.62)}
  .head{display:flex;align-items:center;gap:10px;border-bottom:1px solid #a9815650;padding-bottom:12px;margin-bottom:14px}
  .seal{width:30px;height:30px;border-radius:46% 52% 48% 42%;background:#863641;color:#f3cfa8;
    border:2px double #bf6c68;display:grid;place-items:center;font-size:15px}
  h1{font:600 21px Georgia,"Songti SC",serif;color:#55332c;letter-spacing:.05em}
  p.sub{font-size:13px;color:#6c4f41;line-height:1.65;margin-bottom:12px}
  label{display:block;font-size:12px;color:#5b3d33;margin-bottom:6px}
  input[type=password]{width:100%;padding:10px 12px;border:1px solid #b99b76;border-radius:8px;
    background:#fff9ee;color:#32211e;font-size:15px;margin-bottom:10px}
  .btn{width:100%;padding:11px 16px;border-radius:8px;border:1px solid #632f37;
    background:#7c2f3a;color:#fff0dc;font-size:14.5px;cursor:pointer;font-weight:600}
  .btn:hover{background:#8f3744}
  .hint{font-size:12px;color:#825a48;margin-top:8px}
  .err{font-size:12.5px;color:#9b2230;margin-top:8px;min-height:18px}
  .env-wrap{display:grid;place-items:center;padding:24px 0 12px}
  .env{position:relative;width:180px;height:108px;background:linear-gradient(135deg,#f4deae,#e3be8d);
    border:1px solid #aa845b;box-shadow:0 12px 26px rgba(45,18,22,.35);cursor:pointer;border-radius:2px}
  .flap{position:absolute;inset:0 0 28%;background:linear-gradient(170deg,#f9e8be,#e0ba88);
    clip-path:polygon(0 0,100% 0,50% 94%);transform-origin:top center;transition:transform .7s ease}
  .wax{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);width:36px;height:36px;
    border-radius:50%;background:radial-gradient(circle at 35% 28%,#b24a4f,#72232d);
    border:2px double #e29b8d;color:#f7d7b8;display:grid;place-items:center;font-size:16px}
  .env.open .flap{transform:perspective(360px) rotateX(158deg)}
  .env.open .wax{opacity:0;transition:opacity .4s}
  .letter-meta{font-size:13px;color:#6c373b;font-weight:600;margin-bottom:8px}
  .letter-text{white-space:pre-wrap;line-height:1.85;font:15.5px/1.85 Georgia,"Songti SC",serif;
    color:#3a2621;max-height:46vh;overflow:auto;padding:12px 14px;border-radius:8px;background:#fff8eb99;border:1px solid #c9ac874f}
  .photo{margin-top:14px;padding:8px 8px 26px;background:#fffaf0;border:1px solid #ccb08d;
    box-shadow:0 8px 22px rgba(55,32,18,.24);transform:rotate(-1.5deg)}
  .photo img{display:block;width:100%;max-height:260px;object-fit:contain;background:#f4eadb}
  .sign{text-align:right;margin-top:12px;font:italic 15px Georgia,"Songti SC",serif;color:#6a3236}
  .hidden{display:none!important}
</style>
</head>
<body>
<canvas id="snow"></canvas>
<main class="card">
  <div class="head"><span class="seal">❤</span><h1>圣诞爱心密码盒</h1></div>
  <section id="s-lock">
    <p class="sub">这是一封用纪念日密码封好的暖冬情书，输入约定好的暗号后就能拆开阅读。</p>
    ${safeHint ? `<p class="hint">密码提示：${safeHint}</p>` : ''}
    <label for="pw" style="margin-top:10px">输入密码</label>
    <input id="pw" type="password" placeholder="请输入你们约定的密码" autocomplete="off" />
    <button id="go" class="btn" type="button">解开火漆印</button>
    <div id="err" class="err"></div>
  </section>
  <section id="s-open" class="hidden">
    <p class="sub" style="text-align:center">密码正确，轻点信封上的火漆印展开信笺</p>
    <div class="env-wrap"><button id="env" class="env" type="button" aria-label="拆开信封"><span class="flap"></span><span class="wax">✦</span></button></div>
  </section>
  <section id="s-read" class="hidden">
    <div id="meta" class="letter-meta"></div>
    <div id="body" class="letter-text"></div>
    <div id="ph-wrap" class="photo hidden"><img id="ph" alt="我们的合照" /></div>
    <div id="sign" class="sign"></div>
  </section>
</main>
<script>
(()=>{
  const c=document.getElementById('snow'),x=c.getContext('2d');let w,h;
  const f=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*2.5,v:.0005+Math.random()*.0012}));
  const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener('resize',rs);
  (function loop(){x.clearRect(0,0,w,h);x.fillStyle='rgba(255,244,225,.65)';for(const p of f){p.y+=p.v;p.x+=Math.sin(p.y*12)*.0002;if(p.y>1){p.y=0;p.x=Math.random()}x.beginPath();x.arc(p.x*w,p.y*h,p.r,0,Math.PI*2);x.fill()}requestAnimationFrame(loop)})();
  const payload=JSON.parse(document.getElementById('${PAYLOAD_ID}').textContent);
  const b2u=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
  let data=null;
  const unlock=async()=>{
    const pw=document.getElementById('pw').value.trim(),err=document.getElementById('err');
    if(!pw){err.textContent='请输入密码';return}
    err.textContent='正在解锁…';
    try{
      const k0=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
      const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b2u(payload.salt),iterations:${PBKDF2_ITERS},hash:'SHA-256'},k0,{name:'AES-GCM',length:256},false,['decrypt']);
      const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b2u(payload.iv)},k,b2u(payload.ciphertext));
      data=JSON.parse(new TextDecoder().decode(pt));
      err.textContent='';
      document.getElementById('s-lock').classList.add('hidden');
      document.getElementById('s-open').classList.remove('hidden');
    }catch{err.textContent='密码好像不对哦，再想想你们的纪念日吧。'}
  };
  document.getElementById('go').onclick=unlock;
  document.getElementById('pw').onkeydown=e=>{if(e.key==='Enter')unlock()};
  document.getElementById('env').onclick=function(){
    this.classList.add('open');
    setTimeout(()=>{
      document.getElementById('s-open').classList.add('hidden');
      document.getElementById('s-read').classList.remove('hidden');
      document.getElementById('meta').textContent=data.to?'To · '+data.to:'写给最想见的人';
      document.getElementById('body').textContent=data.text||'';
      document.getElementById('sign').textContent=data.from?'—— '+data.from:'';
      if(data.photo){document.getElementById('ph').src=data.photo;document.getElementById('ph-wrap').classList.remove('hidden')}
    },900);
  };
})();
<\/script>
</body>
</html>`;
}

// ---------------- UI Controller ----------------
export function initKeepsakeController({ getBox3D, onToast, onDiscoverEgg, onOpenChange }) {
  const panel = document.getElementById('ks-panel');
  if (!panel) return null;

  const btnClose = document.getElementById('ks-close');
  const form = document.getElementById('ks-form');
  const inpTo = document.getElementById('ks-to');
  const inpFrom = document.getElementById('ks-from');
  const inpPass = document.getElementById('ks-pass');
  const inpHint = document.getElementById('ks-hint');
  const inpText = document.getElementById('ks-text');
  const inpPhoto = document.getElementById('ks-photo');
  const btnClearPhoto = document.getElementById('ks-clear-photo');
  const thumbImg = document.getElementById('ks-thumb-img');
  const thumbEmpty = document.getElementById('ks-thumb-empty');
  const statusEl = document.getElementById('ks-status');
  const btnSave = document.getElementById('ks-save');
  const btnPreview = document.getElementById('ks-preview');
  const btnPack = document.getElementById('ks-pack');
  const btnImport = document.getElementById('ks-import');
  const inpImport = document.getElementById('ks-import-file');

  const lockSec = document.getElementById('ks-sec-lock');
  const lockHint = document.getElementById('ks-lock-hint');
  const lockPass = document.getElementById('ks-lock-pass');
  const btnUnlock = document.getElementById('ks-unlock');
  const btnBackCompose = document.getElementById('ks-back-compose');

  const openSec = document.getElementById('ks-sec-open');
  const btnEnv = document.getElementById('ks-envelope');
  const trayPhoto = document.getElementById('ks-tray-photo');
  const trayImg = document.getElementById('ks-tray-img');

  const readSec = document.getElementById('ks-sec-read');
  const readCanvas = document.getElementById('ks-page-canvas');
  const pgPrev = document.getElementById('ks-pg-prev');
  const pgNext = document.getElementById('ks-pg-next');
  const pgNum = document.getElementById('ks-pg-num');
  const chkPhoto = document.getElementById('ks-include-photo');
  const btnSaveCard = document.getElementById('ks-save-card');
  const btnEditAgain = document.getElementById('ks-edit-again');

  const state = {
    isOpen: false,
    mode: 'compose',
    photoData: null,
    importedBox: null,
    readData: null,
    pages: [['']],
    pageIdx: 0
  };

  function setStatus(msg) {
    statusEl.textContent = msg || '';
  }

  function updateThumb() {
    if (state.photoData) {
      thumbImg.src = state.photoData;
      thumbImg.hidden = false;
      thumbEmpty.hidden = true;
      btnClearPhoto.hidden = false;
      const b3d = getBox3D && getBox3D();
      if (b3d) b3d.setPhoto(state.photoData);
    } else {
      thumbImg.hidden = true;
      thumbEmpty.hidden = false;
      btnClearPhoto.hidden = true;
      const b3d = getBox3D && getBox3D();
      if (b3d) b3d.setPhoto(null);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    panel.dataset.mode = mode;
    form.hidden = mode !== 'compose';
    lockSec.hidden = mode !== 'locked';
    openSec.hidden = mode !== 'opening';
    readSec.hidden = mode !== 'read';
    setStatus('');
    if (mode === 'read') renderReadPage();
  }

  function openPanel(mode) {
    state.isOpen = true;
    panel.hidden = false;
    setMode(mode || (state.importedBox ? 'locked' : 'compose'));
    if (onDiscoverEgg) onDiscoverEgg('heartbox');
    if (onOpenChange) onOpenChange(true);
  }

  function closePanel() {
    state.isOpen = false;
    panel.hidden = true;
    if (onOpenChange) onOpenChange(false);
  }

  function currentDraftObj() {
    return {
      to: inpTo.value.trim(),
      from: inpFrom.value.trim(),
      hint: inpHint.value.trim(),
      text: inpText.value.trim() || DEFAULT_LETTER,
      photo: state.photoData
    };
  }

  function enterReader(data) {
    state.readData = data;
    state.pages = paginateLetter(data.text || DEFAULT_LETTER);
    state.pageIdx = 0;
    chkPhoto.checked = !!data.photo;
    chkPhoto.disabled = !data.photo;
    const b3d = getBox3D && getBox3D();
    if (data.photo && b3d) b3d.setPhoto(data.photo);
    setMode('read');
  }

  function renderReadPage() {
    const d = state.readData || currentDraftObj();
    const includePhoto = !!d.photo && chkPhoto.checked;
    const total = state.pages.length + (includePhoto ? 1 : 0);
    state.pageIdx = Math.max(0, Math.min(total - 1, state.pageIdx));
    pgNum.textContent = `${state.pageIdx + 1} / ${total}`;
    pgPrev.disabled = state.pageIdx === 0;
    pgNext.disabled = state.pageIdx >= total - 1;

    const onPhotoPage = includePhoto && state.pageIdx === state.pages.length;
    if (onPhotoPage) {
      const img = new Image();
      img.onload = () => drawParchmentPage(readCanvas, [], { to: d.to, from: d.from, hasPhoto: true }, state.pageIdx + 1, total, img);
      img.src = d.photo;
    } else {
      drawParchmentPage(readCanvas, state.pages[state.pageIdx] || [''], { to: d.to, from: d.from, hasPhoto: includePhoto }, state.pageIdx + 1, total, null);
    }
  }

  // Load saved draft on startup
  loadDraft().then((saved) => {
    if (saved) {
      inpTo.value = saved.to || '';
      inpFrom.value = saved.from || '';
      inpHint.value = saved.hint || '';
      inpText.value = saved.text || DEFAULT_LETTER;
      state.photoData = saved.photo || null;
      updateThumb();
    } else {
      inpText.value = DEFAULT_LETTER;
    }
  });

  // Check if page itself contains an embedded keepsake payload
  const embeddedEl = document.getElementById(PAYLOAD_ID);
  if (embeddedEl && embeddedEl.textContent.trim()) {
    try {
      state.importedBox = JSON.parse(embeddedEl.textContent);
      lockHint.textContent = state.importedBox.hint ? `提示：${state.importedBox.hint}` : '';
    } catch { /* ignore */ }
  }

  btnClose.addEventListener('click', closePanel);

  inpPhoto.addEventListener('change', async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    try {
      setStatus('正在优化合照尺寸…');
      state.photoData = await resizePhotoToDataUrl(f);
      updateThumb();
      setStatus('合照已放入爱心盒盖内！');
    } catch (e) {
      setStatus(e.message);
    }
    ev.target.value = '';
  });

  btnClearPhoto.addEventListener('click', () => {
    state.photoData = null;
    updateThumb();
    setStatus('已移除合照。');
  });

  btnSave.addEventListener('click', async () => {
    const d = currentDraftObj();
    await saveDraft(d);
    if (onToast) onToast('💌 爱心密码盒草稿已保存在本地浏览器');
    setStatus('已保存！点击「预览信笺」或「打包送给对方」。');
  });

  btnPreview.addEventListener('click', () => {
    const d = currentDraftObj();
    if (d.photo) {
      trayImg.src = d.photo;
      trayPhoto.hidden = false;
    } else {
      trayPhoto.hidden = true;
    }
    btnEnv.classList.remove('is-opening');
    state.readData = d;
    setMode('opening');
  });

  btnEnv.addEventListener('click', () => {
    btnEnv.classList.add('is-opening');
    setTimeout(() => enterReader(state.readData || currentDraftObj()), 850);
  });

  btnPack.addEventListener('click', async () => {
    const pass = inpPass.value.trim();
    if (!pass) {
      setStatus('请先设置一个纪念日密码（例如 1225）再打包。');
      inpPass.focus();
      return;
    }
    const d = currentDraftObj();
    btnPack.disabled = true;
    setStatus('正在用 AES-256 加密信件与合照…');
    try {
      await saveDraft(d);
      const encrypted = await encryptPayload(d, pass);
      encrypted.hint = d.hint;
      const html = buildStandaloneGiftHtml(encrypted, d.hint);
      const file = new File([html], '送给你的圣诞爱心密码盒.html', { type: 'text/html' });
      downloadBlob(file);
      setStatus('已生成「送给你的圣诞爱心密码盒.html」，发给对方并用密码拆开吧！');
      if (onToast) onToast('🎁 加密爱心盒 HTML 已生成下载');
    } catch (e) {
      setStatus(e.message || '打包失败');
    } finally {
      btnPack.disabled = false;
    }
  });

  btnImport.addEventListener('click', () => inpImport.click());
  inpImport.addEventListener('change', async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    try {
      const txt = await f.text();
      let obj = null;
      const m = txt.match(/<script[^>]*id="winter-parlour-letter-v1"[^>]*>([\s\S]*?)<\/script>/i);
      if (m) obj = JSON.parse(m[1]);
      else obj = JSON.parse(txt);
      if (!obj || !obj.salt || !obj.iv || !obj.ciphertext) throw new Error('无效的爱心盒文件。');
      state.importedBox = obj;
      lockHint.textContent = obj.hint ? `密码提示：${obj.hint}` : '';
      lockPass.value = '';
      setMode('locked');
      setStatus('已读取加密礼物文件，请输入密码解锁。');
    } catch (e) {
      setStatus(e.message || '读取礼物文件失败');
    }
    ev.target.value = '';
  });

  btnUnlock.addEventListener('click', async () => {
    const pass = lockPass.value.trim();
    if (!pass) { setStatus('请输入密码。'); lockPass.focus(); return; }
    if (!state.importedBox) return;
    setStatus('正在解密…');
    try {
      const data = await decryptPayload(state.importedBox, pass);
      state.readData = data;
      if (data.photo) { trayImg.src = data.photo; trayPhoto.hidden = false; }
      else trayPhoto.hidden = true;
      btnEnv.classList.remove('is-opening');
      setMode('opening');
      if (onToast) onToast('💝 解锁成功！轻点信封火漆印拆信吧');
    } catch {
      setStatus('密码不太对哦，再回忆一下你们约定的暗号吧。');
    }
  });
  lockPass.addEventListener('keydown', (e) => { if (e.key === 'Enter') btnUnlock.click(); });
  btnBackCompose.addEventListener('click', () => setMode('compose'));

  pgPrev.addEventListener('click', () => { state.pageIdx--; renderReadPage(); });
  pgNext.addEventListener('click', () => { state.pageIdx++; renderReadPage(); });
  chkPhoto.addEventListener('change', () => { state.pageIdx = 0; renderReadPage(); });
  btnEditAgain.addEventListener('click', () => setMode('compose'));

  btnSaveCard.addEventListener('click', async () => {
    const d = state.readData || currentDraftObj();
    const includePhoto = !!d.photo && chkPhoto.checked;
    const total = state.pages.length + (includePhoto ? 1 : 0);
    btnSaveCard.disabled = true;
    setStatus('正在渲染高清信笺图片…');
    try {
      let photoImg = null;
      if (includePhoto) {
        photoImg = await new Promise((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = d.photo;
        });
      }
      const c = document.createElement('canvas');
      const files = [];
      for (let p = 0; p < total; p++) {
        const isPhoto = includePhoto && p === state.pages.length;
        drawParchmentPage(c, isPhoto ? [] : state.pages[p], { to: d.to, from: d.from, hasPhoto: includePhoto }, p + 1, total, isPhoto ? photoImg : null);
        const blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('生成图片失败'))), 'image/png'));
        const suffix = total === 1 ? '' : `-${String(p + 1).padStart(2, '0')}`;
        files.push(new File([blob], `冬夜情书${suffix}.png`, { type: 'image/png' }));
      }
      const out = await zipFiles(files);
      downloadBlob(out);
      setStatus(files.length > 1 ? `已打包保存 ${files.length} 页信笺 ZIP！` : '已保存高清信笺 PNG！');
      if (onToast) onToast('🖼️ 信笺图片已导出保存');
    } catch (e) {
      setStatus(e.message || '导出失败');
    } finally {
      btnSaveCard.disabled = false;
    }
  });

  return {
    open: openPanel,
    close: closePanel,
    syncPhoto3D: () => {
      const b3d = getBox3D && getBox3D();
      if (b3d) b3d.setPhoto(state.photoData);
    },
    toggle: () => (state.isOpen ? closePanel() : openPanel()),
    get isOpen() { return state.isOpen; }
  };
}
