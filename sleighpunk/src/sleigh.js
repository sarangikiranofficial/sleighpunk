import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createReindeer, updateReindeer } from './reindeer.js';

let santaModelPromise;

function createSeatedSanta(scene, showcase = false) {
  const oriented = new THREE.Group();
  oriented.rotation.y = Math.PI;
  oriented.add(scene.clone(true));
  oriented.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(oriented);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 1.75 / size.y;
  const hip = 0.14;
  const hipSourceY = bounds.min.y + size.y * 0.49;
  const fit = new THREE.Matrix4().makeScale(scale, scale, scale);
  fit.setPosition(-center.x * scale, hip - hipSourceY * scale, 0.04 - center.z * scale);
  const seated = new THREE.Group();
  const kneeLength = 1.75 * 0.25;
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const axis = new THREE.Vector3(1, 0, 0);
  const crimson = new THREE.Color(0x981326);
  const fur = new THREE.Color(0xf1dfbd);
  const charcoal = new THREE.Color(0x24202a);
  const skin = new THREE.Color(0xe6a17c);
  const color = new THREE.Color();
  const smooth = THREE.MathUtils.smoothstep;
  const gripSum = new THREE.Vector3();
  let gripCount = 0;
  oriented.traverse((obj) => {
    if (!obj.isMesh) return;
    const geometry = obj.geometry.clone();
    const source = obj.geometry.getAttribute('position');
    const colors = new Float32Array(source.count * 3);
    for (let i = 0; i < source.count; i++) {
      const x = Math.abs(source.getX(i));
      const y = source.getY(i);
      const z = source.getZ(i); // The source face points toward +Z.
      color.copy(crimson);
      const boot = 1 - smooth(y, -0.59, -0.55);
      const belt = smooth(y, -0.06, -0.04) * (1 - smooth(y, 0.07, 0.09));
      const glove = smooth(x, 0.32, 0.38) * (1 - smooth(y, 0.04, 0.10)) * smooth(y, -0.25, -0.20);
      color.lerp(charcoal, Math.max(boot, belt, glove));
      const hem = smooth(y, -0.22, -0.19) * (1 - smooth(y, -0.15, -0.12)) * (1 - smooth(x, 0.29, 0.34));
      const brim = smooth(y, 0.77, 0.79) * (1 - smooth(y, 0.82, 0.84));
      const beard = smooth(y, 0.41, 0.45) * (1 - smooth(y, 0.64, 0.67))
        * smooth(z, 0.06, 0.12) * (1 - smooth(x, 0.13, 0.19));
      const trim = (1 - smooth(x, 0.025, 0.045)) * smooth(z, 0.13, 0.18)
        * smooth(y, 0.09, 0.12) * (1 - smooth(y, 0.42, 0.45));
      color.lerp(fur, Math.max(hem, brim, beard, trim));
      const face = smooth(y, 0.63, 0.66) * (1 - smooth(y, 0.76, 0.79))
        * smooth(z, 0.035, 0.085) * (1 - smooth(x, 0.12, 0.16));
      color.lerp(skin, face);
      color.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fit, obj.matrixWorld));
    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    // Bend the standing mesh at the hips and knees, leaving the arms with the torso.
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i);
      if (showcase) {
        const x = source.getX(i);
        const y = source.getY(i);
        // The low outer coat is close to the gloves in height. Only the
        // outermost vertices participate in the low arm pose.
        const lowArmMask = Math.max(smooth(Math.abs(x), 0.30, 0.34), smooth(y, -0.16, -0.08));
        const arm = smooth(Math.abs(x), 0.20, 0.34) * (1 - smooth(y, 0.45, 0.55)) * smooth(y, -0.27, -0.19) * lowArmMask;
        // Reach one arm forward and lift the other toward the shoulder.
        const side = point.x > 0 ? 1 : -1;
        const shoulder = new THREE.Vector3(side * 0.27, 0.61, 0.04);
        const elbow = new THREE.Vector3(side * 0.35, 0.34, 0.04);
        const bend = arm * (1 - smooth(y, 0.15, 0.25)) * (side > 0 ? 1.3 : 0.25);
        const angle = arm * (side > 0 ? 1.65 : 1.12);
        point.sub(elbow).applyAxisAngle(axis, bend).add(elbow);
        point.sub(shoulder).applyAxisAngle(axis, angle).add(shoulder);
        if (normals) {
          normal.fromBufferAttribute(normals, i).applyAxisAngle(axis, angle + bend);
          normals.setXYZ(i, normal.x, normal.y, normal.z);
        }
      }
      // Below the gloves, both legs need the same bend across their full
      // width. A lateral fade here leaves the outer shins standing upright.
      const lowerBody = 1 - smooth(source.getY(i), -0.30, -0.24);
      const lateralWeight = 1 - smooth(Math.abs(point.x), 0.24, 0.39);
      const legWeight = THREE.MathUtils.lerp(lateralWeight, 1, lowerBody);
      const hipWeight = 1 - THREE.MathUtils.smoothstep(point.y, hip - 0.08, hip + 0.08);
      const kneeWeight = 1 - THREE.MathUtils.smoothstep(point.y, hip - kneeLength - 0.08, hip - kneeLength + 0.08);
      const hipAngle = THREE.MathUtils.lerp(Math.PI * 0.5, Math.PI * 0.39, lowerBody) * legWeight * hipWeight;
      const kneeAngle = -THREE.MathUtils.lerp(Math.PI * 0.5, Math.PI * 0.43, lowerBody) * legWeight * kneeWeight;
      point.y -= hip;
      point.applyAxisAngle(axis, hipAngle);
      point.z += kneeLength;
      point.applyAxisAngle(axis, kneeAngle);
      point.z -= kneeLength;
      point.y += hip;
      positions.setXYZ(i, point.x, point.y, point.z);
      if (showcase && source.getX(i) < -0.34 && source.getY(i) > -0.24 && source.getY(i) < -0.08) {
        gripSum.add(point);
        gripCount++;
      }
      if (normals) {
        normal.fromBufferAttribute(normals, i).applyAxisAngle(axis, hipAngle + kneeAngle);
        normals.setXYZ(i, normal.x, normal.y, normal.z);
      }
    }
    positions.needsUpdate = true;
    if (normals) normals.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.82, metalness: 0.02,
    }));
    mesh.castShadow = obj.castShadow;
    mesh.receiveShadow = obj.receiveShadow;
    seated.add(mesh);
  });
  seated.scale.setScalar(1.4);
  seated.position.set(0, hip * (1 - 1.4), 0.04 * (1 - 1.4));
  if (gripCount) {
    seated.userData.gripPoint = gripSum.multiplyScalar(1 / gripCount).multiplyScalar(1.4).add(seated.position);
  }
  return seated;
}

function createMahoganyTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d');

  const grad = cCtx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#2b140c');
  grad.addColorStop(0.5, '#4a2518');
  grad.addColorStop(1, '#2b140c');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 512, 512);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 220; i++) {
    const y = Math.random() * 512;
    const h = 1 + Math.random() * 3.5;
    const dark = i % 2 === 0;
    cCtx.fillStyle = dark ? 'rgba(24, 9, 4, 0.42)' : 'rgba(98, 48, 28, 0.28)';
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.bezierCurveTo(170, y + (Math.random() - 0.5) * 14, 340, y + (Math.random() - 0.5) * 14, 512, y);
    cCtx.lineTo(512, y + h);
    cCtx.lineTo(0, y + h);
    cCtx.closePath();
    cCtx.fill();

    bCtx.fillStyle = dark ? 'rgba(55, 55, 55, 0.5)' : 'rgba(195, 195, 195, 0.35)';
    bCtx.fillRect(0, y, 512, h * 0.7);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createVelvetTuftBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, 256, 256);

  const step = 32;
  ctx.strokeStyle = '#606060';
  ctx.lineWidth = 3;
  for (let i = -256; i < 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }

  // Tuft dimples at intersections
  ctx.fillStyle = '#383838';
  for (let x = 0; x <= 256; x += step) {
    for (let y = 0; y <= 256; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createPeppermintStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8f8fa';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#e01230';
  for (let i = -256; i < 512; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 22, 0);
    ctx.lineTo(i + 278, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPeppermintSpiralTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const arms = 6;
  ctx.strokeStyle = '#e01230';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';

  for (let a = 0; a < arms; a++) {
    ctx.beginPath();
    const baseAngle = (a / arms) * Math.PI * 2;
    for (let r = 4; r <= 128; r += 3) {
      const theta = baseAngle + r * 0.026;
      const x = cx + Math.cos(theta) * r;
      const y = cy + Math.sin(theta) * r;
      if (r === 4) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMk2CandyStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5f6f8';
  ctx.fillRect(0, 0, 256, 256);

  const stripes = [
    { offset: 0, width: 32, color: '#147a3c' },
    { offset: 48, width: 20, color: '#d41b2c' },
    { offset: 96, width: 34, color: '#147a3c' },
    { offset: 146, width: 22, color: '#d41b2c' },
    { offset: 196, width: 30, color: '#147a3c' },
    { offset: 240, width: 18, color: '#d41b2c' },
  ];
  for (const s of stripes) {
    ctx.fillStyle = s.color;
    for (const shift of [-256, 0, 256]) {
      const i = s.offset + shift;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s.width, 0);
      ctx.lineTo(i + s.width + 256, 256);
      ctx.lineTo(i + 256, 256);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMk2PeppermintSpiralTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const arms = 8;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';

  for (let a = 0; a < arms; a++) {
    ctx.strokeStyle = a % 2 === 0 ? '#d81b2e' : '#147a3c';
    ctx.beginPath();
    const baseAngle = (a / arms) * Math.PI * 2;
    for (let r = 6; r <= 126; r += 3) {
      const theta = baseAngle + r * 0.025;
      const x = cx + Math.cos(theta) * r;
      const y = cy + Math.sin(theta) * r;
      if (r === 6) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPressureGaugeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e7edf2';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1b2230';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Blue/cyan normal arc and red danger arc
  ctx.strokeStyle = '#00a8cc';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 42, Math.PI * 0.8, Math.PI * 1.75);
  ctx.stroke();

  ctx.strokeStyle = '#d92638';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 42, Math.PI * 1.75, Math.PI * 2.2);
  ctx.stroke();

  // Tick marks
  ctx.strokeStyle = '#263042';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.8 + (i / 8) * Math.PI * 1.4;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 32, 64 + Math.sin(a) * 32);
    ctx.lineTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46);
    ctx.stroke();
  }

  // Needle
  ctx.strokeStyle = '#1a1f2c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(94, 40);
  ctx.stroke();

  ctx.fillStyle = '#d92638';
  ctx.beginPath();
  ctx.arc(64, 64, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBazookaMk2(brassMat, steelMat) {
  const g = new THREE.Group();
  const stripeTex = createMk2CandyStripeTexture();
  const spiralTex = createMk2PeppermintSpiralTexture();

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x202634,
    roughness: 0.38,
    metalness: 0.86,
  });
  const candyBarrelMat = new THREE.MeshPhysicalMaterial({
    map: stripeTex,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });
  const discAmmoMat = new THREE.MeshStandardMaterial({
    map: spiralTex,
    roughness: 0.24,
    metalness: 0.05,
  });
  const cableCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const cableScarletMat = new THREE.MeshStandardMaterial({
    color: 0xff2a4b,
    emissive: 0xff2a4b,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const rivetMat = new THREE.MeshStandardMaterial({
    color: 0xc99c3e,
    metalness: 0.9,
    roughness: 0.26,
  });

  // Shorter, noticeably thicker candy-striped main barrel (clearcoat green/red/white)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 1.06, 26), candyBarrelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0, -0.34);
  g.add(barrel);

  // Heavy flared dark-steel muzzle rim + recessed glowing scarlet inner ring
  const muzzleOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.25, 0.22, 24), darkSteelMat);
  muzzleOuter.rotation.x = Math.PI / 2;
  muzzleOuter.position.set(0, 0, -0.96);
  g.add(muzzleOuter);

  const muzzleLip = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.036, 10, 24), darkSteelMat);
  muzzleLip.position.set(0, 0, -1.07);
  g.add(muzzleLip);

  const muzzleGlow = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.024, 8, 22), cableScarletMat);
  muzzleGlow.position.set(0, 0, -1.04);
  g.add(muzzleGlow);

  // Top front circular ring sight
  const sightPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.07), darkSteelMat);
  sightPost.position.set(0, 0.28, -0.84);
  g.add(sightPost);
  const sightRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 8, 18), darkSteelMat);
  sightRing.position.set(0, 0.36, -0.84);
  g.add(sightRing);

  // Heavy dark-steel clamping collars with brass rivets
  for (const cz of [-0.82, -0.44, -0.06, 0.26]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.095, 22), darkSteelMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0, cz);
    g.add(collar);

    const lugTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.12), darkSteelMat);
    lugTop.position.set(0, 0.255, cz);
    g.add(lugTop);

    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2 + 0.3;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), rivetMat);
      rivet.position.set(Math.cos(a) * 0.268, Math.sin(a) * 0.268, cz);
      g.add(rivet);
    }
  }

  // Side ribbed cooling coil rod (both flanks)
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.56, 12), darkSteelMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 0.275, 0.0, -0.2);
    g.add(rail);
    for (let i = 0; i < 7; i++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.022, 12), brassMat);
      fin.rotation.x = Math.PI / 2;
      fin.position.set(side * 0.275, 0.0, -0.38 + i * 0.055);
      g.add(fin);
    }
  }

  // Rear receiver housing + stock brace
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.62), darkSteelMat);
  receiver.position.set(0, 0.02, 0.38);
  g.add(receiver);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.36), darkSteelMat);
  stock.position.set(0, -0.02, 0.8);
  g.add(stock);

  const stockButt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.08), darkSteelMat);
  stockButt.position.set(0, -0.04, 0.99);
  g.add(stockButt);

  // Under-barrel grip & forward brace handle
  const railBottom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.42), darkSteelMat);
  railBottom.position.set(0, -0.29, -0.52);
  g.add(railBottom);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.14), darkSteelMat);
  grip.position.set(0, -0.31, 0.22);
  grip.rotation.x = 0.24;
  g.add(grip);

  // Compact side capacitor / MK II pressure gauge box with tiny status LEDs
  const capBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.28), darkSteelMat);
  capBox.position.set(0.24, 0.04, 0.34);
  g.add(capBox);

  const ledColors = [0x00e1ff, 0x2dff9a, 0xffaa22, 0xff2a4b];
  ledColors.forEach((col, idx) => {
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 6, 6),
      new THREE.MeshBasicMaterial({ color: col })
    );
    led.position.set(0.315, 0.0 + (idx % 2) * 0.055, 0.28 + Math.floor(idx / 2) * 0.06);
    g.add(led);
  });

  // Curved overhead rear feed rack cage widened cleanly to prevent any clipping/z-fighting
  const rackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0.72),
    new THREE.Vector3(0, 0.5, 0.78),
    new THREE.Vector3(0, 0.78, 0.58),
    new THREE.Vector3(0, 0.84, 0.22),
  ]);
  for (const side of [-1, 1]) {
    const railPts = rackCurve.getPoints(14).map((p) => new THREE.Vector3(side * 0.165, p.y, p.z));
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const cageRail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 20, 0.022, 6, false), darkSteelMat);
    g.add(cageRail);
  }
  // Feed rack end chute lip widened to match outer rails
  const chuteLip = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.24, 0.14), darkSteelMat);
  chuteLip.position.set(0, 0.82, 0.16);
  g.add(chuteLip);

  // Chunky, solid red-green-white swirled peppermint discs (double thickness, zero overlap)
  const peppermintCount = 5;
  for (let i = 0; i < peppermintCount; i++) {
    const t = 0.12 + (i / (peppermintCount - 1)) * 0.74;
    const pt = rackCurve.getPoint(t);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.15, 24), discAmmoMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.set(0, pt.y, pt.z);
    g.add(disc);
  }

  // Thin glowing cyan (#00e1ff) & scarlet (#ff2a4b) neon energy wires hugging receiver and barrel
  const wireDefs = [
    {
      mat: cableCyanMat,
      r: 0.016,
      pts: [
        new THREE.Vector3(0.22, 0.12, 0.48),
        new THREE.Vector3(0.27, 0.22, 0.24),
        new THREE.Vector3(0.24, 0.26, -0.06),
        new THREE.Vector3(0.22, 0.24, -0.44),
      ],
    },
    {
      mat: cableScarletMat,
      r: 0.015,
      pts: [
        new THREE.Vector3(0.26, -0.06, 0.44),
        new THREE.Vector3(0.28, -0.18, 0.14),
        new THREE.Vector3(0.24, -0.22, -0.18),
        new THREE.Vector3(0.2, -0.18, -0.44),
      ],
    },
    {
      mat: cableCyanMat,
      r: 0.014,
      pts: [
        new THREE.Vector3(-0.22, 0.08, 0.66),
        new THREE.Vector3(-0.27, 0.2, 0.36),
        new THREE.Vector3(-0.24, 0.24, 0.02),
        new THREE.Vector3(-0.22, 0.22, -0.42),
      ],
    },
    {
      mat: cableScarletMat,
      r: 0.014,
      pts: [
        new THREE.Vector3(-0.22, -0.04, 0.68),
        new THREE.Vector3(-0.26, -0.16, 0.3),
        new THREE.Vector3(-0.22, -0.18, -0.06),
      ],
    },
  ];
  for (const w of wireDefs) {
    const wc = new THREE.CatmullRomCurve3(w.pts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(wc, 22, w.r, 6, false), w.mat));
  }

  return g;
}

function createCryoCannonMk2(brassMat, steelMat, cyanNeonMat) {
  const g = new THREE.Group();
  const gaugeTex = createPressureGaugeTexture();

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1d2330,
    roughness: 0.36,
    metalness: 0.88,
  });
  const glassChamberMat = new THREE.MeshPhysicalMaterial({
    color: 0x72dcff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  });
  const cryoOrbMat = new THREE.MeshStandardMaterial({
    color: 0x7deeff,
    emissive: 0x22c8ff,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.25,
  });
  const cryoOrbAltMat = new THREE.MeshStandardMaterial({
    color: 0xb6ecff,
    emissive: 0x3b9eff,
    emissiveIntensity: 0.72,
    roughness: 0.15,
    metalness: 0.35,
  });
  const hoseCyanMat = new THREE.MeshStandardMaterial({
    color: 0x33e6ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 1.25,
    roughness: 0.18,
  });
  const gaugeFaceMat = new THREE.MeshBasicMaterial({ map: gaugeTex });

  // Heavy rounded dark-steel rear housing
  const rearDome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 14), darkSteelMat);
  rearDome.scale.set(1.0, 1.0, 0.72);
  rearDome.position.set(0, 0, 0.56);
  g.add(rearDome);

  const rearCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.295, 0.14, 22), darkSteelMat);
  rearCollar.rotation.x = Math.PI / 2;
  rearCollar.position.set(0, 0, 0.44);
  g.add(rearCollar);

  // Side pressure gauge on rear housing (outer left side)
  const gaugeBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.04, 16), brassMat);
  gaugeBezel.rotation.z = Math.PI / 2;
  gaugeBezel.position.set(-0.28, 0.06, 0.48);
  g.add(gaugeBezel);

  const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.068, 16), gaugeFaceMat);
  gaugeFace.rotation.y = -Math.PI / 2;
  gaugeFace.position.set(-0.302, 0.06, 0.48);
  g.add(gaugeFace);

  // Small cyan readout panel below gauge
  const readoutPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.16), darkSteelMat);
  readoutPanel.position.set(-0.285, -0.07, 0.46);
  g.add(readoutPanel);
  const readoutGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.032), cyanNeonMat);
  readoutGlow.rotation.y = -Math.PI / 2;
  readoutGlow.position.set(-0.312, -0.06, 0.46);
  g.add(readoutGlow);

  // Transparent pressurized glass chamber filled with glowing icy-blue cryo-ornaments
  const chamberLen = 0.66;
  const chamberZ = 0.06;
  const orbPositions = [
    [-0.1, 0.08, -0.14],
    [0.09, 0.09, -0.1],
    [-0.08, -0.1, -0.08],
    [0.1, -0.09, -0.12],
    [0.0, 0.01, 0.04],
    [-0.12, 0.04, 0.16],
    [0.11, 0.05, 0.18],
    [-0.06, -0.1, 0.2],
    [0.08, -0.08, 0.22],
  ];
  orbPositions.forEach(([ox, oy, oz], idx) => {
    const r = 0.085 + (idx % 3) * 0.012;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      idx % 2 === 0 ? cryoOrbMat : cryoOrbAltMat
    );
    orb.position.set(ox, oy, chamberZ + oz);
    g.add(orb);

    // Small metallic ornament cap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.032, 8), brassMat);
    cap.position.set(ox, oy + r + 0.008, chamberZ + oz);
    g.add(cap);
  });

  const chamberGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, chamberLen, 24), glassChamberMat);
  chamberGlass.rotation.x = Math.PI / 2;
  chamberGlass.position.set(0, 0, chamberZ);
  g.add(chamberGlass);

  // Dark-steel structural frame rails clamping the glass chamber
  for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, chamberLen + 0.18), darkSteelMat);
    rail.position.set(Math.cos(ang) * 0.285, Math.sin(ang) * 0.285, chamberZ);
    g.add(rail);
  }

  // Front brass/gunmetal collar ring & radial frosted cooling fins
  const frontCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.11, 22), brassMat);
  frontCollar.rotation.x = Math.PI / 2;
  frontCollar.position.set(0, 0, -0.32);
  g.add(frontCollar);

  const finCore = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.2, 18), darkSteelMat);
  finCore.rotation.x = Math.PI / 2;
  finCore.position.set(0, 0, -0.46);
  g.add(finCore);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.16), steelMat);
    fin.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, -0.46);
    fin.rotation.z = a + Math.PI / 2;
    g.add(fin);
  }

  // Stepped front barrel + glowing LED nozzle ring
  const muzzleBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.205, 0.34, 20), darkSteelMat);
  muzzleBarrel.rotation.x = Math.PI / 2;
  muzzleBarrel.position.set(0, 0, -0.71);
  g.add(muzzleBarrel);

  const muzzleFace = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.215, 0.14, 22), darkSteelMat);
  muzzleFace.rotation.x = Math.PI / 2;
  muzzleFace.position.set(0, 0, -0.89);
  g.add(muzzleFace);

  const innerNozzleGlow = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 8, 22), cyanNeonMat);
  innerNozzleGlow.position.set(0, 0, -0.96);
  g.add(innerNozzleGlow);

  // Studded LED emitter ring around nozzle face
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), cyanNeonMat);
    led.position.set(Math.cos(a) * 0.195, Math.sin(a) * 0.195, -0.96);
    g.add(led);
  }

  // Thin curved cyan neon coolant hoses wrapping from rear housing along barrel
  const hoseDefs = [
    [
      new THREE.Vector3(-0.14, 0.24, 0.5),
      new THREE.Vector3(-0.18, 0.34, 0.24),
      new THREE.Vector3(-0.14, 0.32, -0.06),
      new THREE.Vector3(-0.12, 0.31, -0.32),
      new THREE.Vector3(-0.1, 0.22, -0.44),
    ],
    [
      new THREE.Vector3(0.14, 0.24, 0.5),
      new THREE.Vector3(0.18, 0.34, 0.24),
      new THREE.Vector3(0.14, 0.32, -0.06),
      new THREE.Vector3(0.12, 0.31, -0.32),
      new THREE.Vector3(0.1, 0.22, -0.44),
    ],
    [
      new THREE.Vector3(0, -0.24, 0.48),
      new THREE.Vector3(-0.16, -0.33, 0.22),
      new THREE.Vector3(-0.16, -0.32, -0.14),
      new THREE.Vector3(-0.08, -0.26, -0.38),
    ],
  ];
  for (const pts of hoseDefs) {
    const curve = new THREE.CatmullRomCurve3(pts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.02, 8, false), hoseCyanMat));
  }

  // Exterior detailing for the Mk II display model.
  const frostMetal = new THREE.MeshStandardMaterial({
    color: 0x8dbaca, metalness: 0.72, roughness: 0.3,
  });
  const addPart = (geometry, material, x, y, z) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    g.add(part);
    return part;
  };
  // Raised cage braces and bolt heads on the chamber collars.
  for (const z of [-0.34, 0.42]) {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      addPart(new THREE.SphereGeometry(0.032, 8, 6), brassMat,
        Math.cos(a) * 0.29, Math.sin(a) * 0.29, z);
    }
  }
  for (const side of [-1, 1]) {
    addPart(new THREE.BoxGeometry(0.065, 0.07, 0.69), darkSteelMat, side * 0.29, -0.08, 0.06);
    for (let i = 0; i < 8; i++) {
      addPart(new THREE.BoxGeometry(0.12, 0.12, 0.025), frostMetal,
        side * 0.32, -0.08, -0.23 + i * 0.08);
    }
  }
  // Layered nozzle trim and six small icy accent fins.
  addPart(new THREE.TorusGeometry(0.22, 0.032, 8, 24), darkSteelMat, 0, 0, -0.98);
  addPart(new THREE.TorusGeometry(0.15, 0.018, 8, 24), cyanNeonMat, 0, 0, -1.01);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const fin = addPart(new THREE.ConeGeometry(0.042, 0.16, 5), frostMetal,
      Math.cos(a) * 0.22, Math.sin(a) * 0.22, -1.01);
    fin.rotation.x = -Math.PI / 2;
  }
  addPart(new THREE.BoxGeometry(0.36, 0.18, 0.24), darkSteelMat, 0, -0.2, 0.48);
  for (let i = 0; i < 4; i++) {
    addPart(new THREE.BoxGeometry(0.035, 0.018, 0.05), hoseCyanMat,
      -0.09 + i * 0.06, -0.295, 0.48);
  }

  return g;
}

function createHoloWindshieldTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(0, 225, 255, 0.14)';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = 'rgba(0, 225, 255, 0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 122);

  ctx.strokeStyle = 'rgba(0, 225, 255, 0.25)';
  ctx.lineWidth = 1;
  for (let x = 24; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.lineTo(x, 124);
    ctx.stroke();
  }
  for (let y = 16; y < 128; y += 16) {
    ctx.beginPath();
    ctx.moveTo(4, y);
    ctx.lineTo(252, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(0, 255, 180, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 64, 20, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScrolledSleighPanelGeometry() {
  // Smooth high-segment classic ornate scrolled sleigh side profile
  const shape = new THREE.Shape();
  shape.moveTo(-1.38, 0.04);
  shape.lineTo(1.44, 0.04);
  shape.bezierCurveTo(1.72, 0.42, 1.78, 1.08, 1.4, 1.24);   // high curled-back backrest
  shape.bezierCurveTo(1.16, 1.32, 1.02, 1.08, 1.18, 0.94);  // rear scroll curl
  shape.bezierCurveTo(0.88, 0.72, 0.58, 0.44, 0.08, 0.44);  // deeply dipped red-velvet seat
  shape.bezierCurveTo(-0.52, 0.44, -0.84, 0.78, -1.2, 1.02); // sweeping front wall
  shape.bezierCurveTo(-1.56, 1.2, -1.68, 0.88, -1.38, 0.74); // inward/upward rolled hood
  shape.bezierCurveTo(-1.58, 0.54, -1.55, 0.22, -1.38, 0.04);

  const geo = new THREE.ExtrudeGeometry(shape, {
    curveSegments: 28,
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 5,
  });
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function createSantaBeltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141115';
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = '#6c5a46';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  for (const y of [9, 55]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSanta(stripeTex, spiralTex, cyanNeonMat, brassMat, steelMat) {
  const santa = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({ color: 0x9e0e22, roughness: 0.85, metalness: 0.0 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.94, metalness: 0.0 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4b996, roughness: 0.68, metalness: 0.0 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xe6987e, roughness: 0.72, metalness: 0.0 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x171316, roughness: 0.42, metalness: 0.12 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1a1518, roughness: 0.5, metalness: 0.1 });
  const beltMat = new THREE.MeshStandardMaterial({
    map: createSantaBeltTexture(),
    roughness: 0.52,
    metalness: 0.1,
  });
  const santaBrassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a238,
    metalness: 0.85,
    roughness: 0.25,
  });

  // Upper body pivot at waist/pelvis
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.16, 0.1);
  santa.add(upperBody);

  // Sculpted broad-shouldered stout torso via LatheGeometry
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.42, 0.02),  // heavy coat skirt hem
    new THREE.Vector2(0.41, 0.18),  // stout lower waist
    new THREE.Vector2(0.39, 0.3),   // belt cinch
    new THREE.Vector2(0.44, 0.48),  // barrel chest
    new THREE.Vector2(0.45, 0.62),  // broad shoulders
    new THREE.Vector2(0.32, 0.73),  // trapezius slope
    new THREE.Vector2(0.18, 0.76),  // neck base
    new THREE.Vector2(0.01, 0.76),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 24);
  const torsoMesh = new THREE.Mesh(torsoGeo, coatMat);
  torsoMesh.scale.set(1.08, 1.0, 0.86);
  upperBody.add(torsoMesh);

  // Coat bottom hem plush white fur trim
  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.072, 10, 24), furMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.scale.set(1.09, 0.87, 1);
  hemTrim.position.y = 0.03;
  upperBody.add(hemTrim);

  // Center front plush white fur placket (vertical strip collar to hem)
  const placket = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.6, 8, 10), furMat);
  placket.scale.set(1.05, 1.0, 0.58);
  placket.position.set(0, 0.37, -0.37);
  placket.rotation.x = -0.05;
  upperBody.add(placket);

  // Thick plush white fur collar trim around neck/shoulders
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.082, 10, 22), furMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.scale.set(1.12, 0.96, 1);
  collarTrim.position.y = 0.73;
  upperBody.add(collarTrim);

  // Wide black stitched leather belt + chunky brushed-brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.415, 0.145, 22), beltMat);
  belt.scale.set(1.1, 1.0, 0.88);
  belt.position.y = 0.25;
  upperBody.add(belt);

  const buckleGroup = new THREE.Group();
  buckleGroup.position.set(0, 0.25, -0.375);
  upperBody.add(buckleGroup);
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.042, 0.065), santaBrassMat);
  bTop.position.y = 0.065;
  const bBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.042, 0.065), santaBrassMat);
  bBot.position.y = -0.065;
  const bLeft = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.17, 0.065), santaBrassMat);
  bLeft.position.x = -0.089;
  const bRight = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.17, 0.065), santaBrassMat);
  bRight.position.x = 0.089;
  const bProng = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.075), santaBrassMat);
  bProng.position.z = 0.005;
  buckleGroup.add(bTop, bBot, bLeft, bRight, bProng);

  // Thick neck connecting collar to head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.18, 12), skinMat);
  neck.position.set(0, 0.8, 0.0);
  upperBody.add(neck);

  // Sculpted Head Group (defined jawline, nose, brow, layered beard, slouching hat, aviator goggles)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.96, -0.01);
  upperBody.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 16), skinMat);
  cranium.scale.set(0.96, 1.04, 1.02);
  headGroup.add(cranium);

  // Defined jawline & chin
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12), skinMat);
  jaw.position.set(0, -0.095, -0.045);
  jaw.scale.set(1.04, 0.78, 1.02);
  headGroup.add(jaw);

  // Warm cheeks & ears
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), cheekMat);
    cheek.position.set(side * 0.11, -0.015, -0.155);
    cheek.scale.set(1.0, 0.72, 0.65);
    headGroup.add(cheek);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    ear.position.set(side * 0.195, 0.0, 0.01);
    ear.scale.set(0.48, 0.95, 0.75);
    headGroup.add(ear);
  }

  // Distinct sculpted nose (bridge + warm rosy tip)
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.065), skinMat);
  noseBridge.position.set(0, 0.015, -0.2);
  noseBridge.rotation.x = 0.28;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), cheekMat);
  noseTip.position.set(0, -0.025, -0.235);
  noseTip.scale.set(1.08, 0.85, 0.95);
  headGroup.add(noseTip);

  // Full layered sculpted white beard curving naturally over his broad chest
  const beardMain = new THREE.Mesh(new THREE.ConeGeometry(0.225, 0.42, 14), furMat);
  beardMain.position.set(0, -0.24, -0.16);
  beardMain.rotation.x = Math.PI - 0.34;
  beardMain.scale.set(1.12, 1.0, 0.72);
  headGroup.add(beardMain);

  const beardCenterPuff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), furMat);
  beardCenterPuff.position.set(0, -0.16, -0.175);
  beardCenterPuff.scale.set(1.22, 0.92, 0.88);
  headGroup.add(beardCenterPuff);

  for (const side of [-1, 1]) {
    const sideBurn = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 6, 10), furMat);
    sideBurn.position.set(side * 0.145, -0.1, -0.12);
    sideBurn.rotation.z = side * -0.24;
    sideBurn.rotation.x = 0.18;
    headGroup.add(sideBurn);

    const beardLayer = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.26, 10), furMat);
    beardLayer.position.set(side * 0.095, -0.22, -0.165);
    beardLayer.rotation.x = Math.PI - 0.32;
    beardLayer.rotation.z = side * 0.18;
    headGroup.add(beardLayer);

    // Bushy curled mustache
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 6, 10), furMat);
    stache.position.set(side * 0.082, -0.068, -0.215);
    stache.rotation.z = side * 1.18;
    stache.rotation.y = side * -0.22;
    headGroup.add(stache);

    // Bushy white eyebrows
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.072, 5, 6), furMat);
    brow.position.set(side * 0.085, 0.095, -0.185);
    brow.rotation.z = Math.PI / 2 - side * 0.18;
    headGroup.add(brow);
  }

  // Classic slouching red hat tilted slightly back with thick fur rim & pom-pom
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.125, 0.015);
  hatGroup.rotation.x = -0.14;
  headGroup.add(hatGroup);

  const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.068, 12, 22), furMat);
  hatRim.rotation.x = Math.PI / 2;
  hatGroup.add(hatRim);

  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.0),
    new THREE.Vector3(0, 0.18, 0.06),
    new THREE.Vector3(0.03, 0.3, 0.18),
    new THREE.Vector3(0.06, 0.24, 0.34),
  ]);
  const hatMesh = new THREE.Mesh(new THREE.TubeGeometry(hatCurve, 18, 0.155, 14, false), coatMat);
  hatMesh.scale.set(1.0, 0.92, 1.0);
  hatGroup.add(hatMesh);

  const hatCapTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 12), coatMat);
  hatCapTip.position.set(0.06, 0.2, 0.38);
  hatCapTip.rotation.x = 1.9;
  hatGroup.add(hatCapTip);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), furMat);
  pom.position.set(0.07, 0.17, 0.49);
  hatGroup.add(pom);

  // Articulated Left Arm (shoulder + elbow + fur cuff + gauntlet glove)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.46, 0.62, 0.0);
  upperBody.add(leftShoulder);

  const lDeltoid = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), coatMat);
  leftShoulder.add(lDeltoid);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.092, 0.3, 12), coatMat);
  lUpper.position.y = -0.15;
  leftShoulder.add(lUpper);

  const leftElbow = new THREE.Group();
  leftElbow.position.set(0, -0.3, 0);
  leftShoulder.add(leftElbow);

  const lElbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), coatMat);
  leftElbow.add(lElbowCap);

  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.082, 0.28, 12), coatMat);
  lFore.position.y = -0.14;
  leftElbow.add(lFore);

  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.044, 8, 16), furMat);
  lCuff.rotation.x = Math.PI / 2;
  lCuff.position.y = -0.27;
  leftElbow.add(lCuff);

  const lGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.074, 0.09, 10), gloveMat);
  lGauntlet.position.y = -0.33;
  leftElbow.add(lGauntlet);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), gloveMat);
  lHand.scale.set(0.95, 1.08, 0.82);
  lHand.position.y = -0.4;
  leftElbow.add(lHand);

  // Articulated Right Arm (shoulder + elbow + fur cuff + gauntlet glove)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.46, 0.62, 0.0);
  upperBody.add(rightShoulder);

  const rDeltoid = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), coatMat);
  rightShoulder.add(rDeltoid);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.092, 0.3, 12), coatMat);
  rUpper.position.y = -0.15;
  rightShoulder.add(rUpper);

  const rightElbow = new THREE.Group();
  rightElbow.position.set(0, -0.3, 0);
  rightShoulder.add(rightElbow);

  const rElbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), coatMat);
  rightElbow.add(rElbowCap);

  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.082, 0.28, 12), coatMat);
  rFore.position.y = -0.14;
  rightElbow.add(rFore);

  const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.044, 8, 16), furMat);
  rCuff.rotation.x = Math.PI / 2;
  rCuff.position.y = -0.27;
  rightElbow.add(rCuff);

  const rGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.074, 0.09, 10), gloveMat);
  rGauntlet.position.y = -0.33;
  rightElbow.add(rGauntlet);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), gloveMat);
  rHand.scale.set(0.95, 1.08, 0.82);
  rHand.position.y = -0.4;
  rightElbow.add(rHand);

  // Articulated Legs with Hip + Knee Joints & Cuffed Dark Leather Boots
  const legsGroup = new THREE.Group();
  legsGroup.position.set(0, 0.14, 0.04);
  santa.add(legsGroup);

  const legPivots = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.21, 0, 0);
    legsGroup.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.4, 12), coatMat);
    thigh.rotation.x = Math.PI / 2;
    thigh.position.z = -0.2;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, 0, -0.4);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.114, 10, 8), coatMat);
    knee.add(kneeCap);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.096, 0.3, 12), coatMat);
    shin.rotation.x = Math.PI / 2;
    shin.position.z = -0.15;
    knee.add(shin);

    // Sturdy dark cuffed leather boot
    const bootCuff = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.028, 8, 14), bootMat);
    bootCuff.position.z = -0.24;
    knee.add(bootCuff);

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.094, 0.22, 12), bootMat);
    bootShaft.rotation.x = Math.PI / 2;
    bootShaft.position.z = -0.34;
    knee.add(bootShaft);

    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.14, 6, 10), bootMat);
    bootFoot.position.set(0, 0.095, -0.42);
    knee.add(bootFoot);

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.26, 0.045), gloveMat);
    bootSole.position.set(0, 0.07, -0.5);
    knee.add(bootSole);

    legPivots.push({ hip, knee, side });
  }

  // Cartoonishly Oversized J-Hook Candy Cane Bazooka (Right Side)
  const bazookaGroup = new THREE.Group();
  const bazookaMat = new THREE.MeshStandardMaterial({
    map: stripeTex,
    roughness: 0.3,
    metalness: 0.15,
  });

  // Barrel bent into a distinct UPWARD J-hook candy cane curve at the rear (like an inverted umbrella handle)
  const jHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.44, 0.44),    // J-hook tip curving upward & forward
    new THREE.Vector3(0, 0.62, 0.68),    // top arch of upward J-hook
    new THREE.Vector3(0, 0.42, 0.86),    // rear vertical rise
    new THREE.Vector3(0, 0.12, 0.54),    // J-hook neck
    new THREE.Vector3(0, 0.02, -0.15),   // straight main barrel
    new THREE.Vector3(0, 0.0, -0.98),    // muzzle end
  ]);
  const bazookaBarrel = new THREE.Mesh(new THREE.TubeGeometry(jHookCurve, 38, 0.155, 14, false), bazookaMat);
  bazookaGroup.add(bazookaBarrel);
  const bazookaGrip = new THREE.Mesh(new THREE.TubeGeometry(jHookCurve, 38, 0.155, 14, false), bazookaMat);
  bazookaGroup.add(bazookaGrip);

  // Solid rounded cap sealing the hollow J-hook rear tip
  const endCap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), bazookaMat);
  endCap.position.copy(jHookCurve.getPoint(0));
  bazookaGroup.add(endCap);

  // Subtle sleek micro neon materials for bazooka cables & core (low-to-mid glow)
  const cableCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const cableScarletMat = new THREE.MeshStandardMaterial({
    color: 0xff2a4b,
    emissive: 0xff2a4b,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  const capGlassMat = new THREE.MeshStandardMaterial({
    color: 0x6ef0ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.52,
    roughness: 0.1,
  });
  const capCoreMat = new THREE.MeshStandardMaterial({
    color: 0xdffcff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  // Layered brass & dark-steel clamping collars with tiny brass bolts
  for (const cz of [-0.72, -0.44, -0.14, 0.22, 0.44]) {
    const steelCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.065, 18), steelMat);
    steelCollar.rotation.x = Math.PI / 2;
    steelCollar.position.set(0, 0.01, cz);
    bazookaGroup.add(steelCollar);

    const brassBand = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.02, 8, 18), brassMat);
    brassBand.position.set(0, 0.01, cz);
    bazookaGroup.add(brassBand);

    // Tiny bolts around each collar
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.026, 6), brassMat);
      bolt.position.set(Math.cos(ba) * 0.188, 0.01 + Math.sin(ba) * 0.188, cz);
      bolt.rotation.z = ba - Math.PI / 2;
      bazookaGroup.add(bolt);
    }
  }

  // Heat-sink cooling fins along mid-barrel
  for (let i = 0; i < 6; i++) {
    const fz = -0.26 - i * 0.068;
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.022, 16), steelMat);
    fin.rotation.x = Math.PI / 2;
    fin.position.set(0, 0.008, fz);
    bazookaGroup.add(fin);
  }

  // Compact illuminated side capacitor cell / pressure gauge (right side)
  const cellGroup = new THREE.Group();
  cellGroup.position.set(0.21, -0.02, 0.06);
  bazookaGroup.add(cellGroup);

  const cellMount = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.36), steelMat);
  cellMount.position.x = -0.04;
  cellGroup.add(cellMount);

  const cellOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.32, 14), capGlassMat);
  cellOuter.rotation.x = Math.PI / 2;
  cellOuter.position.x = 0.02;
  cellGroup.add(cellOuter);

  const cellCore = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 12), capCoreMat);
  cellCore.rotation.x = Math.PI / 2;
  cellCore.position.x = 0.02;
  cellGroup.add(cellCore);

  for (const ez of [-0.16, 0.16]) {
    const endRing = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.045, 14), brassMat);
    endRing.rotation.x = Math.PI / 2;
    endRing.position.set(0.02, 0, ez);
    cellGroup.add(endRing);
  }

  // 3 thin curved glowing energy cables wrapping from rear ammo rack/cell to front muzzle collar
  const cableCurves = [
    {
      mat: cableCyanMat,
      r: 0.015,
      pts: [
        new THREE.Vector3(-0.16, -0.04, 0.56),
        new THREE.Vector3(-0.22, 0.08, 0.22),
        new THREE.Vector3(-0.21, 0.12, -0.25),
        new THREE.Vector3(-0.19, 0.06, -0.72),
        new THREE.Vector3(-0.16, 0.0, -0.96),
      ],
    },
    {
      mat: cableScarletMat,
      r: 0.014,
      pts: [
        new THREE.Vector3(0.22, -0.02, 0.24),
        new THREE.Vector3(0.22, 0.12, -0.08),
        new THREE.Vector3(0.2, 0.15, -0.46),
        new THREE.Vector3(0.18, 0.06, -0.78),
        new THREE.Vector3(0.17, 0.0, -0.96),
      ],
    },
    {
      mat: cableCyanMat,
      r: 0.012,
      pts: [
        new THREE.Vector3(-0.18, -0.14, 0.36),
        new THREE.Vector3(-0.15, -0.2, 0.02),
        new THREE.Vector3(-0.08, -0.22, -0.38),
        new THREE.Vector3(0.0, -0.19, -0.72),
        new THREE.Vector3(0.0, -0.17, -0.95),
      ],
    },
  ];
  for (const cc of cableCurves) {
    const curve = new THREE.CatmullRomCurve3(cc.pts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, cc.r, 6, false), cc.mat);
    bazookaGroup.add(cable);
  }

  // Flared brass muzzle bell + cyan neon sight ring
  const muzzleBell = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.165, 0.26, 16), brassMat);
  muzzleBell.rotation.x = Math.PI / 2;
  muzzleBell.position.set(0, 0, -1.04);
  bazookaGroup.add(muzzleBell);

  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 18), cyanNeonMat);
  muzzleRing.position.set(0, 0, -1.16);
  bazookaGroup.add(muzzleRing);

  // Small tactical scope on top
  const scopeMount = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.14), steelMat);
  scopeMount.position.set(0, 0.18, -0.25);
  bazookaGroup.add(scopeMount);

  const scopeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.36, 12), steelMat);
  scopeBody.rotation.x = Math.PI / 2;
  scopeBody.position.set(0, 0.25, -0.25);
  bazookaGroup.add(scopeBody);

  const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), cyanNeonMat);
  scopeLens.position.set(0, 0.25, -0.44);
  scopeLens.rotation.y = Math.PI;
  bazookaGroup.add(scopeLens);

  // Swirled peppermint disc rack mounted cleanly underneath/behind the upward bend
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.48), brassMat);
  rackFrame.position.set(-0.18, -0.12, 0.46);
  bazookaGroup.add(rackFrame);

  const discAmmoMat = new THREE.MeshStandardMaterial({ map: spiralTex, roughness: 0.28 });
  for (let d = 0; d < 3; d++) {
    const ammoDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 18), discAmmoMat);
    ammoDisc.rotation.z = Math.PI / 2;
    ammoDisc.position.set(-0.24 - d * 0.05, -0.12, 0.46);
    bazookaGroup.add(ammoDisc);
  }

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0, -1.24);

  // Move all Mk I bazooka meshes into bazookaMk1Group so Mk I / Mk II swap cleanly
  const bazookaMk1Group = new THREE.Group();
  while (bazookaGroup.children.length > 0) {
    bazookaMk1Group.add(bazookaGroup.children[0]);
  }
  const bazookaMk2Group = createBazookaMk2(brassMat, steelMat);
  bazookaMk2Group.visible = false;

  bazookaGroup.add(bazookaMk1Group);
  bazookaGroup.add(bazookaMk2Group);
  bazookaGroup.add(muzzlePoint);

  return {
    santa,
    upperBody,
    legsGroup,
    leftShoulder,
    leftElbow,
    rightShoulder,
    rightElbow,
    legPivots,
    bazookaGroup,
    bazookaMk1Group,
    bazookaMk2Group,
    muzzlePoint,
  };
}

export function setShowcasePose(group, isShowcase) {
  if (group?.userData?.setShowcasePose) {
    group.userData.setShowcasePose(isShowcase);
  }
}

export function createSleigh() {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  // 1. PBR Materials & Procedural Textures
  const { map: woodMap, bumpMap: woodBump } = createMahoganyTextures();
  const woodMat = new THREE.MeshPhysicalMaterial({
    map: woodMap,
    bumpMap: woodBump,
    bumpScale: 0.025,
    roughness: 0.35,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a238,
    metalness: 0.9,
    roughness: 0.22,
  });

  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x8b1224,
    bumpMap: createVelvetTuftBumpTexture(),
    bumpScale: 0.03,
    roughness: 0.9,
    metalness: 0.04,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x262e42,
    roughness: 0.32,
    metalness: 0.88,
  });

  const runnerMetalMat = new THREE.MeshStandardMaterial({
    color: 0x161a28,
    roughness: 0.24,
    metalness: 0.92,
  });

  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  const magentaNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff005c,
    emissive: 0xff005c,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  const sleighBody = new THREE.Group();
  rig.add(sleighBody);

  // 2. Classic Scrolled Sleigh Body (ExtrudeGeometry + matching brass trim rail)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.16, 2.75), woodMat);
  floor.position.set(0, 0.1, 0.05);
  sleighBody.add(floor);

  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.68, 16, 1, false, 0, Math.PI), woodMat);
  hood.rotation.z = Math.PI / 2;
  hood.rotation.y = Math.PI / 2;
  hood.position.set(0, 0.42, -1.16);
  hood.scale.set(1.0, 0.72, 1.0);
  sleighBody.add(hood);

  const sidePanelGeo = createScrolledSleighPanelGeometry();
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(sidePanelGeo, woodMat);
    panel.position.set(side * 0.76, 0.04, 0);
    sleighBody.add(panel);

    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.82, 0.96, 1.2),
      new THREE.Vector3(side * 0.82, 1.22, 1.42),
      new THREE.Vector3(side * 0.82, 0.62, 0.5),
      new THREE.Vector3(side * 0.82, 0.52, -0.35),
      new THREE.Vector3(side * 0.82, 1.06, -1.24),
      new THREE.Vector3(side * 0.82, 0.8, -1.42),
    ]);
    const trimRail = new THREE.Mesh(new THREE.TubeGeometry(trimCurve, 32, 0.03, 8, false), brassMat);
    sleighBody.add(trimRail);
  }

  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.96, 0.14), woodMat);
  rearWall.position.set(0, 0.6, 1.4);
  rearWall.rotation.x = -0.2;
  sleighBody.add(rearWall);

  // Sculpted, Bolstered Tufted Red Velvet Seat & Backrest Cushions
  const trimSeamMat = new THREE.MeshStandardMaterial({
    color: 0x3b0c14,
    roughness: 0.72,
    metalness: 0.08,
  });
  const rivetMat = new THREE.MeshStandardMaterial({
    color: 0xdcb04c,
    metalness: 0.92,
    roughness: 0.2,
  });
  const microCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const microScarletMat = new THREE.MeshStandardMaterial({
    color: 0xff2a4b,
    emissive: 0xff2a4b,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  // Rounded pillowed seat base
  const seatGroup = new THREE.Group();
  seatGroup.position.set(0, 0.26, -0.02);
  sleighBody.add(seatGroup);

  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.56, -0.44);
  seatShape.lineTo(0.56, -0.44);
  seatShape.quadraticCurveTo(0.68, -0.44, 0.68, -0.32);
  seatShape.lineTo(0.68, 0.34);
  seatShape.quadraticCurveTo(0.68, 0.46, 0.56, 0.46);
  seatShape.lineTo(-0.56, 0.46);
  seatShape.quadraticCurveTo(-0.68, 0.46, -0.68, 0.34);
  seatShape.lineTo(-0.68, -0.32);
  seatShape.quadraticCurveTo(-0.68, -0.44, -0.56, -0.44);

  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  seatGeo.rotateX(Math.PI / 2);
  const seatCushion = new THREE.Mesh(seatGeo, velvetMat);
  seatCushion.position.y = 0.08;
  seatGroup.add(seatCushion);

  // Raised curved side bolsters + front knee bolster
  for (const side of [-1, 1]) {
    const bolster = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.72, 8, 12), velvetMat);
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(side * 0.62, 0.06, 0.02);
    seatGroup.add(bolster);

    // Dark stitched trim piping seam along bolster crest
    const seam = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 8), trimSeamMat);
    seam.rotation.x = Math.PI / 2;
    seam.position.set(side * 0.53, 0.14, 0.02);
    seatGroup.add(seam);
  }
  const frontRoll = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 1.12, 8, 12), velvetMat);
  frontRoll.rotation.z = Math.PI / 2;
  frontRoll.position.set(0, 0.05, -0.44);
  seatGroup.add(frontRoll);

  // Sculpted Backrest with dark stitched ribs, tufted headrest bolster, and brass rivets
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.62, 0.48);
  backGroup.rotation.x = -0.24;
  sleighBody.add(backGroup);

  const backShape = new THREE.Shape();
  backShape.moveTo(-0.56, -0.34);
  backShape.lineTo(0.56, -0.34);
  backShape.quadraticCurveTo(0.68, -0.34, 0.68, -0.22);
  backShape.lineTo(0.68, 0.24);
  backShape.quadraticCurveTo(0.68, 0.36, 0.54, 0.36);
  backShape.lineTo(-0.54, 0.36);
  backShape.quadraticCurveTo(-0.68, 0.36, -0.68, 0.24);
  backShape.lineTo(-0.68, -0.22);
  backShape.quadraticCurveTo(-0.68, -0.34, -0.56, -0.34);

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 4,
  });
  const backCushion = new THREE.Mesh(backGeo, velvetMat);
  backCushion.position.z = -0.06;
  backGroup.add(backCushion);

  // Tufted headrest bolster roll across top of backrest
  const headrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 1.14, 10, 14), velvetMat);
  headrest.rotation.z = Math.PI / 2;
  headrest.position.set(0, 0.39, -0.02);
  backGroup.add(headrest);

  // Vertical stitched velvet seam ribs + small brass rivet buttons
  for (const sx of [-0.42, -0.14, 0.14, 0.42]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.66, 0.024), trimSeamMat);
    seam.position.set(sx, 0.0, -0.112);
    backGroup.add(seam);
  }
  for (const ry of [-0.14, 0.14]) {
    for (const rx of [-0.28, 0, 0.28]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), rivetMat);
      btn.scale.set(1, 1, 0.55);
      btn.position.set(rx, ry, -0.118);
      backGroup.add(btn);
    }
  }
  // Small brass rivets along outer seat frame
  for (const side of [-1, 1]) {
    for (const rz of [-0.34, -0.08, 0.18, 0.38]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), rivetMat);
      rivet.position.set(side * 0.72, 0.09, rz);
      seatGroup.add(rivet);
    }
  }

  // Exterior Cyber-Trim on Mahogany Hull: corner brackets, panel seams, chrome handrails, micro neon strips
  const hullChromeMat = new THREE.MeshStandardMaterial({
    color: 0xb8c6d8,
    roughness: 0.18,
    metalness: 0.94,
  });
  for (const side of [-1, 1]) {
    // Bolted dark-steel & brass corner brackets along lower hull
    for (const bz of [-1.05, 1.18]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.28), steelMat);
      bracket.position.set(side * 0.84, 0.14, bz);
      sleighBody.add(bracket);

      const trimPlate = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.2), brassMat);
      trimPlate.position.set(side * 0.845, 0.14, bz);
      sleighBody.add(trimPlate);

      for (const rz of [bz - 0.08, bz + 0.08]) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), rivetMat);
        bolt.position.set(side * 0.892, 0.2, rz);
        sleighBody.add(bolt);
      }
    }

    // Recessed dark panel seam strip along the hull flank
    const panelSeam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.026, 2.1), trimSeamMat);
    panelSeam.position.set(side * 0.835, 0.34, 0.08);
    sleighBody.add(panelSeam);

    // Subtle micro neon accent strip tucked along the lower hull rail (low emissive ~0.95)
    const microStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.022, 1.92),
      side < 0 ? microCyanMat : microScarletMat
    );
    microStrip.position.set(side * 0.845, 0.28, 0.08);
    sleighBody.add(microStrip);

    // Thin chrome handrail curving along the upper flank edge
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.89, 0.72, -0.78),
      new THREE.Vector3(side * 0.91, 0.66, -0.22),
      new THREE.Vector3(side * 0.91, 0.68, 0.36),
      new THREE.Vector3(side * 0.89, 0.82, 0.88),
    ]);
    const handrail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 20, 0.014, 6, false), hullChromeMat);
    sleighBody.add(handrail);
    for (const st of [0.05, 0.5, 0.95]) {
      const rp = railCurve.getPoint(st);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.08, 6), brassMat);
      post.rotation.z = Math.PI / 2;
      post.position.set(rp.x - side * 0.035, rp.y, rp.z);
      sleighBody.add(post);
    }
  }

  // 3. Razor-Sleek Brushed-Chrome Bottom Runners (lower & continuous) + Continuous Solid LED Strips
  const chromeBladeMat = new THREE.MeshStandardMaterial({
    color: 0xb8c6d8,
    roughness: 0.16,
    metalness: 0.96,
  });
  for (const side of [-1, 1]) {
    const x = side * 0.78;
    const runnerPts = [
      new THREE.Vector3(x, -0.14, 2.38),  // small sleek rear curl
      new THREE.Vector3(x, -0.44, 1.92),
      new THREE.Vector3(x, -0.46, 0.6),
      new THREE.Vector3(x, -0.46, -1.35),
      new THREE.Vector3(x, -0.22, -2.58), // extended far forward
      new THREE.Vector3(x, 0.44, -3.12),  // sharp upward racing blade tip
      new THREE.Vector3(x, 0.72, -2.86),
    ];
    const runnerCurve = new THREE.CatmullRomCurve3(runnerPts);
    const bladeGroup = new THREE.Group();
    const runnerMesh = new THREE.Mesh(
      new THREE.TubeGeometry(runnerCurve, 64, 0.05, 8, false),
      chromeBladeMat
    );
    runnerMesh.scale.set(0.45, 1.15, 1);
    runnerMesh.position.x = x * (1 - 0.45);
    bladeGroup.add(runnerMesh);

    const ledMat = side < 0 ? cyanNeonMat : magentaNeonMat;
    const ledStrip = new THREE.Mesh(
      new THREE.TubeGeometry(runnerCurve, 64, 0.011, 6, false),
      ledMat
    );
    ledStrip.position.y = -0.052;
    bladeGroup.add(ledStrip);
    sleighBody.add(bladeGroup);

    // 2 sleek swept blade-struts connecting sleigh belly to runner
    for (const sz of [-0.75, 0.88]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.14), chromeBladeMat);
      strut.position.set(x, -0.18, sz);
      strut.rotation.x = 0.28;
      sleighBody.add(strut);
    }
  }

  // 4. Curved Hanging Ornaments on LEFT SIDE ONLY (Ornament Cannon side)
  const baubleTints = [
    { color: 0x33ddff, emissive: 0x0088aa },
    { color: 0xff2244, emissive: 0xaa0022 },
    { color: 0xffcc44, emissive: 0x996600 },
    { color: 0x33ddff, emissive: 0x0088aa },
    { color: 0xff2244, emissive: 0xaa0022 },
  ];
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.5, metalness: 0.6 });

  {
    const side = -1;
    const gx = side * 0.88;
    const garlandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(gx, 0.84, -0.65),
      new THREE.Vector3(gx + side * 0.03, 0.66, -0.15),
      new THREE.Vector3(gx + side * 0.04, 0.58, 0.35),
      new THREE.Vector3(gx + side * 0.03, 0.68, 0.85),
      new THREE.Vector3(gx, 0.88, 1.25),
    ]);
    const garlandCable = new THREE.Mesh(new THREE.TubeGeometry(garlandCurve, 24, 0.014, 6, false), cableMat);
    sleighBody.add(garlandCable);

    for (let i = 0; i < 5; i++) {
      const t = 0.14 + i * 0.18;
      const pt = garlandCurve.getPoint(t);
      const bt = baubleTints[i];
      const baubleMat = new THREE.MeshPhysicalMaterial({
        color: bt.color,
        emissive: bt.emissive,
        emissiveIntensity: 0.25,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });

      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 10), brassMat);
      hook.position.set(pt.x, pt.y - 0.02, pt.z);
      sleighBody.add(hook);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.048, 10), brassMat);
      cap.position.set(pt.x, pt.y - 0.06, pt.z);
      sleighBody.add(cap);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), baubleMat);
      orb.position.set(pt.x, pt.y - 0.155, pt.z);
      sleighBody.add(orb);
    }
  }

  // Visible Gift Bay (8 varied-size gift boxes with contrasting metallic ribbons & bow loops)
  const giftPalette = [
    { box: 0xff005c, rib: 0x00e1ff },
    { box: 0x00e1ff, rib: 0xd4a238 },
    { box: 0x2dff9a, rib: 0xff005c },
    { box: 0xffaa00, rib: 0xffffff },
    { box: 0xb44cff, rib: 0x2dff9a },
    { box: 0xff2244, rib: 0xd4a238 },
    { box: 0x00b8ff, rib: 0xff005c },
    { box: 0xd4a238, rib: 0x00e1ff },
  ];
  for (let i = 0; i < 8; i++) {
    const gp = giftPalette[i];
    const gGroup = new THREE.Group();
    const bw = 0.28 + (i % 3) * 0.06;
    const bh = 0.24 + ((i + 1) % 2) * 0.08;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bw),
      new THREE.MeshStandardMaterial({ color: gp.box, roughness: 0.42 })
    );
    gGroup.add(box);

    const rMat = new THREE.MeshStandardMaterial({ color: gp.rib, metalness: 0.65, roughness: 0.25 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.02, bh + 0.02, 0.055), rMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, bh + 0.02, bw + 0.02), rMat);
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.048, 0.014, 16, 4), rMat);
    bow.position.y = bh * 0.5 + 0.04;
    gGroup.add(r1, r2, bow);

    const row = Math.floor(i / 3);
    const col = (i % 3) - 1;
    gGroup.position.set(col * 0.36 + (row % 2) * 0.08, 0.32 + row * 0.25, 0.9 + (i % 2) * 0.16);
    gGroup.rotation.y = i * 0.45;
    sleighBody.add(gGroup);
  }

  // Rear Deck Tie-Down Straps across the gift rack
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x1b1820, roughness: 0.7, metalness: 0.25 });
  for (const sx of [-0.36, 0.36]) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.18, 0.66),
      new THREE.Vector3(sx, 0.72, 0.88),
      new THREE.Vector3(sx, 0.74, 1.16),
      new THREE.Vector3(sx, 0.22, 1.38),
    ]);
    const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 18, 0.018, 4, false), strapMat);
    strap.scale.set(2.2, 0.55, 1);
    strap.position.x = sx * (1 - 2.2);
    sleighBody.add(strap);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.032, 0.065), brassMat);
    buckle.position.set(sx, 0.735, 1.02);
    sleighBody.add(buckle);
  }

  // Tiny metallic console box with 3 pin-sized blinking indicator LEDs behind the seat
  const consoleBox = new THREE.Group();
  consoleBox.position.set(0.32, 1.06, 1.46);
  consoleBox.rotation.x = -0.2;
  sleighBody.add(consoleBox);

  const consoleHull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.12), steelMat);
  consoleBox.add(consoleHull);

  const consoleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.13), brassMat);
  consoleTrim.position.y = 0.055;
  consoleBox.add(consoleTrim);

  const consoleLedMats = [
    new THREE.MeshBasicMaterial({ color: 0x00e1ff }),
    new THREE.MeshBasicMaterial({ color: 0x2dff9a }),
    new THREE.MeshBasicMaterial({ color: 0xff2a4b }),
  ];
  const consoleLeds = consoleLedMats.map((lMat, idx) => {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), lMat);
    led.position.set(-0.09 + idx * 0.09, 0.0, 0.064);
    consoleBox.add(led);
    return { mesh: led, mat: lMat, phase: idx * 2.1 };
  });

  // Dual Brushed-Steel Nitro Tanks & Rear Exhaust Nozzles with flickering thruster cones
  const nitroGroup = new THREE.Group();
  nitroGroup.position.set(0, 0.42, 1.7);
  sleighBody.add(nitroGroup);

  const thrusterCones = [];
  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x33aaff,
    transparent: true,
    opacity: 0.82,
  });

  for (const side of [-1, 1]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.68, 14), steelMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(side * 0.3, 0, -0.04);
    nitroGroup.add(tank);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 18), side < 0 ? cyanNeonMat : magentaNeonMat);
    ring.position.set(side * 0.3, 0, 0.12);
    nitroGroup.add(ring);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.26, 12), steelMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(side * 0.3, 0, 0.36);
    nitroGroup.add(nozzle);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.68, 10), thrusterMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(side * 0.3, 0, 0.78);
    nitroGroup.add(flame);
    thrusterCones.push(flame);
  }

  // World-space samples keep the exhaust curved when the sleigh changes lanes.
  const trailLength = 32;
  const trailStep = 1 / 60;
  const trailInverse = new THREE.Matrix4();
  const trailPoint = new THREE.Vector3();
  let trailClock = 0;
  const boosterTrails = [-1, 1].map((side) => {
    const geometry = new THREE.BufferGeometry();
    const positions = new THREE.BufferAttribute(new Float32Array(trailLength * 4 * 3), 3);
    const colors = new Float32Array(trailLength * 4 * 4);
    const indices = [];
    for (let i = 0; i < trailLength; i++) {
      const alpha = (1 - i / (trailLength - 1)) ** 2;
      for (let edge = 0; edge < 4; edge++) colors.set([1, 1, 1, alpha], (i * 4 + edge) * 4);
      if (i < trailLength - 1) {
        const n = i * 4;
        indices.push(n, n + 1, n + 4, n + 1, n + 5, n + 4,
          n + 2, n + 3, n + 6, n + 3, n + 7, n + 6);
      }
    }
    geometry.setIndex(indices);
    geometry.setAttribute('position', positions);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
    geometry.setDrawRange(0, 0);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: side < 0 ? 0x00e1ff : 0xff2a85,
      vertexColors: true, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const coreGeometry = new THREE.BufferGeometry();
    const corePositions = new THREE.BufferAttribute(new Float32Array(trailLength * 4 * 3), 3);
    coreGeometry.setIndex(geometry.index);
    coreGeometry.setAttribute('position', corePositions);
    coreGeometry.setAttribute('color', geometry.getAttribute('color'));
    coreGeometry.setDrawRange(0, 0);
    const core = new THREE.Mesh(coreGeometry, new THREE.MeshBasicMaterial({
      color: side < 0 ? 0xb9f8ff : 0xffc5e5,
      vertexColors: true, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    core.frustumCulled = false;
    mesh.add(core);
    mesh.visible = false;
    mesh.frustumCulled = false;
    root.add(mesh);
    return {
      mesh, positions, corePositions, coreGeometry, nozzle: new THREE.Vector3(side * 0.3, 0, 0.49),
      samples: Array.from({ length: trailLength }, () => new THREE.Vector3()),
      previous: new THREE.Vector3(), current: new THREE.Vector3(), head: 0, count: 0,
    };
  });

  function updateBoosterTrails(dt, enabled) {
    if (!enabled) {
      trailClock = 0;
      for (const trail of boosterTrails) {
        trail.mesh.visible = false;
        trail.count = 0;
      }
      return;
    }
    root.updateWorldMatrix(true, false);
    trailInverse.copy(root.matrixWorld).invert();
    const previousClock = trailClock;
    trailClock += Math.max(0, dt);
    const steps = Math.floor(trailClock / trailStep);
    trailClock -= steps * trailStep;
    for (const trail of boosterTrails) {
      trail.current.copy(trail.nozzle);
      nitroGroup.localToWorld(trail.current);
      if (!trail.count) {
        trail.head = 0;
        trail.samples[0].copy(trail.current);
        trail.count = 1;
      } else {
        for (let step = Math.max(0, steps - trailLength); step < steps; step++) {
          const t = dt > 0 ? THREE.MathUtils.clamp(((step + 1) * trailStep - previousClock) / dt, 0, 1) : 1;
          trail.head = (trail.head + 1) % trailLength;
          trail.samples[trail.head].lerpVectors(trail.previous, trail.current, t);
          trail.count = Math.min(trailLength, trail.count + 1);
        }
      }
      trail.previous.copy(trail.current);
      trail.mesh.visible = trail.count > 1;
      const geometry = trail.mesh.geometry;
      for (let i = 0; i < trail.count; i++) {
        const width = 0.07 * (1 - i / (trailLength - 1)) ** 1.2;
        trailPoint.copy(trail.samples[(trail.head - i + trailLength) % trailLength]).applyMatrix4(trailInverse);
        const n = i * 4;
        trail.positions.setXYZ(n, trailPoint.x - width, trailPoint.y, trailPoint.z);
        trail.positions.setXYZ(n + 1, trailPoint.x + width, trailPoint.y, trailPoint.z);
        trail.positions.setXYZ(n + 2, trailPoint.x, trailPoint.y - width, trailPoint.z);
        trail.positions.setXYZ(n + 3, trailPoint.x, trailPoint.y + width, trailPoint.z);
        const coreWidth = width * 0.28;
        trail.corePositions.setXYZ(n, trailPoint.x - coreWidth, trailPoint.y, trailPoint.z);
        trail.corePositions.setXYZ(n + 1, trailPoint.x + coreWidth, trailPoint.y, trailPoint.z);
        trail.corePositions.setXYZ(n + 2, trailPoint.x, trailPoint.y - coreWidth, trailPoint.z);
        trail.corePositions.setXYZ(n + 3, trailPoint.x, trailPoint.y + coreWidth, trailPoint.z);
      }
      trail.positions.needsUpdate = true;
      trail.corePositions.needsUpdate = true;
      geometry.setDrawRange(0, Math.max(0, trail.count - 1) * 12);
      trail.coreGeometry.setDrawRange(0, Math.max(0, trail.count - 1) * 12);
    }
  }

  // Side Tech Clutter: carbon-fiber armor vents/fins, glowing coolant tubes, gears, dials & backrest LEDs
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.55, metalness: 0.35 });
  const coolantMat = new THREE.MeshStandardMaterial({
    color: 0x00d9ff,
    emissive: 0x00b8ff,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });

  for (const side of [-1, 1]) {
    // Angled carbon-fiber side armor fins/vents
    for (let v = 0; v < 3; v++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.42), carbonMat);
      fin.position.set(side * 0.87, 0.36, -0.45 + v * 0.48);
      fin.rotation.y = side * 0.18;
      fin.rotation.x = -0.15;
      sleighBody.add(fin);
    }

    // Exposed glowing coolant tube running from rear nitro tanks along lower flank
    const coolantCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.45, 0.38, 1.65),
      new THREE.Vector3(side * 0.88, 0.2, 1.15),
      new THREE.Vector3(side * 0.9, 0.16, 0.2),
      new THREE.Vector3(side * 0.86, 0.24, -0.7),
    ]);
    const coolantTube = new THREE.Mesh(new THREE.TubeGeometry(coolantCurve, 22, 0.022, 6, false), coolantMat);
    sleighBody.add(coolantTube);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.85, 8), steelMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.86, 0.22, 0.3);
    sleighBody.add(pipe);

    for (const gz of [-0.25, 0.58]) {
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 6, 10), brassMat);
      gear.rotation.y = Math.PI / 2;
      gear.position.set(side * 0.85, 0.38, gz);
      sleighBody.add(gear);
    }

    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 10), cyanNeonMat);
    dial.rotation.z = Math.PI / 2;
    dial.position.set(side * 0.84, 0.55, -0.02);
    sleighBody.add(dial);

    // Subtle vertical LED edge strip tucked into curved backrest
    const backLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.62, 0.02),
      side < 0 ? cyanNeonMat : magentaNeonMat
    );
    backLed.position.set(side * 0.78, 0.78, 1.44);
    backLed.rotation.x = -0.2;
    sleighBody.add(backLed);
  }

  // Small rear radar/antenna fin behind the backrest
  const radarGroup = new THREE.Group();
  radarGroup.position.set(-0.56, 1.12, 1.48);
  sleighBody.add(radarGroup);
  const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.42, 6), steelMat);
  radarGroup.add(radarMast);
  const radarFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.32), carbonMat);
  radarFin.position.set(0, 0.14, 0.06);
  radarFin.rotation.x = -0.25;
  radarGroup.add(radarFin);
  const radarTip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), cyanNeonMat);
  radarTip.position.y = 0.28;
  radarGroup.add(radarTip);

  // 3 Thin Angled Translucent Cyan Holographic HUD Screens (opacity 0.25)
  const holoTex = createHoloWindshieldTexture();
  const holoMat = new THREE.MeshBasicMaterial({
    map: holoTex,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const wsCenter = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.46), holoMat);
  wsCenter.position.set(0, 1.15, -1.18);
  wsCenter.rotation.x = -0.35;
  sleighBody.add(wsCenter);

  for (const side of [-1, 1]) {
    const wsWing = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.38), holoMat);
    wsWing.position.set(side * 0.62, 1.1, -1.04);
    wsWing.rotation.set(-0.3, -side * 0.45, 0);
    sleighBody.add(wsWing);
  }

  // 5. Left-Rail Multi-Stage Sci-Fi Ornament Cannon
  const cryoCannon = new THREE.Group();
  cryoCannon.position.set(-1.04, 0.92, -0.35);
  sleighBody.add(cryoCannon);

  // Chunky angled breech housing at the rear
  const breech = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.54), steelMat);
  breech.position.set(0, 0.02, 0.44);
  breech.rotation.x = 0.08;
  cryoCannon.add(breech);

  const breechCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.24), carbonMat);
  breechCap.position.set(0, 0.08, 0.56);
  cryoCannon.add(breechCap);

  // Main gunmetal barrel
  const cannonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.08, 16), steelMat);
  cannonBody.rotation.x = Math.PI / 2;
  cannonBody.position.z = -0.14;
  cryoCannon.add(cannonBody);

  // 3 staggered cooling-fin collars along the barrel + dark-steel clamping collars & bolts
  for (let f = 0; f < 3; f++) {
    const fz = 0.08 - f * 0.22;
    const finCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.055, 16), steelMat);
    finCollar.rotation.x = Math.PI / 2;
    finCollar.position.z = fz;
    cryoCannon.add(finCollar);

    const brassTrim = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.016, 6, 18), brassMat);
    brassTrim.position.z = fz;
    cryoCannon.add(brassTrim);

    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.024, 6), brassMat);
      bolt.position.set(Math.cos(ba) * 0.22, Math.sin(ba) * 0.22, fz);
      bolt.rotation.z = ba - Math.PI / 2;
      cryoCannon.add(bolt);
    }
  }

  // Extra tighter mid-barrel heat-sink fins
  for (let h = 0; h < 4; h++) {
    const hf = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.018, 16), carbonMat);
    hf.rotation.x = Math.PI / 2;
    hf.position.z = -0.02 - h * 0.11;
    cryoCannon.add(hf);
  }

  // Compact illuminated side capacitor cell (outer left side of Ornament Cannon)
  const cryoCellGlass = new THREE.MeshStandardMaterial({
    color: 0x6ef0ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.5,
    roughness: 0.1,
  });
  const cryoCellCore = new THREE.MeshStandardMaterial({
    color: 0xdffcff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.45,
    roughness: 0.15,
  });
  const ccOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.34, 12), cryoCellGlass);
  ccOuter.rotation.x = Math.PI / 2;
  ccOuter.position.set(-0.23, 0.0, 0.04);
  cryoCannon.add(ccOuter);

  const ccCore = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 10), cryoCellCore);
  ccCore.rotation.x = Math.PI / 2;
  ccCore.position.set(-0.23, 0.0, 0.04);
  cryoCannon.add(ccCore);

  for (const ez of [-0.13, 0.21]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 12), brassMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.23, 0.0, ez);
    cryoCannon.add(cap);
  }

  // 2 thin curved glowing energy cables hugging the Ornament Cannon barrel
  const cryoCablePts = [
    {
      mat: microCyanMat,
      r: 0.015,
      pts: [
        new THREE.Vector3(-0.2, 0.08, 0.42),
        new THREE.Vector3(-0.25, 0.12, 0.06),
        new THREE.Vector3(-0.22, 0.14, -0.34),
        new THREE.Vector3(-0.18, 0.05, -0.74),
      ],
    },
    {
      mat: microScarletMat,
      r: 0.013,
      pts: [
        new THREE.Vector3(0.18, -0.04, 0.38),
        new THREE.Vector3(0.22, 0.04, 0.0),
        new THREE.Vector3(0.2, 0.08, -0.38),
        new THREE.Vector3(0.16, 0.0, -0.74),
      ],
    },
  ];
  for (const cc of cryoCablePts) {
    const curve = new THREE.CatmullRomCurve3(cc.pts);
    cryoCannon.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, cc.r, 6, false), cc.mat));
  }

  // Tapered flared muzzle brake with glowing cyan core ring
  const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.28, 16), steelMat);
  muzzleBrake.rotation.x = Math.PI / 2;
  muzzleBrake.position.z = -0.78;
  cryoCannon.add(muzzleBrake);

  const cannonMuzzle = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.024, 8, 18), cyanNeonMat);
  cannonMuzzle.position.z = -0.92;
  cryoCannon.add(cannonMuzzle);

  // Top mini-rail / sight
  const miniRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.58), carbonMat);
  miniRail.position.set(0, 0.22, -0.08);
  cryoCannon.add(miniRail);

  const sightRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12), cyanNeonMat);
  sightRing.position.set(0, 0.3, -0.24);
  cryoCannon.add(sightRing);

  // Angled feed chute
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 10), steelMat);
  chute.position.set(0.14, -0.18, 0.22);
  chute.rotation.z = -0.65;
  cryoCannon.add(chute);

  const ornamentCannonMuzzle = new THREE.Object3D();
  ornamentCannonMuzzle.position.set(0, 0, -0.98);

  // Move all Mk I cryo cannon meshes into cryoMk1Group so Mk I / Mk II swap cleanly
  const cryoMk1Group = new THREE.Group();
  while (cryoCannon.children.length > 0) {
    cryoMk1Group.add(cryoCannon.children[0]);
  }
  const cryoMk2Group = createCryoCannonMk2(brassMat, steelMat, cyanNeonMat);
  cryoMk2Group.visible = false;

  cryoCannon.add(cryoMk1Group);
  cryoCannon.add(cryoMk2Group);
  cryoCannon.add(ornamentCannonMuzzle);

  // Shield Mk II: a thin floating energy halo, with no surface over the rig.
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 0.62, -0.05);
  sleighBody.add(shieldGroup);
  const shieldHalo = new THREE.Group();
  // Center the horizontal perimeter on the entire rig, including the team.
  shieldHalo.position.set(0, -0.29, -1.35);
  shieldGroup.add(shieldHalo);
  const haloPlane = new THREE.Group();
  haloPlane.rotation.x = Math.PI / 2;
  shieldHalo.add(haloPlane);
  const haloShape = new THREE.Group();
  haloShape.scale.set(2.15, 4.85, 1);
  haloPlane.add(haloShape);
  const shieldRingMat = new THREE.MeshStandardMaterial({
    color: 0x9aefff, emissive: 0x00cfff, emissiveIntensity: 1.35,
    transparent: true, opacity: 0.8, depthWrite: false,
  });
  const shieldRingA = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 8, 128), shieldRingMat);
  haloShape.add(shieldRingA);
  const shieldGlowMat = new THREE.MeshBasicMaterial({
    color: 0x00dfff, transparent: true, opacity: 0.09,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const shieldGlow = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 8, 128), shieldGlowMat);
  haloShape.add(shieldGlow);
  shieldGroup.visible = false;

  // 6. Human-Proportioned Santa + J-Hook Candy Cane Bazooka
  const stripeTex = createPeppermintStripeTexture();
  const spiralTex = createPeppermintSpiralTexture();
  const santaObj = createSanta(stripeTex, spiralTex, cyanNeonMat, brassMat, steelMat);
  santaObj.santa.position.set(0, 0.28, -0.04);
  sleighBody.add(santaObj.santa);
  // Keep the procedural character visible until the model is ready. The separately
  // attached equipment and its animation pivots remain in place after the swap.
  const proceduralSantaParts = [];
  let santaShowcaseModel = null;
  let santaGameModel = null;
  santaObj.santa.traverse((obj) => {
    if (obj.isMesh || obj.isLight) proceduralSantaParts.push(obj);
  });
  if (!santaModelPromise) {
    santaModelPromise = new GLTFLoader().loadAsync('/models/santa.glb');
  }
  santaModelPromise.then((gltf) => {
    santaShowcaseModel = createSeatedSanta(gltf.scene, true);
    santaGameModel = createSeatedSanta(gltf.scene);
    for (const part of proceduralSantaParts) part.visible = false;
    santaShowcaseModel.visible = showcaseMode;
    santaGameModel.visible = !showcaseMode;
    santaObj.santa.add(santaShowcaseModel, santaGameModel);
    if (showcaseMode) alignShowcaseGrip();
  }).catch((error) => {
    console.warn('Could not load santa.glb; keeping procedural Santa.', error);
  });

  const dropBayPoint = new THREE.Object3D();
  dropBayPoint.position.set(0, -0.22, 1.15);
  sleighBody.add(dropBayPoint);

  // 7. Reindeer Team (2 reindeer side-by-side using detailed src/reindeer.js module; right = Rudolph)
  const reindeerTeam = [
    { group: createReindeer(false), phase: 0.0 }, // Left
    { group: createReindeer(true), phase: 1.4 },  // Right (Rudolph)
  ];
  const reindeerOffsets = [
    new THREE.Vector3(-0.82, 0.32, -3.85),
    new THREE.Vector3(0.82, 0.32, -3.85),
  ];

  reindeerTeam.forEach((r, idx) => {
    r.group.position.copy(reindeerOffsets[idx]);
    rig.add(r.group);
  });

  // Taut neon reins connecting Santa's hand/front rail directly to both reindeer collar D-rings
  const reinMat = new THREE.MeshStandardMaterial({
    color: 0x3b251e,
    emissive: 0x00e1ff,
    emissiveIntensity: 0.35,
    roughness: 0.5,
  });
  for (const side of [-1, 1]) {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.84, -0.46),
      new THREE.Vector3(side * 0.56, 0.72, -1.75),
      new THREE.Vector3(side * 1.05, 0.465, -5.0),
    ]);
    const reinMesh = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 20, 0.013, 5, false), reinMat);
    rig.add(reinMesh);
  }

  let animTime = 0;
  let bazookaRecoil = 0;
  let currentBank = 0;
  let currentPitch = 0;
  let showcaseMode = true;
  let bazookaLevel = 1;
  let cryoLevel = 1;
  let shieldLevel = 1;
  let shieldFlash = 0;

  function setBazookaLevel(level) {
    bazookaLevel = level >= 2 ? 2 : 1;
    santaObj.bazookaMk1Group.visible = bazookaLevel === 1;
    santaObj.bazookaMk2Group.visible = bazookaLevel === 2;
  }

  function setCryoLevel(level) {
    cryoLevel = level >= 2 ? 2 : 1;
    cryoMk1Group.visible = cryoLevel === 1;
    cryoMk2Group.visible = cryoLevel === 2;
  }

  function setShieldLevel(level) {
    shieldLevel = level >= 2 ? 2 : 1;
    shieldGroup.visible = shieldLevel === 2 || shieldFlash > 0.01;
  }

  function triggerShieldFlash() {
    shieldFlash = 1.0;
    shieldGroup.visible = true;
  }

  function alignShowcaseGrip() {
    const grip = santaShowcaseModel?.userData.gripPoint;
    if (!grip) return;
    const contact = new THREE.Vector3(0, 0, -0.18).applyQuaternion(santaObj.bazookaGroup.quaternion);
    santaObj.bazookaGroup.position.copy(grip).add(santaObj.santa.position).sub(contact);
  }

  function setShowcaseMode(isShowcase) {
    showcaseMode = !!isShowcase;
    if (showcaseMode) updateBoosterTrails(0, false);
    santaObj.santa.position.z = showcaseMode ? 0.14 : -0.04;
    if (santaShowcaseModel && santaGameModel) {
      santaShowcaseModel.visible = showcaseMode;
      santaGameModel.visible = !showcaseMode;
    }
    if (showcaseMode) {
      // Home Screen: leaning slightly back, legs extended/propped on front curled hood,
      // left hand gripping reins, right arm bent up holding oversized Candy Cane Bazooka on shoulder
      santaObj.upperBody.rotation.set(0.28, 0, 0);

      // Left arm reaching forward gripping reins
      santaObj.leftShoulder.rotation.set(0.82, 0.0, -0.14);
      santaObj.leftElbow.rotation.set(0.62, 0.0, 0.12);

      // Right arm bent up holding/resting bazooka over shoulder
      santaObj.rightShoulder.rotation.set(1.22, 0.0, 0.18);
      santaObj.rightElbow.rotation.set(1.18, 0.0, -0.08);

      // Legs extended forward and propped up on curled front hood
      santaObj.legsGroup.position.set(0, 0.14, 0.04);
      santaObj.legPivots.forEach(({ hip, knee, side }) => {
        hip.rotation.set(0.32, -side * 0.08, 0);
        knee.rotation.set(-0.08, 0, 0);
      });

      sleighBody.add(santaObj.bazookaGroup);
      santaObj.bazookaGroup.position.set(0.72, 1.27, 0.05);
      santaObj.bazookaGroup.rotation.set(0.16, -0.12, -0.12);
      alignShowcaseGrip();
    } else {
      // Gameplay: seated upright leaning slightly forward, boots planted inside sleigh, gripping reins
      santaObj.upperBody.rotation.set(-0.1, 0, 0);

      santaObj.leftShoulder.rotation.set(0.95, 0.0, -0.1);
      santaObj.leftElbow.rotation.set(0.55, 0.0, 0.08);

      santaObj.rightShoulder.rotation.set(0.95, 0.0, 0.1);
      santaObj.rightElbow.rotation.set(0.55, 0.0, -0.08);

      santaObj.legsGroup.position.set(0, 0.12, 0.08);
      santaObj.legPivots.forEach(({ hip, knee, side }) => {
        hip.rotation.set(-0.18, -side * 0.06, 0);
        knee.rotation.set(-0.88, 0, 0);
      });

      sleighBody.add(santaObj.bazookaGroup);
      santaObj.bazookaGroup.position.set(1.04, 0.94, -0.25);
      santaObj.bazookaGroup.rotation.set(0, 0, 0);
    }
  }

  root.userData.setShowcasePose = setShowcaseMode;
  setShowcaseMode(true);

  function triggerBazookaRecoil() {
    bazookaRecoil = 0.24;
  }

  function update(dt, steerX, steerY, speedFactor = 1) {
    animTime += dt * (0.95 + speedFactor * 0.25);

    const targetBank = -steerX * 0.24;
    const targetPitch = steerY * 0.24;
    currentBank = THREE.MathUtils.lerp(currentBank, targetBank, 1 - Math.exp(-8 * dt));
    currentPitch = THREE.MathUtils.lerp(currentPitch, targetPitch, 1 - Math.exp(-8 * dt));

    rig.rotation.z = currentBank;
    rig.rotation.x = currentPitch;
    rig.position.x = showcaseMode ? 0 : -currentBank * 0.28;
    rig.position.y = showcaseMode ? 0 : Math.sin(animTime * 4.2) * 0.08;
    updateBoosterTrails(dt, !showcaseMode);

    for (const cone of thrusterCones) {
      const f = 0.75 + Math.random() * 0.55;
      cone.scale.set(0.9 + Math.random() * 0.2, f, 0.9 + Math.random() * 0.2);
    }

    // Subtle blinking indicator LEDs on rear deck console
    for (const led of consoleLeds) {
      const on = Math.sin(animTime * 4.5 + led.phase) > -0.15;
      led.mesh.visible = on;
    }

    // Level 1 flashes on impact; Level 2 keeps a softly breathing halo.
    shieldFlash = Math.max(0, shieldFlash - dt * 2.4);
    if (shieldLevel === 2 || shieldFlash > 0.01) {
      shieldGroup.visible = true;
      const pulse = 0.88 + Math.sin(animTime * 2.4) * 0.12;
      shieldRingMat.opacity = (shieldLevel === 2 ? 0.76 * pulse : 0) + shieldFlash * 0.22;
      shieldRingMat.emissiveIntensity = 1.35 * pulse + shieldFlash * 2.8;
      shieldGlowMat.opacity = (shieldLevel === 2 ? 0.09 * pulse : 0) + shieldFlash * 0.2;
      shieldHalo.scale.setScalar(1 + shieldFlash * 0.065);
    } else {
      shieldGroup.visible = false;
    }

    bazookaRecoil = THREE.MathUtils.lerp(bazookaRecoil, 0, 1 - Math.exp(-16 * dt));
    if (!showcaseMode) {
      santaObj.bazookaGroup.position.z = -0.25 + bazookaRecoil;
      santaObj.bazookaGroup.rotation.y = -steerX * 0.08;
      santaObj.bazookaGroup.rotation.x = steerY * 0.08;
      santaObj.upperBody.rotation.z = -steerX * 0.12;
    } else {
      santaObj.upperBody.rotation.z = 0;
    }

    reindeerTeam.forEach((r, idx) => {
      if (!showcaseMode) {
        updateReindeer(r.group, animTime, r.phase);
      } else if (r.group.userData.glbAnim) {
        r.group.userData.glbAnim.deer.position.y = 0;
        r.group.userData.glbAnim.deer.rotation.x = 0;
      }
      r.group.position.y = reindeerOffsets[idx].y;
      r.group.rotation.z = currentBank * 0.75;
      r.group.rotation.y = -steerX * 0.18;
      r.group.rotation.x = currentPitch * 0.7;
    });
  }

  function buildStandaloneWeaponClone(sourceGroup) {
    const wrapper = new THREE.Group();
    const clone = sourceGroup.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.traverse((child) => {
      child.visible = true;
    });
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    if (!box.isEmpty()) {
      const center = box.getCenter(new THREE.Vector3());
      clone.position.sub(center);
    }
    wrapper.add(clone);
    return wrapper;
  }

  function getWeaponClone(id) {
    if (id === 'bazookaMk1') return buildStandaloneWeaponClone(santaObj.bazookaMk1Group);
    if (id === 'bazookaMk2') return buildStandaloneWeaponClone(santaObj.bazookaMk2Group);
    if (id === 'cryoMk1') return buildStandaloneWeaponClone(cryoMk1Group);
    if (id === 'cryoMk2') return buildStandaloneWeaponClone(cryoMk2Group);
    return null;
  }

  return {
    root,
    rig,
    update,
    setShowcaseMode,
    setBazookaLevel,
    setCryoLevel,
    setShieldLevel,
    triggerShieldFlash,
    triggerBazookaRecoil,
    weaponModels: {
      bazookaMk1: () => getWeaponClone('bazookaMk1'),
      bazookaMk2: () => getWeaponClone('bazookaMk2'),
      cryoMk1: () => getWeaponClone('cryoMk1'),
      cryoMk2: () => getWeaponClone('cryoMk2'),
    },
    getWeaponClone,
    getBazookaMuzzleWorldPos(out = new THREE.Vector3()) {
      root.updateMatrixWorld(true);
      return santaObj.muzzlePoint.getWorldPosition(out);
    },
    getOrnamentCannonWorldPos(out = new THREE.Vector3()) {
      root.updateMatrixWorld(true);
      return ornamentCannonMuzzle.getWorldPosition(out);
    },
    getDropBayWorldPos(out = new THREE.Vector3()) {
      root.updateMatrixWorld(true);
      return dropBayPoint.getWorldPosition(out);
    },
  };
}
