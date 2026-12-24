import * as THREE from 'three';

export function createEnemies(scene) {
  const drones = [];
  const hazards = []; // low-altitude rooftop laser barriers & electric wires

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

    const iceShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), frozenMat);
    iceShell.visible = false;
    g.add(iceShell);

    const band = Math.random();
    const baseY =
      band < 0.35
        ? -3.8 + Math.random() * 2.5
        : band < 0.75
        ? 0.5 + Math.random() * 3.5
        : 5.0 + Math.random() * 3.5;
    const baseX = (Math.random() - 0.5) * 20;
    g.position.set(baseX, baseY, -165 - Math.random() * 30);

    scene.add(g);
    drones.push({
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
    });
  }

  function spawnLowAltitudeHazard() {
    const isLaser = Math.random() < 0.58;
    const g = new THREE.Group();
    const x = (Math.random() - 0.5) * 14;
    const y = -5.2 + Math.random() * 2.4;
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

      const iceShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), frozenMat);
      iceShell.visible = false;
      g.add(iceShell);

      scene.add(g);
      drones.push({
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
      });
    }
  }

  function freezeDrone(drone, duration = 3.0) {
    drone.frozen = true;
    drone.freezeTimer = duration;
    drone.iceShell.visible = true;
  }

  function removeDrone(index) {
    const d = drones[index];
    scene.remove(d.group);
    drones.splice(index, 1);
  }

  function removeHazard(index) {
    const h = hazards[index];
    scene.remove(h.group);
    hazards.splice(index, 1);
  }

  function reset() {
    for (let i = drones.length - 1; i >= 0; i--) removeDrone(i);
    for (let i = hazards.length - 1; i >= 0; i--) removeHazard(i);
    droneSpawnTimer = 1.2;
    hazardSpawnTimer = 2.2;
  }

  function update(dt, forwardSpeed, elapsed, _sleighPos, difficulty = 'easy') {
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
      const glowSize = 3.8 + Math.sin(elapsed * 5 + d.phase) * 0.35;
      d.glow.scale.set(glowSize, glowSize, 1);
      if (d.frozen) {
        d.freezeTimer -= dt;
        d.group.position.z += forwardSpeed * 0.35 * dt;
        d.iceShell.rotation.y += dt * 0.7;
        if (d.freezeTimer <= 0) {
          d.frozen = false;
          d.iceShell.visible = false;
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

      if (d.group.position.z > 22 || d.group.position.y < -18) {
        removeDrone(i);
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
    for (let i = drones.length - 1; i >= 0; i--) {
      const d = drones[i];
      if (d.frozen) continue;
      if (d.group.position.distanceTo(sleighPos) < d.radius + 1.3) {
        removeDrone(i);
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
    freezeDrone,
    removeDrone,
    update,
    reset,
    checkPlayerCollision,
  };
}
