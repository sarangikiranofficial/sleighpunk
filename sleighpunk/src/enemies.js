import * as THREE from 'three';

const FLIGHT_ALTITUDE_OFFSET = 4;

export function createEnemies(scene, callbacks = {}) {
  const drones = [];
  const hazards = []; // low-altitude rooftop laser barriers & electric wires
  const crashes = [];
  const debris = [];
  const explosions = [];
  const orbs = [];
  let lastHitDestroyed = false;
  let _playerPosition = null;

  let droneSpawnTimer = 1.2;
  let hazardSpawnTimer = 2.4;

  const droneBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e243a,
    roughness: 0.3,
    metalness: 0.85,
  });
  const droneCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff1e2d,
    emissive: 0xff1e2d,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });
  const droneRingMat = new THREE.MeshStandardMaterial({
    color: 0xff1e2d,
    emissive: 0xff1e2d,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });
  const frozenMat = new THREE.MeshStandardMaterial({
    color: 0x7beeff,
    emissive: 0x00c8ff,
    emissiveIntensity: 0.95,
    roughness: 0.15,
    transparent: true,
    opacity: 0.82,
  });
  const iceShardMat = new THREE.MeshPhysicalMaterial({
    color: 0xa7edff, emissive: 0x1685b0, emissiveIntensity: 0.6,
    roughness: 0.15, metalness: 0.08, clearcoat: 0.9, transparent: true, opacity: 0.9,
  });
  const iceShellMat = frozenMat.clone();
  iceShellMat.opacity = 0.28;
  const shardGeo = new THREE.OctahedronGeometry(1, 0);

  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x1a2033,
    roughness: 0.4,
    metalness: 0.8,
  });
  const warnNodeMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff3300,
    emissiveIntensity: 2.4,
  });
  const laserLineMat = new THREE.MeshBasicMaterial({
    color: 0xff1a3c,
  });
  const hitFlashMat = new THREE.MeshStandardMaterial({
    color: 0xffe1b4, emissive: 0xffc18a, emissiveIntensity: 4,
  });
  const crashMat = new THREE.MeshStandardMaterial({
    color: 0x57271e, emissive: 0xff2a0a, emissiveIntensity: 0.8,
  });
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0x342b37, transparent: true, opacity: 0.65, depthWrite: false });
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb34a });
  const smokeGeo = new THREE.SphereGeometry(1, 8, 6);
  const sparkGeo = new THREE.SphereGeometry(1, 5, 4);
  const chunkGeo = new THREE.IcosahedronGeometry(1, 0);
  const chunkMat = new THREE.MeshStandardMaterial({
    color: 0xa7431c, emissive: 0xff4b0a, emissiveIntensity: 2.2, roughness: 0.65,
  });
  const shockwaveGeo = new THREE.RingGeometry(0.82, 1, 40);
  const shockwaveMat = new THREE.MeshBasicMaterial({
    color: 0xffa34a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const up = new THREE.Vector3(0, 1, 0);
  const orbGeo = new THREE.SphereGeometry(0.38, 14, 10);
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xff512a, emissive: 0xff2a2a, emissiveIntensity: 2,
  });
  const chargeMat = new THREE.MeshStandardMaterial({
    color: 0xffe5ab, emissive: 0xff8b36, emissiveIntensity: 4,
  });

  function emitDebris(position, count, explosion = false) {
    for (let i = 0; i < count; i++) {
      const smoke = i % 3 === 0;
      const chunk = explosion && !smoke && i % 2 === 0;
      const mesh = new THREE.Mesh(smoke ? smokeGeo : chunk ? chunkGeo : sparkGeo,
        smoke ? smokeMat : chunk ? chunkMat : sparkMat);
      mesh.position.copy(position);
      const size = smoke ? (explosion ? 0.45 : 0.22) : chunk ? 0.12 + Math.random() * 0.16 : 0.06;
      mesh.scale.setScalar(size);
      scene.add(mesh);
      const speed = explosion ? 9 : 3;
      const life = smoke ? 0.8 : chunk ? 0.7 + Math.random() * 0.4 : 0.35;
      const velocity = new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.6, (Math.random() - 0.5) * speed);
      if (!smoke && !chunk) {
        mesh.scale.set(size * 0.55, size * 3.5, size * 0.55);
        mesh.quaternion.setFromUnitVectors(up, velocity.clone().normalize());
      }
      debris.push({ mesh, size, smoke, chunk, life, maxLife: life, velocity,
        spin: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9) });
    }
  }

  function explode(position) {
    emitDebris(position, 32, true);
    const light = new THREE.PointLight(0xff6b20, 75, 16, 2);
    light.position.copy(position);
    const ring = new THREE.Mesh(shockwaveGeo, shockwaveMat.clone());
    ring.position.copy(position);
    ring.rotation.x = 0.25;
    scene.add(light, ring);
    explosions.push({ light, ring, age: 0 });
    callbacks.onCrash?.();
  }

  function prepareDamage(d, parts) {
    d.parts = parts.map((mesh) => ({ mesh, material: mesh.material }));
    d.health = 2;
    d.hitTimer = 0;
    d.kick = new THREE.Vector3();
    d.fireTimer = 1.5 + Math.random() * 2;
    d.chargeTimer = 0;
    const shards = new THREE.Group();
    const positions = d.isTurret
      ? [[0.55, 0.25, 0.2], [-0.42, 0.65, 0.2], [0.1, 0.15, -0.6]]
      : [[-0.64, 0.18, 0.15], [0.37, 0.62, -0.12], [0.2, -0.27, 0.61]];
    for (const p of positions) {
      const shard = new THREE.Mesh(shardGeo, iceShardMat);
      const outward = new THREE.Vector3(...p).normalize();
      shard.position.set(...p).addScaledVector(outward, 0.12);
      shard.quaternion.setFromUnitVectors(up, outward);
      shard.scale.set(0.11, 0.34, 0.13);
      shards.add(shard);
    }
    shards.visible = false;
    d.group.add(shards);
    d.iceShards = shards;
  }

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const glowCtx = glowCanvas.getContext('2d');
  const gradient = glowCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  glowCtx.fillStyle = gradient;
  glowCtx.fillRect(0, 0, 64, 64);
  const droneGlowMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowCanvas),
    color: 0xff1e2d,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chargeGlowMat = droneGlowMat.clone();
  chargeGlowMat.color.set(0xffa64b);
  chargeGlowMat.opacity = 0.95;
  const iceGlowMat = droneGlowMat.clone();
  iceGlowMat.color.set(0x65e5ff);
  iceGlowMat.opacity = 0.45;

  function fireOrb(drone, target) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(orbGeo, orbMat));
    const halo = new THREE.Sprite(chargeGlowMat);
    halo.scale.set(1.9, 1.9, 1);
    group.add(halo);
    group.position.copy(drone.group.position);
    const velocity = target.clone().sub(group.position).normalize().multiplyScalar(22);
    scene.add(group);
    orbs.push({ group, velocity, previous: group.position.clone(), life: 5 });
    callbacks.onEnemyFire?.();
  }

  function clearOrbs() {
    for (const orb of orbs) scene.remove(orb.group);
    orbs.length = 0;
  }

  function addDroneGlow(group, y = 0) {
    const glow = new THREE.Sprite(droneGlowMat);
    glow.position.y = y;
    glow.scale.set(3.8, 3.8, 1);
    group.add(glow);
    return glow;
  }

  function spawnDrone() {
    const g = new THREE.Group();
    g.scale.setScalar(1.3);

    const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), droneBodyMat);
    g.add(shell);

    // High-contrast glowing crimson/amber core visible from afar
    const glowCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), droneCoreMat);
    g.add(glowCore);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), droneCoreMat);
    eye.position.z = 0.62;
    g.add(eye);

    // Thin warning halo ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.045, 8, 28), droneRingMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const glow = addDroneGlow(g);

    const iceShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), iceShellMat);
    iceShell.visible = false;
    g.add(iceShell);

    const band = Math.random();
    const baseY = FLIGHT_ALTITUDE_OFFSET + (
      band < 0.52
        ? -3.8 + Math.random() * 2.5
        : band < 0.80
        ? 0.5 + Math.random() * 3.5
        : 5.0 + Math.random() * 3.5);
    const baseX = (Math.random() - 0.5) * 20;
    g.position.set(baseX, baseY, -165 - Math.random() * 30);

    scene.add(g);
    const drone = {
      group: g,
      ring,
      glow,
      iceShell,
      baseX,
      baseY,
      phase: Math.random() * Math.PI * 2,
      frozen: false,
      freezeTimer: 0,
      radius: 1.25 * 1.3,
      isTurret: false,
    };
    prepareDamage(drone, [shell, glowCore, eye, ring]);
    drones.push(drone);
  }

  function spawnLowAltitudeHazard() {
    const isLaser = Math.random() < 0.58;
    const g = new THREE.Group();
    const x = (Math.random() - 0.5) * 14;
    const y = -5.2 + Math.random() * 2.4 + FLIGHT_ALTITUDE_OFFSET;
    g.position.set(x, y, -168);

    if (isLaser) {
      const width = 7.0;
      const warnNodes = [];
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 3.0, 8), pylonMat);
        pylon.position.set(side * (width * 0.5), 0, 0);
        g.add(pylon);

        const node = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), warnNodeMat);
        node.position.set(side * (width * 0.5), 1.55, 0);
        g.add(node);
        warnNodes.push(node);
      }

      const beam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, width, 8), laserLineMat);
      beam1.rotation.z = Math.PI / 2;
      beam1.position.y = 0.85;
      g.add(beam1);

      const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, width, 8), laserLineMat);
      beam2.rotation.z = Math.PI / 2;
      beam2.position.y = -0.25;
      g.add(beam2);

      scene.add(g);
      hazards.push({
        type: 'laser',
        group: g,
        warnNodes,
        halfW: width * 0.5,
        halfH: 1.35,
      });
    } else {
      // Destructible/collidable rooftop hazard beacon (non-firing)
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 1.4, 10), pylonMat);
      g.add(base);

      const warnRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 20), droneRingMat);
      warnRing.rotation.x = Math.PI / 2;
      warnRing.position.y = 0.45;
      g.add(warnRing);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), droneCoreMat);
      beacon.position.y = 0.92;
      g.add(beacon);
      const glow = addDroneGlow(g, 0.92);

      const iceShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), iceShellMat);
      iceShell.visible = false;
      g.add(iceShell);

      scene.add(g);
      const drone = {
        group: g,
        ring: warnRing,
        glow,
        iceShell,
        baseX: x,
        baseY: y,
        phase: 0,
        frozen: false,
        freezeTimer: 0,
        radius: 1.3,
        isTurret: true,
      };
      prepareDamage(drone, [base, warnRing, beacon]);
      drones.push(drone);
    }
  }

  function freezeDrone(drone, duration = 3.0) {
    if (drone.crashing) return;
    drone.frozen = true;
    drone.freezeTimer = duration;
    drone.iceShell.visible = true;
    drone.iceShards.visible = true;
    drone.glow.material = iceGlowMat;
    for (const part of drone.parts) part.mesh.material = frozenMat;
  }

  function discardDrone(index) {
    const d = drones[index];
    scene.remove(d.group);
    drones.splice(index, 1);
  }

  // Existing impact callers use this entry point. The live list excludes crashes.
  function removeDrone(index) {
    const d = drones[index];
    if (!d) return;
    d.health--;
    lastHitDestroyed = d.health <= 0;
    emitDebris(d.group.position, lastHitDestroyed ? 12 : 8);
    if (!lastHitDestroyed) {
      d.hitTimer = 0.08;
      for (const part of d.parts) part.mesh.material = hitFlashMat;
      const away = _playerPosition
        ? d.group.position.clone().sub(_playerPosition).normalize()
        : new THREE.Vector3(0, 0, -1);
      d.kick.addScaledVector(away, 5);
      d.baseX += (Math.random() - 0.5) * 0.8;
      return;
    }
    drones.splice(index, 1);
    d.crashing = true;
    for (const part of d.parts) part.mesh.material = crashMat;
    const coreMat = crashMat.clone();
    for (const part of d.parts.slice(d.isTurret ? 2 : 1, d.isTurret ? 3 : 3)) part.mesh.material = coreMat;
    d.iceShell.visible = false;
    d.iceShards.visible = false;
    d.glow.material = chargeGlowMat;
    d.glow.scale.set(4.2, 4.2, 1);
    crashes.push({ drone: d, coreMat, age: 0, life: 0.85, smokeTimer: 0,
      velocity: new THREE.Vector3((Math.random() - 0.5) * 3, 1, -3),
      spin: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 4) });
  }

  function removeHazard(index) {
    const h = hazards[index];
    scene.remove(h.group);
    hazards.splice(index, 1);
  }

  function reset() {
    for (let i = drones.length - 1; i >= 0; i--) discardDrone(i);
    for (let i = hazards.length - 1; i >= 0; i--) removeHazard(i);
    for (const crash of crashes) { scene.remove(crash.drone.group); crash.coreMat.dispose(); }
    for (const particle of debris) scene.remove(particle.mesh);
    for (const effect of explosions) {
      scene.remove(effect.light, effect.ring);
      effect.ring.material.dispose();
    }
    explosions.length = 0;
    _playerPosition = null;
    crashes.length = debris.length = 0;
    clearOrbs();
    lastHitDestroyed = false;
    droneSpawnTimer = 1.2;
    hazardSpawnTimer = 2.2;
  }

  function update(dt, forwardSpeed, elapsed, _sleighPos, difficulty = 'easy') {
    _playerPosition = _sleighPos;
    const isHard = difficulty === 'hard';
    const droneRateMult = isHard ? 0.65 : 1.35;
    const hazardRateMult = isHard ? 0.7 : 1.45;

    droneSpawnTimer -= dt;
    if (droneSpawnTimer <= 0) {
      spawnDrone();
      droneSpawnTimer = Math.max(0.42, (1.25 - elapsed * 0.007) * droneRateMult);
    }

    hazardSpawnTimer -= dt;
    if (hazardSpawnTimer <= 0) {
      spawnLowAltitudeHazard();
      hazardSpawnTimer = Math.max(1.2, (2.4 - elapsed * 0.008) * hazardRateMult);
    }

    // Update Drones & rooftop hazards
    for (let i = drones.length - 1; i >= 0; i--) {
      const d = drones[i];
      d.hitTimer = Math.max(0, d.hitTimer - dt);
      if (d.hitTimer === 0) for (const part of d.parts) part.mesh.material = part.material;
      d.group.position.addScaledVector(d.kick, dt);
      d.kick.multiplyScalar(Math.exp(-7 * dt));
      const glowSize = 3.8 + Math.sin(elapsed * 5 + d.phase) * 0.35;
      d.glow.scale.set(glowSize, glowSize, 1);
      if (d.frozen) {
        d.freezeTimer -= dt;
        d.group.position.z += forwardSpeed * dt;
        if (d.freezeTimer <= 0) {
          d.frozen = false;
          d.iceShell.visible = false;
          d.iceShards.visible = false;
        }
      } else if (d.isTurret) {
        d.group.position.z += forwardSpeed * dt;
      } else {
        d.phase += dt * 2.4;
        d.group.position.z += (forwardSpeed + (isHard ? 11 : 5)) * dt;
        d.group.position.x = d.baseX + Math.sin(d.phase) * 2.4;
        d.group.position.y = d.baseY + Math.cos(d.phase * 1.3) * 0.9;
        d.ring.rotation.z += dt * 6;
      }

      const target = _sleighPos;
      const ahead = target && target.z - d.group.position.z;
      if (isHard && !d.frozen && !d.isTurret) d.fireTimer -= dt;
      if (isHard && target && !d.frozen && !d.isTurret && ahead >= 12 && ahead <= 70) {
        if (d.chargeTimer > 0) {
          d.chargeTimer -= dt;
          if (d.chargeTimer <= 0) {
            fireOrb(d, target);
            d.fireTimer = 2.5 + Math.random() * 1.7;
          } else if (d.hitTimer === 0) {
            d.parts[1].mesh.material = chargeMat;
            d.parts[2].mesh.material = chargeMat;
            d.glow.material = chargeGlowMat;
            d.glow.scale.set(5.5, 5.5, 1);
          }
        } else {
          if (d.fireTimer <= 0) d.chargeTimer = 0.6;
        }
      } else {
        d.chargeTimer = 0;
      }
      if (d.frozen) {
        if (d.hitTimer === 0) for (const part of d.parts) part.mesh.material = frozenMat;
        d.glow.material = iceGlowMat;
      } else if (d.chargeTimer <= 0 || d.hitTimer > 0) d.glow.material = droneGlowMat;

      if (d.group.position.z > 22 || d.group.position.y < -18) {
        discardDrone(i);
      }
    }

    if (!isHard) clearOrbs();
    for (let i = orbs.length - 1; i >= 0; i--) {
      const orb = orbs[i];
      orb.previous.copy(orb.group.position);
      orb.group.position.addScaledVector(orb.velocity, dt);
      orb.life -= dt;
      if (orb.life <= 0 || orb.group.position.z > 22) {
        scene.remove(orb.group);
        orbs.splice(i, 1);
      }
    }

    for (let i = crashes.length - 1; i >= 0; i--) {
      const c = crashes[i];
      const g = c.drone.group;
      c.life -= dt;
      c.age += dt;
      c.coreMat.color.setHex(Math.random() < 0.25 ? 0xffb13b : 0xff4217);
      c.coreMat.emissive.setHex(0xff2a0a);
      c.coreMat.emissiveIntensity = 1.5 + Math.random() * 4;
      c.velocity.y -= 18 * dt;
      c.velocity.x += Math.sin(c.age * 21 + c.spin) * 8 * dt;
      g.position.addScaledVector(c.velocity, dt);
      g.position.z += forwardSpeed * dt;
      g.rotation.x += c.spin * dt;
      g.rotation.y += Math.cos(c.age * 13) * c.spin * 0.6 * dt;
      g.rotation.z += c.spin * 0.7 * dt;
      c.smokeTimer -= dt;
      if (c.smokeTimer <= 0) {
        emitDebris(g.position, 3);
        c.smokeTimer = 0.07;
      }
      if (c.life <= 0 || g.position.y < -18 || g.position.z > 22) {
        explode(g.position);
        scene.remove(g);
        c.coreMat.dispose();
        crashes.splice(i, 1);
      }
    }
    for (let i = explosions.length - 1; i >= 0; i--) {
      const effect = explosions[i];
      effect.age += dt;
      effect.light.position.z += forwardSpeed * dt;
      effect.ring.position.z += forwardSpeed * dt;
      const flash = Math.max(0, 1 - effect.age / 0.2);
      effect.light.intensity = 75 * flash * flash;
      const progress = Math.min(1, effect.age / 0.65);
      effect.ring.scale.setScalar(0.6 + 6 * (1 - (1 - progress) ** 2));
      effect.ring.material.opacity = 0.9 * (1 - progress);
      if (progress >= 1) {
        scene.remove(effect.light, effect.ring);
        effect.ring.material.dispose();
        explosions.splice(i, 1);
      }
    }
    for (let i = debris.length - 1; i >= 0; i--) {
      const p = debris[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        debris.splice(i, 1);
        continue;
      }
      p.velocity.y += (p.smoke ? 1.5 : -12) * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.position.z += forwardSpeed * dt;
      const ratio = p.life / p.maxLife;
      if (p.smoke) {
        p.mesh.scale.setScalar(p.size * (2 - ratio));
      } else if (p.chunk) {
        p.mesh.scale.setScalar(p.size * ratio);
        p.mesh.rotation.x += p.spin.x * dt;
        p.mesh.rotation.y += p.spin.y * dt;
        p.mesh.rotation.z += p.spin.z * dt;
      } else {
        p.mesh.scale.set(p.size * 0.55 * ratio, p.size * 3.5 * ratio, p.size * 0.55 * ratio);
        p.mesh.quaternion.setFromUnitVectors(up, p.velocity.clone().normalize());
      }
    }

    // Update Laser Barriers
    const pulse = 0.85 + Math.sin(elapsed * 12) * 0.3;
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      h.group.position.z += forwardSpeed * dt;
      if (h.warnNodes) {
        for (const n of h.warnNodes) n.scale.setScalar(pulse);
      }
      if (h.group.position.z > 22) {
        removeHazard(i);
      }
    }
  }

  function checkPlayerCollision(sleighPos) {
    const segment = new THREE.Line3();
    const closest = new THREE.Vector3();
    for (let i = orbs.length - 1; i >= 0; i--) {
      const orb = orbs[i];
      segment.set(orb.previous, orb.group.position).closestPointToPoint(sleighPos, true, closest);
      if (closest.distanceTo(sleighPos) < 1.5) {
        scene.remove(orb.group);
        orbs.splice(i, 1);
        return true;
      }
    }
    for (let i = drones.length - 1; i >= 0; i--) {
      const d = drones[i];
      if (d.frozen) continue;
      if (d.group.position.distanceTo(sleighPos) < d.radius + 1.3) {
        discardDrone(i);
        return true;
      }
    }
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      const dz = Math.abs(h.group.position.z - sleighPos.z);
      const dx = Math.abs(h.group.position.x - sleighPos.x);
      const dy = Math.abs(h.group.position.y - sleighPos.y);
      if (dz < 1.1 && dx < h.halfW + 0.9 && dy < h.halfH + 0.6) {
        removeHazard(i);
        return true;
      }
    }
    return false;
  }

  return {
    drones,
    hazards,
    orbs,
    freezeDrone,
    removeDrone,
    get lastHitDestroyed() { return lastHitDestroyed; },
    update,
    reset,
    checkPlayerCollision,
  };
}
