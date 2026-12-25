import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let sharedAssets = null;
let reindeerModelPromise;
const chestnutFur = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.85,
  metalness: 0.05,
});
const coloredDeerGeometries = new WeakMap();

function colorReindeerGeometry(source) {
  if (coloredDeerGeometries.has(source)) return coloredDeerGeometries.get(source);
  const geometry = source.clone();
  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  const espresso = new THREE.Color(0x382316);
  const chestnut = new THREE.Color(0x66432b);
  const cream = new THREE.Color(0xd7b88b);
  const charcoal = new THREE.Color(0x292321);
  const ivory = new THREE.Color(0xe5d3aa);
  const frost = new THREE.Color(0x9cdeec);
  const fawn = new THREE.Color(0x856044);
  const color = new THREE.Color();
  const smooth = THREE.MathUtils.smoothstep;
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const z = positions.getZ(i); // The source model faces +Z.
    color.copy(chestnut).lerp(fawn, (1 - smooth(y, -0.32, 0.04)) * 0.55)
      .lerp(espresso, smooth(y, -0.12, 0.22));
    const body = smooth(z, -0.76, -0.57) * (1 - smooth(z, 0.50, 0.70));
    const belly = (1 - smooth(y, -0.26, -0.10)) * body;
    const chest = smooth(z, 0.12, 0.43) * (1 - smooth(z, 0.55, 0.70))
      * (1 - smooth(y, 0.03, 0.20));
    color.lerp(cream, Math.max(belly, chest) * 0.9);
    color.lerp(charcoal, 1 - smooth(y, -0.53, -0.34));
    color.lerp(ivory, smooth(y, 0.43, 0.55));
    color.lerp(frost, smooth(y, 0.81, 0.94) * 0.65);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  coloredDeerGeometries.set(source, geometry);
  return geometry;
}

function loadReindeerModel() {
  if (!reindeerModelPromise) {
    reindeerModelPromise = new GLTFLoader().loadAsync('/models/reindeer.glb');
  }
  return reindeerModelPromise;
}

function createGlbReindeer(scene, isRudolph) {
  const deer = new THREE.Group();
  deer.position.z = -0.8;
  const oriented = new THREE.Group();
  oriented.rotation.y = Math.PI;
  oriented.add(scene.clone(true));
  oriented.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry = colorReindeerGeometry(obj.geometry);
      obj.material = chestnutFur;
    }
  });
  const bounds = new THREE.Box3().setFromObject(oriented);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 2.15 / size.y;
  const fit = new THREE.Group();
  fit.scale.setScalar(scale);
  fit.position.set(-center.x * scale, -0.88 - bounds.min.y * scale, -0.16 - center.z * scale);
  fit.add(oriented);
  deer.add(fit);

  const cyan = new THREE.MeshStandardMaterial({
    color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 2.0,
    roughness: 0.3, metalness: 0.1,
  });
  function pipe(points, radius, closed = false) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
    deer.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 6, closed), cyan));
  }
  // Visor across the face and harness around the ribcage.
  pipe([[-0.17, 0.52, -0.87], [-0.08, 0.51, -0.97], [0, 0.51, -1.00],
    [0.08, 0.51, -0.97], [0.17, 0.52, -0.87]], 0.014);
  const { eyeMat } = getSharedAssets();
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xd9faff });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 10), eyeMat);
    eye.position.set(side * 0.155, 0.51, -0.86);
    deer.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), glintMat);
    glint.position.set(side * 0.18, 0.523, -0.875);
    deer.add(glint);
  }
  const harness = createHarness(getSharedAssets());
  harness.position.y = 0.19;
  harness.scale.set(1.12, 1.12, 1.2);
  deer.add(harness);
  // The imported coat has a single mesh. Locate its extremities in fitted space.
  const positions = (() => {
    let attr;
    oriented.traverse((obj) => { if (obj.isMesh && !attr) attr = obj.geometry.getAttribute('position'); });
    return attr;
  })();
  if (positions) {
    const tips = [];
    const candidates = [];
    const p = new THREE.Vector3();
    const feet = Array.from({ length: 4 }, () => new THREE.Box3());
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i);
      const sourceY = p.y;
      p.set(-p.x * scale + fit.position.x, p.y * scale + fit.position.y, -p.z * scale + fit.position.z);
      if (sourceY > 0.72) candidates.push(p.clone());
      if (sourceY < -0.82) feet[(p.x > 0 ? 1 : 0) + (p.z > 0 ? 2 : 0)].expandByPoint(p);
    }
    const tipMat = getSharedAssets().frostTipMat;
    candidates.sort((a, b) => b.y - a.y);
    for (const p of candidates) {
      if (tips.length >= 8) break;
      if (tips.some((q) => q.distanceTo(p) < 0.18)) continue;
      tips.push(p);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), tipMat);
      tip.position.copy(p);
      deer.add(tip);
    }
    for (const foot of feet) {
      if (foot.isEmpty()) continue;
      const center = foot.getCenter(new THREE.Vector3());
      const size = foot.getSize(new THREE.Vector3());
      const shoe = createShoeRim(Math.max(0.035, size.x * 0.5), Math.max(0.055, size.z * 0.5));
      shoe.position.set(center.x, foot.min.y + 0.025, center.z);
      deer.add(shoe);
    }
  }
  let noseLight = null;
  let noseMaterial = null;
  if (isRudolph) {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshStandardMaterial({
      color: 0xff2a4b, emissive: 0xff2a4b, emissiveIntensity: 2.4,
      roughness: 0.2,
    }));
    nose.position.set(0, 0.34, -1.17);
    noseMaterial = nose.material;
    deer.add(nose);
    noseLight = new THREE.PointLight(0xff2a4b, 0.85, 2.5);
    noseLight.position.set(0, 0.34, -1.24);
    deer.add(noseLight);
  }
  return { deer, noseLight, noseMaterial, coreMaterial: harness.userData.coreMaterial };
}

/**
 * Generates a tapered TubeGeometry along a CatmullRomCurve3 so antlers,
 * tails, and organic struts smoothly narrow from base radius to tip radius.
 */
function createTaperedTubeGeometry(curve, tubularSegments, radialSegments, rStart, rEnd, capTip = true) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    // Gentle organic bulge near base, sharp taper near tip
    const radius = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));

    for (let j = 0; j <= radialSegments; j++) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      v.copy(P)
        .addScaledVector(N, cos * radius)
        .addScaledVector(B, sin * radius);

      positions.push(v.x, v.y, v.z);
      uvs.push(j / radialSegments, t);
    }
  }

  const row = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capTip) {
    const endP = curve.getPointAt(1);
    const tipIndex = positions.length / 3;
    positions.push(endP.x, endP.y, endP.z);
    uvs.push(0.5, 1);

    const lastRingStart = tubularSegments * row;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(lastRingStart + j, tipIndex, lastRingStart + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates winter-coat fur color CanvasTexture + longitudinal bumpMap:
 * deep warm brown (#4a2e1d) across the back fading to soft cream/beige (#b89c80)
 * along the chest ruff and belly.
 */
function createFurTextures() {
  const width = 512;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d');

  // Gradient from deep warm brown back -> medium chestnut flanks -> soft cream belly
  const coatGrad = cCtx.createLinearGradient(0, 0, 0, height);
  coatGrad.addColorStop(0.0, '#3a2214');
  coatGrad.addColorStop(0.22, '#4a2e1d');
  coatGrad.addColorStop(0.56, '#69442c');
  coatGrad.addColorStop(0.8, '#9b7d60');
  coatGrad.addColorStop(1.0, '#b89c80');
  cCtx.fillStyle = coatGrad;
  cCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, width, height);

  // Subtle dappled undercoat patches for organic winter-coat depth
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 65; i++) {
    const px = rand() * width;
    const py = rand() * height;
    const rx = 20 + rand() * 55;
    const ry = 10 + rand() * 28;
    const lighter = py > height * 0.6 || rand() > 0.6;
    const pGrad = cCtx.createRadialGradient(px, py, 2, px, py, rx);
    pGrad.addColorStop(0, lighter ? 'rgba(184, 156, 128, 0.16)' : 'rgba(38, 22, 13, 0.18)');
    pGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    cCtx.fillStyle = pGrad;
    cCtx.beginPath();
    cCtx.ellipse(px, py, rx, ry, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine directional fur strokes
  for (let i = 0; i < 3600; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 6 + rand() * 14;
    const dy = (rand() - 0.5) * 2.4;
    const isLight = y > height * 0.68 ? rand() > 0.25 : rand() > 0.72;

    cCtx.strokeStyle = isLight
      ? `rgba(210, 188, 162, ${0.1 + rand() * 0.16})`
      : `rgba(42, 24, 14, ${0.12 + rand() * 0.2})`;
    cCtx.lineWidth = 0.8 + rand() * 1.1;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + len, y + dy);
    cCtx.stroke();

    const bumpTone = Math.floor(85 + rand() * 120);
    bCtx.strokeStyle = `rgba(${bumpTone}, ${bumpTone}, ${bumpTone}, 0.5)`;
    bCtx.lineWidth = 0.9 + rand() * 1.0;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + len, y + dy);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

/**
 * Generates dark stitched leather texture for the harness collar and straps.
 */
function createStitchedLeatherTextures() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#171e27';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = 'rgba(100, 120, 135, 0.22)';
  ctx.lineWidth = 1;
  for (let x = -64; x < 320; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 64, 64);
    ctx.stroke();
  }

  // Subtle leather grain
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(12, 6, 4, 0.25)' : 'rgba(65, 38, 25, 0.2)';
    ctx.fillRect(Math.random() * 256, Math.random() * 64, 3 + Math.random() * 6, 1 + Math.random() * 2);
  }

  // Twin parallel tan saddle-stitch lines
  ctx.strokeStyle = '#9c7853';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  for (const y of [10, 54]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function getSharedAssets() {
  if (sharedAssets) return sharedAssets;

  const { map: furMap, bumpMap: furBump } = createFurTextures();
  const leatherMap = createStitchedLeatherTextures();

  // Matte winter coat fur (zero plastic shine)
  const furMat = new THREE.MeshStandardMaterial({
    map: furMap,
    bumpMap: furBump,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Slightly deeper warm brown for back/head bridge/upper ears
  const darkFurMat = new THREE.MeshStandardMaterial({
    color: 0x4a2e1d,
    bumpMap: furBump,
    bumpScale: 0.016,
    roughness: 0.93,
    metalness: 0.0,
  });

  // Soft cream/beige for chest ruff, belly, inner ears, tail tip
  const creamFurMat = new THREE.MeshStandardMaterial({
    color: 0xb89c80,
    bumpMap: furBump,
    bumpScale: 0.02,
    roughness: 0.94,
    metalness: 0.0,
  });

  const tailTipMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    bumpMap: furBump,
    bumpScale: 0.016,
    roughness: 0.95,
    metalness: 0.0,
  });

  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x242a32,
    roughness: 0.35,
    metalness: 0.72,
  });

  const noseDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1a1412,
    roughness: 0.34,
    metalness: 0.05,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b080d,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xcbbba0,
    bumpMap: furBump,
    bumpScale: 0.008,
    roughness: 0.78,
    metalness: 0.02,
  });
  const frostTipMat = new THREE.MeshStandardMaterial({
    color: 0xa4ddeb, emissive: 0x55bddb, emissiveIntensity: 0.35, roughness: 0.55,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    map: leatherMap,
    roughness: 0.68,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a83a,
    metalness: 0.9,
    roughness: 0.22,
  });

  const braceSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e2534,
    metalness: 0.88,
    roughness: 0.3,
  });

  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.75,
    roughness: 0.16,
  });

  const crimsonNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff2a4b,
    emissive: 0xff2a4b,
    emissiveIntensity: 1.9,
    roughness: 0.16,
  });

  const visorCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 2.2,
    roughness: 0.08,
  });

  const visorCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xff2a4b,
    emissive: 0xff2a4b,
    emissiveIntensity: 2.25,
    roughness: 0.08,
  });

  sharedAssets = {
    furMat,
    darkFurMat,
    creamFurMat,
    tailTipMat,
    hoofMat,
    noseDarkMat,
    eyeMat,
    antlerMat,
    frostTipMat,
    leatherMat,
    brassMat,
    braceSteelMat,
    cyanNeonMat,
    crimsonNeonMat,
    visorCyanMat,
    visorCrimsonMat,
  };
  return sharedAssets;
}

function createShoeRim(rx, rz) {
  const { hoofMat, cyanNeonMat } = getSharedAssets();
  const shoe = new THREE.Group();
  const sole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.035, 12), hoofMat);
  sole.scale.set(rx, 1, rz);
  shoe.add(sole);
  const rimMat = cyanNeonMat.clone();
  rimMat.emissiveIntensity = 0.4;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 5, 16), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(rx, rz, 0.22);
  rim.position.y = 0.017;
  shoe.add(rim);
  return shoe;
}

/**
 * Creates a sculpted cloven hoof (two angled dark toes with a crisp central cleft + tiny dewclaws).
 */
function createClovenHoof(hoofMat) {
  const hoofGroup = new THREE.Group();

  // Shape profile for one sleek angled hoof toe
  const toeGeo = new THREE.CylinderGeometry(0.024, 0.036, 0.072, 8);
  for (const side of [-1, 1]) {
    const toe = new THREE.Mesh(toeGeo, hoofMat);
    toe.position.set(side * 0.02, -0.026, -0.018);
    toe.scale.set(0.76, 1.0, 1.35);
    toe.rotation.x = 0.24;
    toe.rotation.z = -side * 0.08;
    hoofGroup.add(toe);
    const rim = createShoeRim(0.026, 0.049);
    rim.position.set(side * 0.02, -0.057, -0.018);
    hoofGroup.add(rim);
  }

  // Sole pad bridge inside the heel
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 8), hoofMat);
  heel.position.set(0, -0.022, 0.01);
  heel.scale.set(1.1, 0.65, 0.9);
  hoofGroup.add(heel);

  // Tiny rear dewclaws just above the fetlock/hoof
  for (const side of [-1, 1]) {
    const dew = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.032, 6), hoofMat);
    dew.position.set(side * 0.022, 0.04, 0.035);
    dew.rotation.x = 2.35;
    hoofGroup.add(dew);
  }

  return hoofGroup;
}

/**
 * Builds one articulated 3-segment reindeer leg with hip/shoulder pivot,
 * knee/hock joint pivot, fetlock pivot, brushed-steel ankle brace, and cloven hoof.
 */
function createArticulatedLeg({ side, isFront, assets, pipMat }) {
  const { furMat, darkFurMat, braceSteelMat, hoofMat } = assets;

  const hipPivot = new THREE.Group();
  const zPos = isFront ? -0.34 : 0.34;
  hipPivot.position.set(side * 0.175, -0.06, zPos);

  // Segment 1: Muscular upper shoulder / thigh
  const upperPivot = new THREE.Group();
  hipPivot.add(upperPivot);

  const upperLen = isFront ? 0.31 : 0.34;
  const upperRTop = isFront ? 0.096 : 0.12;
  const upperRBot = isFront ? 0.044 : 0.05;

  // Rounded muscle cap at hip/shoulder joint
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(upperRTop, 14, 12), isFront ? furMat : darkFurMat);
  shoulderCap.scale.set(0.86, 1.15, isFront ? 1.08 : 1.3);
  upperPivot.add(shoulderCap);

  const upperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(upperRTop * 0.88, upperRBot, upperLen, 12),
    isFront ? furMat : darkFurMat
  );
  upperMesh.scale.set(0.86, 1.0, 1.15);
  upperMesh.position.y = -upperLen * 0.5;
  upperPivot.add(upperMesh);

  // Natural resting angle: front humerus leans slightly back, hind femur leans forward
  upperPivot.rotation.x = isFront ? 0.14 : -0.26;

  // Segment 2: Slender angled shin / hock
  const lowerPivot = new THREE.Group();
  lowerPivot.position.set(0, -upperLen, 0);
  upperPivot.add(lowerPivot);

  // Prominent knee (front) or sharp hock (back)
  const jointRadius = isFront ? 0.04 : 0.046;
  const jointCap = new THREE.Mesh(new THREE.SphereGeometry(jointRadius, 10, 8), darkFurMat);
  if (!isFront) {
    // Pointed calcaneus/hock bump pointing rearward
    jointCap.scale.set(0.85, 1.05, 1.38);
    jointCap.position.z = 0.018;
  }
  lowerPivot.add(jointCap);

  const shinLen = isFront ? 0.32 : 0.33;
  const shinMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.026, shinLen, 10),
    darkFurMat
  );
  shinMesh.position.y = -shinLen * 0.5;
  lowerPivot.add(shinMesh);

  // Counter-angle so leg lands cleanly underneath body
  lowerPivot.rotation.x = isFront ? -0.18 : 0.34;

  // Minimal dark brushed-steel cyber ankle/shin brace + glowing indicator pip
  const braceY = -shinLen * 0.58;
  const braceGroup = new THREE.Group();
  braceGroup.position.set(0, braceY, 0);
  lowerPivot.add(braceGroup);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.085, 12), braceSteelMat);
  braceGroup.add(cuff);

  for (const ry of [-0.032, 0.032]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.006, 6, 14), braceSteelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = ry;
    braceGroup.add(rim);
  }

  // Tiny glowing indicator pip on outer side of brace
  const pip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.026, 0.016), pipMat);
  pip.position.set(side * 0.042, 0, -0.012);
  braceGroup.add(pip);

  // Segment 3: Short fetlock joint + cloven hoof
  const fetlockPivot = new THREE.Group();
  fetlockPivot.position.set(0, -shinLen, 0);
  lowerPivot.add(fetlockPivot);

  const fetlockBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkFurMat);
  fetlockPivot.add(fetlockBall);

  const pastern = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.08, 8), darkFurMat);
  pastern.position.set(0, -0.038, -0.014);
  pastern.rotation.x = -0.32;
  fetlockPivot.add(pastern);

  const hoof = createClovenHoof(hoofMat);
  hoof.position.set(0, -0.072, -0.028);
  fetlockPivot.add(hoof);

  return {
    hipPivot,
    upperPivot,
    lowerPivot,
    fetlockPivot,
    baseUpperX: upperPivot.rotation.x,
    baseLowerX: lowerPivot.rotation.x,
    baseFetlockX: fetlockPivot.rotation.x,
    isFront,
    side,
  };
}

/**
 * Builds one asymmetric branching bone-ivory antler using tapered TubeGeometry.
 */
function createAntler(side, antlerMat) {
  const antler = new THREE.Group();
  const isLeft = side < 0;

  // Textured pedicle burr where antler leaves the skull
  const burr = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 6, 12), antlerMat);
  burr.rotation.x = Math.PI / 2 - 0.25;
  antler.add(burr);

  // Main sweeping beam curving up, slightly back, out, and then forward
  const beamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.07, 0.14, 0.09),
    new THREE.Vector3(side * 0.21, 0.3, 0.16),
    new THREE.Vector3(side * (isLeft ? 0.28 : 0.25), 0.48, 0.08),
    new THREE.Vector3(side * (isLeft ? 0.25 : 0.22), 0.62, -0.06),
  ]);
  const beam = new THREE.Mesh(createTaperedTubeGeometry(beamCurve, 22, 8, 0.025, 0.005), antlerMat);
  antler.add(beam);

  // Tine 1: Sweeping forward brow tine (asymmetric lengths)
  const browCurve = new THREE.CatmullRomCurve3([
    beamCurve.getPointAt(0.18),
    new THREE.Vector3(side * 0.06, 0.12, -0.09),
    new THREE.Vector3(side * (isLeft ? 0.04 : 0.09), 0.15, isLeft ? -0.26 : -0.21),
    new THREE.Vector3(side * (isLeft ? 0.02 : 0.1), 0.22, isLeft ? -0.34 : -0.28),
  ]);
  antler.add(new THREE.Mesh(createTaperedTubeGeometry(browCurve, 14, 7, 0.017, 0.004), antlerMat));

  // Tine 2: Mid forward-upward bez tine
  const bezCurve = new THREE.CatmullRomCurve3([
    beamCurve.getPointAt(0.42),
    new THREE.Vector3(side * 0.21, 0.31, -0.02),
    new THREE.Vector3(side * (isLeft ? 0.22 : 0.18), 0.44, -0.16),
  ]);
  antler.add(new THREE.Mesh(createTaperedTubeGeometry(bezCurve, 12, 6, 0.015, 0.004), antlerMat));

  // Tine 3: Upper rear-upward fork tine
  const rearCurve = new THREE.CatmullRomCurve3([
    beamCurve.getPointAt(0.66),
    new THREE.Vector3(side * 0.3, 0.5, 0.18),
    new THREE.Vector3(side * 0.31, 0.62, 0.2),
  ]);
  antler.add(new THREE.Mesh(createTaperedTubeGeometry(rearCurve, 10, 6, 0.013, 0.0035), antlerMat));

  // Tine 4: Crown forward spike for rich branching silhouette
  const crownCurve = new THREE.CatmullRomCurve3([
    beamCurve.getPointAt(0.8),
    new THREE.Vector3(side * (isLeft ? 0.3 : 0.26), 0.6, -0.05),
    new THREE.Vector3(side * (isLeft ? 0.31 : 0.27), 0.69, -0.14),
  ]);
  antler.add(new THREE.Mesh(createTaperedTubeGeometry(crownCurve, 10, 6, 0.011, 0.003), antlerMat));

  const { frostTipMat } = getSharedAssets();
  for (const curve of [beamCurve, browCurve, bezCurve, rearCurve, crownCurve]) {
    const tipCurve = new THREE.CatmullRomCurve3([0.82, 0.91, 1].map((t) => curve.getPointAt(t)));
    antler.add(new THREE.Mesh(createTaperedTubeGeometry(tipCurve, 8, 6, 0.006, 0.0015), frostTipMat));
  }

  return antler;
}

/**
 * Builds a leaf-shaped reindeer ear with dark outer fur and cream inner hollow.
 */
function createEar(side, assets, addCyberTag) {
  const { darkFurMat, creamFurMat, braceSteelMat, cyanNeonMat } = assets;
  const earPivot = new THREE.Group();

  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0);
  earShape.bezierCurveTo(0.058, 0.03, 0.068, 0.11, 0.005, 0.195);
  earShape.bezierCurveTo(-0.062, 0.11, -0.054, 0.03, 0, 0);

  const outerGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.006,
    bevelThickness: 0.006,
  });
  outerGeo.translate(0, 0, -0.009);
  const outer = new THREE.Mesh(outerGeo, darkFurMat);
  earPivot.add(outer);

  const innerGeo = new THREE.ShapeGeometry(earShape, 10);
  const inner = new THREE.Mesh(innerGeo, creamFurMat);
  inner.scale.set(0.68, 0.72, 1);
  inner.position.set(0, 0.022, -0.016);
  earPivot.add(inner);

  // Orient gracefully outward and angled slightly back
  earPivot.rotation.set(-0.34, side * 0.45, -side * 0.96);

  // Small glowing micro-antenna / ear tag clipped to the left ear
  if (addCyberTag) {
    const tagGroup = new THREE.Group();
    tagGroup.position.set(side * 0.04, 0.105, -0.005);

    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.042, 0.044), braceSteelMat);
    tagGroup.add(clip);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.11, 6), braceSteelMat);
    antenna.position.set(0, 0.065, 0.012);
    antenna.rotation.x = 0.25;
    tagGroup.add(antenna);

    const ledTip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), cyanNeonMat);
    ledTip.position.set(0, 0.12, 0.026);
    tagGroup.add(ledTip);

    earPivot.add(tagGroup);
  }

  return earPivot;
}

/**
 * Builds a sleek angled metallic cyber visor with glowing thin slit lens across the eyes.
 */
function createCyberVisor(assets, isRudolph) {
  const { braceSteelMat, visorCyanMat, visorCrimsonMat } = assets;
  const lensMat = isRudolph ? visorCrimsonMat : visorCyanMat;
  const visorGroup = new THREE.Group();

  // Curved shield frame wrapping neatly across bridge of eyes
  const frameCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.158, 0.026, 0.04),
    new THREE.Vector3(-0.114, 0.014, -0.072),
    new THREE.Vector3(0.0, 0.006, -0.108),
    new THREE.Vector3(0.114, 0.014, -0.072),
    new THREE.Vector3(0.158, 0.026, 0.04),
  ]);
  const frame = new THREE.Mesh(new THREE.TubeGeometry(frameCurve, 22, 0.021, 8, false), braceSteelMat);
  visorGroup.add(frame);

  // Upper sleek brow plate
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.044, 0.03),
    new THREE.Vector3(-0.106, 0.035, -0.074),
    new THREE.Vector3(0.0, 0.028, -0.109),
    new THREE.Vector3(0.106, 0.035, -0.074),
    new THREE.Vector3(0.15, 0.044, 0.03),
  ]);
  const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 22, 0.013, 6, false), braceSteelMat);
  visorGroup.add(brow);

  // Crisp glowing slit lens nestled directly across the front arc
  const slitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.132, 0.02, -0.056),
    new THREE.Vector3(-0.074, 0.012, -0.099),
    new THREE.Vector3(0.0, 0.008, -0.123),
    new THREE.Vector3(0.074, 0.012, -0.099),
    new THREE.Vector3(0.132, 0.02, -0.056),
  ]);
  const slit = new THREE.Mesh(new THREE.TubeGeometry(slitCurve, 22, 0.0115, 8, false), lensMat);
  visorGroup.add(slit);

  // Side temple mounting pods
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10), braceSteelMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(side * 0.156, 0.026, 0.042);
    visorGroup.add(pod);

    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.152, 0.028, 0.048),
      new THREE.Vector3(side * 0.115, 0.042, 0.145),
      new THREE.Vector3(0, 0.046, 0.178),
    ]);
    visorGroup.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 12, 0.008, 6, false), braceSteelMat));
  }

  return visorGroup;
}

/**
 * Builds the dark stitched leather harness with brass jingle bells and
 * continuous cyan fiber-optic neon piping hugging the sculpted torso.
 */
function createHarness(assets) {
  const { leatherMat, brassMat, cyanNeonMat } = assets;
  const harness = new THREE.Group();

  function addBand(curve, width, closed) {
    const vertices = [], uvs = [], indices = [];
    const normal = new THREE.Vector3(), across = new THREE.Vector3();
    const segments = 32;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      normal.set(p.x, p.y + 0.015, 0).normalize();
      across.crossVectors(tangent, normal).normalize();
      for (const [w, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const v = p.clone().addScaledVector(across, w * width * 0.5).addScaledVector(normal, h * 0.009);
        vertices.push(v.x, v.y, v.z);
        uvs.push(t * 3, (w + 1) * 0.5);
      }
      if (i < segments) {
        for (let j = 0; j < 4; j++) {
          const a = i * 4 + j, b = i * 4 + (j + 1) % 4;
          indices.push(a, b, a + 4, b, b + 4, a + 4);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    harness.add(new THREE.Mesh(geo, leatherMat));
  }

  // Wider padded collar angled snugly around base of neck / chest
  const collarCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0.23, -0.25),
      new THREE.Vector3(0.195, 0.14, -0.34),
      new THREE.Vector3(0.24, -0.05, -0.44),
      new THREE.Vector3(0, -0.17, -0.47),
      new THREE.Vector3(-0.24, -0.05, -0.44),
      new THREE.Vector3(-0.195, 0.14, -0.34),
    ],
    true
  );
  addBand(collarCurve, 0.085, true);

  // Thin continuous cyan fiber-optic neon piping sitting FLUSH on the outer collar face
  const collarPipePts = collarCurve.getPoints(36).map((p) => {
    const out = p.clone();
    out.x *= 1.03;
    out.z -= 0.036;
    return out;
  });
  const collarNeonCurve = new THREE.CatmullRomCurve3(collarPipePts, true);
  harness.add(new THREE.Mesh(new THREE.TubeGeometry(collarNeonCurve, 38, 0.009, 6, true), cyanNeonMat));

  // Polished brass jingle bells suspended along the collar
  const bellGeo = new THREE.SphereGeometry(0.034, 10, 10);
  const bellRingGeo = new THREE.TorusGeometry(0.035, 0.0045, 5, 12);
  const bellPositions = [
    new THREE.Vector3(0, -0.22, -0.48),
    new THREE.Vector3(-0.16, -0.16, -0.46),
    new THREE.Vector3(0.16, -0.16, -0.46),
    new THREE.Vector3(-0.25, 0.02, -0.42),
    new THREE.Vector3(0.25, 0.02, -0.42),
  ];
  for (const bp of bellPositions) {
    const bell = new THREE.Mesh(bellGeo, brassMat);
    bell.position.copy(bp);
    harness.add(bell);

    const seam = new THREE.Mesh(bellRingGeo, leatherMat);
    seam.position.copy(bp);
    seam.rotation.x = Math.PI / 2;
    harness.add(seam);
  }

  // Wider snug girth / belly strap around the ribcage
  const girthCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0.258, -0.02),
      new THREE.Vector3(0.252, 0.14, -0.02),
      new THREE.Vector3(0.26, -0.06, -0.02),
      new THREE.Vector3(0, -0.245, -0.02),
      new THREE.Vector3(-0.26, -0.06, -0.02),
      new THREE.Vector3(-0.252, 0.14, -0.02),
    ],
    true
  );
  addBand(girthCurve, 0.07, true);

  // Diagonal criss-crossing leather straps + flush cyan fiber-optic lines along both flanks
  for (const side of [-1, 1]) {
    const flankUpper = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.21, 0.12, -0.34),
      new THREE.Vector3(side * 0.268, 0.02, -0.16),
      new THREE.Vector3(side * 0.24, -0.1, 0.02),
    ]);
    addBand(flankUpper, 0.052, false);

    const flankCross = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.24, -0.06, -0.42),
      new THREE.Vector3(side * 0.272, 0.05, -0.18),
      new THREE.Vector3(side * 0.232, 0.18, 0.04),
      new THREE.Vector3(side * 0.238, 0.11, 0.34),
    ]);
    addBand(flankCross, 0.052, false);

    // Flush continuous cyan fiber-optic neon line embedded on the outer face of the strap
    const neonFlankCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.26, -0.06, -0.42),
      new THREE.Vector3(side * 0.292, 0.05, -0.18),
      new THREE.Vector3(side * 0.252, 0.18, 0.04),
      new THREE.Vector3(side * 0.258, 0.11, 0.34),
    ]);
    harness.add(new THREE.Mesh(new THREE.TubeGeometry(neonFlankCurve, 24, 0.008, 6, false), cyanNeonMat));

    // Brass D-ring anchor for reins
    const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), brassMat);
    dRing.position.set(side * 0.23, 0.145, -0.35);
    dRing.rotation.y = Math.PI / 2;
    harness.add(dRing);
    const buckle = new THREE.Group();
    const barGeo = new THREE.BoxGeometry(0.014, 0.012, 0.075);
    for (const y of [-0.035, 0.035]) {
      const bar = new THREE.Mesh(barGeo, brassMat);
      bar.position.y = y;
      buckle.add(bar);
    }
    for (const z of [-0.034, 0, 0.034]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.07, 0.009), brassMat);
      bar.position.z = z;
      buckle.add(bar);
    }
    buckle.position.set(side * 0.284, 0.02, -0.02);
    harness.add(buckle);
  }

  // Spine/back strap connecting collar to rear saddle band
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.245, -0.25),
    new THREE.Vector3(0, 0.268, -0.02),
    new THREE.Vector3(0, 0.255, 0.26),
  ]);
  harness.add(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 14, 0.024, 6, false), leatherMat));

  // Small brass saddle buckle on top of back
  const topBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.08), brassMat);
  topBuckle.position.set(0, 0.275, -0.02);
  harness.add(topBuckle);

  const coreMat = cyanNeonMat.clone();
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.009, 8, 16), brassMat);
  bezel.position.set(0, -0.085, -0.515);
  harness.add(bezel);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.039), coreMat);
  core.position.set(0, -0.085, -0.521);
  core.scale.y = 1.25;
  harness.add(core);
  harness.userData.coreMaterial = coreMat;

  return harness;
}

/**
 * Creates a high-detail, anatomically proportioned cyberpunk reindeer facing -Z.
 * @param {boolean} isRudolph - When true, adds glowing red bulb nose + tight PointLight + crimson visor slit.
 * @returns {THREE.Group}
 */
function createProceduralReindeer(isRudolph = false) {
  const assets = getSharedAssets();
  const {
    furMat,
    darkFurMat,
    creamFurMat,
    tailTipMat,
    eyeMat,
    noseDarkMat,
    antlerMat,
    braceSteelMat,
    cyanNeonMat,
    crimsonNeonMat,
  } = assets;

  const root = new THREE.Group();
  root.name = isRudolph ? 'RudolphReindeer' : 'CyberReindeer';

  // Body pivot for gentle gallop heave/pitch
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  bodyPivot.position.z = -0.8;

  // Inner torso group scaled slightly for subtle breathing
  const torsoBreath = new THREE.Group();
  bodyPivot.add(torsoBreath);

  // 1. Smoothly Blended Organic Torso via high-segment LatheGeometry (facing -Z)
  const torsoProfile = [
    new THREE.Vector2(0.005, -0.54), // rump cap
    new THREE.Vector2(0.16, -0.5),
    new THREE.Vector2(0.245, -0.38), // rounded hindquarters
    new THREE.Vector2(0.255, -0.22),
    new THREE.Vector2(0.242, -0.04), // smooth waist transition (no sausage dip)
    new THREE.Vector2(0.262, 0.14),  // blended ribcage
    new THREE.Vector2(0.278, 0.34),  // broad muscular chest
    new THREE.Vector2(0.24, 0.49),
    new THREE.Vector2(0.135, 0.57),
    new THREE.Vector2(0.005, 0.59),  // brisket cap
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 32);
  torsoGeo.rotateX(-Math.PI / 2);
  const torsoMesh = new THREE.Mesh(torsoGeo, furMat);
  torsoMesh.scale.set(0.94, 1.03, 1.0);
  torsoBreath.add(torsoMesh);

  // Smooth overlapping anatomical blends for chest, withers, belly & hindquarters
  const chestMuscle = new THREE.Mesh(new THREE.SphereGeometry(0.265, 22, 18), furMat);
  chestMuscle.position.set(0, 0.01, -0.28);
  chestMuscle.scale.set(0.94, 1.04, 1.32);
  torsoBreath.add(chestMuscle);

  const creamRuff = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 16), creamFurMat);
  creamRuff.position.set(0, -0.09, -0.4);
  creamRuff.scale.set(0.86, 1.0, 1.12);
  torsoBreath.add(creamRuff);

  // Fluffy cream-white chest ruff tufts/cones
  for (let i = 0; i < 7; i++) {
    const angle = ((i - 3) / 3) * 0.65;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.075 - Math.abs(i - 3) * 0.008, 0.24, 8), creamFurMat);
    tuft.position.set(Math.sin(angle) * 0.16, -0.17 + Math.abs(i - 3) * 0.012, -0.46 - Math.cos(angle) * 0.06);
    tuft.rotation.x = Math.PI - 0.35;
    tuft.rotation.z = -angle * 0.35;
    torsoBreath.add(tuft);
  }

  const withers = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), darkFurMat);
  withers.position.set(0, 0.11, -0.2);
  withers.scale.set(0.9, 0.88, 1.5);
  torsoBreath.add(withers);

  const bellyUnder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), creamFurMat);
  bellyUnder.position.set(0, -0.105, 0.02);
  bellyUnder.scale.set(0.88, 0.66, 1.75);
  torsoBreath.add(bellyUnder);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), furMat);
  rump.position.set(0, 0.025, 0.3);
  rump.scale.set(0.94, 0.98, 1.24);
  torsoBreath.add(rump);

  // 2. Short sculpted white-tipped tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.12, 0.52);
  bodyPivot.add(tailPivot);

  const tailBaseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.03, 0.09),
    new THREE.Vector3(0, -0.08, 0.16),
  ]);
  tailPivot.add(new THREE.Mesh(createTaperedTubeGeometry(tailBaseCurve, 10, 8, 0.058, 0.042, false), darkFurMat));

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), tailTipMat);
  tailTip.position.set(0, -0.1, 0.175);
  tailTip.scale.set(0.85, 0.85, 1.45);
  tailTip.rotation.x = 0.55;
  tailPivot.add(tailTip);

  // 3. Arched Strong Neck
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.14, -0.37);
  bodyPivot.add(neckPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0.06),
    new THREE.Vector3(0, 0.16, -0.08),
    new THREE.Vector3(0, 0.36, -0.2),
    new THREE.Vector3(0, 0.45, -0.26),
  ]);
  const neckMesh = new THREE.Mesh(createTaperedTubeGeometry(neckCurve, 18, 14, 0.195, 0.112, false), furMat);
  neckMesh.scale.set(0.88, 1.0, 1.06);
  neckPivot.add(neckMesh);

  // Thick, fluffy cream-white throat/neck ruff tufts cascading down front of neck
  const throatRuff = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), creamFurMat);
  throatRuff.position.set(0, 0.1, -0.14);
  throatRuff.scale.set(0.74, 1.48, 0.96);
  throatRuff.rotation.x = 0.48;
  neckPivot.add(throatRuff);

  for (let i = 0; i < 5; i++) {
    const ty = -0.02 + i * 0.085;
    const tz = -0.16 - i * 0.024;
    const ruffCone = new THREE.Mesh(new THREE.ConeGeometry(0.085 - i * 0.008, 0.22, 8), creamFurMat);
    ruffCone.position.set(0, ty, tz);
    ruffCone.rotation.x = Math.PI - 0.55;
    neckPivot.add(ruffCone);
  }

  // 4. Detailed Sculpted Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.45, -0.27);
  neckPivot.add(headPivot);

  // Cranium / forehead
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.148, 18, 14), darkFurMat);
  cranium.position.set(0, 0.02, 0.02);
  cranium.scale.set(0.86, 0.9, 1.08);
  headPivot.add(cranium);

  // Clearer brow line ridges above the eyes
  for (const side of [-1, 1]) {
    const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.075, 5, 8), darkFurMat);
    browRidge.position.set(side * 0.078, 0.056, -0.068);
    browRidge.rotation.z = Math.PI / 2 - side * 0.22;
    browRidge.rotation.y = side * 0.3;
    headPivot.add(browRidge);
  }

  // Defined jawline & cheeks
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), furMat);
  jaw.position.set(0, -0.045, -0.01);
  jaw.scale.set(0.88, 0.72, 1.24);
  headPivot.add(jaw);

  // Longer, more tapered muzzle/snout with dark nostril details
  const muzzleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, -0.02),
    new THREE.Vector3(0, -0.036, -0.18),
    new THREE.Vector3(0, -0.076, -0.355),
  ]);
  const muzzle = new THREE.Mesh(createTaperedTubeGeometry(muzzleCurve, 16, 12, 0.098, 0.05), furMat);
  muzzle.scale.set(0.9, 0.86, 1.0);
  headPivot.add(muzzle);

  // Dark nostril details on the muzzle tip sides
  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), noseDarkMat);
    nostril.position.set(side * 0.032, -0.066, -0.335);
    nostril.scale.set(0.7, 0.85, 1.35);
    headPivot.add(nostril);
  }

  // Soft cream chin pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), creamFurMat);
  chin.position.set(0, -0.098, -0.305);
  chin.scale.set(0.88, 0.65, 1.18);
  headPivot.add(chin);

  // Slightly larger dark glossy almond eyes with subtle eyelid rims
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), eyeMat);
    eye.position.set(side * 0.104, 0.016, -0.072);
    eye.scale.set(0.74, 0.84, 1.34);
    eye.rotation.y = side * 0.35;
    headPivot.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd9faff }));
    glint.position.set(side * 0.126, 0.03, -0.095);
    headPivot.add(glint);

    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.006, 6, 12), darkFurMat);
    lid.position.set(side * 0.102, 0.018, -0.072);
    lid.rotation.y = side * Math.PI * 0.36;
    headPivot.add(lid);
  }

  // Leaf-shaped ears angled slightly back (micro-antenna tag on left ear)
  const earLeft = createEar(-1, assets, true);
  earLeft.position.set(-0.095, 0.1, 0.085);
  headPivot.add(earLeft);

  const earRight = createEar(1, assets, false);
  earRight.position.set(0.095, 0.1, 0.085);
  headPivot.add(earRight);

  // Asymmetric branching bone-ivory antlers
  for (const side of [-1, 1]) {
    const antler = createAntler(side, antlerMat);
    antler.position.set(side * 0.068, 0.135, 0.045);
    headPivot.add(antler);
  }

  // Cyber visor / goggles wrapped across bridge of eyes
  const visor = createCyberVisor(assets, isRudolph);
  visor.position.set(0, 0.008, -0.012);
  headPivot.add(visor);

  // Nose (Rudolph gets glossy translucent glowing red bulb + tight PointLight)
  let rudolphBulb = null;
  let rudolphLight = null;
  if (isRudolph) {
    // Sleek cyber bezel collar anchoring the glowing bulb
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 8, 16), braceSteelMat);
    bezel.position.set(0, -0.076, -0.356);
    headPivot.add(bezel);

    const rudolphMat = new THREE.MeshPhysicalMaterial({
      color: 0xff2a4b,
      emissive: 0xff2a4b,
      emissiveIntensity: 2.4,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.35,
      transparent: true,
      opacity: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    rudolphBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), rudolphMat);
    rudolphBulb.position.set(0, -0.076, -0.388);
    headPivot.add(rudolphBulb);

    rudolphLight = new THREE.PointLight(0xff2a4b, 1.4, 3.5);
    rudolphLight.position.set(0, -0.076, -0.46);
    headPivot.add(rudolphLight);
  } else {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), noseDarkMat);
    nose.position.set(0, -0.076, -0.368);
    nose.scale.set(1.08, 0.84, 0.95);
    headPivot.add(nose);
  }

  // 5. Cyberpunk Harness (leather collar, bells, straps, cyan fiber-optic piping)
  const harness = createHarness(assets);
  bodyPivot.add(harness);

  // 6. Four Articulated 3-Segment Legs + Cloven Hooves
  const pipMat = isRudolph ? crimsonNeonMat : cyanNeonMat;
  const fl = createArticulatedLeg({ side: -1, isFront: true, assets, pipMat });
  const fr = createArticulatedLeg({ side: 1, isFront: true, assets, pipMat });
  const bl = createArticulatedLeg({ side: -1, isFront: false, assets, pipMat });
  const br = createArticulatedLeg({ side: 1, isFront: false, assets, pipMat });

  bodyPivot.add(fl.hipPivot, fr.hipPivot, bl.hipPivot, br.hipPivot);

  // Store animation references in userData
  root.userData.anim = {
    bodyPivot,
    torsoBreath,
    neckPivot,
    headPivot,
    tailPivot,
    earLeft,
    earRight,
    legs: [fl, fr, bl, br],
    rudolphBulb,
    rudolphLight,
    coreMaterial: harness.userData.coreMaterial,
  };

  return root;
}

export function createReindeer(isRudolph = false) {
  const root = createProceduralReindeer(isRudolph);
  loadReindeerModel().then((gltf) => {
    const { deer, noseLight, noseMaterial, coreMaterial } = createGlbReindeer(gltf.scene, isRudolph);
    root.clear();
    root.userData.anim = null;
    root.userData.glbAnim = { deer, noseLight, noseMaterial, coreMaterial };
    root.add(deer);
  }).catch((error) => {
    console.warn('Could not load reindeer.glb; keeping procedural reindeer.', error);
  });
  return root;
}

/**
 * Animates a reindeer group created by createReindeer():
 * smooth alternating front/back galloping cycle on leg pivots,
 * secondary shin/hock flexion, subtle head bob, and gentle torso breathing.
 *
 * @param {THREE.Group} group - The reindeer group returned by createReindeer().
 * @param {number} time - Elapsed time in seconds.
 * @param {number} [phase=0] - Phase offset to desynchronize pairs of reindeer.
 */
export function updateReindeer(group, time, phase = 0) {
  const glbAnim = group?.userData?.glbAnim;
  if (glbAnim) {
    glbAnim.deer.position.y = Math.sin(time * 8.2 + phase) * 0.045;
    glbAnim.deer.rotation.x = Math.cos(time * 8.2 + phase) * 0.025;
    const pulse = 1 + Math.sin(time * 5 + phase) * 0.18;
    if (glbAnim.noseLight) glbAnim.noseLight.intensity = 0.85 * pulse;
    if (glbAnim.noseMaterial) glbAnim.noseMaterial.emissiveIntensity = 2.4 * pulse;
    if (glbAnim.coreMaterial) glbAnim.coreMaterial.emissiveIntensity = 1.75 * (1 + Math.sin(time * 3 + phase) * 0.12);
    return;
  }
  const anim = group?.userData?.anim;
  if (!anim) return;

  const t = time * 8.2 + phase;
  if (anim.coreMaterial) anim.coreMaterial.emissiveIntensity = 1.75 * (1 + Math.sin(time * 3 + phase) * 0.12);

  // Gentle vertical gallop heave & subtle body pitch rock
  anim.bodyPivot.position.y = Math.sin(t) * 0.065;
  anim.bodyPivot.rotation.x = Math.cos(t) * 0.048;

  // Gentle torso breathing expansion (independent of leg attachment points)
  const breath = Math.sin(time * 2.2 + phase) * 0.022;
  anim.torsoBreath.scale.set(1 + breath, 1 + breath * 0.7, 1);

  // Subtle counter-balanced neck & head bob
  anim.neckPivot.rotation.x = Math.sin(t + 0.65) * 0.075;
  anim.headPivot.rotation.x = Math.cos(t + 0.35) * 0.055;

  // Natural alternating front/back gallop pitch + secondary lower-leg flex
  for (const leg of anim.legs) {
    const legPhase = leg.isFront
      ? t + (leg.side < 0 ? 0.0 : 0.28)
      : t + Math.PI * 0.92 + (leg.side < 0 ? 0.0 : 0.28);

    const swing = Math.sin(legPhase);
    const flex = Math.max(0, Math.cos(legPhase));

    leg.hipPivot.rotation.x = swing * (leg.isFront ? 0.56 : 0.52);
    leg.lowerPivot.rotation.x = leg.baseLowerX + flex * (leg.isFront ? 0.42 : -0.32);
    leg.fetlockPivot.rotation.x = leg.baseFetlockX + Math.sin(legPhase - 0.5) * 0.22;
  }

  // Tiny ear sway & tail flick
  anim.earLeft.rotation.x = -0.34 + Math.sin(time * 1.9 + phase) * 0.045;
  anim.earRight.rotation.x = -0.34 + Math.sin(time * 2.1 + phase + 0.8) * 0.045;
  anim.tailPivot.rotation.y = Math.sin(time * 3.4 + phase) * 0.14;
  anim.tailPivot.rotation.x = Math.cos(t) * 0.08;

  // Subtle alive pulse on Rudolph's glowing red nose
  if (anim.rudolphBulb && anim.rudolphLight) {
    const pulse = 1.0 + Math.sin(time * 5.0 + phase) * 0.18;
    anim.rudolphBulb.material.emissiveIntensity = 2.4 * pulse;
    anim.rudolphLight.intensity = 1.4 * pulse;
  }
}
