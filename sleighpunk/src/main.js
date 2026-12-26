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
const BEST_HARD_KEY = 'sleighpunk_best_hard';

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const startScreen = document.getElementById('start-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const muteBtn = document.getElementById('mute-btn');

const modeEasyBtn = document.getElementById('mode-easy');
const modeHardBtn = document.getElementById('mode-hard');
const bestEasyEl = document.getElementById('best-easy-readout');
const bestHardEl = document.getElementById('best-hard-readout');

const audioToggleBtn = document.getElementById('audio-toggle-btn');
const masterVolInput = document.getElementById('master-vol');
const masterValEl = document.getElementById('master-val');
const sfxVolInput = document.getElementById('sfx-vol');
const sfxValEl = document.getElementById('sfx-val');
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
  distance: 0,
  elapsed: 0,
  invulnTimer: 0,
  shake: 0,
  sleighPos: new THREE.Vector3(0, 1.5, 0),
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

const weapons = createWeapons(scene, world, enemies, sleigh, {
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
    const lowMult = isLowAltitude ? 1.5 : 1.0;
    const pts = Math.round(250 * state.combo * lowMult);
    addScore(pts);
    showCallout(
      isLowAltitude ? `LOW-ALT GIFT x1.5 +${pts}` : `GIFT DELIVERED +${pts}`,
      'green'
    );
  },
});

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

masterVolInput.addEventListener('input', (e) => {
  audio.init();
  const val = Number(e.target.value);
  masterValEl.textContent = `${val}%`;
  audio.setMasterVolume(val / 100);
});

sfxVolInput.addEventListener('input', (e) => {
  audio.init();
  const val = Number(e.target.value);
  sfxValEl.textContent = `${val}%`;
  audio.setSfxVolume(val / 100);
});

musicToggleBtn.addEventListener('click', () => {
  audio.init();
  const next = !audio.musicEnabled;
  audio.setMusicEnabled(next);
  musicToggleBtn.textContent = next ? 'ON' : 'OFF';
  musicToggleBtn.classList.toggle('active', next);
});

let hudMuted = false;
muteBtn.addEventListener('click', () => {
  audio.init();
  hudMuted = !hudMuted;
  audio.setMasterVolume(hudMuted ? 0 : Number(masterVolInput.value) / 100);
  muteBtn.textContent = hudMuted ? 'AUDIO: OFF' : 'AUDIO: ON';
});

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
  if (!weapons.fireBazooka()) return false;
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
    weapons.tossCryoGrenade();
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
    weapons.tossCryoGrenade();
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
  root.position.set(THREE.MathUtils.clamp(state.sleighPos.x, -8, 8), -3.8, -55);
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
  weapons.reset();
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

function startGame() {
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
  state.shield = 100;
  state.distance = 0;
  state.elapsed = 0;
  state.invulnTimer = 0;
  state.shake = 0;
  state.sleighPos.set(0, 1.5, 0);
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
  weapons.reset();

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
  weapons.reset();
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
    state.sleighPos.y = THREE.MathUtils.clamp(state.sleighPos.y + state.sleighVel.y * dt, -5.0, 9.5);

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
        state.shield = Math.max(0, state.shield - 25);
        state.combo = 1.0;
        state.invulnTimer = 1.1;
        state.shake = 0.45;
        showCallout('SHIELD HIT -25%', 'magenta');
        if (state.shield <= 0) {
          triggerGameOver();
        }
      }
    }

    scoreVal.textContent = state.score.toLocaleString();
    comboVal.textContent = `x${state.combo.toFixed(1)} STREAK`;
    giftsVal.textContent = state.giftsDelivered;
    shieldFill.style.width = `${state.shield}%`;
    distVal.textContent = `${Math.floor(state.distance)} m`;

    const cds = weapons.getCooldownRatios();
    cdBazooka.style.width = `${Math.min(1, cds.bazooka) * 100}%`;
    cdCryo.style.width = `${Math.min(1, cds.cryo) * 100}%`;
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
