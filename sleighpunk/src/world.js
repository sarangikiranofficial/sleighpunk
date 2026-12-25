import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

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

  // Mostly dark concrete with crisp pinpoint warm-white & cool-blue windows
  const cols = 18;
  const rows = 40;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  for (let r = 1; r < rows - 1; r++) {
    if ((r + seedOffset * 2) % 9 === 0) continue;
    for (let c = 1; c < cols - 1; c++) {
      const hash = Math.sin((r * 43.17 + c * 29.31 + seedOffset * 17.7) * 12.9898) * 43758.5453;
      const rnd = hash - Math.floor(hash);

      const wx = Math.floor(c * cellW + cellW * 0.3);
      const wy = Math.floor(r * cellH + cellH * 0.32);
      const ww = Math.max(3, Math.floor(cellW * 0.36));
      const wh = Math.max(3, Math.floor(cellH * 0.34));

      if (rnd < 0.22) {
        const isWarm = rnd < 0.135;
        const dim = 0.42 + ((rnd * 97) % 1) * 0.45;
        const color = isWarm
          ? `rgba(255, 235, 205, ${dim.toFixed(2)})`
          : `rgba(128, 178, 232, ${dim.toFixed(2)})`;
        aCtx.fillStyle = color;
        aCtx.fillRect(wx, wy, ww, wh);
        eCtx.fillStyle = color;
        eCtx.fillRect(wx, wy, ww, wh);
      } else {
        aCtx.fillStyle = '#0c0b14';
        aCtx.fillRect(wx, wy, ww, wh);
      }
    }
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
  const bgColor = new THREE.Color(0x161026);
  scene.background = bgColor;
  scene.fog = new THREE.FogExp2(0x161026, 0.0068);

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
  function addSnowBlobs(parent, blobs) {
    const mesh = new THREE.InstancedMesh(snowBlobGeo, snowBlobMat, blobs.length);
    let topY = -Infinity;
    blobs.forEach(([x, y, z, sx, sy, sz, tilt = 0], i) => {
      snowTransform.position.set(x, y, z);
      snowTransform.scale.set(sx, sy, sz);
      snowTransform.rotation.set(0, 0, tilt);
      snowTransform.updateMatrix();
      mesh.setMatrixAt(i, snowTransform.matrix);
      topY = Math.max(topY, y + Math.max(sy, sx * Math.abs(Math.sin(tilt))));
    });
    mesh.instanceMatrix.needsUpdate = true;
    parent.add(mesh);
    return topY;
  }

  function addSnowLedge(parent, cx, baseY, cz, width, depth) {
    const blobs = [];
    const count = Math.max(3, Math.ceil(width / 0.65));
    const step = width / count;
    for (let i = 0; i < count; i++) {
      blobs.push([cx - width / 2 + step * (i + 0.5), baseY + 0.04, cz,
        step * 0.8 * snowJitter(), 0.45 * snowJitter(), depth * 0.65 * snowJitter()]);
    }
    const drips = Math.min(4, Math.max(2, Math.ceil(width / 1.5)));
    for (let i = 0; i < drips; i++) {
      blobs.push([cx - width / 2 + width * (i + 0.5) / drips, baseY - 0.13, cz + depth * 0.42,
        Math.min(step * 0.24, 0.16), 0.24 * snowJitter(), Math.min(depth * 0.26, 0.18)]);
    }
    return addSnowBlobs(parent, blobs);
  }

  function addDriftSnowCap(parent, cx, baseY, cz, width, depth, height = 0.55, round = false) {
    const blobs = [];
    const anchors = round
      ? Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * width * 0.39, Math.sin(i * Math.PI / 3) * depth * 0.39])
      : [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4], [0, -0.43], [0, 0.43], [-0.43, 0], [0.43, 0]]
        .map(([x, z]) => [x * width, z * depth]);
    const rx = Math.min(width * 0.15, 2.1);
    const rz = Math.min(depth * 0.15, 2.1);
    for (const [dx, dz] of anchors) {
      blobs.push([cx + dx, baseY + 0.04, cz + dz, rx * snowJitter(), height * snowJitter(), rz * snowJitter()]);
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2 + 0.3;
        blobs.push([cx + dx + Math.cos(a) * rx * 0.72, baseY + 0.02, cz + dz + Math.sin(a) * rz * 0.72,
          rx * 0.52 * snowJitter(), height * 0.62 * snowJitter(), rz * 0.52 * snowJitter()]);
      }
      if (dz > depth * 0.3) {
        for (const offset of [-0.38, 0.38]) {
          blobs.push([cx + dx + rx * offset, baseY - 0.10, cz + dz + rz * 0.72,
            rx * 0.09, height * 0.62 * snowJitter(), rz * 0.14]);
        }
      }
    }
    return { topY: addSnowBlobs(parent, blobs), centerY: baseY };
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
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(level.w, level.top - level.bottom, level.d), mat);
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
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, h, 32), roundBuildingMaterials[matIndex]);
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
    const tower = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.45), mat);
    tower.position.set(x, bottom + h * 0.5, z);
    parent.add(tower);
    addFacadeAccents(parent, x, bottom, top, z, w, d, side);
    return { x, w, d, type };
  }

  function addClutterToBuilding(parent, x, topY, zOff, w, d, side, accentMat, buildingSlot, type) {
    const round = type === 'cylinder';
    addDriftSnowCap(parent, x, topY, zOff, w + 0.24, d + 0.24, 0.55, round);

    // Stepped upper penthouse + flush snow sheet
    const stepW = w * 0.64;
    const stepD = d * 0.64;
    const stepH = 2.6 + Math.random() * 2.5;
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH, stepD), wingMat);
    penthouse.position.set(x, topY + stepH * 0.5, zOff);
    parent.add(penthouse);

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

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), accentMat);
      tip.position.set(ax, penthouseSnowTop + antH - 0.12, zOff);
      parent.add(tip);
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
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, wingH, wingD), wingMat);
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
        const w = 11 + Math.random() * 8;
        const d = 14 + Math.random() * 3.5;
        const type = ['stepped', 'cylinder', 'monolith'][(index * 2 + b + (side > 0 ? 1 : 0)) % 3];
        const h = (type === 'monolith' ? 53 : type === 'cylinder' ? 47 : 42) + Math.random() * 34;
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
    const roofH = 7 + Math.random() * 4.5;
    const roofX = (Math.random() - 0.5) * 14;
    const roofY = -18 + roofH * 0.5;
    const roofTopY = -18 + roofH;

    const roofMat = buildingMaterials[index % buildingMaterials.length];
    const roofBuilding = new THREE.Mesh(new THREE.BoxGeometry(roofW, roofH, roofD), roofMat);
    roofBuilding.position.set(roofX, roofY, 0);
    seg.add(roofBuilding);

    // Thin crisp flush snow sheet sitting right on top of the lower rooftop
    const roofSnow = addDriftSnowCap(seg, roofX, roofTopY, 0, roofW + 0.24, roofD + 0.24, 0.55);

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

    // Glowing gift target above the uneven rooftop snow surface
    const hasPad = index > 1 && Math.random() < 0.68;
    let padObj = null;
    if (hasPad) {
      const padGroup = new THREE.Group();
      padGroup.position.set(roofX, roofSnow.centerY + 0.12, 0);

      const baseDisc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), greenPadFillMat);
      baseDisc.rotation.x = -Math.PI / 2;
      padGroup.add(baseDisc);

      const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.7, 28), greenPadRingMat);
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.02;
      padGroup.add(outerRing);

      const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.38, 24), greenPadRingMat.clone());
      pulseRing.rotation.x = -Math.PI / 2;
      pulseRing.position.y = 0.03;
      padGroup.add(pulseRing);

      seg.add(padGroup);
      padObj = {
        group: padGroup,
        segment: seg,
        radius: 3.1,
        delivered: false,
        outerRing,
        pulseRing,
        baseDisc,
      };
      landingPads.push(padObj);
    }

    scene.add(seg);
    segments.push({ group: seg, pad: padObj });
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
    for (const pad of landingPads) {
      pad.delivered = false;
      pad.group.visible = true;
      pad.pulseRing.visible = true;
      pad.baseDisc.visible = true;
    }
  }

  function update(dt, forwardSpeed, elapsed) {
    if (forwardSpeed > 0) {
      const totalLen = SEGMENT_COUNT * SEGMENT_LEN;
      for (const segObj of segments) {
        segObj.group.position.z += forwardSpeed * dt;
        if (segObj.group.position.z > 42) {
          segObj.group.position.z -= totalLen;
          if (segObj.pad) {
            segObj.pad.delivered = false;
            segObj.pad.group.visible = true;
            segObj.pad.pulseRing.visible = true;
            segObj.pad.baseDisc.visible = true;
          }
        }
        if (segObj.pad && !segObj.pad.delivered) {
          const pulse = 0.8 + ((elapsed * 1.1) % 1.0) * 1.0;
          segObj.pad.pulseRing.scale.set(pulse, pulse, 1);
          segObj.pad.pulseRing.material.opacity = Math.max(0, 0.75 * (1 - (pulse - 0.8)));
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
