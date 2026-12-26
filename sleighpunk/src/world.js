import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const FLIGHT_ALTITUDE_OFFSET = 4;

const SIGN_DATA = [
  { text: 'NOEL', color: '#00e1ff', shape: 'tall' },
  { text: 'XMAS 2099', color: '#ff2a4b', shape: 'megaTall' },
  { text: 'HO-HO-HO', color: '#ff2a9d', shape: 'wide' },
  { text: 'NORTH POLE', color: '#00e1ff', shape: 'wide' },
  { text: 'KRINGLE', color: '#ff9922', shape: 'megaTall' },
  { text: 'FROST', color: '#5ce1ff', shape: 'tall' },
  { text: 'EGGNOG', color: '#ffaa22', shape: 'small' },
  { text: 'CYBER SNOW', color: '#ff2a9d', shape: 'tall' },
  { text: 'TOY SHOP', color: '#2dff9a', shape: 'wide' },
  { text: '2099', color: '#ff2a4b', shape: 'small' },
  { text: 'OPEN', color: '#2dff9a', shape: 'small' },
  { text: 'NOEL', color: '#ff2a4b', shape: 'wide' },
  { text: 'BELLS', color: '#ffaa22', shape: 'wide' },
  { text: 'SLEIGH', color: '#00e1ff', shape: 'wide' },
  { text: 'JINGLE', color: '#ff2a9d', shape: 'wide' },
  { text: 'GIFTS', color: '#2dff9a', shape: 'small' },
  { text: 'STAR', color: '#ff9922', shape: 'tall' },
  { text: 'CANDY CANE', color: '#ff2a4b', shape: 'wide' },
  { text: 'REINDEER', color: '#5ce1ff', shape: 'megaTall' },
];

function createNeonSignTexture(label, accent, shape) {
  const canvas = document.createElement('canvas');
  if (shape === 'megaTall') {
    canvas.width = 148;
    canvas.height = 560;
  } else if (shape === 'tall') {
    canvas.width = 116;
    canvas.height = 420;
  } else if (shape === 'wide') {
    canvas.width = 420;
    canvas.height = 124;
  } else {
    canvas.width = 240;
    canvas.height = 112;
  }
  const ctx = canvas.getContext('2d');

  // Crisp dark backing
  ctx.fillStyle = '#080611';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle dark scanline sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  // Bold glowing double-tube border
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 16;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 2;
  ctx.shadowBlur = 4;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.restore();

  // Inner thin accent frame
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
  ctx.restore();

  // Crisp glowing text
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;

  if (shape === 'megaTall' || shape === 'tall') {
    const chars = label.replace(/\s+/g, '');
    const fontSize = shape === 'megaTall' ? 38 : 34;
    ctx.font = `900 ${fontSize}px "Orbitron", "Segoe UI", sans-serif`;
    const step = (canvas.height - 64) / chars.length;
    for (let i = 0; i < chars.length; i++) {
      const cy = 34 + i * step + step * 0.5;
      ctx.fillText(chars[i], canvas.width / 2, cy);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.45;
      ctx.fillText(chars[i], canvas.width / 2, cy);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 1;
    }
  } else {
    const fontSize = shape === 'wide' ? (label.length > 8 ? 38 : 46) : 34;
    ctx.font = `900 ${fontSize}px "Orbitron", "Segoe UI", sans-serif`;
    ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 2);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.4;
    ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 2);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChristmasIconTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#080611';
  ctx.fillRect(0, 0, 256, 256);

  // Layer a soft glow, colored tube, and bright glass core for each stroke.
  function neon(color, path, fill = false) {
    ctx.save();
    ctx.beginPath();
    path();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.lineWidth = 6;
    if (fill) {
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.stroke();
    ctx.shadowBlur = 3;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff4df';
    ctx.stroke();
    ctx.restore();
  }

  if (kind === 'bells') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(128 + side * 37, 139);
      ctx.rotate(-side * 0.36);
      neon('#ffbe3b', () => {
        ctx.moveTo(-34, 23);
        ctx.quadraticCurveTo(-23, 10, -23, -13);
        ctx.bezierCurveTo(-22, -42, 22, -42, 23, -13);
        ctx.quadraticCurveTo(23, 10, 34, 23);
        ctx.quadraticCurveTo(0, 34, -34, 23);
        ctx.closePath();
      });
      neon('#ffbe3b', () => {
        ctx.arc(0, 33, 8, 0, Math.PI);
      });
      ctx.restore();
    }
    neon('#ff2a4b', () => {
      ctx.moveTo(128, 88);
      ctx.bezierCurveTo(104, 57, 86, 65, 91, 86);
      ctx.quadraticCurveTo(104, 100, 128, 88);
      ctx.bezierCurveTo(152, 57, 170, 65, 165, 86);
      ctx.quadraticCurveTo(152, 100, 128, 88);
      ctx.moveTo(121, 94); ctx.lineTo(108, 116); ctx.lineTo(123, 109);
      ctx.moveTo(135, 94); ctx.lineTo(148, 116); ctx.lineTo(133, 109);
    });
  } else if (kind === 'holly') {
    for (const angle of [-0.95, 0.95, Math.PI]) {
      ctx.save();
      ctx.translate(128, 129);
      ctx.rotate(angle);
      neon('#2dff9a', () => {
        ctx.moveTo(0, 5);
        ctx.quadraticCurveTo(-10, -14, -29, -22);
        ctx.quadraticCurveTo(-14, -30, -27, -45);
        ctx.quadraticCurveTo(-10, -48, 0, -76);
        ctx.quadraticCurveTo(10, -48, 27, -45);
        ctx.quadraticCurveTo(14, -30, 29, -22);
        ctx.quadraticCurveTo(10, -14, 0, 5);
        ctx.closePath();
        ctx.moveTo(0, 2); ctx.lineTo(0, -57);
      });
      ctx.restore();
    }
    for (const [x, y] of [[116, 124], [140, 124], [128, 144]]) {
      neon('#ff2a4b', () => ctx.arc(x, y, 9, 0, Math.PI * 2), true);
    }
  } else if (kind === 'sleigh') {
    neon('#00f0ff', () => {
      ctx.moveTo(45, 109);
      ctx.quadraticCurveTo(57, 145, 91, 154);
      ctx.quadraticCurveTo(139, 166, 177, 139);
      ctx.quadraticCurveTo(194, 124, 196, 92);
      ctx.quadraticCurveTo(180, 114, 152, 119);
      ctx.lineTo(96, 119);
      ctx.quadraticCurveTo(86, 91, 60, 88);
      ctx.quadraticCurveTo(72, 102, 75, 115);
      ctx.lineTo(45, 109);
      ctx.moveTo(88, 155); ctx.lineTo(82, 176);
      ctx.moveTo(155, 153); ctx.lineTo(160, 175);
    });
    neon('#ff2a85', () => {
      ctx.moveTo(43, 176);
      ctx.quadraticCurveTo(99, 189, 172, 179);
      ctx.quadraticCurveTo(195, 176, 205, 153);
      ctx.moveTo(92, 132); ctx.quadraticCurveTo(130, 143, 164, 126);
    });
  } else if (kind === 'snowflake') {
    neon('#a9edff', () => {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const x = Math.cos(a), y = Math.sin(a);
        ctx.moveTo(128, 128);
        ctx.lineTo(128 + x * 75, 128 + y * 75);
        for (const length of [43, 58]) {
          const bx = 128 + x * length, by = 128 + y * length;
          for (const turn of [-1, 1]) {
            const branch = a + turn * Math.PI / 3;
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(branch) * 19, by + Math.sin(branch) * 19);
          }
        }
      }
    });
  } else if (kind === 'gift') {
    neon('#ff2a4b', () => {
      ctx.rect(66, 112, 124, 78);
      ctx.rect(59, 94, 138, 22);
    });
    neon('#ffbe3b', () => {
      ctx.moveTo(115, 96); ctx.lineTo(115, 190);
      ctx.moveTo(141, 96); ctx.lineTo(141, 190);
      ctx.moveTo(128, 94);
      ctx.bezierCurveTo(78, 94, 83, 58, 101, 64);
      ctx.quadraticCurveTo(116, 67, 128, 94);
      ctx.bezierCurveTo(178, 94, 173, 58, 155, 64);
      ctx.quadraticCurveTo(140, 67, 128, 94);
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createGlowSpillTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.36)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

const WALL_BASE_COLORS = ['#161524', '#1a182b', '#1d1c30', '#181928'];

function createWindowTextures(seedOffset = 0) {
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = 256;
  albedoCanvas.height = 512;
  const aCtx = albedoCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = 256;
  emissiveCanvas.height = 512;
  const eCtx = emissiveCanvas.getContext('2d');

  const baseHex = WALL_BASE_COLORS[seedOffset % WALL_BASE_COLORS.length];
  aCtx.fillStyle = baseHex;
  aCtx.fillRect(0, 0, 256, 512);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  // Subtle concrete floor bands & vertical seams
  for (let y = 0; y < 512; y += 32) {
    aCtx.fillStyle = (y / 32 + seedOffset) % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
    aCtx.fillRect(0, y, 256, 16);
  }
  aCtx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 0; x < 256; x += 64) {
    aCtx.fillRect(x, 0, 2, 512);
  }

  // Continuous office floors, divided into suites by dark mullions.
  const hash = (a, b) => {
    const n = Math.sin((a * 43.17 + b * 29.31 + seedOffset * 17.7) * 12.9898) * 43758.5453;
    return n - Math.floor(n);
  };
  const floorH = 16, bayW = 8;
  const lights = ['255, 191, 112', '255, 224, 171', '111, 211, 231', '190, 222, 255'];
  for (let floor = 0; floor < 32; floor++) {
    const y = floor * floorH;
    const occupied = hash(floor, 91) > 0.27;
    aCtx.fillStyle = '#101522';
    aCtx.fillRect(0, y + 3, 256, 10);
    aCtx.fillStyle = 'rgba(124, 148, 179, 0.12)';
    aCtx.fillRect(0, y + 14, 256, 1);
    for (let suite = 0; suite < 8; suite++) {
      const zone = hash(floor * 3, suite + 20);
      if (!occupied || zone < 0.32) continue;
      const rgb = lights[Math.floor(hash(floor + 9, suite + 4) * lights.length)];
      for (let bay = 0; bay < 4; bay++) {
        if (hash(floor + bay * 7, suite * 4 + bay) < 0.12) continue;
        const x = suite * 32 + bay * bayW + 1;
        const intensity = 0.32 + hash(floor * 5 + bay, suite + 8) * 0.38;
        const color = `rgba(${rgb}, ${intensity.toFixed(2)})`;
        aCtx.fillStyle = color;
        eCtx.fillStyle = color;
        aCtx.fillRect(x, y + 4, 6, 8);
        eCtx.fillRect(x, y + 4, 6, 8);
        // Window transoms and blinds break up long strips of light.
        aCtx.fillStyle = 'rgba(15, 21, 32, 0.4)';
        aCtx.fillRect(x, y + 9, 6, 1);
        eCtx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        eCtx.fillRect(x, y + 9, 6, 1);
      }
    }
  }
  for (let x = 0; x < 256; x += 32) {
    aCtx.fillStyle = '#0b101d';
    aCtx.fillRect(x, 0, 3, 512);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(x, 0, 3, 512);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

function createCrescentMoonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 40, 128, 128, 120);
  grad.addColorStop(0, 'rgba(180, 235, 255, 0.32)');
  grad.addColorStop(1, 'rgba(180, 235, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 66, 0, Math.PI * 2);
  ctx.fillStyle = '#e8f7ff';
  ctx.fill();

  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(154, 114, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(235, 248, 255, 1)');
  grad.addColorStop(0.45, 'rgba(180, 235, 255, 0.65)');
  grad.addColorStop(1, 'rgba(180, 235, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  return new THREE.CanvasTexture(canvas);
}

export function createWorld(scene) {
  const bgColor = new THREE.Color(0x050a1a);
  scene.background = bgColor;
  scene.fog = new THREE.FogExp2(0x050a1a, 0.0095);

  const hemi = new THREE.HemisphereLight(0x6e7fc2, 0x221533, 1.38);
  scene.add(hemi);

  const dirLight = new THREE.DirectionalLight(0xaac4ea, 1.28);
  dirLight.position.set(14, 30, 16);
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0xff2a6d, 0.56);
  rimLight.position.set(-18, 12, -16);
  scene.add(rimLight);

  const cityBounceLight = new THREE.DirectionalLight(0x28b8ff, 0.36);
  cityBounceLight.position.set(16, -6, -12);
  scene.add(cityBounceLight);

  // Crisp glowing crescent moon high in the distance
  const moonMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({
      map: createCrescentMoonTexture(),
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      fog: false,
    })
  );
  moonMesh.position.set(32, 40, -195);
  scene.add(moonMesh);

  const buildingMaterials = [0, 1, 2, 3].map((seed) => {
    const { map, emissiveMap } = createWindowTextures(seed);
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map,
      emissive: 0xffffff,
      emissiveMap,
      emissiveIntensity: 0.65,
      roughness: 0.85,
      metalness: 0.14,
    });
  });

  // Roofs have their own concrete finish, with no facade/window map.
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = roofCanvas.height = 256;
  const roofCtx = roofCanvas.getContext('2d');
  roofCtx.fillStyle = '#e8e8e8';
  roofCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = (i * 73 + Math.floor(i / 17) * 19) % 256;
    const y = (i * 127 + Math.floor(i / 11) * 31) % 256;
    roofCtx.fillStyle = i % 2 ? 'rgba(70,70,70,0.11)' : 'rgba(255,255,255,0.18)';
    roofCtx.fillRect(x, y, 1, 1);
  }
  roofCtx.fillStyle = 'rgba(45,45,45,0.16)';
  for (let p = 0; p < 256; p += 64) {
    roofCtx.fillRect(p, 0, 2, 256);
    roofCtx.fillRect(0, p, 256, 2);
  }
  const roofMap = new THREE.CanvasTexture(roofCanvas);
  roofMap.wrapS = roofMap.wrapT = THREE.RepeatWrapping;
  const roofSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0x111622, map: roofMap, roughness: 0.92, metalness: 0.1,
  });
  const faceMaterials = new WeakMap();
  function withRoofMaterial(wall) {
    if (!faceMaterials.has(wall)) {
      faceMaterials.set(wall, [wall, wall, roofSurfaceMat, roofSurfaceMat, wall, wall]);
    }
    return faceMaterials.get(wall);
  }

  const roundBuildingMaterials = buildingMaterials.map((material) => {
    const round = material.clone();
    round.map = material.map.clone();
    round.emissiveMap = material.emissiveMap.clone();
    round.map.repeat.x = round.emissiveMap.repeat.x = 3;
    return round;
  });
  const facadeLightMats = [0x38879c, 0x80576d, 0x807253].map((color) => new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.7, roughness: 0.85,
  }));
  const edgeTrimMat = new THREE.MeshStandardMaterial({
    color: 0x23354b, emissive: 0x15516b, emissiveIntensity: 0.3, roughness: 0.85,
  });
  const beaconMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({
    color: 0xff3344, emissive: 0xff1833, emissiveIntensity: 1, roughness: 0.4,
  }));
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const detailTransform = new THREE.Object3D();

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x181628,
    roughness: 0.85,
    metalness: 0.16,
  });

  const snowBlobGeo = new THREE.SphereGeometry(1, 8, 6);
  const snowBlobMat = new THREE.MeshStandardMaterial({ color: 0xdce8f5, roughness: 0.92, metalness: 0 });
  const snowTransform = new THREE.Object3D();
  const snowJitter = () => 0.8 + Math.random() * 0.4;

  // Batch each cluster into one draw call, sharing the sphere and material everywhere.
  function addSnowBlobs(parent, blobs, tracking = null) {
    const mesh = new THREE.InstancedMesh(snowBlobGeo, snowBlobMat, blobs.length);
    let topY = -Infinity;
    blobs.forEach(([x, y, z, sx, sy, sz, tilt = 0, yaw = 0], i) => {
      snowTransform.position.set(x, y, z);
      snowTransform.scale.set(sx, sy, sz);
      snowTransform.rotation.set(0, yaw, tilt);
      snowTransform.updateMatrix();
      mesh.setMatrixAt(i, snowTransform.matrix);
      topY = Math.max(topY, y + Math.max(sy, sx * Math.abs(Math.sin(tilt))));
    });
    mesh.instanceMatrix.needsUpdate = true;
    parent.add(mesh);
    if (tracking) {
      tracking.mesh = mesh;
      tracking.blobs = blobs;
      tracking.matrices = mesh.instanceMatrix.array.slice();
    }
    return topY;
  }

  function addSnowLedge(parent, cx, baseY, cz, width, depth) {
    const blobs = [];
    const pillows = width > 3 && Math.random() < 0.6 ? 2 : 1;
    const split = 0.36 + Math.random() * 0.28;
    const spans = pillows === 1 ? [width] : [width * split, width * (1 - split)];
    let edge = cx - width * 0.5;
    for (const span of spans) {
      const px = edge + span * 0.5;
      blobs.push([px, baseY + 0.025, cz, span * 0.56, 0.25 + Math.random() * 0.18, depth * 0.64]);
      const puffs = 1 + Math.floor(Math.random() * 3);
      for (let j = 0; j < puffs; j++) {
        blobs.push([px + (Math.random() - 0.5) * span * 0.85, baseY + 0.01,
          cz + (Math.random() - 0.5) * depth * 0.45, span * (0.13 + Math.random() * 0.13),
          0.13 + Math.random() * 0.12, depth * 0.42]);
      }
      if (Math.random() < 0.65) {
        blobs.push([px + (Math.random() - 0.5) * span * 0.6, baseY - 0.10, cz + depth * 0.44,
          Math.min(span * 0.11, 0.14), 0.13 + Math.random() * 0.15, depth * 0.22]);
      }
      edge += span;
    }
    return addSnowBlobs(parent, blobs);
  }

  function addDriftSnowCap(parent, cx, baseY, cz, width, depth, height = 0.55, round = false, trackSnow = false) {
    const blobs = [];
    const coverage = Math.random();
    const thin = coverage < 0.18;
    const count = thin ? 1 : coverage < 0.48 ? 1 + Math.floor(Math.random() * 2) : 4 + Math.floor(Math.random() * 2);
    const phase = Math.random();
    const centerClearance = Math.min(3.3, Math.min(width, depth) * 0.26);
    for (let i = 0; i < count; i++) {
      // Sample different positions around the perimeter, with a little spacing jitter.
      const t = (phase + (i + (Math.random() - 0.5) * 0.55) / count + 1) % 1;
      const inset = 0.34 + Math.random() * 0.12;
      let dx, dz;
      if (round) {
        dx = Math.cos(t * Math.PI * 2) * width * inset;
        dz = Math.sin(t * Math.PI * 2) * depth * inset;
      } else {
        const edge = Math.floor(t * 4);
        const along = (t * 4 - edge) * 2 - 1;
        dx = (edge === 0 ? inset : edge === 2 ? -inset : along * inset) * width;
        dz = (edge === 1 ? inset : edge === 3 ? -inset : along * inset) * depth;
      }
      const size = 0.7 + Math.random() * 0.55;
      const rx = (thin ? Math.min(Math.max(width, depth) * 0.17, 2.5) : Math.min(width * 0.15, 2.1)) * size * (0.8 + Math.random() * 0.4);
      const rz = (thin ? Math.min(Math.min(width, depth) * 0.04, 0.45) : Math.min(depth * 0.15, 2.1)) * size * (0.8 + Math.random() * 0.4);
      const ry = height * size * (0.7 + Math.random() * 0.5) * (thin ? 0.45 : 1);
      const yaw = thin
        ? (round ? -t * Math.PI * 2 - Math.PI / 2 : Math.floor(t * 4) % 2 === 0 ? Math.PI / 2 : 0) + (Math.random() - 0.5) * 0.2
        : Math.random() * Math.PI * 2;
      // Shrink any mound that would reach the central landing pad.
      const distance = Math.hypot(dx, dz);
      const fit = Math.min(1, Math.max(0.15, (distance - centerClearance) / (Math.hypot(rx, rz) * 1.5)));
      const blobCount = thin ? 2 : 2 + Math.floor(Math.random() * 4);
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      blobs.push([cx + dx, baseY + 0.04, cz + dz, rx * fit, ry, rz * fit, 0, yaw]);
      for (let j = 1; j < blobCount; j++) {
        const a = Math.random() * Math.PI * 2;
        const ox = Math.cos(a) * rx * fit * 0.65;
        const oz = Math.sin(a) * rz * fit * 0.65;
        blobs.push([cx + dx + ox * cos + oz * sin, baseY + 0.02, cz + dz - ox * sin + oz * cos,
          rx * fit * (0.36 + Math.random() * 0.25), ry * (0.4 + Math.random() * 0.4),
          rz * fit * (0.36 + Math.random() * 0.25), 0, yaw + Math.random() * 0.8]);
      }
    }
    const tracking = trackSnow ? {} : null;
    const topY = addSnowBlobs(parent, blobs, tracking);
    return { topY, centerY: baseY, tracking };
  }

  function addFlushSnowSheet(parent, cx, baseY, cz, width, depth, thickness = 0.22) {
    const blobs = [[cx, baseY, cz, width * 0.36, thickness * 1.5, depth * 0.38]];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      blobs.push([cx + Math.cos(a) * width * 0.28, baseY - 0.01, cz + Math.sin(a) * depth * 0.28,
        width * 0.23, thickness * snowJitter(), depth * 0.23]);
    }
    addSnowBlobs(parent, blobs);
  }

  function addRoofParapet(parent, cx, baseY, cz, width, depth, round = false) {
    const walls = [];
    const caps = [];
    function section(x, z, length, yaw) {
      walls.push([x, baseY + 0.17, z, length, 0.34, 0.16, yaw]);
      caps.push([x, baseY + 0.36, z, length + 0.035, 0.055, 0.21, yaw]);
    }
    const inset = 0.22;
    if (round) {
      const radius = Math.min(width, depth) * 0.5 - inset;
      const segments = 24;
      for (let i = 0; i < segments; i++) {
        if (i === 5 || i === 17) continue;
        const a = i * Math.PI * 2 / segments;
        const b = (i + 1) * Math.PI * 2 / segments;
        const x1 = Math.cos(a) * radius, z1 = Math.sin(a) * radius;
        const x2 = Math.cos(b) * radius, z2 = Math.sin(b) * radius;
        section(cx + (x1 + x2) / 2, cz + (z1 + z2) / 2,
          Math.hypot(x2 - x1, z2 - z1), -Math.atan2(z2 - z1, x2 - x1));
      }
    } else {
      const w = Math.max(0.5, width - inset * 2);
      const d = Math.max(0.5, depth - inset * 2);
      section(cx, cz - d / 2, w, 0);
      section(cx, cz + d / 2, w, 0);
      section(cx - w / 2, cz, d, Math.PI / 2);
      // Leave an access gap on one side.
      const gap = Math.min(1.2, d * 0.22);
      const span = (d - gap) * 0.5;
      section(cx + w / 2, cz - (gap + span) * 0.5, span, Math.PI / 2);
      section(cx + w / 2, cz + (gap + span) * 0.5, span, Math.PI / 2);
    }
    for (const [parts, material] of [[walls, roofSurfaceMat], [caps, metalDetailMat]]) {
      const mesh = new THREE.InstancedMesh(unitBox, material, parts.length);
      parts.forEach(([x, y, z, sx, sy, sz, yaw], i) => {
        detailTransform.position.set(x, y, z);
        detailTransform.scale.set(sx, sy, sz);
        detailTransform.rotation.set(0, yaw, 0);
        detailTransform.updateMatrix();
        mesh.setMatrixAt(i, detailTransform.matrix);
      });
      parent.add(mesh);
    }
    detailTransform.rotation.set(0, 0, 0);
  }

  const metalDetailMat = new THREE.MeshStandardMaterial({
    color: 0x20253a,
    roughness: 0.56,
    metalness: 0.65,
  });

  const cyanAccentMat = new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.55,
  });
  const crimsonAccentMat = new THREE.MeshStandardMaterial({
    color: 0xff2a4b,
    emissive: 0xff2a4b,
    emissiveIntensity: 1.55,
  });
  const emeraldAccentMat = new THREE.MeshStandardMaterial({
    color: 0x2dff9a,
    emissive: 0x2dff9a,
    emissiveIntensity: 1.45,
  });
  const goldStarMat = new THREE.MeshStandardMaterial({
    color: 0xffd15c,
    emissive: 0xffaa22,
    emissiveIntensity: 2.0,
  });

  const ornamentCableMat = new THREE.MeshStandardMaterial({ color: 0x171521, roughness: 0.8 });
  const ornamentMats = [0xff2546, 0x00e1ff, 0xffbb36].map((color) => new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 1.8, roughness: 0.22, metalness: 0.3,
  }));
  const ornamentGeo = new THREE.SphereGeometry(1, 12, 10);
  const ornamentCapGeo = new THREE.CylinderGeometry(0.10, 0.12, 0.15, 8);

  // Holographic wireframe Christmas tree builder
  const treeWireCyanMat = new THREE.MeshBasicMaterial({
    color: 0x00e1ff,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
  });
  const treeWireGreenMat = new THREE.MeshBasicMaterial({
    color: 0x2dff9a,
    wireframe: true,
    transparent: true,
    opacity: 0.78,
  });

  function addNeonXmasTree(parent, x, baseY, z, scale = 1.0, useMagentaStar = false) {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.scale.setScalar(scale);

    const tierMat = Math.random() < 0.5 ? treeWireGreenMat : treeWireCyanMat;
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.3, 8, 2), tierMat);
    cone1.position.y = 1.25;
    g.add(cone1);

    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.9, 8, 2), tierMat);
    cone2.position.y = 2.55;
    g.add(cone2);

    const cone3 = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.4, 8, 1), tierMat);
    cone3.position.y = 3.7;
    g.add(cone3);

    const ringMat = tierMat === treeWireGreenMat ? cyanAccentMat : emeraldAccentMat;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.04, 6, 18), ringMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.8;
    g.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 6, 16), ringMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 2.15;
    g.add(ring2);

    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      useMagentaStar ? crimsonAccentMat : goldStarMat
    );
    star.position.y = 4.6;
    g.add(star);

    parent.add(g);
  }

  const greenPadRingMat = new THREE.MeshStandardMaterial({
    color: 0x2dff9a,
    emissive: 0x2dff9a,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const greenPadFillMat = new THREE.MeshStandardMaterial({
    color: 0x2dff9a,
    emissive: 0x2dff9a,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Glow spill shared texture + sign assets
  const glowSpillTex = createGlowSpillTexture();
  const signAssets = SIGN_DATA.map((s) => ({
    ...s,
    mat: new THREE.MeshBasicMaterial({ map: createNeonSignTexture(s.text, s.color, s.shape) }),
    spillMat: new THREE.MeshBasicMaterial({
      map: glowSpillTex,
      color: new THREE.Color(s.color),
      transparent: true,
      opacity: s.shape === 'megaTall' ? 0.28 : 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  }));

  const iconBackingGeo = new THREE.BoxGeometry(3.9, 3.9, 0.28);
  const iconFaceGeo = new THREE.PlaneGeometry(3.62, 3.62);
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-1.68, -1.82);
  frameShape.lineTo(1.68, -1.82);
  frameShape.quadraticCurveTo(1.82, -1.82, 1.82, -1.68);
  frameShape.lineTo(1.82, 1.68);
  frameShape.quadraticCurveTo(1.82, 1.82, 1.68, 1.82);
  frameShape.lineTo(-1.68, 1.82);
  frameShape.quadraticCurveTo(-1.82, 1.82, -1.82, 1.68);
  frameShape.lineTo(-1.82, -1.68);
  frameShape.quadraticCurveTo(-1.82, -1.82, -1.68, -1.82);
  const framePoints = frameShape.getSpacedPoints(128);
  framePoints.pop();
  const iconFrameGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
    framePoints.map((p) => new THREE.Vector3(p.x, p.y, 0.17)), true
  ), 96, 0.045, 7, true);
  const iconAssets = [
    { kind: 'bells', color: 0xffbe3b },
    { kind: 'holly', color: 0x2dff9a },
    { kind: 'sleigh', color: 0x00f0ff },
    { kind: 'snowflake', color: 0xa9edff },
    { kind: 'gift', color: 0xff2a4b },
  ].map(({ kind, color }) => {
    const texture = createChristmasIconTexture(kind);
    return {
      face: new THREE.MeshStandardMaterial({
        map: texture, emissiveMap: texture, emissive: 0xffffff,
        emissiveIntensity: 1.6, roughness: 0.65,
      }),
      frame: new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 }),
    };
  });
  const iconCounts = { '-1': 0, '1': 1 };

  function placeIconSign(parent, faceX, side, y, z) {
    const asset = iconAssets[iconCounts[side]++ % iconAssets.length];
    const sign = new THREE.Group();
    sign.position.set(faceX - side * 3.3, y, z);
    // Aim both sides down the canyon, toward the approaching player.
    sign.rotation.y = -side * Math.PI / 3;
    sign.add(new THREE.Mesh(iconBackingGeo, metalDetailMat));
    const face = new THREE.Mesh(iconFaceGeo, asset.face);
    face.position.z = 0.145;
    sign.add(face, new THREE.Mesh(iconFrameGeo, asset.frame));
    addSnowLedge(sign, 0, 1.95, 0, 3.9, 0.28);
    parent.add(sign);

    const wall = new THREE.Vector3(faceX + side * 0.1, y, z);
    const rear = new THREE.Vector3(0, 0, -0.14).applyQuaternion(sign.quaternion).add(sign.position);
    const direction = wall.clone().sub(rear);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, direction.length(), 0.18), metalDetailMat);
    bracket.position.copy(rear).addScaledVector(direction, 0.5);
    bracket.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    parent.add(bracket);
  }

  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 480),
    new THREE.MeshStandardMaterial({ color: 0x0d0918, roughness: 0.92 })
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -18, -170);
  scene.add(street);

  // A restrained, ground-hugging wash, fading out at every edge.
  const hazeCanvas = document.createElement('canvas');
  hazeCanvas.width = 256;
  hazeCanvas.height = 128;
  const hazeCtx = hazeCanvas.getContext('2d');
  for (const [x, color] of [[64, '0, 205, 255'], [192, '255, 32, 139']]) {
    const gradient = hazeCtx.createRadialGradient(x, 64, 2, x, 64, 62);
    gradient.addColorStop(0, `rgba(${color}, 0.65)`);
    gradient.addColorStop(1, `rgba(${color}, 0)`);
    hazeCtx.fillStyle = gradient;
    hazeCtx.fillRect(0, 0, 256, 128);
  }
  const hazeTex = new THREE.CanvasTexture(hazeCanvas);
  hazeTex.colorSpace = THREE.SRGBColorSpace;
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(38, 460), new THREE.MeshBasicMaterial({
    map: hazeTex, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide,
  }));
  haze.rotation.x = -Math.PI / 2;
  haze.position.set(0, -16.3, -180);
  scene.add(haze);

  // Distant traffic uses two instanced batches rather than individual lights.
  const traffic = [-1, 1].map((side) => {
    const count = 55;
    const mesh = new THREE.InstancedMesh(unitBox, new THREE.MeshBasicMaterial({
      color: side < 0 ? 0xff3457 : 0x00c9ef, transparent: true, opacity: 0.65,
    }), count);
    const cars = Array.from({ length: count }, () => ({
      x: side * (2 + Math.random() * 13), z: -400 + Math.random() * 430,
      length: 0.8 + Math.random() * 2.8, speed: 4 + Math.random() * 8,
    }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, cars, direction: side };
  });
  function updateTraffic(dt, forwardSpeed) {
    for (const lane of traffic) {
      lane.cars.forEach((car, i) => {
        car.z += (forwardSpeed + lane.direction * car.speed) * dt;
        if (car.z > 30) car.z -= 430;
        if (car.z < -400) car.z += 430;
        detailTransform.position.set(car.x, -17.82, car.z);
        detailTransform.scale.set(0.065, 0.045, car.length);
        detailTransform.updateMatrix();
        lane.mesh.setMatrixAt(i, detailTransform.matrix);
      });
      lane.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  updateTraffic(0, 0);

  const SEGMENT_COUNT = 12;
  const SEGMENT_LEN = 34;
  const segments = [];
  const landingPads = [];
  let heroLightsPlaced = 0;

  function placeSign(parent, faceX, side, zOff, signY, signZ, sAsset, yaw = 0, allowLight = false) {
    let sw = 1.3;
    let sh = 5.4;
    if (sAsset.shape === 'megaTall') {
      sw = 2.0;
      sh = 10.5;
    } else if (sAsset.shape === 'wide') {
      sw = 4.9;
      sh = 1.5;
    } else if (sAsset.shape === 'small') {
      sw = 2.7;
      sh = 1.25;
    }

    const signGroup = new THREE.Group();
    const outOffset = sw * 0.5 + 0.9 + Math.random() * 0.7;
    signGroup.position.set(faceX - side * outOffset, signY, signZ);
    signGroup.rotation.y = yaw;

    const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.2), metalDetailMat);
    bracket.position.x = side * (sw * 0.5 + 0.55);
    signGroup.add(bracket);

    const signBox = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.24), [
      metalDetailMat,
      metalDetailMat,
      metalDetailMat,
      metalDetailMat,
      sAsset.mat,
      sAsset.mat,
    ]);
    signGroup.add(signBox);

    // Surrounding soft additive glow spill planes so nearby walls/snow catch neon color
    const spillW = sw * 2.35;
    const spillH = sh * 1.65;
    const spillPlane = new THREE.Mesh(new THREE.PlaneGeometry(spillW, spillH), sAsset.spillMat);
    spillPlane.position.z = 0.16;
    signGroup.add(spillPlane);

    const wallSpill = new THREE.Mesh(new THREE.PlaneGeometry(spillH * 0.9, spillH * 0.95), sAsset.spillMat);
    wallSpill.rotation.y = Math.PI / 2;
    wallSpill.position.x = side * (sw * 0.5 + 0.45);
    signGroup.add(wallSpill);

    // Occasional dim local PointLight on hero signs
    if (allowLight && heroLightsPlaced < 10) {
      const pLight = new THREE.PointLight(new THREE.Color(sAsset.color), 14, 18, 2);
      pLight.position.set(-side * 1.2, 0, 0.6);
      signGroup.add(pLight);
      heroLightsPlaced++;
    }

    addSnowLedge(signGroup, 0, sh * 0.5, 0, sw + 0.08, 0.38);

    parent.add(signGroup);
  }

  const billboardAssets = signAssets.filter((s) => s.shape === 'tall' || s.shape === 'megaTall');
  function placeHighBillboard(parent, faceX, side, y, z, asset, height) {
    const sign = new THREE.Group();
    sign.position.set(faceX - side * 2.3, y, z);
    sign.rotation.y = -side * Math.PI / 3;
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, height, 0.3), [
      metalDetailMat, metalDetailMat, metalDetailMat, metalDetailMat, asset.mat, asset.mat,
    ]);
    sign.add(box);
    addSnowLedge(sign, 0, height * 0.5, 0, 3.2, 0.3);
    parent.add(sign);
    const rear = new THREE.Vector3(0, 0, -0.15).applyQuaternion(sign.quaternion).add(sign.position);
    const wall = new THREE.Vector3(faceX + side * 0.1, y, z);
    const direction = wall.clone().sub(rear);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, direction.length(), 0.22), metalDetailMat);
    bracket.position.copy(rear).addScaledVector(direction, 0.5);
    bracket.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    parent.add(bracket);
  }

  function addFacadeAccents(parent, x, bottom, top, z, w, d, side, round = false) {
    if (!round) {
      const corners = [];
      const bands = [];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        corners.push([x + sx * (w / 2 + 0.025), (bottom + top) / 2, z + sz * (d / 2 + 0.025), 0.075, top - bottom, 0.075]);
      }
      for (let y = bottom + 5.5; y < top - 1; y += 7.5) {
        bands.push([x, y, z, w + 0.24, 0.15, d + 0.24]);
      }
      for (const [items, mat] of [[corners, edgeTrimMat], [bands, wingMat]]) {
        if (!items.length) continue;
        const mesh = new THREE.InstancedMesh(unitBox, mat, items.length);
        items.forEach(([px, py, pz, sx, sy, sz], i) => {
          detailTransform.position.set(px, py, pz);
          detailTransform.scale.set(sx, sy, sz);
          detailTransform.updateMatrix();
          mesh.setMatrixAt(i, detailTransform.matrix);
        });
        parent.add(mesh);
      }
    }
    const radius = w * 0.5;
    const surface = (dz) => round
      ? x - side * Math.sqrt(Math.max(0, radius * radius - dz * dz))
      : x - side * w * 0.5;
    const stripGeo = new THREE.BoxGeometry(0.07, (top - bottom) * 0.86, 0.085);
    const squareGeo = new THREE.BoxGeometry(0.055, 0.3, 0.3);
    for (const s of [-1, 1]) {
      const dz = s * d * (round ? 0.32 : 0.46);
      const strip = new THREE.Mesh(stripGeo, facadeLightMats[(s + (side > 0 ? 2 : 1)) % 3]);
      strip.position.set(surface(dz) - side * 0.035, (bottom + top) * 0.5, z + dz);
      parent.add(strip);
    }
    for (let i = 0; i < 3; i++) {
      const dz = d * (-0.24 + i * 0.22);
      const square = new THREE.Mesh(squareGeo, facadeLightMats[(i + (side > 0 ? 1 : 0)) % 3]);
      square.position.set(surface(dz) - side * 0.035, bottom + (top - bottom) * (0.23 + i * 0.24), z + dz);
      parent.add(square);
    }
  }

  function buildTower(parent, x, z, w, d, h, side, type, mat, matIndex) {
    const bottom = -18, top = bottom + h, faceX = x - side * w * 0.5;
    if (type === 'stepped') {
      const levels = [
        { w, d, bottom, top: bottom + h * 0.42 },
        { w: w * 0.84, d: d * 0.84, bottom: bottom + h * 0.42, top: bottom + h * 0.76 },
        { w: w * 0.68, d: d * 0.67, bottom: bottom + h * 0.76, top },
      ];
      for (let i = 0; i < levels.length; i++) {
        const level = levels[i];
        const cx = faceX + side * level.w * 0.5;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(level.w, level.top - level.bottom, level.d), withRoofMaterial(mat));
        mesh.position.set(cx, (level.top + level.bottom) * 0.5, z);
        parent.add(mesh);
        addFacadeAccents(parent, cx, level.bottom, level.top, z, level.w, level.d, side);
        if (i < levels.length - 1) addDriftSnowCap(parent, cx, level.top, z, level.w + 0.24, level.d + 0.24, 0.35);
      }
      const upper = levels[2];
      return { x: faceX + side * upper.w * 0.5, w: upper.w, d: upper.d, type };
    }
    if (type === 'cylinder') {
      const radius = Math.min(w, d) * 0.5;
      const cx = faceX + side * radius;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, h, 32),
        [roundBuildingMaterials[matIndex], roofSurfaceMat, roofSurfaceMat]);
      tower.position.set(cx, bottom + h * 0.5, z);
      parent.add(tower);
      const collarGeo = new THREE.CylinderGeometry(radius + 0.18, radius + 0.18, 0.18, 32);
      const slitGeo = new THREE.CylinderGeometry(radius + 0.025, radius + 0.025, 0.075, 12, 1, true,
        -side * Math.PI / 2 - 0.38, 0.76);
      for (let y = bottom + 4; y < top - 1; y += 5.5) {
        const collar = new THREE.Mesh(collarGeo, wingMat);
        collar.position.set(cx, y, z);
        parent.add(collar);
        const slit = new THREE.Mesh(slitGeo, facadeLightMats[0]);
        slit.position.set(cx, y + 0.25, z);
        parent.add(slit);
      }
      addFacadeAccents(parent, cx, bottom, top, z, radius * 2, radius * 2, side, true);
      return { x: cx, w: radius * 2, d: radius * 2, type };
    }
    const tower = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.45), withRoofMaterial(mat));
    tower.position.set(x, bottom + h * 0.5, z);
    parent.add(tower);
    addFacadeAccents(parent, x, bottom, top, z, w, d, side);
    return { x, w, d, type };
  }

  function addClutterToBuilding(parent, x, topY, zOff, w, d, side, accentMat, buildingSlot, type) {
    const round = type === 'cylinder';
    addRoofParapet(parent, x, topY, zOff, w, d, round);
    addDriftSnowCap(parent, x, topY, zOff, w + 0.24, d + 0.24, 0.55, round);

    // Stepped upper penthouse + flush snow sheet
    const stepW = w * 0.64;
    const stepD = d * 0.64;
    const stepH = 2.6 + Math.random() * 2.5;
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH, stepD), withRoofMaterial(wingMat));
    penthouse.position.set(x, topY + stepH * 0.5, zOff);
    parent.add(penthouse);
    addRoofParapet(parent, x, topY + stepH, zOff, stepW, stepD);

    const penthouseSnowTop = addDriftSnowCap(parent, x, topY + stepH, zOff, stepW + 0.16, stepD + 0.16, 0.45).topY;

    // Rooftop AC units & exhaust vents with thin snow sheet on top
    const vx = x - side * w * 0.25;
    const vz = zOff + d * 0.25;
    const vent = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 1.8), metalDetailMat);
    vent.position.set(vx, topY + 0.5, vz);
    parent.add(vent);
    addFlushSnowSheet(parent, vx, topY + 1.0, vz, 1.82, 1.82, 0.15);

    // Rooftop holographic wireframe Christmas tree (occasional)
    if (Math.random() < 0.38) {
      addNeonXmasTree(
        parent,
        x - side * (w * 0.1),
        penthouseSnowTop - 0.12,
        zOff + (Math.random() - 0.5) * 2.5,
        0.95 + Math.random() * 0.45,
        Math.random() < 0.35
      );
    }

    if (type === 'monolith' || Math.random() < 0.78) {
      const antH = 3.5 + Math.random() * 4.5;
      const ax = x + (Math.random() - 0.5) * w * 0.25;
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, antH, 6), metalDetailMat);
      ant.position.set(ax, penthouseSnowTop + antH * 0.5 - 0.12, zOff);
      parent.add(ant);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), beaconMats[buildingSlot % beaconMats.length]);
      tip.position.set(ax, penthouseSnowTop + antH - 0.12, zOff);
      parent.add(tip);
    }

    // Angled service pipes on the penthouse roof.
    const pipeGeo = new THREE.CylinderGeometry(0.14, 0.18, 1, 8);
    const up = new THREE.Vector3(0, 1, 0);
    for (const s of [-1, 1]) {
      const start = new THREE.Vector3(x + s * stepW * 0.32, topY + stepH, zOff - stepD * 0.24);
      const end = start.clone().add(new THREE.Vector3(s * 0.55, 1.0 + Math.random() * 0.6, -0.35));
      const direction = end.clone().sub(start);
      const pipe = new THREE.Mesh(pipeGeo, metalDetailMat);
      pipe.position.copy(start).addScaledVector(direction, 0.5);
      pipe.scale.y = direction.length();
      pipe.quaternion.setFromUnitVectors(up, direction.normalize());
      parent.add(pipe);
    }

    const faceX = x - side * (w * 0.5);
    const facadeXAt = (z) => round
      ? x - side * Math.sqrt(Math.max(0, (w * 0.5) ** 2 - (z - zOff) ** 2))
      : faceX;

    // Projecting mid-height wing block with thin flush snow sheet
    if (!round && Math.random() < 0.72) {
      const wingH = 12 + Math.random() * 14;
      const wingY = -10 + Math.random() * 10;
      const wingD = d * 0.52;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, wingH, wingD), withRoofMaterial(wingMat));
      wing.position.set(faceX - side * 1.1, wingY, zOff);
      parent.add(wing);

      addDriftSnowCap(parent, faceX - side * 1.1, wingY + wingH * 0.5, zOff, 2.48, wingD + 0.08, 0.35);
    }

    // External vertical pipe along facade
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, topY + 18, 8), metalDetailMat);
    pipe.position.set(facadeXAt(zOff + d * 0.38) - side * 0.2, (-18 + topY) * 0.5, zOff + d * 0.38);
    parent.add(pipe);

    // Protruding balconies with railings + flush snow sheet + AC units
    const balcCount = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < balcCount; i++) {
      const by = -6 + i * 10 + Math.random() * 4;
      if (by > topY - 3) continue;
      const bz = zOff + (Math.random() - 0.5) * 6;
      const balconyFace = facadeXAt(bz);
      const balc = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 4.0), metalDetailMat);
      balc.position.set(balconyFace - side * 0.7, by, bz);
      parent.add(balc);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 4.0), metalDetailMat);
      rail.position.set(balconyFace - side * 1.4, by + 0.4, bz);
      parent.add(rail);

      addFlushSnowSheet(parent, balconyFace - side * 0.7, by + 0.175, bz, 1.52, 4.02, 0.14);

      const acZ = zOff + (Math.random() - 0.5) * 7;
      const acFace = facadeXAt(acZ);
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.95), metalDetailMat);
      ac.position.set(acFace - side * 0.35, by + 2.4, acZ);
      parent.add(ac);
      addFlushSnowSheet(parent, acFace - side * 0.35, by + 2.725, acZ, 0.78, 0.98, 0.1);
    }

    // Ten evenly spaced slots per side give each icon exactly two signs.
    const slot = (buildingSlot + (side > 0 ? 7 : 0)) % (SEGMENT_COUNT * 2);
    const slotsPerSide = SEGMENT_COUNT * 2;
    if (Math.floor((slot + 1) * 10 / slotsPerSide) > Math.floor(slot * 10 / slotsPerSide)) {
      const iconZ = zOff + (Math.random() - 0.5) * d * 0.65;
      placeIconSign(parent, facadeXAt(iconZ), side, -2 + Math.random() * 20, iconZ);
    }

    if ((buildingSlot + (side > 0 ? 1 : 0)) % 3 !== 1) {
      const boardZ = zOff + d * 0.18;
      const asset = billboardAssets[(buildingSlot + (side > 0 ? 2 : 0)) % billboardAssets.length];
      placeHighBillboard(parent, facadeXAt(boardZ), side, topY - 11, boardZ, asset, 18);
    }

    // DENSE NEON SIGN CLUSTERS (3–4 signs per building at varied heights/depths)
    const signCount = 3 + (Math.random() < 0.55 ? 1 : 0);
    for (let s = 0; s < signCount; s++) {
      const sAsset = signAssets[Math.floor(Math.random() * signAssets.length)];
      const signY = -10.5 + s * 6.8 + (Math.random() - 0.5) * 4.5;
      if (signY > topY - 3) continue;
      if ((sAsset.shape === 'wide' || sAsset.shape === 'small') && signY < 5
          && (buildingSlot + s + (side > 0 ? 1 : 0)) % 2 === 0) continue;
      const signZ = zOff + (Math.random() - 0.5) * (d * 0.78);
      const angled = Math.random() < 0.25 ? (Math.random() - 0.5) * 0.35 : 0;
      const allowLight = s === 0 && (sAsset.shape === 'megaTall' || sAsset.shape === 'wide');
      placeSign(parent, facadeXAt(signZ), side, zOff, signY, signZ, sAsset, angled, allowLight);
    }
  }

  function createLandingPad(segment) {
    const group = new THREE.Group();
    const baseDisc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), greenPadFillMat);
    baseDisc.rotation.x = -Math.PI / 2;
    group.add(baseDisc);
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.7, 28), greenPadRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.02;
    group.add(outerRing);
    const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.38, 24), greenPadRingMat.clone());
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.03;
    group.add(pulseRing);
    segment.add(group);
    const pad = { group, segment, radius: 3.1, delivered: true, outerRing, pulseRing, baseDisc };
    landingPads.push(pad);
    return pad;
  }

  function randomizePads(chunk, previousPattern = null, opening = false) {
    const { x, width, depth, topY, snow } = chunk.padRoof;
    const y = topY + 0.12;
    const maxX = width * 0.5 - 3.1;
    const maxZ = depth * 0.5 - 3.1;
    // Keep the pad footprint clear of the roof's vent, hatch and possible tree.
    const obstacles = [[-width * 0.32, -depth * 0.28],
      [width * 0.35, -depth * 0.36], [width * 0.34, depth * 0.32]];
    const clear = (px, pz) => obstacles.every(([ox, oz]) => Math.hypot(px - ox, pz - oz) > 4.1);
    const patterns = opening && previousPattern !== 'none' ? ['none'] : ['none', 'left', 'right', 'center', 'both'];
    const choices = patterns.filter((pattern) => pattern !== previousPattern);
    const pattern = choices[Math.floor(Math.random() * choices.length)] || 'none';
    const points = [];
    const lanes = pattern === 'both' ? [1, -1] : pattern === 'left' ? [-1] : pattern === 'right' ? [1] : pattern === 'center' ? [0] : [];
    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i];
      let point = null;
      for (let attempt = 0; attempt < 40; attempt++) {
        const px = lane === 0 ? (Math.random() * 2 - 1) * Math.min(maxX, 0.9)
          : lane * maxX * (0.45 + Math.random() * 0.55);
        // Stagger double pads along the roof to keep their hit areas separate.
        const pz = pattern === 'both' ? (i === 0 ? -1 : 1) * maxZ * (0.85 + Math.random() * 0.15)
          : (Math.random() * 2 - 1) * maxZ;
        if (clear(px, pz) && points.every(([qx, qz]) => Math.hypot(px - qx, pz - qz) >= 6.2)) {
          point = [px, pz];
          break;
        }
      }
      // A central single pad is always within the roof and clear of props.
      if (point) points.push(point);
    }
    chunk.pattern = pattern;
    chunk.pads.forEach((pad, i) => {
      const point = points[i];
      pad.group.visible = !!point;
      pad.delivered = !point;
      if (!point) return;
      pad.group.position.set(x + point[0], y, point[1]);
      pad.pulseRing.visible = true;
      pad.baseDisc.visible = true;
    });
    // Keep the landing surface clear when a pad moves over a snow drift.
    const matrices = snow.mesh.instanceMatrix;
    matrices.array.set(snow.matrices);
    snow.blobs.forEach(([bx, , bz, sx, , sz], i) => {
      if (!points.some(([px, pz]) => Math.hypot(bx - x - px, bz - pz) < 2.8 + Math.max(sx, sz))) return;
      matrices.array.fill(0, i * 16, i * 16 + 16);
      matrices.array[i * 16 + 15] = 1;
    });
    matrices.needsUpdate = true;
    snow.mesh.boundingSphere = null;
  }

  function buildSegment(index) {
    const seg = new THREE.Group();
    seg.position.z = 24 - index * SEGMENT_LEN;

    // A few widely spaced baubles hang above the flight path.
    if (index % 4 === 2) {
      const cableCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-19, 20, 0),
        new THREE.Vector3(0, 15, 0),
        new THREE.Vector3(19, 20, 0)
      );
      seg.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 24, 0.035, 5, false), ornamentCableMat));
      for (let i = 0; i < 3; i++) {
        const anchor = cableCurve.getPoint(0.2 + i * 0.3);
        const drop = 0.7 + i * 0.28;
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, drop, 5), ornamentCableMat);
        cord.position.copy(anchor);
        cord.position.y -= drop * 0.5;
        seg.add(cord);
        const cap = new THREE.Mesh(ornamentCapGeo, ornamentCableMat);
        cap.position.copy(anchor);
        cap.position.y -= drop + 0.06;
        seg.add(cap);
        const bauble = new THREE.Mesh(ornamentGeo, ornamentMats[i]);
        bauble.scale.setScalar(0.38);
        bauble.position.copy(anchor);
        bauble.position.y -= drop + 0.43;
        seg.add(bauble);
      }
    }

    for (const side of [-1, 1]) {
      for (let b = 0; b < 2; b++) {
        const w = 8 + Math.random() * 15;
        const d = 12 + Math.random() * 6;
        const type = ['stepped', 'cylinder', 'monolith'][(index * 2 + b + (side > 0 ? 1 : 0)) % 3];
        const h = (type === 'monolith' ? 55 : type === 'cylinder' ? 43 : 35) + Math.random() * 48 + FLIGHT_ALTITUDE_OFFSET;
        const x = side * (17.5 + w * 0.5 + Math.random() * 2.5);
        const zOff = (b - 0.5) * 16.5;

        const matIndex = (index + b + (side > 0 ? 1 : 0)) % buildingMaterials.length;
        const tower = buildTower(seg, x, zOff, w, d, h, side, type, buildingMaterials[matIndex], matIndex);
        const topY = -18 + h;
        const accentMat = (index + b) % 2 === 0 ? cyanAccentMat : crimsonAccentMat;
        addClutterToBuilding(seg, tower.x, topY, zOff, tower.w, tower.d, side, accentMat, index * 2 + b, tower.type);
      }
    }

    // Lower rooftop building beneath the flight path
    const roofW = 12 + Math.random() * 6;
    const roofD = 16 + Math.random() * 5;
    const roofH = 7 + Math.random() * 4.5 + FLIGHT_ALTITUDE_OFFSET;
    const roofX = (Math.random() - 0.5) * 14;
    const roofY = -18 + roofH * 0.5;
    const roofTopY = -18 + roofH;

    const wallMat = buildingMaterials[index % buildingMaterials.length];
    const roofBuilding = new THREE.Mesh(new THREE.BoxGeometry(roofW, roofH, roofD), withRoofMaterial(wallMat));
    roofBuilding.position.set(roofX, roofY, 0);
    seg.add(roofBuilding);
    addRoofParapet(seg, roofX, roofTopY, 0, roofW, roofD);

    // Low service hatch tucked into the opposite corner from the vent.
    if (Math.random() < 0.7) {
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 1.2), metalDetailMat);
      hatch.position.set(roofX + roofW * 0.35, roofTopY + 0.08, -roofD * 0.36);
      seg.add(hatch);
    }

    // Thin crisp flush snow sheet sitting right on top of the lower rooftop
    const roofSnow = addDriftSnowCap(seg, roofX, roofTopY, 0, roofW + 0.24, roofD + 0.24, 0.55, false, true);

    const rVent = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 1.4), metalDetailMat);
    rVent.position.set(roofX - roofW * 0.32, roofTopY + 0.42, -roofD * 0.28);
    seg.add(rVent);
    addFlushSnowSheet(seg, roofX - roofW * 0.32, roofTopY + 0.745, -roofD * 0.28, 1.42, 1.42, 0.12);

    // Occasional corner holographic Xmas tree on lower roofs away from landing pad
    if (Math.random() < 0.32) {
      addNeonXmasTree(
        seg,
        roofX + roofW * 0.34,
        roofSnow.topY - 0.12,
        roofD * 0.32,
        0.62,
        Math.random() < 0.4
      );
    }

    const chunk = {
      group: seg,
      pads: [createLandingPad(seg), createLandingPad(seg)],
      padRoof: { x: roofX, width: roofW, depth: roofD, topY: roofTopY, snow: roofSnow.tracking },
      pattern: null,
    };
    randomizePads(chunk, segments.at(-1)?.pattern, index === 0);
    scene.add(seg);
    segments.push(chunk);
  }

  for (let i = 0; i < SEGMENT_COUNT; i++) {
    buildSegment(i);
  }

  // Lightweight falling snow particles
  const SNOW_COUNT = 1100;
  const snowPositions = new Float32Array(SNOW_COUNT * 3);
  const snowSpeeds = new Float32Array(SNOW_COUNT);

  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 44;
    snowPositions[i * 3 + 1] = -14 + Math.random() * 34;
    snowPositions[i * 3 + 2] = 16 - Math.random() * 140;
    snowSpeeds[i] = 3.2 + Math.random() * 4.5;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.3,
    map: createSnowTexture(),
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  function reset() {
    // Process in flight order so neighboring chunks have different patterns.
    let previousPattern = null;
    for (const chunk of [...segments].sort((a, b) => b.group.position.z - a.group.position.z)) {
      randomizePads(chunk, previousPattern, chunk === segments[0]);
      previousPattern = chunk.pattern;
    }
  }

  function update(dt, forwardSpeed, elapsed) {
    updateTraffic(dt, forwardSpeed);
    beaconMats.forEach((mat, i) => {
      const flash = Math.max(0, Math.sin(elapsed * 2.5 + i * 2.1)) ** 18;
      mat.emissiveIntensity = 0.3 + flash * 2.1;
    });
    if (forwardSpeed > 0) {
      const totalLen = SEGMENT_COUNT * SEGMENT_LEN;
      for (const segObj of segments) {
        segObj.group.position.z += forwardSpeed * dt;
        if (segObj.group.position.z > 42) {
          segObj.group.position.z -= totalLen;
          // The nearest chunk behind this one supplies the adjacent lane pattern.
          let neighbor = null;
          for (const other of segments) {
            if (other !== segObj && other.group.position.z > segObj.group.position.z
                && (!neighbor || other.group.position.z < neighbor.group.position.z)) neighbor = other;
          }
          randomizePads(segObj, neighbor?.pattern);
        }
        for (const pad of segObj.pads) {
          if (pad.delivered) continue;
          const pulse = 0.8 + ((elapsed * 1.1) % 1.0) * 1.0;
          pad.pulseRing.scale.set(pulse, pulse, 1);
          pad.pulseRing.material.opacity = Math.max(0, 0.75 * (1 - (pulse - 0.8)));
        }
      }
    }

    // Snow particles
    const posAttr = snowGeo.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const ix = i * 3;
      arr[ix + 1] -= snowSpeeds[i] * dt;
      arr[ix + 2] += forwardSpeed * 0.85 * dt;

      if (arr[ix + 1] < -16) {
        arr[ix + 1] = 20;
        arr[ix] = (Math.random() - 0.5) * 44;
      }
      if (arr[ix + 2] > 18) {
        arr[ix + 2] = -124;
      }
    }
    posAttr.needsUpdate = true;

  }

  return {
    landingPads,
    update,
    reset,
  };
}
