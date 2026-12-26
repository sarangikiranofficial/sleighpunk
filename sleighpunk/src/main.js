import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { audio } from './audio.js';
import { createSleigh } from './sleigh.js';
import { createWorld } from './world.js';
import { createEnemies } from './enemies.js';
import { createWeapons } from './weapons.js';

const BEST_EASY_KEY = 'sleighpunk_best_easy';
const FLIGHT_ALTITUDE_OFFSET = 4;
const BEST_HARD_KEY = 'sleighpunk_best_hard';
const GIFTS_BANK_KEY = 'sleighpunk_total_gifts';
const UPGRADES_KEY = 'sleighpunk_upgrades';

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const startScreen = document.getElementById('start-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const startBtn = document.getElementById('start-btn');
const upgradesBtn = document.getElementById('upgrades-btn');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const muteBtn = document.getElementById('mute-btn');

// Workshop DOM elements
const workshopScreen = document.getElementById('workshop-screen');
const wsTabBtns = Array.from(document.querySelectorAll('.ws-tab'));
const wsGiftsBadge = document.getElementById('ws-gifts-badge');
const wsMenuBtn = document.getElementById('ws-menu-btn');
const wsSettingsBtn = document.getElementById('ws-settings-btn');
const wsPrevBtn = document.getElementById('ws-prev-btn');
const wsNextBtn = document.getElementById('ws-next-btn');
const wsBottomPanel = document.getElementById('ws-bottom-panel');
const wsItemName = document.getElementById('ws-item-name');
const wsTierBadge = document.getElementById('ws-tier-badge');
const wsStat1Label = document.getElementById('ws-stat1-label');
const wsStat1Val = document.getElementById('ws-stat1-val');
const wsStat1Fill = document.getElementById('ws-stat1-fill');
const wsStat2Label = document.getElementById('ws-stat2-label');
const wsStat2Val = document.getElementById('ws-stat2-val');
const wsStat2Fill = document.getElementById('ws-stat2-fill');
const wsActionBtn = document.getElementById('ws-action-btn');
const wsStatusHint = document.getElementById('ws-status-hint');

const modeEasyBtn = document.getElementById('mode-easy');
const modeHardBtn = document.getElementById('mode-hard');
const bestEasyEl = document.getElementById('best-easy-readout');
const bestHardEl = document.getElementById('best-hard-readout');

const audioToggleBtn = document.getElementById('audio-toggle-btn');
const masterVolInput = document.getElementById('master-vol');
const masterValEl = document.getElementById('master-val');
const sfxVolInput = document.getElementById('sfx-vol');
const sfxValEl = document.getElementById('sfx-val');
const musicVolInput = document.getElementById('music-vol');
const musicValEl = document.getElementById('music-val');
const muteToggleBtn = document.getElementById('mute-toggle');
const musicToggleBtn = document.getElementById('music-toggle');
const pauseScreen = document.getElementById('pause-screen');
const settingsScreen = document.getElementById('settings-screen');
const guideBanner = document.getElementById('guided-tutorial');
const guideStep = document.getElementById('guide-step');
const guideInstruction = document.getElementById('guide-instruction');
const guideNice = document.getElementById('guide-nice');
const guideActions = document.getElementById('guide-actions');
const guideSkip = document.getElementById('guide-skip');
const guideSteering = document.getElementById('guide-steering');
const guideLeft = document.getElementById('guide-left');
const guideRight = document.getElementById('guide-right');
const guideUp = document.getElementById('guide-up');
const guideDown = document.getElementById('guide-down');
const guideComplete = document.getElementById('guide-complete');

function positionGuideBanner() {
  const panels = document.querySelectorAll('#hud .hud-top-left, #hud .hud-top-right');
  const bottom = Math.max(0, ...Array.from(panels, panel => panel.getBoundingClientRect().bottom));
  guideBanner.style.setProperty('--guide-top', `${Math.max(96, Math.ceil(bottom + 10))}px`);
}

function updateSteeringIndicators() {
  for (const [element, done, label] of [
    [guideLeft, guide?.left, '← Left'], [guideRight, guide?.right, 'Right →'],
    [guideUp, guide?.up, '↑ Up'], [guideDown, guide?.down, '↓ Down'],
  ]) {
    element.classList.toggle('done', !!done);
    element.textContent = done ? `✓ ${label}` : label;
  }
}

window.addEventListener('resize', positionGuideBanner);
if (typeof ResizeObserver !== 'undefined') {
  const hudObserver = new ResizeObserver(positionGuideBanner);
  document.querySelectorAll('#hud .hud-top-left, #hud .hud-top-right').forEach(panel => hudObserver.observe(panel));
}
let activeDialog = null;

const scoreVal = document.getElementById('score-val');
const comboVal = document.getElementById('combo-val');
const giftsVal = document.getElementById('gifts-val');
const shieldFill = document.getElementById('shield-fill');
const distVal = document.getElementById('dist-val');
const calloutEl = document.getElementById('callout');
const frostVignette = document.getElementById('frost-vignette');
let frostFadeTimer;

export function triggerFrostVignette() {
  if (!frostVignette) return;
  clearTimeout(frostFadeTimer);
  frostVignette.style.transition = 'opacity 80ms ease-out';
  frostVignette.style.opacity = '0.95';
  frostFadeTimer = setTimeout(() => {
    frostVignette.style.transition = 'opacity 1.3s ease-out';
    frostVignette.style.opacity = '0';
  }, 260);
}

const cdBazooka = document.getElementById('cd-bazooka');
const cdCryo = document.getElementById('cd-cryo');
const cdGift = document.getElementById('cd-gift');

const finalScoreEl = document.getElementById('final-score');
const finalGiftsEl = document.getElementById('final-gifts');
const finalDronesEl = document.getElementById('final-drones');

function updateHighScoreUI() {
  const bestEasy = Number(localStorage.getItem(BEST_EASY_KEY) || 0);
  const bestHard = Number(localStorage.getItem(BEST_HARD_KEY) || 0);
  bestEasyEl.textContent = `BEST EASY // ${String(bestEasy).padStart(5, '0')}`;
  bestHardEl.textContent = `BEST HARD // ${String(bestHard).padStart(5, '0')}`;
}
updateHighScoreUI();

// --- Three.js Renderer & Postprocessing ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 260);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.27,  // strength
  0.25,  // radius
  0.85   // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// --- Game Objects ---
const world = createWorld(scene);
const worldParticles = [];
scene.traverse((object) => {
  if (object.isPoints) worldParticles.push(object.geometry);
});
const fullFogDensity = scene.fog?.density ?? 0.0095;
const fullCameraFar = camera.far;

function setGraphicsQuality(quality) {
  if (!['low', 'medium', 'high'].includes(quality)) quality = 'high';
  const high = quality === 'high', low = quality === 'low';
  const ratio = high ? Math.min(window.devicePixelRatio, 2) : low ? 0.75 : 1;
  renderer.setPixelRatio(ratio);
  composer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = high ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const samples = high ? Math.min(4, renderer.capabilities.maxSamples || 0) : 0;
  for (const target of [composer.renderTarget1, composer.renderTarget2]) {
    if (target.samples !== samples) {
      target.dispose();
      target.samples = samples;
    }
  }
  for (const geometry of worldParticles) {
    const count = geometry.getAttribute('position')?.count || 0;
    geometry.setDrawRange(0, Math.floor(count * (high ? 1 : low ? 0.18 : 0.5)));
  }
  if (scene.fog?.isFogExp2) scene.fog.density = high ? fullFogDensity : low ? 0.015 : 0.0115;
  camera.far = high ? fullCameraFar : low ? 160 : 220;
  camera.updateProjectionMatrix();
  document.querySelectorAll('[data-quality]').forEach((button) => {
    const selected = button.dataset.quality === quality;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  try { localStorage.setItem('sleighpunk_graphics', quality); } catch {}
}

let initialQuality = 'high';
try { initialQuality = localStorage.getItem('sleighpunk_graphics') || 'high'; } catch {}
setGraphicsQuality(initialQuality);
const enemies = createEnemies(scene, {
  onCrash: () => audio.droneCrash(),
  onEnemyFire: () => audio.enemyZap(),
});
const sleigh = createSleigh();

// --- Workshop Economy & Upgrade Persistence ---
const WORKSHOP_CATALOG = {
  bazooka: {
    name: 'CANDY BAZOOKA',
    cost: 50,
    tiers: {
      1: {
        badge: 'MK I · STANDARD',
        stats: [
          { label: 'POWER', val: 58 },
          { label: 'BLAST SIZE', val: 48 },
        ],
        cloneId: 'bazookaMk1',
      },
      2: {
        badge: 'MK II · UPGRADED',
        stats: [
          { label: 'POWER', val: 92 },
          { label: 'BLAST SIZE', val: 86 },
        ],
        cloneId: 'bazookaMk2',
      },
    },
  },
  cannon: {
    name: 'CRYO-ORNAMENT CANNON',
    cost: 75,
    tiers: {
      1: {
        badge: 'MK I · STANDARD',
        stats: [
          { label: 'FREEZE RADIUS', val: 52 },
          { label: 'RECHARGE', val: 54 },
        ],
        cloneId: 'cryoMk1',
      },
      2: {
        badge: 'MK II · UPGRADED',
        stats: [
          { label: 'FREEZE RADIUS', val: 90 },
          { label: 'RECHARGE', val: 84 },
        ],
        cloneId: 'cryoMk2',
      },
    },
  },
  shield: {
    name: 'SLEIGH SHIELD',
    cost: 60,
    tiers: {
      1: {
        badge: 'MK I · STANDARD',
        stats: [
          { label: 'MAX SHIELD', val: 50 },
          { label: 'DURABILITY', val: 48 },
        ],
        cloneId: null,
      },
      2: {
        badge: 'MK II · UPGRADED',
        stats: [
          { label: 'MAX SHIELD', val: 94 },
          { label: 'DURABILITY', val: 88 },
        ],
        cloneId: null,
      },
    },
  },
};

function loadTotalGifts() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(GIFTS_BANK_KEY) || 0)));
  } catch {
    return 0;
  }
}

function saveTotalGifts(val) {
  try {
    localStorage.setItem(GIFTS_BANK_KEY, String(Math.max(0, Math.floor(val))));
  } catch {}
}

function defaultUpgrades() {
  return {
    bazooka: { unlocked: [1], equipped: 1 },
    cannon: { unlocked: [1], equipped: 1 },
    shield: { unlocked: [1], equipped: 1 },
  };
}

function loadUpgrades() {
  const base = defaultUpgrades();
  try {
    const raw = JSON.parse(localStorage.getItem(UPGRADES_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      for (const key of ['bazooka', 'cannon', 'shield']) {
        if (raw[key]) {
          const unlocked = Array.isArray(raw[key].unlocked)
            ? Array.from(new Set([1, ...raw[key].unlocked.filter(n => n === 1 || n === 2)]))
            : [1];
          const equipped = unlocked.includes(raw[key].equipped) ? raw[key].equipped : 1;
          base[key] = { unlocked, equipped };
        }
      }
    }
  } catch {}
  return base;
}

function saveUpgrades() {
  try {
    localStorage.setItem(UPGRADES_KEY, JSON.stringify(upgrades));
  } catch {}
}

let totalGifts = loadTotalGifts();
const upgrades = loadUpgrades();

if (import.meta.env.DEV) {
  if (!Number.isFinite(totalGifts) || totalGifts === 0) {
    totalGifts = 250;
    saveTotalGifts(totalGifts);
    if (wsGiftsBadge) wsGiftsBadge.textContent = `🎁 ${totalGifts}`;
  }
}

function applyEquippedUpgrades() {
  sleigh.setBazookaLevel(upgrades.bazooka.equipped);
  sleigh.setCryoLevel(upgrades.cannon.equipped);
  sleigh.setShieldLevel(upgrades.shield.equipped);
}
applyEquippedUpgrades();

function addGiftsToBank(count = 1) {
  totalGifts += count;
  saveTotalGifts(totalGifts);
  if (wsGiftsBadge) wsGiftsBadge.textContent = `🎁 ${totalGifts}`;
}

function playUnlockChime() {
  audio.unlockChime();
}

// --- Showcase Turntable Platform ---
function createTurntableGridTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0e1322';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(0, 225, 255, 0.18)';
  ctx.lineWidth = 2;
  for (let r = 48; r <= 240; r += 48) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < 8; a++) {
    const rad = (a / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.lineTo(256 + Math.cos(rad) * 250, 256 + Math.sin(rad) * 250);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SHOWCASE_TURNTABLE_X = 3.9;
const SHOWCASE_TURNTABLE_Y = 0.15;
const SHOWCASE_TURNTABLE_Z = 0.15;
const SHOWCASE_TURNTABLE_TILT = 0.22; // ~12.6 deg tilted toward the screen
const SHOWCASE_SLEIGH_Y = 0.86;
const SHOWCASE_SLEIGH_SCALE = 1.03;

const turntable = new THREE.Group();
turntable.position.set(SHOWCASE_TURNTABLE_X, SHOWCASE_TURNTABLE_Y, SHOWCASE_TURNTABLE_Z);
turntable.rotation.x = SHOWCASE_TURNTABLE_TILT;
scene.add(turntable);

const platformMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(4.3, 4.42, 0.32, 48),
  [
    new THREE.MeshStandardMaterial({ color: 0x0e1322, roughness: 0.4, metalness: 0.8 }),
    new THREE.MeshStandardMaterial({ map: createTurntableGridTexture(), roughness: 0.45, metalness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x090c18, roughness: 0.7 }),
  ]
);
turntable.add(platformMesh);

const turntableRing = new THREE.Mesh(
  new THREE.TorusGeometry(4.3, 0.045, 8, 64),
  new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.12,
  })
);
turntableRing.rotation.x = Math.PI / 2;
turntableRing.position.y = 0.165;
turntable.add(turntableRing);

// 3-Point Studio Lighting (ONLY visible during landing page showcase)
const showcaseLights = new THREE.Group();
scene.add(showcaseLights);

// Warm key SpotLight from front-upper-right (intensity: 3.5, decay: 0 for crisp r188 illumination)
const keySpot = new THREE.SpotLight(0xffe2be, 3.5, 40, Math.PI / 3.6, 0.42, 0);
keySpot.position.set(7.5, 7.2, 6.2);
keySpot.target = turntable;
showcaseLights.add(keySpot);

// Cool cyan rim DirectionalLight from behind-left to outline antlers, bazooka, and runners
const rimLight = new THREE.DirectionalLight(0x4de8ff, 1.85);
rimLight.position.set(-7.5, 5.2, -9.5);
rimLight.target = turntable;
showcaseLights.add(rimLight);

// Soft deep-blue HemisphereLight (0.7) for crisp mahogany, brass, and fur fill
const showcaseHemi = new THREE.HemisphereLight(0x284e94, 0x0a0e1e, 0.7);
showcaseLights.add(showcaseHemi);

function enterShowcase() {
  turntable.visible = true;
  showcaseLights.visible = true;
  turntable.position.set(SHOWCASE_TURNTABLE_X, SHOWCASE_TURNTABLE_Y, SHOWCASE_TURNTABLE_Z);
  turntable.rotation.set(SHOWCASE_TURNTABLE_TILT, 0.65, 0);
  turntable.add(sleigh.root);
  sleigh.root.scale.setScalar(SHOWCASE_SLEIGH_SCALE);
  sleigh.root.position.set(0, SHOWCASE_SLEIGH_Y, 1.3);
  sleigh.root.rotation.set(0, 0, 0);
  sleigh.rig.position.y = 0;
  sleigh.setShowcaseMode(true);
}
enterShowcase();

// --- Game State ---
const state = {
  running: false,
  paused: false,
  difficulty: 'easy',
  score: 0,
  combo: 1.0,
  comboTimer: 0,
  giftsDelivered: 0,
  dronesCleared: 0,
  shield: 100,
  maxShield: 100,
  distance: 0,
  elapsed: 0,
  invulnTimer: 0,
  shake: 0,
  sleighPos: new THREE.Vector3(0, 1.5 + FLIGHT_ALTITUDE_OFFSET, 0),
  sleighVel: new THREE.Vector2(0, 0),
};

let guide = null;
let guideFlashTimer;

let calloutTimeout = null;
function showCallout(text, colorClass = 'green') {
  calloutEl.textContent = text;
  calloutEl.className = `callout show ${colorClass}`;
  clearTimeout(calloutTimeout);
  calloutTimeout = setTimeout(() => {
    calloutEl.classList.remove('show');
  }, 1100);
}

const weaponCallbacks = {
  onFireBazooka: () => {
    audio.pew();
    cameraKick = 1;
  },
  onTossCryo: () => {},
  onCryoExplode: (frozenCount) => {
    audio.cryo();
    if (guide) {
      if (guide.step === 4 && guide.target?.frozen) guide.finishedAction = true;
      if (frozenCount > 0) triggerFrostVignette();
      return;
    }
    state.shake = Math.max(state.shake, 0.22);
    if (frozenCount > 0) {
      triggerFrostVignette();
      const pts = frozenCount * 75;
      addScore(pts);
      showCallout(`CRYO FREEZE x${frozenCount} +${pts}`, 'cyan');
    }
  },
  onDropGift: () => {},
  onDroneDestroyed: (wasFrozen) => {
    audio.droneHit();
    if (!enemies.lastHitDestroyed) return;
    if (guide) {
      if (guide.step === 3) guide.finishedAction = true;
      return;
    }
    state.dronesCleared++;
    const pts = Math.round((wasFrozen ? 150 : 100) * state.combo);
    addScore(pts);
  },
  onGiftDelivered: (isLowAltitude) => {
    audio.gift();
    if (guide) {
      if (guide.step === 2 && guide.pad?.delivered) guide.finishedAction = true;
      return;
    }
    state.giftsDelivered++;
    addGiftsToBank(1);
    const lowMult = isLowAltitude ? 1.5 : 1.0;
    const pts = Math.round(250 * state.combo * lowMult);
    addScore(pts);
    showCallout(
      isLowAltitude ? `LOW-ALT GIFT x1.5 +${pts}` : `GIFT DELIVERED +${pts}`,
      'green'
    );
  },
};
const weapons = createWeapons(scene, world, enemies, sleigh, weaponCallbacks);

// Mk II effects live here because the base weapon module exposes only its
// standard firing and cooldown API. The Mk I path remains unchanged.
const mk2Discs = [];
const mk2Cryos = [];
const mk2Bursts = [];
const MK2_CRYO_COOLDOWN = 1.8 * 0.65;
let mk2CryoTimer = 0;
let mk2DiscTexture;

function getMk2DiscTexture() {
  if (mk2DiscTexture) return mk2DiscTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ff1838';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 6; arm++) {
    ctx.beginPath();
    for (let r = 4; r <= 128; r += 2) {
      const a = arm * Math.PI / 3 + r * 0.025;
      const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      if (r === 4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  mk2DiscTexture = new THREE.CanvasTexture(canvas);
  mk2DiscTexture.colorSpace = THREE.SRGBColorSpace;
  return mk2DiscTexture;
}

function disposeCombatObject(object) {
  scene.remove(object);
  const geometries = new Set(), materials = new Set();
  object.traverse(part => {
    if (part.geometry) geometries.add(part.geometry);
    if (part.material) for (const mat of [part.material].flat()) materials.add(mat);
  });
  for (const geo of geometries) geo.dispose();
  for (const mat of materials) mat.dispose();
}

function fireMk2Disc() {
  const projectile = new THREE.Group();
  const spin = new THREE.Group();
  projectile.add(spin);
  const face = new THREE.MeshStandardMaterial({ map: getMk2DiscTexture(), emissive: 0xff2244, emissiveIntensity: 0.62, roughness: 0.22 });
  spin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.24, 28), face));
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffeef2 });
  for (const [radius, tube, y, mat] of [[0.77, 0.055, 0, rimMat], [0.73, 0.025, 0.11, whiteMat], [0.73, 0.025, -0.11, whiteMat]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 28), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    spin.add(ring);
  }
  projectile.scale.setScalar(1.5);
  projectile.rotation.x = 0.28;
  sleigh.getBazookaMuzzleWorldPos(projectile.position);
  sleigh.triggerBazookaRecoil();
  scene.add(projectile);
  mk2Discs.push({ projectile, spin, life: 2.2 });
  weaponCallbacks.onFireBazooka();
  return true;
}

function tossCryo() {
  if (upgrades.cannon.equipped !== 2) return weapons.tossCryoGrenade();
  if (mk2CryoTimer > 0) return false;
  mk2CryoTimer = MK2_CRYO_COOLDOWN;
  const projectile = new THREE.Group();
  const ice = new THREE.MeshStandardMaterial({ color: 0x5eeeff, emissive: 0x0099cc, emissiveIntensity: 0.8, flatShading: true, transparent: true, opacity: 0.8 });
  projectile.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), ice));
  projectile.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshStandardMaterial({ color: 0xe6ffff, emissive: 0x33e6ff, emissiveIntensity: 1.85 })));
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b245, metalness: 0.88, roughness: 0.22 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.2, 12), gold);
  cap.position.y = 0.56;
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 16), gold);
  loop.position.y = 0.72;
  projectile.add(cap, loop);
  sleigh.getOrnamentCannonWorldPos(projectile.position);
  scene.add(projectile);
  mk2Cryos.push({ projectile, velocity: new THREE.Vector3(0, 4.5, -52), fuse: 0.72 });
  weaponCallbacks.onTossCryo();
  return true;
}

function detonateMk2Cryo(position) {
  let frozen = 0;
  for (const drone of enemies.drones) {
    if (drone.group.position.distanceTo(position) <= 13.5 * 1.6) {
      if (!drone.frozen) frozen++;
      enemies.freezeDrone(drone, 3);
    }
  }
  const group = new THREE.Group();
  group.position.copy(position);
  const mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  group.add(new THREE.Mesh(new THREE.RingGeometry(0.4, 0.85, 32), mat));
  const shardGeo = new THREE.OctahedronGeometry(0.24);
  const shards = [];
  for (let i = 0; i < 42; i++) {
    const shard = new THREE.Mesh(shardGeo, mat);
    const velocity = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(12 + Math.random() * 14);
    group.add(shard);
    shards.push({ shard, velocity });
  }
  scene.add(group);
  mk2Bursts.push({ group, mat, shards, age: 0 });
  weaponCallbacks.onCryoExplode(frozen);
}

function updateMk2Weapons(dt) {
  mk2CryoTimer = Math.max(0, mk2CryoTimer - dt);
  for (let i = mk2Discs.length - 1; i >= 0; i--) {
    const d = mk2Discs[i];
    d.life -= dt;
    d.projectile.position.z -= 95 * dt;
    d.spin.rotation.y += 38 * dt;
    let hit = false;
    for (let j = enemies.drones.length - 1; j >= 0; j--) {
      const drone = enemies.drones[j];
      if (d.projectile.position.distanceTo(drone.group.position) >= drone.radius + 0.95 * 1.5) continue;
      enemies.removeDrone(j);
      if (!drone.isTurret && Number.isFinite(drone.health) && enemies.drones.includes(drone)) enemies.removeDrone(j);
      weaponCallbacks.onDroneDestroyed(drone.frozen);
      hit = true;
      break;
    }
    if (hit || d.life <= 0) {
      disposeCombatObject(d.projectile);
      mk2Discs.splice(i, 1);
    }
  }
  for (let i = mk2Cryos.length - 1; i >= 0; i--) {
    const c = mk2Cryos[i];
    c.fuse -= dt;
    c.velocity.y -= 13 * dt;
    c.projectile.position.addScaledVector(c.velocity, dt);
    c.projectile.rotation.x += 7 * dt;
    c.projectile.rotation.z += 5 * dt;
    const hit = enemies.drones.some(d => c.projectile.position.distanceTo(d.group.position) < d.radius + 1.05);
    if (hit || c.fuse <= 0) {
      detonateMk2Cryo(c.projectile.position);
      disposeCombatObject(c.projectile);
      mk2Cryos.splice(i, 1);
    }
  }
  for (let i = mk2Bursts.length - 1; i >= 0; i--) {
    const b = mk2Bursts[i];
    b.age += dt;
    const progress = Math.min(1, b.age / 0.6);
    b.group.children[0].scale.setScalar(1 + progress * 14 * 1.6);
    b.mat.opacity = 0.85 * (1 - progress);
    for (const { shard, velocity } of b.shards) shard.position.addScaledVector(velocity, dt * 1.6);
    if (progress >= 1) {
      disposeCombatObject(b.group);
      mk2Bursts.splice(i, 1);
    }
  }
}

function resetPlayerWeapons() {
  weapons.reset();
  for (const { projectile } of [...mk2Discs, ...mk2Cryos]) disposeCombatObject(projectile);
  for (const { group } of mk2Bursts) disposeCombatObject(group);
  mk2Discs.length = mk2Cryos.length = mk2Bursts.length = 0;
  mk2CryoTimer = 0;
}

function addScore(pts) {
  state.score += pts;
  state.combo = Math.min(5.0, +(state.combo + 0.2).toFixed(1));
  state.comboTimer = 4.5;
}

// --- Mode Selector ---
function setDifficulty(mode) {
  state.difficulty = mode;
  modeEasyBtn.classList.toggle('active', mode === 'easy');
  modeHardBtn.classList.toggle('active', mode === 'hard');
}
modeEasyBtn.addEventListener('click', () => setDifficulty('easy'));
modeHardBtn.addEventListener('click', () => setDifficulty('hard'));

// --- Audio UI Bindings ---
const unlockMusic = () => audio.unlockMusic();
window.addEventListener('pointerdown', unlockMusic, { once: true });
window.addEventListener('keydown', unlockMusic, { once: true });
// Touch activation can arrive on click after pointerdown.
window.addEventListener('click', unlockMusic, { once: true });

audioToggleBtn.addEventListener('click', () => {
  audio.init();
  openDialog(settingsScreen);
});

let lastAudibleMaster = audio.masterVol > 0 ? audio.masterVol : 0.75;
function syncAudioControls() {
  for (const [input, readout, volume] of [
    [masterVolInput, masterValEl, audio.masterVol],
    [sfxVolInput, sfxValEl, audio.sfxVol],
    [musicVolInput, musicValEl, audio.musicVolume],
  ]) {
    input.value = String(Math.round(volume * 100));
    readout.textContent = input.value + '%';
  }
  musicToggleBtn.textContent = audio.musicEnabled ? 'ON' : 'OFF';
  musicToggleBtn.classList.toggle('active', audio.musicEnabled);
  musicToggleBtn.setAttribute('aria-pressed', String(audio.musicEnabled));
  muteToggleBtn.textContent = audio.muted ? 'ON' : 'OFF';
  muteToggleBtn.classList.toggle('active', audio.muted);
  muteToggleBtn.setAttribute('aria-pressed', String(audio.muted));
  const silent = audio.muted || audio.masterVol === 0;
  muteBtn.textContent = silent ? 'AUDIO: OFF' : 'AUDIO: ON';
  muteBtn.setAttribute('aria-pressed', String(silent));
}

masterVolInput.addEventListener('input', () => {
  audio.init();
  const volume = Number(masterVolInput.value) / 100;
  if (volume > 0) lastAudibleMaster = volume;
  audio.setMasterVolume(volume);
  syncAudioControls();
});
sfxVolInput.addEventListener('input', () => {
  audio.init();
  audio.setSfxVolume(Number(sfxVolInput.value) / 100);
  audio.previewSfx();
  syncAudioControls();
});
musicVolInput.addEventListener('input', () => {
  audio.init();
  audio.setMusicVolume(Number(musicVolInput.value) / 100);
  syncAudioControls();
});
musicToggleBtn.addEventListener('click', () => {
  audio.init();
  audio.setMusicEnabled(!audio.musicEnabled);
  syncAudioControls();
});
muteToggleBtn.addEventListener('click', () => {
  audio.init();
  audio.setMuted(!audio.muted);
  syncAudioControls();
});
muteBtn.addEventListener('click', () => {
  audio.init();
  if (audio.muted || audio.masterVol === 0) {
    if (audio.masterVol === 0) audio.setMasterVolume(lastAudibleMaster);
    audio.setMuted(false);
  } else {
    lastAudibleMaster = audio.masterVol;
    audio.setMuted(true);
  }
  syncAudioControls();
});
syncAudioControls();

// --- Input ---
const keys = new Set();
let mouseLeftDown = false;
const BAZOOKA_COOLDOWN = 0.35;
let bazookaCooldown = 0;
let cameraRoll = 0;
let cameraKick = 0;

function openDialog(dialog) {
  if (activeDialog) activeDialog.classList.add('hidden');
  if (state.paused) pauseScreen.classList.add('hidden');
  activeDialog = dialog;
  keys.clear();
  mouseLeftDown = false;
  dialog.classList.remove('hidden');
  dialog.querySelector('button')?.focus();
}

function closeDialog() {
  if (!activeDialog) return;
  activeDialog.classList.add('hidden');
  activeDialog = null;
  if (state.paused) {
    pauseScreen.classList.remove('hidden');
    document.getElementById('resume-btn').focus();
  }
  else canvas.focus();
}

function setPaused(paused) {
  if (!state.running) return;
  state.paused = paused;
  keys.clear();
  mouseLeftDown = false;
  if (paused) {
    audio.setDroneProximity(Infinity);
    pauseScreen.classList.remove('hidden');
    document.getElementById('resume-btn').focus();
  } else {
    pauseScreen.classList.add('hidden');
    canvas.focus();
  }
}

document.getElementById('pause-btn').addEventListener('click', () => setPaused(true));
document.getElementById('resume-btn').addEventListener('click', () => setPaused(false));
document.getElementById('pause-restart-btn').addEventListener('click', () => guide ? startTutorial() : startGame());
document.getElementById('exit-menu-btn').addEventListener('click', returnToMenu);
document.getElementById('pause-settings-btn').addEventListener('click', () => openDialog(settingsScreen));
document.getElementById('pause-tutorial-btn').addEventListener('click', startTutorial);
document.getElementById('tutorial-btn').addEventListener('click', startTutorial);
document.getElementById('settings-close-btn').addEventListener('click', closeDialog);
const resetConfirm = document.getElementById('reset-confirm');
const resetProgressBtn = document.getElementById('reset-progress-btn');
const resetCancelBtn = document.getElementById('reset-cancel');
const resetYesBtn = document.getElementById('reset-yes');
const resetToast = document.getElementById('reset-toast');
let resetToastTimer;

function closeResetConfirm() {
  resetConfirm.classList.add('hidden');
  settingsScreen.inert = false;
  resetProgressBtn.focus();
}

resetProgressBtn.addEventListener('click', () => {
  settingsScreen.inert = true;
  resetConfirm.classList.remove('hidden');
  resetCancelBtn.focus();
});
resetCancelBtn.addEventListener('click', closeResetConfirm);
window.addEventListener('keydown', (event) => {
  if (resetConfirm.classList.contains('hidden')) return;
  if (event.code === 'Escape' || event.code === 'KeyP') {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) closeResetConfirm();
  } else if (event.key === 'Tab') {
    event.preventDefault();
    (document.activeElement === resetCancelBtn ? resetYesBtn : resetCancelBtn).focus();
  }
}, true);

resetYesBtn.addEventListener('click', () => {
  for (const key of [GIFTS_BANK_KEY, UPGRADES_KEY]) {
    try { localStorage.removeItem(key); } catch {}
  }
  totalGifts = 0;
  if (import.meta.env.DEV) {
    totalGifts = 250;
    saveTotalGifts(totalGifts);
  }
  const defaults = defaultUpgrades();
  for (const slot of ['bazooka', 'cannon', 'shield']) upgrades[slot] = defaults[slot];
  applyEquippedUpgrades();
  if (state.running) {
    state.maxShield = 100;
    state.shield = Math.min(state.shield, state.maxShield);
    resetPlayerWeapons();
  }
  wsGiftsBadge.textContent = `🎁 ${totalGifts}`;
  wsTier = 1;
  if (workshopActive) {
    rebuildWorkshopModel();
    updateWorkshopUI();
  }
  closeResetConfirm();
  closeDialog();
  resetToast.classList.remove('hidden');
  clearTimeout(resetToastTimer);
  resetToastTimer = setTimeout(() => resetToast.classList.add('hidden'), 2200);
});
guideSkip.addEventListener('click', () => {
  if (!guide || guide.complete) return;
  advanceGuide();
  canvas.focus();
});
document.getElementById('guide-start').addEventListener('click', startGame);
document.getElementById('guide-menu').addEventListener('click', returnToMenu);
document.querySelectorAll('[data-quality]').forEach((button) => {
  button.addEventListener('click', () => setGraphicsQuality(button.dataset.quality));
});

function fireBazooka() {
  if (bazookaCooldown > 0) return false;
  const fired = upgrades.bazooka.equipped === 2 ? fireMk2Disc() : weapons.fireBazooka();
  if (!fired) return false;
  bazookaCooldown = BAZOOKA_COOLDOWN;
  return true;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (guide?.complete) {
      if (!e.repeat) returnToMenu();
      return;
    }
    if (activeDialog || state.running) {
      e.preventDefault();
      if (e.repeat) return;
      if (activeDialog) closeDialog();
      else setPaused(!state.paused);
    }
    return;
  }
  if (!state.running || state.paused || activeDialog) return;
  if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (guide?.step === 1) {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') guide.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') guide.right = true;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') guide.up = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') guide.down = true;
    updateSteeringIndicators();
  }
  if (e.code === 'KeyF' && e.repeat) return;
  if (e.code === 'KeyQ') {
    tossCryo();
  } else if (e.code === 'Space') {
    e.preventDefault();
    weapons.dropGift();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => {
  keys.clear();
  mouseLeftDown = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (!state.running || state.paused || activeDialog) return;
  audio.init();
  if (e.button === 0) {
    mouseLeftDown = true;
    fireBazooka();
  } else if (e.button === 2) {
    tossCryo();
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseLeftDown = false;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// --- Showcase Turntable Click & Drag Rotation ---
let isDraggingTurntable = false;
let lastPointerX = 0;

canvas.addEventListener('pointerdown', (e) => {
  if (state.running || !turntable.visible || e.button !== 0) return;
  isDraggingTurntable = true;
  lastPointerX = e.clientX;
  canvas.style.cursor = 'grabbing';
});

window.addEventListener('pointermove', (e) => {
  if (!isDraggingTurntable || state.running || !turntable.visible) return;
  const deltaX = e.clientX - lastPointerX;
  lastPointerX = e.clientX;
  turntable.rotation.y += deltaX * 0.01;
});

function endTurntableDrag() {
  if (!isDraggingTurntable) return;
  isDraggingTurntable = false;
  canvas.style.cursor = '';
}
window.addEventListener('pointerup', endTurntableDrag);
window.addEventListener('pointercancel', endTurntableDrag);

const guidePrompts = [
  'Move left, right, up, and down with WASD or Arrow keys.',
  'Fly over the green pad and press SPACE to drop a gift.',
  'Press F or Click to launch a peppermint blast at the drone.',
  'Press RMB or Q to freeze the drone with a cryo-ornament.',
];

function guideResource(resource) {
  guide.resources.push(resource);
  return resource;
}

function clearGuideStage() {
  if (guide.target) enemies.reset();
  if (guide.pad) {
    const index = world.landingPads.indexOf(guide.pad);
    if (index >= 0) world.landingPads.splice(index, 1);
  }
  for (const object of guide.objects) scene.remove(object);
  for (const resource of guide.resources) resource.dispose();
  guide.objects = [];
  guide.resources = [];
  guide.pad = null;
  guide.target = null;
  guide.stageRoot = null;
}

function clearGuide() {
  if (!guide) return;
  clearGuideStage();
  world.landingPads.push(...guide.normalPads);
  guide = null;
  clearTimeout(guideFlashTimer);
  guideBanner.classList.add('hidden');
  guideComplete.classList.add('hidden');
}

function makeGuidePad() {
  const root = new THREE.Group();
  const material = (options) => guideResource(new THREE.MeshStandardMaterial(options));
  const mesh = (geometry, mat) => new THREE.Mesh(guideResource(geometry), mat);
  const roof = mesh(new THREE.BoxGeometry(10, 12, 10), material({ color: 0x182339, roughness: 0.85 }));
  roof.position.y = -6;
  root.add(roof);
  const roofTop = mesh(new THREE.BoxGeometry(10.25, 0.16, 10.25), material({ color: 0x303d52, roughness: 0.9 }));
  root.add(roofTop);
  const green = material({ color: 0x2dff9a, emissive: 0x2dff9a, emissiveIntensity: 1.5,
    transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const fill = material({ color: 0x2dff9a, emissive: 0x2dff9a, emissiveIntensity: 1,
    transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.position.y = 0.2;
  const baseDisc = mesh(new THREE.CircleGeometry(2.7, 32), fill);
  const outer = mesh(new THREE.RingGeometry(2.4, 2.7, 32), green);
  const pulseRing = mesh(new THREE.RingGeometry(1.1, 1.35, 28), green);
  for (const item of [baseDisc, outer, pulseRing]) {
    item.rotation.x = -Math.PI / 2;
    group.add(item);
  }
  outer.position.y = 0.02;
  pulseRing.position.y = 0.03;
  root.add(group);
  root.position.set(THREE.MathUtils.clamp(state.sleighPos.x, -8, 8), -3.8 + FLIGHT_ALTITUDE_OFFSET, -55);
  scene.add(root);
  guide.objects.push(root);
  guide.stageRoot = root;
  guide.pad = { group, radius: 3.1, delivered: false, baseDisc, pulseRing };
  world.landingPads.push(guide.pad);
}

function makeGuideDrone() {
  // Advance the normal spawner from its reset timer. No regular waves run
  // during the guide, and the hazard timer is longer than this tick.
  enemies.reset();
  enemies.update(1.2, 0, state.elapsed, state.sleighPos, 'easy');
  const target = enemies.drones[0];
  if (!target) return;
  target.baseX = THREE.MathUtils.clamp(state.sleighPos.x, -8, 8);
  target.baseY = state.sleighPos.y;
  target.group.position.set(target.baseX, target.baseY, -32);
  target.health = guide.step === 3 ? 1 : Infinity;
  if (guide.step === 4) {
    target.radius *= 1.5;
    // Capture the unflashed materials once. They are shared with normal drones,
    // so never modify their color or emissive values in place.
    guide.targetOriginals = target.parts.map(({ mesh, material }) => ({
      mesh, material,
      color: material.color?.clone(),
      emissive: material.emissive?.clone(),
      emissiveIntensity: material.emissiveIntensity,
    }));
    guide.deflectMaterial = guideResource(new THREE.MeshStandardMaterial({
      color: 0xffdfba, emissive: 0xff923a, emissiveIntensity: 1.2, roughness: 0.35,
    }));
  }
  guide.target = target;
}

function updateGuideHitFlash(dt) {
  if (guide?.step !== 4 || !guide.target || guide.target.frozen) return;
  const target = guide.target;
  target.hitTimer = Math.max(0, target.hitTimer - dt);
  if (target.hitTimer === 0) {
    for (const original of guide.targetOriginals) original.mesh.material = original.material;
  }
}

function showGuideHitFlash() {
  if (guide?.step !== 4 || !guide.target || guide.target.frozen || guide.target.hitTimer <= 0) return;
  for (const original of guide.targetOriginals) original.mesh.material = guide.deflectMaterial;
}

function advanceGuide() {
  const firstStep = guide.step === 0;
  clearGuideStage();
  resetPlayerWeapons();
  guide.finishedAction = false;
  guide.step++;
  guideNice.textContent = firstStep ? '' : 'NICE!';
  clearTimeout(guideFlashTimer);
  guideFlashTimer = setTimeout(() => { guideNice.textContent = ''; }, 750);
  if (!firstStep) audio.gift();
  if (guide.step > 4) {
    guide.complete = true;
    state.paused = true;
    keys.clear();
    mouseLeftDown = false;
    audio.setDroneProximity(Infinity);
    guideBanner.classList.add('hidden');
    guideComplete.classList.remove('hidden');
    guideActions.hidden = false;
    try { localStorage.setItem('sleighpunk_tutorial_done', '1'); } catch {}
    document.getElementById('guide-start').focus();
    return;
  }
  guideStep.textContent = `STEP ${guide.step} / 4`;
  guideInstruction.textContent = guidePrompts[guide.step - 1];
  guideSteering.hidden = guide.step !== 1;
  if (guide.step === 1) updateSteeringIndicators();
  if (guide.step === 2) makeGuidePad();
  if (guide.step >= 3) makeGuideDrone();
}

function startTutorial() {
  startGame();
  guide = { step: 0, complete: false, finishedAction: false, left: false, right: false, up: false, down: false,
    steerConfirm: 0, normalPads: world.landingPads.splice(0),
    objects: [], resources: [], target: null, pad: null };
  guideSkip.hidden = false;
  guideActions.hidden = true;
  guideBanner.classList.remove('hidden');
  positionGuideBanner();
  advanceGuide();
  canvas.focus();
}

// --- Workshop 3D Pedestal Setup ---
let workshopActive = false;
let wsCategory = 'bazooka';
let wsTier = 1;
let wsSpinY = 0.55;
let wsPitchX = 0.14;
let wsDragging = false;
let wsLastX = 0;
let wsLastY = 0;

const workshopGroup = new THREE.Group();
workshopGroup.visible = false;
workshopGroup.position.set(0, -100, 0); // Isolated cleanly away from the live city
scene.add(workshopGroup);

// Glowing circular neon pedestal platform
const wsPedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(3.2, 3.4, 0.28, 48),
  [
    new THREE.MeshStandardMaterial({ color: 0x10172b, roughness: 0.38, metalness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: createTurntableGridTexture(), roughness: 0.42, metalness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x080b18, roughness: 0.7 }),
  ]
);
wsPedestal.position.y = -0.14;
workshopGroup.add(wsPedestal);

const wsPedestalRing = new THREE.Mesh(
  new THREE.TorusGeometry(3.2, 0.045, 10, 64),
  new THREE.MeshStandardMaterial({
    color: 0x00e1ff,
    emissive: 0x00e1ff,
    emissiveIntensity: 1.45,
  })
);
wsPedestalRing.rotation.x = Math.PI / 2;
wsPedestalRing.position.y = 0.02;
workshopGroup.add(wsPedestalRing);

const wsPedestalOuterRing = new THREE.Mesh(
  new THREE.TorusGeometry(3.52, 0.018, 6, 64),
  new THREE.MeshStandardMaterial({
    color: 0xff2a4b,
    emissive: 0xff2a4b,
    emissiveIntensity: 1.1,
  })
);
wsPedestalOuterRing.rotation.x = Math.PI / 2;
wsPedestalOuterRing.position.y = -0.02;
workshopGroup.add(wsPedestalOuterRing);

// Hangar backdrop sphere so Workshop always looks like a sleek dark blurred studio
const wsBackdrop = new THREE.Mesh(
  new THREE.SphereGeometry(28, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0x0b0e1e, side: THREE.BackSide, fog: false })
);
workshopGroup.add(wsBackdrop);

// A quiet studio wall behind the pedestal, independent of the city scene.
function createWorkshopBackdropTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#080c1c';
  ctx.fillRect(0, 0, 1024, 512);
  for (const [x, y, color] of [[430, 310, '0, 177, 220'], [680, 280, '190, 28, 112']]) {
    const glow = ctx.createRadialGradient(x, y, 5, x, y, 360);
    glow.addColorStop(0, `rgba(${color}, .32)`);
    glow.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 512);
  }
  ctx.strokeStyle = 'rgba(92, 180, 211, .09)';
  ctx.lineWidth = 1;
  for (let x = -512; x < 1536; x += 42) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 270, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 270, 512); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const wsStudioWall = new THREE.Mesh(
  new THREE.PlaneGeometry(48, 26),
  new THREE.MeshBasicMaterial({ map: createWorkshopBackdropTexture(), fog: false, toneMapped: false })
);
wsStudioWall.position.set(0, 2, -14);
workshopGroup.add(wsStudioWall);

// Dedicated 3-point Workshop Studio Lights
const wsKeyLight = new THREE.DirectionalLight(0xfff0dc, 2.2);
wsKeyLight.position.set(5, 7, 6);
workshopGroup.add(wsKeyLight);

const wsRimLight = new THREE.DirectionalLight(0x00e1ff, 1.5);
wsRimLight.position.set(-6, 4, -5);
workshopGroup.add(wsRimLight);

const wsAccentLight = new THREE.DirectionalLight(0xff2a4b, 0.85);
wsAccentLight.position.set(4, -2, -5);
workshopGroup.add(wsAccentLight);

const wsHemi = new THREE.HemisphereLight(0x4a6aa8, 0x0b0d1a, 0.9);
workshopGroup.add(wsHemi);

// Pivot for the rotating item on top of the pedestal
const wsItemPivot = new THREE.Group();
workshopGroup.add(wsItemPivot);

let wsClonedMesh = null;
let wsOwnedMaterials = [];

function clearWorkshopItem() {
  if (wsClonedMesh) {
    wsItemPivot.remove(wsClonedMesh);
    wsClonedMesh = null;
  }
  if (sleigh.root.parent === wsItemPivot) {
    // Park the live rig on the hidden home turntable, never on the weapon pivot.
    turntable.add(sleigh.root);
  }
  for (const material of wsOwnedMaterials) material.dispose();
  wsOwnedMaterials = [];
  wsItemPivot.position.set(0, 0, 0);
  wsItemPivot.scale.setScalar(1);
}

function rebuildWorkshopModel() {
  clearWorkshopItem();
  const catData = WORKSHOP_CATALOG[wsCategory];
  const tierData = catData.tiers[wsTier];

  if (wsCategory === 'shield') {
    // Show the full sleigh on the pedestal with live Shield Mk I / Mk II preview
    wsItemPivot.add(sleigh.root);
    sleigh.root.scale.setScalar(0.76);
    sleigh.root.visible = true;
    sleigh.root.position.set(0, 0.72, 0.65);
    sleigh.root.rotation.set(0, 0, 0);
    sleigh.rig.position.y = 0;
    sleigh.rig.visible = true;
    sleigh.setShowcaseMode(true);
    sleigh.setBazookaLevel(upgrades.bazooka.equipped);
    sleigh.setCryoLevel(upgrades.cannon.equipped);
    sleigh.setShieldLevel(wsTier);
    if (wsTier === 2) sleigh.triggerShieldFlash();
    wsItemPivot.position.set(0, 0, 0);
    sleigh.root.matrixWorldNeedsUpdate = true;
    sleigh.root.updateMatrixWorld(true);
  } else {
    // Keep sleigh parked off the workshop pivot while showing a centered standalone weapon clone
    const clone = sleigh.getWeaponClone(tierData.cloneId);
    if (clone) {
      clone.traverse(child => {
        child.visible = true;
        child.matrixWorldNeedsUpdate = true;
        if (!child.isMesh) return;
        const copy = material => {
          const owned = material.clone();
          wsOwnedMaterials.push(owned);
          return owned;
        };
        child.material = Array.isArray(child.material) ? child.material.map(copy) : copy(child.material);
      });
      // Center bounding box cleanly above the glowing pedestal
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.5);
      const targetSize = 3.1 * 1.3;
      const scale = targetSize / maxDim;

      const holder = new THREE.Group();
      clone.position.sub(center);
      holder.add(clone);
      holder.scale.setScalar(scale);
      // Slight angled hero orientation
      holder.rotation.y = Math.PI * 0.5;
      holder.updateMatrixWorld(true);
      const mountedBounds = new THREE.Box3().setFromObject(holder);
      wsItemPivot.position.y = 0.18 - mountedBounds.min.y;
      wsClonedMesh = holder;
      holder.visible = true;
      holder.matrixWorldNeedsUpdate = true;
      wsItemPivot.add(holder);
    }
    wsItemPivot.position.x = 0;
    wsItemPivot.position.z = 0;
  }
  wsItemPivot.visible = true;
  wsItemPivot.matrixWorldNeedsUpdate = true;
  wsItemPivot.updateWorldMatrix(true, true);
}

function updateWorkshopUI() {
  const catData = WORKSHOP_CATALOG[wsCategory];
  const tierData = catData.tiers[wsTier];
  const slot = upgrades[wsCategory];
  const isUnlocked = slot.unlocked.includes(wsTier);
  const isEquipped = slot.equipped === wsTier;

  wsGiftsBadge.textContent = `🎁 ${totalGifts}`;
  wsTabBtns.forEach(btn => {
    const active = btn.dataset.wsTab === wsCategory;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  wsItemName.textContent = catData.name;
  wsTierBadge.textContent = wsTier === 1 ? 'MK I' : 'MK II';
  wsTierBadge.classList.toggle('mk2', wsTier === 2);

  wsStat1Label.textContent = tierData.stats[0].label;
  wsStat1Val.textContent = `${tierData.stats[0].val}%`;
  wsStat1Fill.style.width = `${tierData.stats[0].val}%`;

  wsStat2Label.textContent = tierData.stats[1].label;
  wsStat2Val.textContent = `${tierData.stats[1].val}%`;
  wsStat2Fill.style.width = `${tierData.stats[1].val}%`;

  wsStatusHint.textContent = '';
  wsActionBtn.classList.remove('locked', 'equipped');
  wsActionBtn.disabled = false;

  if (isEquipped) {
    wsActionBtn.textContent = 'EQUIPPED ✓';
    wsActionBtn.classList.add('equipped');
    wsActionBtn.disabled = true;
  } else if (isUnlocked) {
    wsActionBtn.textContent = 'EQUIP';
  } else {
    const cost = catData.cost;
    wsActionBtn.textContent = `UNLOCK (${cost} 🎁)`;
    wsActionBtn.classList.add('locked');
    if (totalGifts < cost) {
      wsActionBtn.disabled = true;
      wsStatusHint.textContent = `Need ${cost - totalGifts} more gifts`;
    }
  }
}

function selectWorkshopCategory(cat) {
  wsCategory = cat;
  wsTier = upgrades[cat].equipped;
  wsSpinY = cat === 'shield' ? 0.62 : 0.45;
  wsPitchX = cat === 'shield' ? 0.08 : 0.06;
  rebuildWorkshopModel();
  updateWorkshopUI();
}

function openWorkshop() {
  audio.init();
  workshopActive = true;
  startScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  hudEl.classList.add('hidden');
  workshopScreen.classList.remove('hidden');

  turntable.visible = false;
  showcaseLights.visible = false;
  workshopGroup.visible = true;

  wsCategory = 'bazooka';
  wsTier = upgrades.bazooka.equipped;
  wsSpinY = 0.45;
  wsPitchX = 0.06;
  rebuildWorkshopModel();
  updateWorkshopUI();
}

function closeWorkshop() {
  if (!workshopActive) return;
  workshopActive = false;
  wsDragging = false;
  canvas.style.cursor = '';
  workshopScreen.classList.add('hidden');
  clearWorkshopItem();
  workshopGroup.visible = false;

  applyEquippedUpgrades();
  enterShowcase();
  startScreen.classList.remove('hidden');
}

upgradesBtn?.addEventListener('click', openWorkshop);
wsMenuBtn?.addEventListener('click', closeWorkshop);
wsSettingsBtn?.addEventListener('click', () => {
  audio.init();
  openDialog(settingsScreen);
});

wsTabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    audio.init();
    selectWorkshopCategory(btn.dataset.wsTab);
  });
});

wsPrevBtn?.addEventListener('click', () => {
  wsTier = wsTier === 1 ? 2 : 1;
  rebuildWorkshopModel();
  updateWorkshopUI();
});

wsNextBtn?.addEventListener('click', () => {
  wsTier = wsTier === 1 ? 2 : 1;
  rebuildWorkshopModel();
  updateWorkshopUI();
});

wsActionBtn?.addEventListener('click', () => {
  const catData = WORKSHOP_CATALOG[wsCategory];
  const slot = upgrades[wsCategory];
  const isUnlocked = slot.unlocked.includes(wsTier);

  if (!isUnlocked) {
    if (totalGifts < catData.cost) return;
    totalGifts -= catData.cost;
    saveTotalGifts(totalGifts);
    slot.unlocked.push(wsTier);
    slot.equipped = wsTier;
    saveUpgrades();
    applyEquippedUpgrades();
    playUnlockChime();
    wsBottomPanel.classList.remove('ws-unlock-pulse');
    void wsBottomPanel.offsetWidth;
    wsBottomPanel.classList.add('ws-unlock-pulse');
    if (wsCategory === 'shield') sleigh.triggerShieldFlash();
  } else if (slot.equipped !== wsTier) {
    slot.equipped = wsTier;
    saveUpgrades();
    applyEquippedUpgrades();
    if (wsCategory === 'shield' && wsTier === 2) sleigh.triggerShieldFlash();
  }

  updateWorkshopUI();
});

// Workshop 360° pointer/touch drag rotation on the canvas
canvas.addEventListener('pointerdown', (e) => {
  if (!workshopActive || activeDialog) return;
  wsDragging = true;
  wsLastX = e.clientX;
  wsLastY = e.clientY;
  canvas.style.cursor = 'grabbing';
});

window.addEventListener('pointermove', (e) => {
  if (!wsDragging || !workshopActive) return;
  const dx = e.clientX - wsLastX;
  const dy = e.clientY - wsLastY;
  wsLastX = e.clientX;
  wsLastY = e.clientY;
  wsSpinY += dx * 0.011;
  wsPitchX = THREE.MathUtils.clamp(wsPitchX + dy * 0.006, -0.42, 0.52);
});

function endWorkshopDrag() {
  if (!wsDragging) return;
  wsDragging = false;
  canvas.style.cursor = '';
}
window.addEventListener('pointerup', endWorkshopDrag);
window.addEventListener('pointercancel', endWorkshopDrag);

function startGame() {
  if (workshopActive) {
    workshopActive = false;
    workshopScreen.classList.add('hidden');
    clearWorkshopItem();
    workshopGroup.visible = false;
  }
  applyEquippedUpgrades();
  clearGuide();
  state.paused = false;
  pauseScreen.classList.add('hidden');
  if (activeDialog) closeDialog();
  keys.clear();
  mouseLeftDown = false;
  cameraKick = 0;
  cameraRoll = 0;
  bazookaCooldown = 0;
  isDraggingTurntable = false;
  canvas.style.cursor = '';
  audio.init();
  state.running = true;
  state.score = 0;
  state.combo = 1.0;
  state.comboTimer = 0;
  state.giftsDelivered = 0;
  state.dronesCleared = 0;
  state.maxShield = upgrades.shield.equipped === 2 ? 150 : 100;
  state.shield = state.maxShield;
  shieldFill.style.width = '100%';
  state.distance = 0;
  state.elapsed = 0;
  state.invulnTimer = 0;
  state.shake = 0;
  state.sleighPos.set(0, 1.5 + FLIGHT_ALTITUDE_OFFSET, 0);
  state.sleighVel.set(0, 0);

  // Transition sleigh from turntable to gameplay world
  turntable.visible = false;
  showcaseLights.visible = false;
  scene.add(sleigh.root);
  sleigh.root.scale.setScalar(1);
  sleigh.root.rotation.set(0, 0, 0);
  sleigh.rig.visible = true;
  sleigh.root.position.copy(state.sleighPos);
  sleigh.setShowcaseMode(false);

  world.reset();
  enemies.reset();
  resetPlayerWeapons();

  startScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  hudEl.classList.remove('hidden');
}

function triggerGameOver() {
  state.running = false;
  state.paused = false;
  pauseScreen.classList.add('hidden');
  audio.setDroneProximity(Infinity);
  mouseLeftDown = false;

  const key = state.difficulty === 'hard' ? BEST_HARD_KEY : BEST_EASY_KEY;
  const prevBest = Number(localStorage.getItem(key) || 0);
  if (state.score > prevBest) {
    localStorage.setItem(key, String(state.score));
  }
  updateHighScoreUI();

  hudEl.classList.add('hidden');
  gameoverScreen.classList.remove('hidden');

  finalScoreEl.textContent = state.score.toLocaleString();
  finalGiftsEl.textContent = state.giftsDelivered;
  finalDronesEl.textContent = state.dronesCleared;
}

function returnToMenu() {
  clearGuide();
  state.running = false;
  state.paused = false;
  keys.clear();
  mouseLeftDown = false;
  audio.setDroneProximity(Infinity);
  pauseScreen.classList.add('hidden');
  if (activeDialog) closeDialog();
  sleigh.rig.visible = true;
  gameoverScreen.classList.add('hidden');
  hudEl.classList.add('hidden');
  startScreen.classList.remove('hidden');
  world.reset();
  enemies.reset();
  resetPlayerWeapons();
  enterShowcase();
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
menuBtn.addEventListener('click', returnToMenu);

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// --- Main Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (state.running && !state.paused) {
    state.elapsed += dt;
    const speedMult = state.difficulty === 'hard' ? 1.4 : 0.8;
    const forwardSpeed = (32 + Math.min(20, state.elapsed * 0.22)) * speedMult * (guide ? 0.6 : 1);
    state.distance += forwardSpeed * dt;

    let inputX = 0;
    let inputY = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) inputY += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) inputY -= 1;

    const flightScale = guide ? 0.6 : 1;
    const targetVx = inputX * 16 * flightScale;
    const targetVy = inputY * 11 * flightScale;
    state.sleighVel.x = THREE.MathUtils.lerp(state.sleighVel.x, targetVx, 1 - Math.exp(-10 * dt));
    state.sleighVel.y = THREE.MathUtils.lerp(state.sleighVel.y, targetVy, 1 - Math.exp(-10 * dt));

    state.sleighPos.x = THREE.MathUtils.clamp(state.sleighPos.x + state.sleighVel.x * dt, -11.5, 11.5);
    state.sleighPos.y = THREE.MathUtils.clamp(state.sleighPos.y + state.sleighVel.y * dt,
      -5.0 + FLIGHT_ALTITUDE_OFFSET, 9.5 + FLIGHT_ALTITUDE_OFFSET);

    sleigh.root.position.copy(state.sleighPos);
    sleigh.update(dt, state.sleighVel.x / 16, state.sleighVel.y / 11, forwardSpeed / 32);
    const targetYaw = -THREE.MathUtils.clamp(state.sleighVel.x / 16, -1, 1) * 0.26;
    sleigh.root.rotation.y = THREE.MathUtils.lerp(sleigh.root.rotation.y, targetYaw, 1 - Math.exp(-7 * dt));
    sleigh.rig.rotation.z *= 1.25;

    bazookaCooldown = Math.max(0, bazookaCooldown - dt);
    if (keys.has('KeyF') || mouseLeftDown) fireBazooka();

    world.update(dt, forwardSpeed, state.elapsed);
    if (guide) {
      if (guide.step === 1) {
        if (guide.left && guide.right && guide.up && guide.down) {
          guide.steerConfirm += dt;
          guide.finishedAction = guide.steerConfirm >= 0.45;
        }
      }
      if (guide.stageRoot) {
        guide.stageRoot.position.z += forwardSpeed * dt;
        if (guide.stageRoot.position.z > 12) guide.stageRoot.position.z = -55;
      }
      if (guide.target) {
        const drone = guide.target;
        const target = drone.group;
        target.position.z = -32 + Math.sin(state.elapsed * 0.6) * 0.75;
        target.position.x = drone.baseX + Math.sin(state.elapsed * 0.8) * 0.25;
        target.position.y = drone.baseY + Math.sin(state.elapsed * 1.5) * 0.25;
        guide.target.ring.rotation.z += dt * 3;
      }
    } else {
      enemies.update(dt, forwardSpeed, state.elapsed, state.sleighPos, state.difficulty);
    }
    let nearestDrone = Infinity;
    for (const drone of enemies.drones) {
      nearestDrone = Math.min(nearestDrone, drone.group.position.distanceTo(state.sleighPos));
    }
    audio.setDroneProximity(nearestDrone);
    // Normal enemy updates are suspended in the tutorial, so tick the target's
    // hit timer here and restore its original materials when it expires.
    updateGuideHitFlash(dt);
    weapons.update(dt, forwardSpeed, state.difficulty);
    updateMk2Weapons(dt);
    showGuideHitFlash();
    if (guide?.finishedAction) advanceGuide();
    else if (guide?.target && !enemies.drones.includes(guide.target)) {
      // A candy shot can destroy the Step 4 target before it is frozen.
      // Replace it so the cryo lesson always remains completable.
      makeGuideDrone();
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1.0;
    }

    if (state.invulnTimer > 0) {
      state.invulnTimer -= dt;
      sleigh.rig.visible = Math.floor(state.invulnTimer * 18) % 2 === 0;
    } else {
      sleigh.rig.visible = true;
      if (!guide && enemies.checkPlayerCollision(state.sleighPos)) {
        audio.hit();
        sleigh.triggerShieldFlash();
        const hitDmg = 25;
        state.shield = Math.max(0, state.shield - hitDmg);
        state.combo = 1.0;
        state.invulnTimer = 1.1;
        state.shake = 0.45;
        showCallout(`SHIELD HIT -${hitDmg}`, 'magenta');
        if (state.shield <= 0) {
          triggerGameOver();
        }
      }
    }

    scoreVal.textContent = state.score.toLocaleString();
    comboVal.textContent = `x${state.combo.toFixed(1)} STREAK`;
    giftsVal.textContent = state.giftsDelivered;
    shieldFill.style.width = `${100 * state.shield / state.maxShield}%`;
    distVal.textContent = `${Math.floor(state.distance)} m`;

    const cds = weapons.getCooldownRatios();
    const bazookaRatio = upgrades.bazooka.equipped === 2 ? 1 - bazookaCooldown / BAZOOKA_COOLDOWN : cds.bazooka;
    cdBazooka.style.width = `${THREE.MathUtils.clamp(bazookaRatio, 0, 1) * 100}%`;
    const cryoRatio = upgrades.cannon.equipped === 2 ? 1 - mk2CryoTimer / MK2_CRYO_COOLDOWN : cds.cryo;
    cdCryo.style.width = `${THREE.MathUtils.clamp(cryoRatio, 0, 1) * 100}%`;
    cdGift.style.width = `${Math.min(1, cds.gift) * 100}%`;

    state.shake = Math.max(0, state.shake - dt * 1.4);
    const shakeX = (Math.random() - 0.5) * state.shake;
    const shakeY = (Math.random() - 0.5) * state.shake;

    cameraKick = Math.max(0, cameraKick - dt * 5);
    cameraRoll = THREE.MathUtils.lerp(cameraRoll, -state.sleighVel.x * 0.0025, 1 - Math.exp(-5 * dt));
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, state.sleighPos.x * 0.76 - state.sleighVel.x * 0.025, 1 - Math.exp(-3.5 * dt)) + shakeX;
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, state.sleighPos.y * 0.65 + 3.5 + cameraKick * 0.12, 1 - Math.exp(-6 * dt)) + shakeY;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, 10.2 + cameraKick * 0.18, 1 - Math.exp(-6 * dt));
    camera.lookAt(state.sleighPos.x * 0.45, state.sleighPos.y * 0.5 + 0.5, -18);
    camera.rotateZ(cameraRoll);
  } else if (workshopActive) {
    // Workshop Interactive 3D Pedestal
    if (!wsDragging) {
      wsSpinY += dt * 0.42;
    }
    wsItemPivot.rotation.set(wsPitchX, wsSpinY, 0);
    if (wsCategory === 'shield') {
      sleigh.update(dt, 0, 0, 0.5);
      sleigh.rig.position.y = 0;
      sleigh.root.position.y = 0.72;
    }
    const camZ = wsCategory === 'shield' ? 8.2 : 5.4;
    const camY = wsCategory === 'shield' ? -97.6 : -98.0;
    const lookY = wsCategory === 'shield' ? -99.2 : -99.1;
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, lookY, 0);
  } else if (!state.running) {
    // Home Screen: Keep camera & skyline still, auto-spin unless user is dragging
    turntable.rotation.x = SHOWCASE_TURNTABLE_TILT;
    if (!isDraggingTurntable) {
      turntable.rotation.y += dt * 0.45;
    }
    turntable.position.set(SHOWCASE_TURNTABLE_X, SHOWCASE_TURNTABLE_Y, SHOWCASE_TURNTABLE_Z);
    sleigh.update(dt, 0, 0, 0.5);
    sleigh.rig.position.y = 0;
    sleigh.root.position.y = SHOWCASE_SLEIGH_Y;
    world.update(dt, 0, clock.elapsedTime);

    camera.position.set(-0.25, 2.75, 5.95);
    camera.lookAt(1.05, 1.35, SHOWCASE_TURNTABLE_Z);
  }

  composer.render();
}

animate();
