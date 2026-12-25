import * as THREE from 'three';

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
  ctx.strokeStyle = '#ff1838';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';

  for (let a = 0; a < arms; a++) {
    ctx.beginPath();
    const baseAngle = (a / arms) * Math.PI * 2;
    for (let r = 4; r <= 128; r += 3) {
      const theta = baseAngle + r * 0.025;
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

export function createWeapons(scene, world, enemies, sleigh, callbacks) {
  const peppermintTex = createPeppermintSpiralTexture();
  const discMat = new THREE.MeshStandardMaterial({
    map: peppermintTex,
    emissive: 0xff2244,
    emissiveIntensity: 0.62,
    roughness: 0.22,
  });
  const discRimMat = new THREE.MeshBasicMaterial({
    color: 0xff2a55,
  });
  const discWhiteRimMat = new THREE.MeshBasicMaterial({
    color: 0xffeef2,
  });
  const sparkTrailMat = new THREE.MeshBasicMaterial({
    color: 0xffcc66,
    transparent: true,
    opacity: 0.9,
  });
  const sparkRedTrailMat = new THREE.MeshBasicMaterial({
    color: 0xff2a55,
    transparent: true,
    opacity: 0.85,
  });
  const frostTrailMat = new THREE.MeshBasicMaterial({
    color: 0x8ef7ff,
    transparent: true,
    opacity: 0.85,
  });
  const giftTrailMat = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.55,
  });

  // Faceted crystalline glass bauble cryo-ornament with bright icy core
  const cryoSphereMat = new THREE.MeshStandardMaterial({
    color: 0x5eeeff,
    emissive: 0x0099cc,
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
    flatShading: true,
  });
  const cryoCoreMat = new THREE.MeshStandardMaterial({
    color: 0xe6ffff,
    emissive: 0x33e6ff,
    emissiveIntensity: 1.85,
    roughness: 0.12,
  });
  const cryoCapMat = new THREE.MeshStandardMaterial({
    color: 0xe0b245,
    metalness: 0.88,
    roughness: 0.22,
  });
  const cryoLoopMat = new THREE.MeshStandardMaterial({
    color: 0xd9e4f0,
    metalness: 0.92,
    roughness: 0.18,
  });

  const giftBoxMat = new THREE.MeshStandardMaterial({
    color: 0xff005c,
    emissive: 0xff005c,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const giftRibbonMat = new THREE.MeshStandardMaterial({
    color: 0x00ff88,
    emissive: 0x00ff88,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const discs = [];
  const trails = [];
  const cryoGrenades = [];
  const gifts = [];
  const particles = [];
  const shockwaves = [];

  const BAZOOKA_CD = 0.16;
  const CRYO_CD = 1.8;
  const GIFT_CD = 0.55;

  let bazookaTimer = 0;
  let cryoTimer = 0;
  let giftTimer = 0;

  const tmpPos = new THREE.Vector3();
  const padWorldPos = new THREE.Vector3();

  function spawnParticles(pos, colorHex, count, speed, size = 0.18, life = 0.65, shard = false) {
    const geo = shard ? new THREE.OctahedronGeometry(size, 0) : new THREE.BoxGeometry(size, size, size);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      )
        .normalize()
        .multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      scene.add(m);
      particles.push({ mesh: m, vel, life, maxLife: life });
    }
  }

  function spawnShockwave(pos, colorHex, maxRadius = 12) {
    const geo = new THREE.RingGeometry(0.4, 0.85, 28);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.copy(pos);
    scene.add(ring);
    shockwaves.push({ mesh: ring, life: 0.45, maxLife: 0.45, maxRadius });
  }

  function fireBazooka() {
    if (bazookaTimer > 0) return false;
    bazookaTimer = BAZOOKA_CD;

    sleigh.getBazookaMuzzleWorldPos(tmpPos);
    sleigh.triggerBazookaRecoil();

    const g = new THREE.Group();
    const spinGroup = new THREE.Group();

    // ~1.6x radius (0.74), ~1.7x thickness (0.24) so it reads boldly in flight
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.24, 28), discMat);
    spinGroup.add(disc);

    // Glowing red + subtle white rim rings
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.055, 8, 28), discRimMat);
    rim.rotation.x = Math.PI / 2;
    spinGroup.add(rim);

    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.025, 6, 28), discWhiteRimMat);
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.y = 0.11;
    spinGroup.add(innerRim);

    const innerRimBottom = innerRim.clone();
    innerRimBottom.position.y = -0.11;
    spinGroup.add(innerRimBottom);

    // Slight forward pitch so the spinning red-and-white spiral flashes clearly toward the camera
    g.rotation.x = 0.28;
    g.add(spinGroup);
    g.position.copy(tmpPos);
    scene.add(g);

    discs.push({
      mesh: g,
      spinner: spinGroup,
      vel: new THREE.Vector3(0, 0, -95),
      life: 2.2,
    });

    callbacks.onFireBazooka?.();
    return true;
  }

  function tossCryoGrenade() {
    if (cryoTimer > 0) return false;
    cryoTimer = CRYO_CD;

    sleigh.getOrnamentCannonWorldPos(tmpPos);

    const g = new THREE.Group();

    // ~1.5x scale crystalline faceted bauble (0.36 -> 0.54)
    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), cryoSphereMat);
    g.add(sphere);

    // Bright icy inner core
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), cryoCoreMat);
    g.add(core);

    // Metallic gold top cap + silver hanging loop
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.2, 12), cryoCapMat);
    cap.position.y = 0.56;
    g.add(cap);

    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 16), cryoLoopMat);
    loop.position.y = 0.72;
    g.add(loop);

    g.position.copy(tmpPos);
    scene.add(g);

    cryoGrenades.push({
      mesh: g,
      vel: new THREE.Vector3(0, 4.5, -52),
      fuse: 0.72,
    });

    callbacks.onTossCryo?.();
    return true;
  }

  function detonateCryo(pos) {
    spawnShockwave(pos, 0x00f0ff, 14);
    spawnParticles(pos, 0x88f7ff, 34, 18, 0.24, 0.85, true);
    spawnParticles(pos, 0x00f0ff, 18, 12, 0.18, 0.7, true);

    let frozenCount = 0;
    const freezeRadius = 13.5;
    for (const d of enemies.drones) {
      if (d.group.position.distanceTo(pos) <= freezeRadius) {
        if (!d.frozen) frozenCount++;
        enemies.freezeDrone(d, 3.0); // Freeze solid for 3 seconds
      }
    }

    callbacks.onCryoExplode?.(frozenCount);
  }

  function dropGift() {
    if (giftTimer > 0) return false;
    giftTimer = GIFT_CD;

    sleigh.getDropBayWorldPos(tmpPos);
    const isLowAltitude = sleigh.root.position.y < 1.0;

    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.75), giftBoxMat);
    g.add(box);
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.74, 0.16), giftRibbonMat);
    g.add(rib1);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.8), giftRibbonMat);
    g.add(rib2);

    g.position.copy(tmpPos);
    scene.add(g);

    gifts.push({
      mesh: g,
      vel: new THREE.Vector3(0, -14, 0),
      life: 3.5,
      isLowAltitude,
    });

    callbacks.onDropGift?.();
    return true;
  }

  function reset() {
    for (const d of discs) scene.remove(d.mesh);
    for (const t of trails) scene.remove(t.mesh);
    for (const c of cryoGrenades) scene.remove(c.mesh);
    for (const g of gifts) scene.remove(g.mesh);
    for (const p of particles) scene.remove(p.mesh);
    for (const s of shockwaves) scene.remove(s.mesh);

    discs.length = 0;
    trails.length = 0;
    cryoGrenades.length = 0;
    gifts.length = 0;
    particles.length = 0;
    shockwaves.length = 0;

    bazookaTimer = 0;
    cryoTimer = 0;
    giftTimer = 0;
  }

  function update(dt, forwardSpeed, difficulty = 'easy') {
    bazookaTimer = Math.max(0, bazookaTimer - dt);
    cryoTimer = Math.max(0, cryoTimer - dt);
    giftTimer = Math.max(0, giftTimer - dt);

    const padHitBonus = difficulty === 'easy' ? 2.0 : 0.6;

    for (let i = discs.length - 1; i >= 0; i--) {
      const d = discs[i];
      d.life -= dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      // Fast axial spin around center so the red-and-white spiral flashes clearly
      if (d.spinner) d.spinner.rotation.y += dt * 38;
      else d.mesh.rotation.y += dt * 38;

      const moteMat = Math.random() < 0.5 ? sparkTrailMat : sparkRedTrailMat;
      const mote = new THREE.Mesh(new THREE.SphereGeometry(0.13, 5, 5), moteMat);
      mote.position.copy(d.mesh.position);
      mote.position.x += (Math.random() - 0.5) * 0.25;
      mote.position.y += (Math.random() - 0.5) * 0.18;
      scene.add(mote);
      trails.push({ mesh: mote, life: 0.22, maxLife: 0.22 });

      let hit = false;
      for (let j = enemies.drones.length - 1; j >= 0; j--) {
        const drone = enemies.drones[j];
        if (d.mesh.position.distanceTo(drone.group.position) < drone.radius + 0.95) {
          spawnParticles(drone.group.position, drone.frozen ? 0x66f7ff : 0xff005c, 18, 15, 0.2, 0.55);
          spawnParticles(drone.group.position, 0xffcc44, 10, 11, 0.15, 0.45);
          enemies.removeDrone(j);
          callbacks.onDroneDestroyed?.(drone.frozen);
          hit = true;
          break;
        }
      }

      if (hit || d.life <= 0) {
        scene.remove(d.mesh);
        discs.splice(i, 1);
      }
    }

    for (let i = trails.length - 1; i >= 0; i--) {
      const t = trails[i];
      t.life -= dt;
      const ratio = Math.max(0, t.life / t.maxLife);
      t.mesh.scale.setScalar(ratio);
      if (t.life <= 0) {
        scene.remove(t.mesh);
        trails.splice(i, 1);
      }
    }

    for (let i = cryoGrenades.length - 1; i >= 0; i--) {
      const c = cryoGrenades[i];
      c.fuse -= dt;
      c.vel.y -= 13 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += dt * 7;
      c.mesh.rotation.z += dt * 5;

      // Subtle trailing frost-sparkle motes behind the flying cryo-ornament
      const frostMote = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), frostTrailMat);
      frostMote.position.copy(c.mesh.position);
      frostMote.position.x += (Math.random() - 0.5) * 0.42;
      frostMote.position.y += (Math.random() - 0.5) * 0.42;
      scene.add(frostMote);
      trails.push({ mesh: frostMote, life: 0.28, maxLife: 0.28 });

      let impacted = c.fuse <= 0;
      if (!impacted) {
        for (const drone of enemies.drones) {
          if (c.mesh.position.distanceTo(drone.group.position) < drone.radius + 1.05) {
            impacted = true;
            break;
          }
        }
      }

      if (impacted) {
        detonateCryo(c.mesh.position.clone());
        scene.remove(c.mesh);
        cryoGrenades.splice(i, 1);
      }
    }

    for (let i = gifts.length - 1; i >= 0; i--) {
      const g = gifts[i];
      g.life -= dt;
      g.vel.y -= 18 * dt;
      g.mesh.position.y += g.vel.y * dt;
      g.mesh.position.z += forwardSpeed * 0.4 * dt;
      g.mesh.rotation.y += dt * 3.5;

      // Faint ribbon trail
      const trailDot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), giftTrailMat);
      trailDot.position.copy(g.mesh.position);
      scene.add(trailDot);
      trails.push({ mesh: trailDot, life: 0.25, maxLife: 0.25 });

      let landed = false;
      for (const pad of world.landingPads) {
        if (pad.delivered) continue;
        pad.group.getWorldPosition(padWorldPos);
        const dx = g.mesh.position.x - padWorldPos.x;
        const dz = g.mesh.position.z - padWorldPos.z;
        const horizDist = Math.hypot(dx, dz);
        const dy = Math.abs(g.mesh.position.y - padWorldPos.y);

        if (horizDist <= pad.radius + padHitBonus && dy <= 2.0) {
          pad.delivered = true;
          if (pad.pulseRing) pad.pulseRing.visible = false;
          if (pad.baseDisc) pad.baseDisc.visible = false;
          spawnShockwave(padWorldPos, 0x00ff88, 7);
          spawnParticles(padWorldPos, 0x00ff88, 22, 12, 0.22, 0.75);
          callbacks.onGiftDelivered?.(g.isLowAltitude);
          landed = true;
          break;
        }
      }

      if (landed || g.life <= 0 || g.mesh.position.y < -19) {
        scene.remove(g.mesh);
        gifts.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.position.z += forwardSpeed * 0.5 * dt;
      const ratio = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.setScalar(ratio);
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      const progress = 1 - Math.max(0, s.life / s.maxLife);
      const scale = 1 + progress * s.maxRadius;
      s.mesh.scale.setScalar(scale);
      s.mesh.material.opacity = (1 - progress) * 0.85;
      if (s.life <= 0) {
        scene.remove(s.mesh);
        shockwaves.splice(i, 1);
      }
    }
  }

  function getCooldownRatios() {
    return {
      bazooka: 1 - bazookaTimer / BAZOOKA_CD,
      cryo: 1 - cryoTimer / CRYO_CD,
      gift: 1 - giftTimer / GIFT_CD,
    };
  }

  return {
    fireBazooka,
    tossCryoGrenade,
    dropGift,
    update,
    reset,
    getCooldownRatios,
  };
}
