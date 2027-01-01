// ============================================================================
// Cleanroom Lab 3D — Three.js 8-Step Progressive Digital Twin Engine
// Step 1 Blockout ↔ Step 8 Final (High-Poly · Procedural Layout · PBR ·
// Planar Reflection · Emissive Bloom · Particle Scenarios · ACES Grading)
// ============================================================================

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ROOM, CAM_PRESETS, SCENARIOS, EQUIPMENT } from './data.js';

// ============================================================================
// 1. Canvas Texture Generators (PBR Maps · Signage · Monitors · Floor Tiles)
// ============================================================================

function makeEpoxyTileTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  // Cleanroom light cool-gray epoxy base
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, size, size);

  // Subtle cleanroom epoxy micro-speckle
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(100,116,139,0.14)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2, 2);
  }

  // Tile seams (2x2 per repeat)
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(6, 4.5);

  // Roughness map (glossy tiles, rougher grout lines)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#383838'; // ~0.22 roughness
  rctx.fillRect(0, 0, size, size);
  rctx.strokeStyle = '#c8c8c8'; // rougher seam
  rctx.lineWidth = 5;
  rctx.strokeRect(2, 2, size - 4, size - 4);
  rctx.beginPath();
  rctx.moveTo(size / 2, 0);
  rctx.lineTo(size / 2, size);
  rctx.moveTo(0, size / 2);
  rctx.lineTo(size, size / 2);
  rctx.stroke();

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(6, 4.5);

  return { colorTex, roughTex };
}

function makeHazardStripeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#0f172a';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 1);
  return tex;
}

function makeEgressLaneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
  ctx.fillRect(0, 0, 256, 512);
  // Crisp white/emerald borders
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(242, 0, 14, 512);
  // Directional chevron arrows pointing toward exit (+Z)
  ctx.strokeStyle = 'rgba(236, 253, 245, 0.85)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  [120, 260, 400].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(76, y - 28);
    ctx.lineTo(128, y + 20);
    ctx.lineTo(180, y - 28);
    ctx.stroke();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTexture({ bg, border, title, sub, icon = '' }) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 72px Pretendard, sans-serif';
  ctx.fillText(icon ? `${icon} ${title}` : title, 256, sub ? 105 : 130);
  if (sub) {
    ctx.font = '700 34px Pretendard, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(sub, 256, 186);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeXrfMonitorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#07111f';
  ctx.fillRect(0, 0, 512, 320);

  // Header bar
  ctx.fillStyle = '#0f233c';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px monospace';
  ctx.fillText('XRF SPECTRUM ANALYZER · LIVE', 16, 27);
  ctx.fillStyle = '#34d399';
  ctx.fillText('INTERLOCK OK', 370, 27);

  // Grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 490; x += 45) {
    ctx.beginPath(); ctx.moveTo(x, 56); ctx.lineTo(x, 268); ctx.stroke();
  }
  for (let y = 64; y < 270; y += 40) {
    ctx.beginPath(); ctx.moveTo(32, y); ctx.lineTo(490, y); ctx.stroke();
  }

  // Spectrum peaks
  const peaks = [
    { x: 110, h: 120, label: 'Cr' },
    { x: 190, h: 185, label: 'Fe' },
    { x: 265, h: 95, label: 'Ni' },
    { x: 355, h: 145, label: 'Cu' },
    { x: 430, h: 75, label: 'Pb' }
  ];
  ctx.beginPath();
  ctx.moveTo(32, 266);
  for (let x = 32; x <= 488; x += 3) {
    let val = 8 + Math.sin(x * 0.08) * 3;
    peaks.forEach((p) => {
      val += p.h * Math.exp(-Math.pow((x - p.x) / 14, 2));
    });
    ctx.lineTo(x, 266 - val);
  }
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 15px monospace';
  peaks.forEach((p) => {
    ctx.fillText(p.label, p.x - 10, 266 - p.h - 14);
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 14px monospace';
  ctx.fillText('kV: 40.0   uA: 250   SAMPLE: INORG-04B', 24, 300);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGasLcdCanvas() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function draw(ppmText, isAlarm) {
    ctx.fillStyle = isAlarm ? '#2b0610' : '#051c16';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = isAlarm ? '#f43f5e' : '#10b981';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = isAlarm ? '#fda4af' : '#6ee7b7';
    ctx.font = '700 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isAlarm ? 'GAS LEAK ALARM' : 'GAS MONITOR NORMAL', 128, 36);
    ctx.fillStyle = isAlarm ? '#ff3b5c' : '#34d399';
    ctx.font = '900 42px monospace';
    ctx.fillText(ppmText, 128, 92);
    tex.needsUpdate = true;
  }
  draw('0.0 ppm', false);
  return { tex, draw };
}

function makeGaugeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.stroke();
  // Green safe arc + red danger arc
  ctx.beginPath(); ctx.arc(64, 64, 44, Math.PI * 0.8, Math.PI * 1.8); ctx.strokeStyle = '#10b981'; ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.arc(64, 64, 44, Math.PI * 1.8, Math.PI * 2.2); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9; ctx.stroke();
  // Needle
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(86, 36); ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(64, 64, 7, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 2. Main Application Initialization
// ============================================================================

const container = document.getElementById('viewport');
const labelsLayer = document.getElementById('labels-layer');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1220);
scene.fog = new THREE.FogExp2(0x0a1220, 0.018);

const camera = new THREE.PerspectiveCamera(43, container.clientWidth / container.clientHeight, 0.1, 100);
camera.position.set(...CAM_PRESETS.overview.pos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Step 8 Color Grading: ACES Filmic Tone Mapping
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

// Step 4 PBR Environment Map (RoomEnvironment)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

// Step 6 Post-processing (UnrealBloomPass + OutputPass)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(container.clientWidth, container.clientHeight),
  0.34, // subtle crisp glow
  0.42,
  0.90  // only emissive lights bloom
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(...CAM_PRESETS.overview.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 2.2;
controls.maxDistance = 21;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.update();

// ============================================================================
// 3. Lighting Rig (Cleanroom Cool-White Overhead + Key Directional + Accent)
// ============================================================================
const hemiLight = new THREE.HemisphereLight(0xe2f1ff, 0x1e293b, 0.72);
scene.add(hemiLight);

const mainDirLight = new THREE.DirectionalLight(0xf8fbff, 1.35);
mainDirLight.position.set(6.5, 11.5, 7.5);
mainDirLight.castShadow = true;
mainDirLight.shadow.mapSize.set(2048, 2048);
mainDirLight.shadow.camera.left = -9;
mainDirLight.shadow.camera.right = 9;
mainDirLight.shadow.camera.top = 9;
mainDirLight.shadow.camera.bottom = -9;
mainDirLight.shadow.bias = -0.0004;
scene.add(mainDirLight);

const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
rimLight.position.set(-7, 6, -5);
scene.add(rimLight);

// Local emissive accent lights
const hoodInnerLight = new THREE.PointLight(0xe0f2fe, 1.4, 4.2, 2);
hoodInnerLight.position.set(-3.6, 2.0, -3.75);
scene.add(hoodInnerLight);

const cleanBenchLight = new THREE.PointLight(0xf0f9ff, 1.2, 4.0, 2);
cleanBenchLight.position.set(-4.95, 1.85, -0.3);
scene.add(cleanBenchLight);

const exitLight = new THREE.PointLight(0x22c55e, 1.3, 4.5, 2);
exitLight.position.set(4.9, 2.5, 2.3);
scene.add(exitLight);

const alarmLight = new THREE.PointLight(0x10b981, 0.9, 4.2, 2);
alarmLight.position.set(2.2, 2.95, -3.85);
scene.add(alarmLight);

const fireLight = new THREE.PointLight(0xf97316, 0, 5.5, 2);
fireLight.position.set(-0.7, 0.6, -3.15);
scene.add(fireLight);

// ============================================================================
// 4. Shared PBR Materials Library (Step 4)
// ============================================================================
const { colorTex: epoxyTex, roughTex: epoxyRough } = makeEpoxyTileTextures();
const hazardTex = makeHazardStripeTexture();
const egressTex = makeEgressLaneTexture();
const xrfScreenTex = makeXrfMonitorTexture();
const gaugeTex = makeGaugeTexture();
const gasLcd = makeGasLcdCanvas();

const MAT = {
  stainless: new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.86, roughness: 0.24 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 }),
  cabinetWhite: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.18, roughness: 0.35 }),
  cabinetBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.25, roughness: 0.42 }),
  cabinetSlate: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.4 }),
  epoxyTop: new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.12, roughness: 0.26 }),
  wallPanel: new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.08, roughness: 0.48 }),
  wallDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.2, roughness: 0.55 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.92,
    side: THREE.DoubleSide
  }),
  brass: new THREE.MeshStandardMaterial({ color: 0xd9a13b, metalness: 0.88, roughness: 0.25 }),
  safetyGreen: new THREE.MeshStandardMaterial({ color: 0x059669, metalness: 0.28, roughness: 0.32 }),
  safetyYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.2, roughness: 0.35 }),
  safetyRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.28 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.05, roughness: 0.82 }),
  amberGlass: new THREE.MeshPhysicalMaterial({ color: 0xb45309, transparent: true, opacity: 0.82, roughness: 0.12, clearcoat: 0.8 }),
  blueLiquid: new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.1 }),
  wafer: new THREE.MeshStandardMaterial({ color: 0x312e81, metalness: 0.95, roughness: 0.12 }),
  ledCool: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 2.2 }),
  emissiveGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 2.2 }),
  emissiveAmber: new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 2.0 }),
  emissiveRed: new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xef4444, emissiveIntensity: 0.25 }),
  hazardMat: new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.42, metalness: 0.05 }),
  pipeBlue: new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.55, roughness: 0.32 }),
  pipeGreen: new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.55, roughness: 0.32 }),
  pipeAmber: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.55, roughness: 0.32 })
};

// ============================================================================
// 5. Dual Root Groups: Step 1 Blockout Group vs. Step 8 High-Poly Scene Group
// ============================================================================
const finalRoot = new THREE.Group();
const blockoutRoot = new THREE.Group();
blockoutRoot.visible = false;
scene.add(finalRoot);
scene.add(blockoutRoot);

// ============================================================================
// 6. Step 3 & Step 5: Procedural Cleanroom Architecture + Planar Reflection
// ============================================================================
const archGroup = new THREE.Group();
finalRoot.add(archGroup);

// Step 5: True Planar Reflector under semi-transparent epoxy floor
const reflectorGeo = new THREE.PlaneGeometry(ROOM.w, ROOM.d);
const floorReflector = new Reflector(reflectorGeo, {
  clipBias: 0.003,
  textureWidth: 1024,
  textureHeight: 1024,
  color: 0x64748b
});
floorReflector.rotation.x = -Math.PI / 2;
floorReflector.position.set(0, 0.0, 0);
archGroup.add(floorReflector);

// Semi-transparent glossy epoxy floor overlay (lets subtle reflection pass through!)
const epoxyFloorMat = new THREE.MeshStandardMaterial({
  map: epoxyTex,
  roughnessMap: epoxyRough,
  roughness: 0.26,
  metalness: 0.14,
  transparent: true,
  opacity: 0.80
});
const epoxyFloor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), epoxyFloorMat);
epoxyFloor.rotation.x = -Math.PI / 2;
epoxyFloor.position.set(0, 0.003, 0);
epoxyFloor.receiveShadow = true;
archGroup.add(epoxyFloor);

// Base concrete slab thickness underneath
const floorSlab = new THREE.Mesh(
  new THREE.BoxGeometry(ROOM.w + 0.3, 0.22, ROOM.d + 0.3),
  MAT.wallDark
);
floorSlab.position.set(0, -0.12, 0);
archGroup.add(floorSlab);

// Procedural Floor Markings: Hazard line along exhaust wall + Egress walkway
const hazardStrip = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 0.14), MAT.hazardMat);
hazardStrip.rotation.x = -Math.PI / 2;
hazardStrip.position.set(-0.65, 0.007, -2.65);
archGroup.add(hazardStrip);

const egressLane = new THREE.Mesh(
  new THREE.PlaneGeometry(1.75, 8.2),
  new THREE.MeshBasicMaterial({ map: egressTex, transparent: true, depthWrite: false })
);
egressLane.rotation.x = -Math.PI / 2;
egressLane.position.set(4.8, 0.007, 0.05);
archGroup.add(egressLane);

// Modular Cleanroom Walls (Back & Left L-cutaway)
const backWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w + 0.3, ROOM.h, 0.18), MAT.wallPanel);
backWall.position.set(0, ROOM.h / 2, -ROOM.d / 2 - 0.09);
backWall.receiveShadow = true;
archGroup.add(backWall);

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM.h, ROOM.d), MAT.wallPanel);
leftWall.position.set(-ROOM.w / 2 - 0.09, ROOM.h / 2, 0);
leftWall.receiveShadow = true;
archGroup.add(leftWall);

// Cleanroom Wall Panel Seams, Stainless Baseboard & Dado Rail
for (let x = -5.4; x <= 5.5; x += 1.2) {
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, ROOM.h, 0.02), MAT.darkSteel);
  seam.position.set(x, ROOM.h / 2, -ROOM.d / 2 + 0.01);
  archGroup.add(seam);
}
for (let z = -3.6; z <= 3.8; z += 1.2) {
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, ROOM.h, 0.02), MAT.darkSteel);
  seam.position.set(-ROOM.w / 2 + 0.01, ROOM.h / 2, z);
  archGroup.add(seam);
}

const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, 0.16, 0.04), MAT.stainless);
backBaseboard.position.set(0, 0.08, -ROOM.d / 2 + 0.02);
archGroup.add(backBaseboard);

const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, ROOM.d), MAT.stainless);
leftBaseboard.position.set(-ROOM.w / 2 + 0.02, 0.08, 0);
archGroup.add(leftBaseboard);

const backDado = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, 0.06, 0.05), MAT.stainless);
backDado.position.set(0, 1.05, -ROOM.d / 2 + 0.025);
archGroup.add(backDado);

const leftDado = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, ROOM.d), MAT.stainless);
leftDado.position.set(-ROOM.w / 2 + 0.025, 1.05, 0);
archGroup.add(leftDado);

// Front/Right architectural perimeter curb
const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w + 0.15, 0.08, 0.1), MAT.darkSteel);
frontCurb.position.set(0, 0.04, ROOM.d / 2 + 0.05);
archGroup.add(frontCurb);
const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, ROOM.d + 0.15), MAT.darkSteel);
rightCurb.position.set(ROOM.w / 2 + 0.05, 0.04, 0);
archGroup.add(rightCurb);

// Overhead Utility Rack: Main Exhaust Header Duct + Process Pipes + Cable Tray + Ceiling LED Troffers
const mainExhaustDuct = new THREE.Mesh(
  new THREE.CylinderGeometry(0.2, 0.2, 9.6, 20),
  MAT.stainless
);
mainExhaustDuct.rotation.z = Math.PI / 2;
mainExhaustDuct.position.set(-0.6, 3.45, -3.9);
mainExhaustDuct.castShadow = true;
archGroup.add(mainExhaustDuct);

// Duct clamp rings
for (let x = -4.6; x <= 3.6; x += 1.6) {
  const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.02, 8, 20), MAT.darkSteel);
  clamp.rotation.y = Math.PI / 2;
  clamp.position.set(x, 3.45, -3.9);
  archGroup.add(clamp);
}

// Color-coded overhead process pipes (CDA Blue, N2 Green, Vac Amber)
[
  { y: 3.18, z: -4.28, mat: MAT.pipeBlue },
  { y: 3.06, z: -4.28, mat: MAT.pipeGreen },
  { y: 2.94, z: -4.28, mat: MAT.pipeAmber }
].forEach((p) => {
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 11.4, 12), p.mat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(0, p.y, p.z);
  archGroup.add(pipe);
});

// Overhead cable tray along left wall
const cableTray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 8.2), MAT.darkSteel);
cableTray.position.set(-5.65, 3.25, 0);
archGroup.add(cableTray);

// Cleanroom Overhead LED Light Fixtures (Emissive strips that reflect on floor!)
const ledCoords = [
  [-2.6, 3.65, -1.6], [1.6, 3.65, -1.6],
  [-2.6, 3.65,  1.6], [1.6, 3.65,  1.6]
];
ledCoords.forEach(([x, y, z]) => {
  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.36), MAT.stainless);
  housing.position.set(x, y + 0.03, z);
  archGroup.add(housing);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.02, 0.26), MAT.ledCool);
  strip.position.set(x, y, z);
  archGroup.add(strip);
});

// Cleanroom Wall Banner Sign (Back wall high header)
const labSignTex = makeSignTexture({
  bg: '#0f172a',
  border: '#10b981',
  title: 'CLEANROOM · EHS LAB',
  sub: 'CLASS 1000 · 유해화학물질 · 특수가스 안전구역'
});
const wallBanner = new THREE.Mesh(
  new THREE.PlaneGeometry(2.6, 0.65),
  new THREE.MeshStandardMaterial({ map: labSignTex, roughness: 0.35 })
);
wallBanner.position.set(-0.8, 3.25, -4.48);
archGroup.add(wallBanner);

// ============================================================================
// 7. Step 2 High-Poly Facility Builders (9 Detailed Equipment Models)
// ============================================================================

const clickableFinal = [];
const clickableBlockout = [];
const finalGroupById = new Map();
const blockoutEntryById = new Map();
const selectionRings = new Map();

// References to dynamic emissives for scenarios
let gasDetectorGreenDome = null;
let gasDetectorRedDome = null;
let xrfActiveBeacon = null;

function tagClickable(root, id, targetArray) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.equipId = id;
      targetArray.push(obj);
    }
  });
}

function addBox(parent, w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, x, y, z, mat, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// 7-1. Chemical Fume Hood
function buildFumeHood() {
  const g = new THREE.Group();
  // Base cabinet
  addBox(g, 2.2, 0.85, 0.96, 0, 0.425, 0, MAT.cabinetWhite);
  addBox(g, 2.12, 0.1, 0.88, 0, 0.05, 0.02, MAT.darkSteel); // toe kick
  // 2 cabinet doors + handles
  addBox(g, 1.02, 0.68, 0.04, -0.53, 0.46, 0.48, MAT.stainless);
  addBox(g, 1.02, 0.68, 0.04, 0.53, 0.46, 0.48, MAT.stainless);
  addBox(g, 0.03, 0.18, 0.04, -0.1, 0.52, 0.52, MAT.darkSteel);
  addBox(g, 0.03, 0.18, 0.04, 0.1, 0.52, 0.52, MAT.darkSteel);
  // Black chemical-resistant worktop
  addBox(g, 2.24, 0.06, 1.02, 0, 0.88, 0.01, MAT.epoxyTop);
  // Side & back walls of chamber
  addBox(g, 0.14, 1.38, 0.96, -1.03, 1.6, 0, MAT.cabinetWhite);
  addBox(g, 0.14, 1.38, 0.96, 1.03, 1.6, 0, MAT.cabinetWhite);
  addBox(g, 2.0, 1.38, 0.12, 0, 1.6, -0.42, MAT.cabinetWhite);
  // Slotted rear exhaust baffle
  addBox(g, 1.84, 1.05, 0.04, 0, 1.56, -0.32, MAT.darkSteel);
  // Top control fascia header
  addBox(g, 2.2, 0.34, 0.98, 0, 2.34, 0, MAT.cabinetBlue);
  // Airflow control panel + green LED indicator
  addBox(g, 0.42, 0.16, 0.03, 0.72, 2.34, 0.5, MAT.cabinetSlate);
  addBox(g, 0.12, 0.04, 0.035, 0.64, 2.34, 0.51, MAT.emissiveGreen);
  // Interior LED strip
  addBox(g, 1.72, 0.04, 0.12, 0, 2.15, -0.05, MAT.ledCool);
  // Glass sliding sash (half-open at safe working height)
  addBox(g, 1.92, 0.76, 0.025, 0, 1.78, 0.45, MAT.glass);
  addBox(g, 1.94, 0.045, 0.05, 0, 1.4, 0.46, MAT.stainless); // sash bottom handle bar
  // Exhaust transition cone & riser connecting to overhead main duct
  addCyl(g, 0.16, 0.28, 0.35, 0, 2.68, -0.05, MAT.stainless, 16);
  addCyl(g, 0.16, 0.16, 0.65, 0, 3.15, -0.05, MAT.stainless, 16);

  // Interior glassware (beakers & flask on work surface)
  addCyl(g, 0.06, 0.06, 0.14, -0.45, 0.98, -0.05, MAT.blueLiquid, 14);
  addCyl(g, 0.05, 0.05, 0.12, -0.25, 0.97, 0.08, MAT.amberGlass, 14);
  addCyl(g, 0.03, 0.08, 0.17, 0.32, 0.995, -0.02, MAT.glass, 14);
  addCyl(g, 0.045, 0.045, 0.15, 0.54, 0.985, 0.06, MAT.cabinetWhite, 12);

  g.position.set(-3.6, 0, -3.9);
  return g;
}

// 7-2. Stainless Reagent Cabinet (true hollow 5-sided interior so shelves & bottles shine through glass!)
function buildReagentCabinet() {
  const g = new THREE.Group();
  // Hollow stainless outer shell: back, left, right, bottom, top
  addBox(g, 1.6, 2.0, 0.08, 0, 1.0, -0.32, MAT.stainless);      // back wall
  addBox(g, 0.08, 2.0, 0.72, -0.76, 1.0, 0, MAT.stainless);     // left wall
  addBox(g, 0.08, 2.0, 0.72, 0.76, 1.0, 0, MAT.stainless);      // right wall
  addBox(g, 1.6, 0.14, 0.72, 0, 0.07, 0, MAT.stainless);        // base + drip tray
  addBox(g, 1.6, 0.18, 0.72, 0, 1.91, 0, MAT.stainless);        // top header
  // Interior cool LED bar
  addBox(g, 1.36, 0.025, 0.06, 0, 1.81, 0.18, MAT.ledCool);
  // 3 Interior shelves + stocked reagent bottles
  const bottleMats = [MAT.amberGlass, MAT.blueLiquid, MAT.amberGlass, MAT.safetyYellow, MAT.amberGlass];
  [0.52, 1.0, 1.48].forEach((sy, rowIdx) => {
    addBox(g, 1.42, 0.03, 0.56, 0, sy, 0.0, MAT.stainless);
    for (let i = 0; i < 6; i++) {
      const bx = -0.54 + i * 0.215;
      const bMat = bottleMats[(i + rowIdx) % bottleMats.length];
      addCyl(g, 0.055, 0.055, 0.22, bx, sy + 0.125, 0.05, bMat, 12);
      addCyl(g, 0.028, 0.028, 0.04, bx, sy + 0.25, 0.05, i % 2 === 0 ? MAT.safetyRed : MAT.cabinetBlue, 10);
    }
  });
  // Double glass viewing doors with stainless perimeter frames
  [-0.38, 0.38].forEach((dx) => {
    addBox(g, 0.72, 1.82, 0.025, dx, 1.02, 0.365, MAT.glass);
    addBox(g, 0.74, 0.06, 0.04, dx, 1.92, 0.37, MAT.stainless);
    addBox(g, 0.74, 0.06, 0.04, dx, 0.12, 0.37, MAT.stainless);
    addBox(g, 0.05, 1.82, 0.04, dx - 0.35, 1.02, 0.37, MAT.stainless);
    addBox(g, 0.05, 1.82, 0.04, dx + 0.35, 1.02, 0.37, MAT.stainless);
  });
  addBox(g, 0.03, 0.2, 0.05, -0.08, 1.05, 0.4, MAT.darkSteel);
  addBox(g, 0.03, 0.2, 0.05, 0.08, 1.05, 0.4, MAT.darkSteel);

  // Hazmat warning sign on top header
  const hazSignTex = makeSignTexture({ bg: '#d97706', border: '#0f172a', title: '위험물 보관', sub: '산·염기·용제 성상별 분리' });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.24),
    new THREE.MeshStandardMaterial({ map: hazSignTex, roughness: 0.35 })
  );
  sign.position.set(0, 1.95, 0.395);
  g.add(sign);

  // Top exhaust collar rising to main header
  addCyl(g, 0.1, 0.1, 1.45, 0, 2.72, 0.05, MAT.stainless, 14);

  g.position.set(-0.8, 0, -4.04);
  return g;
}

// 7-3. Dual Specialty Gas Cabinet (true hollow 5-sided chamber so 2 cylinders, valves & gauges shine clearly!)
function buildGasCabinet() {
  const g = new THREE.Group();
  // Hollow heavy steel enclosure: back, left, right, center divider, base, top
  addBox(g, 2.1, 2.35, 0.08, 0, 1.175, -0.385, MAT.cabinetSlate); // back wall
  addBox(g, 1.92, 2.02, 0.02, 0, 1.12, -0.33, MAT.cabinetWhite);  // bright inner back panel for high contrast
  addBox(g, 0.09, 2.35, 0.85, -1.005, 1.175, 0, MAT.cabinetSlate); // left wall
  addBox(g, 0.09, 2.35, 0.85, 1.005, 1.175, 0, MAT.cabinetSlate);  // right wall
  addBox(g, 0.05, 2.02, 0.72, 0, 1.12, -0.02, MAT.darkSteel);      // center divider
  addBox(g, 2.1, 0.14, 0.85, 0, 0.07, 0, MAT.cabinetSlate);        // base plinth
  addBox(g, 2.1, 0.26, 0.85, 0, 2.22, 0, MAT.cabinetSlate);        // top header
  addBox(g, 1.84, 0.03, 0.08, 0, 2.07, 0.24, MAT.ledCool);         // interior cool LED strip
  // Hazard stripe header band
  addBox(g, 2.12, 0.14, 0.87, 0, 2.24, 0, MAT.hazardMat);

  // 2 High-Pressure Gas Cylinders inside!
  const cylConfigs = [
    { x: -0.48, bodyMat: MAT.safetyRed, shoulderMat: MAT.safetyYellow },
    { x: 0.48, bodyMat: MAT.cabinetBlue, shoulderMat: MAT.safetyGreen }
  ];
  cylConfigs.forEach(({ x, bodyMat, shoulderMat }) => {
    // Cylinder body
    addCyl(g, 0.22, 0.22, 1.32, x, 0.72, 0.02, bodyMat, 20);
    // Rounded dome shoulder
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), shoulderMat);
    dome.position.set(x, 1.38, 0.02);
    g.add(dome);
    // Brass valve assembly + regulator + circular pressure gauge
    addCyl(g, 0.045, 0.055, 0.16, x, 1.66, 0.02, MAT.brass, 12);
    addBox(g, 0.18, 0.08, 0.08, x + 0.08, 1.72, 0.06, MAT.stainless);
    // Pressure gauge dial
    const gauge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16),
      [MAT.stainless, new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.25 }), MAT.stainless]
    );
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(x + 0.16, 1.82, 0.12);
    g.add(gauge);
    // Restraint chains (2-tier safety bars)
    addBox(g, 0.56, 0.03, 0.03, x, 0.65, 0.26, MAT.safetyYellow);
    addBox(g, 0.56, 0.03, 0.03, x, 1.15, 0.26, MAT.safetyYellow);
    // Manifold riser pipe
    addCyl(g, 0.02, 0.02, 0.45, x, 1.94, -0.05, MAT.stainless, 10);
  });

  // Reinforced viewing glass doors
  [-0.5, 0.5].forEach((dx) => {
    addBox(g, 0.88, 1.86, 0.025, dx, 1.06, 0.425, MAT.glass);
    addBox(g, 0.94, 0.06, 0.05, dx, 1.99, 0.43, MAT.darkSteel);
    addBox(g, 0.94, 0.06, 0.05, dx, 0.13, 0.43, MAT.darkSteel);
    addBox(g, 0.06, 1.9, 0.05, dx - 0.44, 1.06, 0.43, MAT.darkSteel);
    addBox(g, 0.06, 1.9, 0.05, dx + 0.44, 1.06, 0.43, MAT.darkSteel);
  });

  // Emergency Shut-off (EMO) Red Button on right frame
  addBox(g, 0.12, 0.12, 0.06, 0.96, 1.4, 0.44, MAT.safetyYellow);
  addCyl(g, 0.035, 0.035, 0.04, 0.96, 1.4, 0.48, MAT.safetyRed, 14).rotation.x = Math.PI / 2;

  // Exhaust duct riser to main header
  addCyl(g, 0.13, 0.13, 1.15, 0, 2.9, 0.02, MAT.stainless, 16);

  g.position.set(2.2, 0, -3.98);
  return g;
}

// 7-4. Gas Detector & Strobe Beacon
function buildGasDetector() {
  const g = new THREE.Group();
  addBox(g, 0.68, 0.3, 0.22, 0, 0, 0, MAT.cabinetSlate);
  // Digital LCD readout screen
  const lcd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.22),
    new THREE.MeshBasicMaterial({ map: gasLcd.tex })
  );
  lcd.position.set(-0.06, 0, 0.115);
  g.add(lcd);

  // Dual Beacon Domes (Green Normal + Red Alarm)
  gasDetectorGreenDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 16, 12),
    MAT.emissiveGreen.clone()
  );
  gasDetectorGreenDome.position.set(0.24, 0.17, 0.03);
  g.add(gasDetectorGreenDome);

  gasDetectorRedDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 16, 12),
    MAT.emissiveRed.clone()
  );
  gasDetectorRedDome.position.set(-0.22, 0.18, 0.03);
  g.add(gasDetectorRedDome);

  g.position.set(2.2, 2.85, -4.32);
  return g;
}

// 7-5. XRF Spectrometer & Central Island Bench
function buildXrfBench() {
  const g = new THREE.Group();
  // Island lab bench legs & steel frame
  addBox(g, 3.36, 0.06, 1.34, 0, 0.87, 0, MAT.epoxyTop);
  // Under-bench modular drawer cabinets
  [-1.08, 1.08].forEach((cx) => {
    addBox(g, 0.96, 0.76, 1.16, cx, 0.44, 0, MAT.cabinetWhite);
    for (let dy = 0.22; dy <= 0.68; dy += 0.23) {
      addBox(g, 0.86, 0.19, 0.03, cx, dy, 0.59, MAT.stainless);
      addBox(g, 0.24, 0.025, 0.04, cx, dy, 0.62, MAT.darkSteel);
    }
  });
  // Center knee-space steel frame legs
  [[-1.62, -0.58], [1.62, -0.58], [-1.62, 0.58], [1.62, 0.58]].forEach(([lx, lz]) => {
    addBox(g, 0.07, 0.84, 0.07, lx, 0.42, lz, MAT.darkSteel);
  });

  // Benchtop XRF Spectrometer (Left side of bench)
  const xrf = new THREE.Group();
  xrf.position.set(-0.75, 0.9, -0.02);
  addBox(xrf, 0.94, 0.46, 0.76, 0, 0.23, 0, MAT.cabinetWhite);
  addBox(xrf, 0.96, 0.12, 0.78, 0, 0.06, 0, MAT.cabinetSlate);
  // Chamfered sample chamber hood with dark acrylic lid
  addBox(xrf, 0.54, 0.2, 0.52, -0.1, 0.54, 0.02, MAT.cabinetSlate);
  addBox(xrf, 0.46, 0.04, 0.44, -0.1, 0.64, 0.02, MAT.glass);
  // Active X-Ray Amber Indicator Strip
  xrfActiveBeacon = addBox(xrf, 0.24, 0.04, 0.04, 0.28, 0.48, 0.36, MAT.emissiveAmber);
  // Radiation warning label on front
  const radTex = makeSignTexture({ bg: '#facc15', border: '#0f172a', title: 'XRF', sub: 'X-RAY INTERLOCK' });
  const radSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.16),
    new THREE.MeshStandardMaterial({ map: radTex, roughness: 0.35 })
  );
  radSign.position.set(0.26, 0.28, 0.385);
  xrf.add(radSign);
  g.add(xrf);

  // Analytical PC Monitor (showing live XRF spectrum) + Keyboard + Sample Vials Tray
  const mon = new THREE.Group();
  mon.position.set(0.55, 0.9, -0.12);
  mon.rotation.y = -0.18;
  addBox(mon, 0.22, 0.03, 0.18, 0, 0.015, 0, MAT.darkSteel);
  addBox(mon, 0.05, 0.26, 0.04, 0, 0.15, -0.02, MAT.darkSteel);
  addBox(mon, 0.74, 0.44, 0.04, 0, 0.38, 0, MAT.cabinetSlate);
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.38),
    new THREE.MeshBasicMaterial({ map: xrfScreenTex })
  );
  scr.position.set(0, 0.38, 0.024);
  mon.add(scr);
  addBox(mon, 0.46, 0.02, 0.16, 0, 0.01, 0.32, MAT.cabinetSlate); // keyboard
  g.add(mon);

  // Sample preparation tray (right end)
  addBox(g, 0.46, 0.03, 0.34, 1.25, 0.915, 0.15, MAT.stainless);
  for (let i = 0; i < 4; i++) {
    addCyl(g, 0.032, 0.032, 0.07, 1.12 + i * 0.09, 0.96, 0.15, MAT.amberGlass, 10);
  }

  g.position.set(-0.4, 0, 0.5);
  return g;
}

// 7-6. Laminar Flow Clean Bench (Wafer Process Station)
function buildCleanBench() {
  const g = new THREE.Group();
  // Legs & stainless work deck
  [[-0.42, -1.2], [0.42, -1.2], [-0.42, 1.2], [0.42, 1.2]].forEach(([lx, lz]) => {
    addBox(g, 0.06, 0.85, 0.06, lx, 0.425, lz, MAT.stainless);
  });
  addBox(g, 0.96, 0.06, 2.56, 0, 0.86, 0, MAT.stainless);
  // Back wall & side glass walls
  addBox(g, 0.1, 1.24, 2.56, -0.45, 1.5, 0, MAT.cabinetWhite);
  addBox(g, 0.92, 0.88, 0.03, 0, 1.32, -1.26, MAT.glass);
  addBox(g, 0.92, 0.88, 0.03, 0, 1.32, 1.26, MAT.glass);
  // Upper HEPA Blower Hood
  addBox(g, 1.0, 0.42, 2.6, 0, 1.94, 0, MAT.cabinetWhite);
  addBox(g, 0.04, 0.16, 2.2, 0.51, 1.96, 0, MAT.cabinetBlue); // cleanroom accent fascia
  // Interior LED bar
  addBox(g, 0.12, 0.03, 2.2, 0.12, 1.72, 0, MAT.ledCool);
  // Front clear acrylic shield (sloped slightly)
  const shield = addBox(g, 0.025, 0.58, 2.48, 0.46, 1.46, 0, MAT.glass);
  shield.rotation.z = 0.08;

  // Silicon Wafer Cassette (FOUP / Wafer Boat) on stainless deck
  addBox(g, 0.34, 0.24, 0.42, 0.05, 1.01, -0.45, MAT.cabinetSlate);
  for (let wz = -0.6; wz <= -0.3; wz += 0.06) {
    const wafer = addCyl(g, 0.12, 0.12, 0.008, 0.08, 1.04, wz, MAT.wafer, 20);
    wafer.rotation.x = Math.PI / 2;
  }
  // Precision microscope / inspection scope
  addBox(g, 0.22, 0.04, 0.26, 0.05, 0.91, 0.55, MAT.darkSteel);
  addCyl(g, 0.04, 0.05, 0.32, -0.02, 1.08, 0.55, MAT.stainless, 14);
  addCyl(g, 0.03, 0.03, 0.18, 0.08, 1.24, 0.55, MAT.cabinetSlate, 12).rotation.z = -0.5;

  g.position.set(-5.3, 0, -0.3);
  return g;
}

// 7-7. PPE & MSDS Station
function buildPpeStation() {
  const g = new THREE.Group();
  // Locker body
  addBox(g, 0.82, 1.85, 1.45, 0, 0.925, 0, MAT.cabinetWhite);
  addBox(g, 0.84, 0.18, 1.47, 0, 1.78, 0, MAT.cabinetBlue);
  // Glass front showcase + shelf
  addBox(g, 0.04, 1.38, 1.26, 0.41, 1.0, 0, MAT.glass);
  addBox(g, 0.62, 0.04, 1.3, 0, 1.05, 0, MAT.stainless);
  // Glove dispenser boxes (cyan/purple)
  addBox(g, 0.22, 0.16, 0.28, 0.12, 1.2, -0.38, MAT.pipeBlue);
  addBox(g, 0.22, 0.16, 0.28, 0.12, 1.2, 0.0, MAT.safetyGreen);
  // Red MSDS Binder Stand
  addBox(g, 0.32, 0.34, 0.14, 0.14, 1.25, 0.42, MAT.safetyRed);
  const msdsTex = makeSignTexture({ bg: '#dc2626', border: '#ffffff', title: 'MSDS', sub: '물질안전보건자료' });
  const msdsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.28),
    new THREE.MeshStandardMaterial({ map: msdsTex, roughness: 0.35 })
  );
  msdsSign.rotation.y = Math.PI / 2;
  msdsSign.position.set(0.435, 1.78, 0);
  g.add(msdsSign);

  g.position.set(-5.35, 0, 2.75);
  return g;
}

// 7-8. Emergency Shower & Eyewash Station
function buildEmergencyShower() {
  const g = new THREE.Group();
  // Safety-green circular floor pad + drain grate
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.014, 28),
    MAT.safetyGreen
  );
  pad.position.set(0, 0.008, 0);
  g.add(pad);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.018, 16), MAT.stainless);
  drain.position.set(0, 0.01, 0);
  g.add(drain);

  // Vertical stanchion pipe (green & yellow safety bands)
  addCyl(g, 0.045, 0.045, 2.38, 0.26, 1.19, 0, MAT.safetyGreen, 16);
  addCyl(g, 0.052, 0.052, 0.18, 0.26, 0.9, 0, MAT.safetyYellow, 16);
  addCyl(g, 0.052, 0.052, 0.18, 0.26, 1.65, 0, MAT.safetyYellow, 16);

  // Overhead horizontal arm + flared shower head
  const arm = addCyl(g, 0.032, 0.032, 0.42, 0.07, 2.34, 0, MAT.safetyGreen, 12);
  arm.rotation.z = Math.PI / 2;
  addCyl(g, 0.05, 0.17, 0.16, -0.1, 2.22, 0, MAT.safetyYellow, 20);

  // Triangular pull rod handle
  addCyl(g, 0.012, 0.012, 0.62, 0.06, 1.98, 0.12, MAT.stainless, 10);
  const pullHandle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 8, 3), MAT.safetyYellow);
  pullHandle.position.set(0.06, 1.62, 0.12);
  g.add(pullHandle);

  // Mid-height eyewash stainless basin + twin nozzles + yellow push paddle
  addCyl(g, 0.17, 0.11, 0.12, -0.02, 1.05, 0, MAT.stainless, 20);
  addCyl(g, 0.02, 0.02, 0.09, -0.08, 1.13, -0.05, MAT.safetyGreen, 10);
  addCyl(g, 0.02, 0.02, 0.09, -0.08, 1.13, 0.05, MAT.safetyGreen, 10);
  addBox(g, 0.03, 0.14, 0.16, 0.12, 1.16, 0.14, MAT.safetyYellow);

  // High-vis vertical safety sign
  const shSignTex = makeSignTexture({ bg: '#059669', border: '#ffffff', title: '비상샤워', sub: 'EMERGENCY SHOWER' });
  const shSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.28),
    new THREE.MeshStandardMaterial({ map: shSignTex, roughness: 0.35 })
  );
  shSign.rotation.y = -Math.PI / 2;
  shSign.position.set(0.21, 1.98, 0);
  g.add(shSign);

  g.position.set(4.85, 0, -1.6);
  return g;
}

// 7-9. Fire Extinguisher Station & Illuminated Emergency Exit Portal
function buildExtinguisherAndExit() {
  const g = new THREE.Group();

  // Emergency Exit structural cleanroom frame (open portal on right edge)
  const portal = new THREE.Group();
  portal.position.set(0.32, 0, 0.35);
  addBox(portal, 0.16, 2.48, 0.16, 0, 1.24, -0.72, MAT.stainless);
  addBox(portal, 0.16, 2.48, 0.16, 0, 1.24, 0.72, MAT.stainless);
  addBox(portal, 0.18, 0.22, 1.6, 0, 2.38, 0, MAT.stainless);
  // Cleanroom Fire Door leaf + Vision glass slit + Panic push bar
  addBox(portal, 0.08, 2.24, 1.28, 0, 1.12, 0, MAT.cabinetWhite);
  addBox(portal, 0.09, 0.85, 0.24, 0, 1.48, 0.25, MAT.glass);
  addBox(portal, 0.08, 0.07, 0.96, -0.07, 1.02, 0, MAT.stainless); // panic push bar

  // Glowing Emissive Green Emergency Exit Sign Box above portal (visible from both sides!)
  addBox(portal, 0.16, 0.34, 0.86, -0.02, 2.66, 0, MAT.cabinetSlate);
  const exitTex = makeSignTexture({ bg: '#059669', border: '#6ee7b7', title: '비상구 EXIT', sub: '' });
  const exitFaceMat = new THREE.MeshStandardMaterial({
    map: exitTex,
    emissive: 0x10b981,
    emissiveMap: exitTex,
    emissiveIntensity: 1.75
  });
  const exitFaceIn = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.28), exitFaceMat);
  exitFaceIn.rotation.y = -Math.PI / 2;
  exitFaceIn.position.set(-0.105, 2.66, 0);
  portal.add(exitFaceIn);
  const exitFaceOut = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.28), exitFaceMat);
  exitFaceOut.rotation.y = Math.PI / 2;
  exitFaceOut.position.set(0.065, 2.66, 0);
  portal.add(exitFaceOut);
  g.add(portal);

  // Detailed Fire Extinguisher on Safety Stand (in front of portal)
  const ext = new THREE.Group();
  ext.position.set(-0.36, 0, -0.78);
  // Stand base & vertical placard
  addBox(ext, 0.42, 0.05, 0.42, 0, 0.025, 0, MAT.safetyRed);
  addBox(ext, 0.05, 0.82, 0.36, 0.18, 0.42, 0, MAT.cabinetWhite);
  const extSignTex = makeSignTexture({ bg: '#dc2626', border: '#ffffff', title: '소화기', sub: 'ABC / CO2' });
  const extSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.18),
    new THREE.MeshStandardMaterial({ map: extSignTex, roughness: 0.35 })
  );
  extSign.rotation.y = -Math.PI / 2;
  extSign.position.set(0.15, 0.72, 0);
  ext.add(extSign);

  // Red steel tank + rounded shoulder
  addCyl(ext, 0.11, 0.11, 0.48, 0, 0.29, 0, MAT.safetyRed, 20);
  const tankTop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.safetyRed);
  tankTop.position.set(0, 0.53, 0);
  ext.add(tankTop);
  // Brass valve, squeeze lever & pressure gauge
  addCyl(ext, 0.028, 0.032, 0.1, 0, 0.66, 0, MAT.brass, 12);
  addBox(ext, 0.14, 0.025, 0.025, 0.05, 0.72, 0, MAT.rubber);
  addCyl(ext, 0.026, 0.026, 0.015, -0.03, 0.66, 0.03, MAT.safetyGreen, 12).rotation.x = Math.PI / 2;
  // Black discharge hose & flared horn nozzle aimed toward lab
  addCyl(ext, 0.016, 0.016, 0.34, -0.1, 0.48, 0.08, MAT.rubber, 10).rotation.z = 0.25;
  addCyl(ext, 0.045, 0.018, 0.14, -0.16, 0.32, 0.1, MAT.rubber, 12).rotation.z = 0.6;
  g.add(ext);

  g.position.set(5.15, 0, 2.15);
  return g;
}

const BUILDERS = {
  'fume-hood': buildFumeHood,
  'reagent-cabinet': buildReagentCabinet,
  'gas-cabinet': buildGasCabinet,
  'gas-detector': buildGasDetector,
  'xrf-bench': buildXrfBench,
  'clean-bench': buildCleanBench,
  'ppe-station': buildPpeStation,
  'emergency-shower': buildEmergencyShower,
  'extinguisher-exit': buildExtinguisherAndExit
};

// Build Step 1 Blockout Room & Boxes (so user can toggle Step 1 ↔ Step 8!)
(function buildBlockoutStage() {
  const bFloor = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.w, 0.16, ROOM.d),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  bFloor.position.set(0, -0.08, 0);
  blockoutRoot.add(bFloor);

  const bGrid = new THREE.GridHelper(12, 12, 0x475569, 0x334155);
  bGrid.scale.set(1, 1, ROOM.d / ROOM.w);
  bGrid.position.set(0, 0.005, 0);
  blockoutRoot.add(bGrid);

  const bWallMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const bw = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w + 0.3, ROOM.h, 0.2), bWallMat);
  bw.position.set(0, ROOM.h / 2, -ROOM.d / 2 - 0.1);
  blockoutRoot.add(bw);
  const lw = new THREE.Mesh(new THREE.BoxGeometry(0.2, ROOM.h, ROOM.d), bWallMat);
  lw.position.set(-ROOM.w / 2 - 0.1, ROOM.h / 2, 0);
  blockoutRoot.add(lw);
})();

// Instantiate both Step 8 High-Poly & Step 1 Blockout + Labels + Selection Rings
const labelMap = new Map();

EQUIPMENT.forEach((item) => {
  // Final High-Poly model
  const model = BUILDERS[item.id]();
  tagClickable(model, item.id, clickableFinal);
  finalRoot.add(model);
  finalGroupById.set(item.id, model);

  // Subtle floor selection halo ring
  const ringRadius = Math.max(item.size[0], item.size[2]) * 0.56;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius - 0.07, ringRadius, 36),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(item.pos[0], 0.015, item.pos[2]);
  ring.visible = false;
  finalRoot.add(ring);
  selectionRings.set(item.id, ring);

  // Step 1 Blockout box
  const bGroup = new THREE.Group();
  bGroup.position.set(...item.pos);
  const bGeom = new THREE.BoxGeometry(...item.size);
  const bMesh = new THREE.Mesh(bGeom, new THREE.MeshLambertMaterial({ color: item.color }));
  bMesh.userData.equipId = item.id;
  bGroup.add(bMesh);
  const bEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(bGeom),
    new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55 })
  );
  bGroup.add(bEdges);
  blockoutRoot.add(bGroup);
  clickableBlockout.push(bMesh);
  blockoutEntryById.set(item.id, { mesh: bMesh, edges: bEdges });

  // Floating 3D HTML Label
  const tag = document.createElement('div');
  tag.className = 'lab-tag';
  tag.innerHTML = `<span class="dot" style="background:${item.hex}"></span>${item.name}`;
  labelsLayer.appendChild(tag);
  labelMap.set(item.id, {
    el: tag,
    anchor: new THREE.Vector3(item.pos[0], item.labelY, item.pos[2])
  });
});

// ============================================================================
// 8. Step 7: Particle Systems (Exhaust Airflow / Gas Leak / Fire & Extinguisher)
// ============================================================================

function makeSoftParticleTexture(innerColor, outerColor) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.5, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const texAir = makeSoftParticleTexture('rgba(110, 231, 183, 1)', 'rgba(16, 185, 129, 0.35)');
const texGas = makeSoftParticleTexture('rgba(255, 255, 255, 0.92)', 'rgba(254, 215, 170, 0.35)');
const texFire = makeSoftParticleTexture('rgba(254, 240, 138, 1)', 'rgba(239, 68, 68, 0.45)');
const texSpray = makeSoftParticleTexture('rgba(255, 255, 255, 0.95)', 'rgba(186, 230, 253, 0.4)');

// 8-A. Normal Exhaust Airflow (Fume Hood intake + upward duct + Clean Bench laminar)
const AIR_COUNT = 220;
const airPos = new Float32Array(AIR_COUNT * 3);
const airPhase = new Float32Array(AIR_COUNT);
for (let i = 0; i < AIR_COUNT; i++) airPhase[i] = Math.random();
const airGeo = new THREE.BufferGeometry();
airGeo.setAttribute('position', new THREE.BufferAttribute(airPos, 3));
const airPoints = new THREE.Points(
  airGeo,
  new THREE.PointsMaterial({
    map: texAir,
    size: 0.16,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
finalRoot.add(airPoints);

// 8-B. Gas Leak Vapor Plume (billowing from Gas Cabinet)
const LEAK_COUNT = 280;
const leakPos = new Float32Array(LEAK_COUNT * 3);
const leakLife = new Float32Array(LEAK_COUNT);
const leakVel = new Float32Array(LEAK_COUNT * 3);
function resetLeakParticle(i) {
  leakPos[i * 3] = 2.2 + (Math.random() - 0.5) * 1.4;
  leakPos[i * 3 + 1] = 1.1 + Math.random() * 1.1;
  leakPos[i * 3 + 2] = -3.45 + Math.random() * 0.15;
  leakVel[i * 3] = (Math.random() - 0.5) * 0.75;
  leakVel[i * 3 + 1] = (Math.random() - 0.35) * 0.45;
  leakVel[i * 3 + 2] = 0.45 + Math.random() * 0.85;
  leakLife[i] = Math.random();
}
for (let i = 0; i < LEAK_COUNT; i++) resetLeakParticle(i);
const leakGeo = new THREE.BufferGeometry();
leakGeo.setAttribute('position', new THREE.BufferAttribute(leakPos, 3));
const leakPoints = new THREE.Points(
  leakGeo,
  new THREE.PointsMaterial({
    map: texGas,
    size: 0.46,
    transparent: true,
    opacity: 0.62,
    depthWrite: false
  })
);
leakPoints.visible = false;
finalRoot.add(leakPoints);

// 8-C. Fire Flame + CO2/ABC Extinguisher Spray Cone
const FIRE_COUNT = 150;
const firePos = new Float32Array(FIRE_COUNT * 3);
const fireLife = new Float32Array(FIRE_COUNT);
function resetFireParticle(i) {
  firePos[i * 3] = -0.8 + (Math.random() - 0.5) * 0.65;
  firePos[i * 3 + 1] = 0.12 + Math.random() * 0.15;
  firePos[i * 3 + 2] = -3.3 + (Math.random() - 0.5) * 0.45;
  fireLife[i] = Math.random();
}
for (let i = 0; i < FIRE_COUNT; i++) resetFireParticle(i);
const fireGeo = new THREE.BufferGeometry();
fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3));
const firePoints = new THREE.Points(
  fireGeo,
  new THREE.PointsMaterial({
    map: texFire,
    size: 0.36,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
firePoints.visible = false;
finalRoot.add(firePoints);

const SPRAY_COUNT = 240;
const sprayPos = new Float32Array(SPRAY_COUNT * 3);
const sprayT = new Float32Array(SPRAY_COUNT);
const spraySpread = new Float32Array(SPRAY_COUNT * 2);
for (let i = 0; i < SPRAY_COUNT; i++) {
  sprayT[i] = Math.random();
  spraySpread[i * 2] = (Math.random() - 0.5);
  spraySpread[i * 2 + 1] = (Math.random() - 0.5);
}
const sprayGeo = new THREE.BufferGeometry();
sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
const sprayPoints = new THREE.Points(
  sprayGeo,
  new THREE.PointsMaterial({
    map: texSpray,
    size: 0.32,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  })
);
sprayPoints.visible = false;
finalRoot.add(sprayPoints);

function updateParticles(dt, elapsed) {
  // Normal exhaust & clean bench airflow
  if (airPoints.visible) {
    for (let i = 0; i < AIR_COUNT; i++) {
      airPhase[i] = (airPhase[i] + dt * 0.42) % 1;
      const t = airPhase[i];
      if (i < 150) {
        // Fume hood: enter front -> sweep back -> rise up exhaust riser
        const lane = ((i % 15) / 14 - 0.5) * 1.65;
        let x, y, z;
        if (t < 0.45) {
          const u = t / 0.45;
          x = -3.6 + lane;
          y = 1.15 + Math.sin(u * Math.PI) * 0.14;
          z = -2.85 - u * 1.15;
        } else {
          const u = (t - 0.45) / 0.55;
          x = -3.6 + lane * (1 - u * 0.85);
          y = 1.15 + u * 2.15;
          z = -4.0 + Math.sin(u * 4 + i) * 0.05;
        }
        airPos[i * 3] = x;
        airPos[i * 3 + 1] = y;
        airPos[i * 3 + 2] = z;
      } else {
        // Clean bench downward laminar curtain
        const zOff = (((i - 150) % 14) / 13 - 0.5) * 2.1;
        airPos[i * 3] = -5.15 + Math.sin(t * 3 + i) * 0.12;
        airPos[i * 3 + 1] = 1.72 - t * 0.82;
        airPos[i * 3 + 2] = -0.3 + zOff;
      }
    }
    airGeo.attributes.position.needsUpdate = true;
  }

  // Gas leak plume
  if (leakPoints.visible) {
    for (let i = 0; i < LEAK_COUNT; i++) {
      leakLife[i] += dt * 0.36;
      if (leakLife[i] >= 1) {
        resetLeakParticle(i);
        leakLife[i] = 0;
      } else {
        leakPos[i * 3] += (leakVel[i * 3] + Math.sin(elapsed * 2 + i) * 0.2) * dt;
        leakPos[i * 3 + 1] += leakVel[i * 3 + 1] * dt;
        leakPos[i * 3 + 2] += leakVel[i * 3 + 2] * dt;
      }
    }
    leakGeo.attributes.position.needsUpdate = true;
  }

  // Fire & Extinguisher discharge
  if (firePoints.visible) {
    for (let i = 0; i < FIRE_COUNT; i++) {
      fireLife[i] += dt * 1.15;
      if (fireLife[i] >= 1) {
        resetFireParticle(i);
        fireLife[i] = 0;
      } else {
        firePos[i * 3] += Math.sin(elapsed * 8 + i) * 0.22 * dt;
        firePos[i * 3 + 1] += 1.35 * dt;
        firePos[i * 3 + 2] += Math.cos(elapsed * 6 + i) * 0.18 * dt;
      }
    }
    fireGeo.attributes.position.needsUpdate = true;

    // Extinguisher spray cone from (-0.8, 0.45, -3.25) targeted from front-right nozzle
    const sx = 1.8, sy = 0.95, sz = -0.8;
    const tx = -0.8, ty = 0.45, tz = -3.25;
    for (let i = 0; i < SPRAY_COUNT; i++) {
      sprayT[i] = (sprayT[i] + dt * 1.45) % 1;
      const u = sprayT[i];
      const cone = 0.05 + u * 0.72;
      sprayPos[i * 3] = sx + (tx - sx) * u + spraySpread[i * 2] * cone;
      sprayPos[i * 3 + 1] = sy + (ty - sy) * u + spraySpread[i * 2 + 1] * cone * 0.65 - u * u * 0.18;
      sprayPos[i * 3 + 2] = sz + (tz - sz) * u + spraySpread[i * 2] * cone * 0.5;
    }
    sprayGeo.attributes.position.needsUpdate = true;
  }
}

// ============================================================================
// 9. UI State: Scenarios · Mode (Step 1 vs Step 8) · Quality · EHS Checklists
// ============================================================================

const STORAGE_KEY = 'cleanroom_lab3d_checklist_v1';
let checkState = {};
try {
  checkState = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
} catch {
  checkState = {};
}

let currentScenario = 'normal';
let highQuality = true;
let showBlockout = false;
let labelsVisible = true;
let selectedId = 'fume-hood';
let activeTab = 'overview';
let camAnim = null;

function saveChecks() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(checkState)); } catch {}
}

function getTotalChecklistStats() {
  let total = 0;
  let checked = 0;
  EQUIPMENT.forEach((eq) => {
    eq.checklist.forEach((_, idx) => {
      total++;
      if (checkState[`${eq.id}:${idx}`]) checked++;
    });
  });
  return { total, checked, pct: total ? Math.round((checked / total) * 100) : 0 };
}

function updateGlobalCheckBadge() {
  const { checked, total, pct } = getTotalChecklistStats();
  const el = document.getElementById('global-check-stat');
  if (el) el.textContent = `점검 완료 ${checked}/${total} (${pct}%)`;
}

function animateCameraTo(posArr, targetArr) {
  camAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...posArr),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...targetArr),
    t: 0
  };
}

function setScenario(id) {
  currentScenario = id;
  const sc = SCENARIOS[id] || SCENARIOS.normal;

  document.querySelectorAll('.sim-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.sim === id);
  });

  const banner = document.getElementById('sim-banner');
  banner.className = `sim-banner tone-${sc.tone}`;
  document.getElementById('sim-badge').textContent = sc.badge;
  document.getElementById('sim-title').textContent = sc.bannerTitle;
  document.getElementById('sim-desc').textContent = sc.bannerDesc;
  document.getElementById('sim-ppm').textContent = sc.ppm;

  airPoints.visible = (id === 'normal');
  leakPoints.visible = (id === 'leak');
  firePoints.visible = (id === 'fire');
  sprayPoints.visible = (id === 'fire');

  gasLcd.draw(id === 'leak' ? '18.4 ppm' : id === 'fire' ? '3.2 ppm' : '0.0 ppm', id === 'leak');

  if (id === 'leak') {
    animateCameraTo([4.4, 2.8, 0.9], [2.0, 1.55, -3.7]);
    selectEquipment('gas-cabinet', false);
  } else if (id === 'fire') {
    animateCameraTo([3.4, 2.6, 1.4], [-0.4, 0.95, -3.1]);
    selectEquipment('extinguisher-exit', false);
  } else {
    animateCameraTo(CAM_PRESETS.overview.pos, CAM_PRESETS.overview.target);
  }
}

function setRenderMode(isBlockout) {
  showBlockout = isBlockout;
  finalRoot.visible = !isBlockout;
  blockoutRoot.visible = isBlockout;
  scene.fog.density = isBlockout ? 0.0 : 0.018;

  const btn = document.getElementById('toggle-compare');
  btn.textContent = isBlockout ? 'STEP 1 블록아웃 보는 중 → STEP 8 보기' : 'STEP 1 색 상자 비교하기';
  btn.classList.toggle('active', isBlockout);

  document.getElementById('header-step-pill').textContent = isBlockout
    ? 'STEP 1 / 8 · 색 상자 비교 모드'
    : 'STEP 8 / 8 · 최종 디지털 트윈';

  document.querySelectorAll('.step-chip').forEach((chip, idx) => {
    chip.classList.toggle('done', !isBlockout && idx < 7);
    chip.classList.toggle('active', isBlockout ? idx === 0 : idx === 7);
  });
}

function setQualityMode(isHigh) {
  highQuality = isHigh;
  floorReflector.visible = isHigh;
  epoxyFloorMat.opacity = isHigh ? 0.80 : 1.0;
  renderer.setPixelRatio(isHigh ? Math.min(window.devicePixelRatio, 2) : 1);
  const btn = document.getElementById('toggle-quality');
  btn.textContent = isHigh ? '고화질 (반사+발광)' : '경량 모드 (고속)';
  btn.classList.toggle('active', isHigh);
}

// ============================================================================
// 10. Inspector Panel Rendering (개요·법규 / MSDS·위험요인 / 일상 점검표)
// ============================================================================

const equipListEl = document.getElementById('equip-list');

function renderInspector() {
  const item = EQUIPMENT.find((e) => e.id === selectedId) || EQUIPMENT[0];
  document.getElementById('detail-cat').textContent = `${item.category} · ${item.en}`;
  document.getElementById('detail-title').textContent = item.name;
  document.getElementById('detail-zone').textContent = item.zone;

  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === activeTab);
  });

  const body = document.getElementById('tab-content');
  if (activeTab === 'overview') {
    body.innerHTML = `
      <p class="panel-desc">${item.summary}</p>
      <div class="info-block">
        <div class="info-head">적용 법규 · 안전 기준</div>
        <ul class="law-list">
          ${item.laws.map((l) => `<li>${l}</li>`).join('')}
        </ul>
      </div>
    `;
  } else if (activeTab === 'msds') {
    body.innerHTML = `
      <div class="info-block">
        <div class="info-head">관련 취급 물질 / 대상</div>
        <div class="pill-wrap">
          ${item.msds.chemicals.map((c) => `<span class="chem-pill">${c}</span>`).join('')}
        </div>
      </div>
      <div class="info-block">
        <div class="info-head">GHS · 핵심 안전 키워드</div>
        <div class="pill-wrap">
          ${item.msds.ghs.map((g) => `<span class="ghs-pill">${g}</span>`).join('')}
        </div>
      </div>
      <div class="info-block warn">
        <div class="info-head">현장 취급·대응 주의사항</div>
        <p class="panel-desc">${item.msds.precaution}</p>
      </div>
    `;
  } else {
    const doneCount = item.checklist.filter((_, i) => checkState[`${item.id}:${i}`]).length;
    body.innerHTML = `
      <div class="check-header">
        <span>일상 점검 항목 (${doneCount}/${item.checklist.length})</span>
        <button class="mini-reset" id="reset-equip-checks" type="button">초기화</button>
      </div>
      <div class="check-list">
        ${item.checklist.map((text, idx) => {
          const key = `${item.id}:${idx}`;
          const checked = !!checkState[key];
          return `
            <label class="check-row ${checked ? 'checked' : ''}">
              <input type="checkbox" data-check-key="${key}" ${checked ? 'checked' : ''} />
              <span>${text}</span>
            </label>
          `;
        }).join('')}
      </div>
    `;
    body.querySelectorAll('input[data-check-key]').forEach((cb) => {
      cb.addEventListener('change', () => {
        checkState[cb.dataset.checkKey] = cb.checked;
        saveChecks();
        updateGlobalCheckBadge();
        renderInspector();
        renderEquipList();
      });
    });
    const resetBtn = document.getElementById('reset-equip-checks');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        item.checklist.forEach((_, idx) => { delete checkState[`${item.id}:${idx}`]; });
        saveChecks();
        updateGlobalCheckBadge();
        renderInspector();
        renderEquipList();
      });
    }
  }
}

function renderEquipList() {
  equipListEl.innerHTML = '';
  EQUIPMENT.forEach((item) => {
    const doneCount = item.checklist.filter((_, i) => checkState[`${item.id}:${i}`]).length;
    const btn = document.createElement('button');
    btn.className = `equip-item ${item.id === selectedId ? 'active' : ''}`;
    btn.dataset.id = item.id;
    btn.innerHTML = `
      <span class="equip-swatch" style="background:${item.hex}"></span>
      <span class="equip-meta">
        <b>${item.name}</b>
        <small>${item.category}</small>
      </span>
      <span class="equip-prog ${doneCount === item.checklist.length ? 'done' : ''}">${doneCount}/${item.checklist.length}</span>
    `;
    btn.addEventListener('click', () => selectEquipment(item.id, true));
    equipListEl.appendChild(btn);
  });
}

function selectEquipment(id, focusCamera = false) {
  selectedId = id;
  selectionRings.forEach((ring, key) => { ring.visible = (key === id); });
  blockoutEntryById.forEach(({ mesh, edges }, key) => {
    const isSel = key === id;
    mesh.material.emissive = new THREE.Color(isSel ? 0x1e3a5f : 0x000000);
    edges.material.color.setHex(isSel ? 0x34d399 : 0xf8fafc);
  });
  labelMap.forEach(({ el }, key) => {
    el.classList.toggle('selected', key === id);
  });
  renderEquipList();
  renderInspector();

  const item = EQUIPMENT.find((e) => e.id === id);
  if (focusCamera && item && item.camera) {
    document.querySelectorAll('.cam-btn[data-cam]').forEach((b) => b.classList.remove('active'));
    animateCameraTo(item.camera.pos, item.camera.target);
  }
}

// Wire UI Controls
document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = CAM_PRESETS[btn.dataset.cam];
    if (!preset) return;
    document.querySelectorAll('.cam-btn[data-cam]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    animateCameraTo(preset.pos, preset.target);
  });
});

document.querySelectorAll('.sim-btn').forEach((btn) => {
  btn.addEventListener('click', () => setScenario(btn.dataset.sim));
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    renderInspector();
  });
});

document.getElementById('toggle-labels').addEventListener('click', (e) => {
  labelsVisible = !labelsVisible;
  labelsLayer.classList.toggle('labels-hidden', !labelsVisible);
  e.currentTarget.textContent = labelsVisible ? '라벨 켜짐' : '라벨 꺼짐';
});

document.getElementById('toggle-compare').addEventListener('click', () => {
  setRenderMode(!showBlockout);
});

document.getElementById('toggle-quality').addEventListener('click', () => {
  setQualityMode(!highQuality);
});

// Raycasting Click to Select Facility
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
  camAnim = null;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const targets = showBlockout ? clickableBlockout : clickableFinal;
  const hits = raycaster.intersectObjects(targets, false);
  if (hits.length > 0 && hits[0].object.userData.equipId) {
    selectEquipment(hits[0].object.userData.equipId, false);
  }
});

// Resize
function handleResize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
}
window.addEventListener('resize', handleResize);

// Floating Labels Projection
const projVec = new THREE.Vector3();
function updateLabels() {
  if (!labelsVisible) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  labelMap.forEach(({ el, anchor }) => {
    projVec.copy(anchor).project(camera);
    if (projVec.z > 1) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'inline-flex';
    el.style.left = `${(projVec.x * 0.5 + 0.5) * w}px`;
    el.style.top = `${(-projVec.y * 0.5 + 0.5) * h}px`;
  });
}

// ============================================================================
// 11. Animation Loop (Emissive Strobe · Particles · Post-Processing Render)
// ============================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + 0.055);
    const ease = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (camAnim.t >= 1) camAnim = null;
  }

  // Dynamic Emissive Beacons (Step 6)
  if (gasDetectorGreenDome && gasDetectorRedDome) {
    if (currentScenario === 'leak') {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 11);
      gasDetectorRedDome.material.emissiveIntensity = 1.2 + pulse * 3.8;
      gasDetectorGreenDome.material.emissiveIntensity = 0.15;
      alarmLight.color.setHex(0xff2244);
      alarmLight.intensity = 0.8 + pulse * 3.4;
    } else if (currentScenario === 'fire') {
      const flicker = 0.5 + 0.5 * Math.sin(elapsed * 18);
      gasDetectorRedDome.material.emissiveIntensity = 0.6 + flicker * 1.4;
      gasDetectorGreenDome.material.emissiveIntensity = 0.6;
      alarmLight.color.setHex(0xf59e0b);
      alarmLight.intensity = 1.2;
      fireLight.intensity = 2.0 + flicker * 1.8;
    } else {
      gasDetectorGreenDome.material.emissiveIntensity = 2.1;
      gasDetectorRedDome.material.emissiveIntensity = 0.15;
      alarmLight.color.setHex(0x10b981);
      alarmLight.intensity = 0.85;
      fireLight.intensity = 0;
    }
  }

  if (xrfActiveBeacon) {
    xrfActiveBeacon.material.emissiveIntensity = 1.5 + Math.sin(elapsed * 3.2) * 0.6;
  }

  // Rotate selected floor halo subtly
  const activeRing = selectionRings.get(selectedId);
  if (activeRing && activeRing.visible) {
    activeRing.material.opacity = 0.55 + Math.sin(elapsed * 4) * 0.3;
  }

  updateParticles(dt, elapsed);
  controls.update();

  if (highQuality && !showBlockout) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
  updateLabels();
}

// Boot
updateGlobalCheckBadge();
selectEquipment('fume-hood', false);
setRenderMode(false);
setQualityMode(true);
setScenario('normal');
animate();
