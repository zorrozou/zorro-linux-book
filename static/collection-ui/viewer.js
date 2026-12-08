import * as THREE from 'three';
import { NURBSSurface } from './vendor/addons/curves/NURBSSurface.js';

/* ---------------- 参数 ---------------- */
const stage = document.getElementById('stage');
const panEnabled = document.body.dataset.format === 'handscroll';
const artAspect = Number(document.body.dataset.aspect);
const PLANE_ASPECT = 2.6;
const REPEAT_X = panEnabled ? PLANE_ASPECT / artAspect : 1;   // 窗口占全卷比例
const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;

const PLANE_H = panEnabled ? 12.8 / PLANE_ASPECT : 12.8;
const PLANE_W = panEnabled ? 12.8 : PLANE_H * artAspect;    // 横卷构图
const rowPoints = isMobile ? 28 : 36;
const columnPoints = isMobile ? 13 : 17;
const CP_W = panEnabled ? rowPoints : columnPoints;           // 控制点（横）
const CP_H = panEnabled ? columnPoints : rowPoints;           // 控制点（纵）
const SUBD = isMobile ? 3 : 4;             // NURBS 渲染细分倍数
const NURB_DEGREE = 2;
const BORDER_LOCK = 2;                     // 边缘锁定行列数（边界固定）
const DRAG_DEPTH = 2.2;                    // 拖拽平面渐进深度
const Z_MIN = -3.5, Z_MAX = 3.5;           // 控制点 z 防穿模
const DAMP = 0.98;
const NUM_MOUSE_SPRINGS = 2;
const SHADOWS = !isMobile;

/* ---------------- 质点 / 弹簧（参考 softest-article） ---------------- */
const _goalDelta = new THREE.Vector3();
class Point extends THREE.Vector3 {
  constructor(x, y, z) {
    super(x, y, z);
    this.goal = new THREE.Vector3(x, y, z);
    this.velocity = new THREE.Vector3();
    this.locked = false;
    this.goalWeight = 0;
  }
  update(damp = 0.97) {
    if (this.locked) {
      this.velocity.set(0, 0, 0);
      this.copy(this.goal);
    } else {
      this.add(this.velocity);
      this.velocity.multiplyScalar(damp);
      _goalDelta.copy(this).sub(this.goal).multiplyScalar(-this.goalWeight);
      this.velocity.add(_goalDelta);
    }
  }
}

const _springDelta = new THREE.Vector3();
const _dampForce = new THREE.Vector3();
class Spring {
  constructor(a, b, strength = 0.05, damping = 0) {
    this.a = a; this.b = b;
    this.strength = strength; this.damping = damping;
    this.restLength = a.distanceTo(b);
  }
  update(damp = 0.999) {
    _springDelta.copy(this.a).sub(this.b);
    const len = _springDelta.length();
    if (len < 0.0001) return;
    const deltaLength = len - this.restLength;
    const dir = _springDelta.normalize();
    const forceMag = deltaLength * -this.strength * damp;
    let dampMag = 0;
    if (this.damping > 0) {
      _dampForce.copy(this.a.velocity).sub(this.b.velocity);
      dampMag = -this.damping * _dampForce.dot(dir);
    }
    _springDelta.copy(dir).multiplyScalar(forceMag + dampMag);
    if (!this.a.locked) this.a.velocity.add(_springDelta);
    if (!this.b.locked) this.b.velocity.sub(_springDelta);
  }
}

/* 拖拽约束：保留相对鼠标的初始偏移，远拖不收拢成尖端 */
const _dragDelta = new THREE.Vector3();
class DragSpring {
  constructor(anchor, point, strength = 0.065) {
    this.a = anchor; this.b = point;
    this.offset = point.clone().sub(anchor);
    this.strength = strength;
  }
  update() {
    _dragDelta.copy(this.a).add(this.offset).sub(this.b);
    const distance = _dragDelta.length();
    if (distance < 0.0001) return;
    const force = Math.min(distance * this.strength, 0.20);
    this.b.velocity.add(_dragDelta.multiplyScalar(force / distance));
  }
}

/* ---------------- 渲染器 / 场景 / 相机 ---------------- */
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, stencil: false, powerPreference: 'high-performance' });
renderer.domElement.setAttribute("aria-hidden", "true");
renderer.domElement.addEventListener('webglcontextlost', () => window.dispatchEvent(new Event('art-unavailable')));
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.75 : 2));
renderer.setSize(stage.clientWidth, stage.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.useLegacyLights = true;
if (SHADOWS) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, stage.clientWidth / stage.clientHeight, 0.1, 100);
scene.add(camera);

/* ---------------- 灯光 ---------------- */
const spot = new THREE.SpotLight(0xfff6e8, 1.05);
spot.position.set(-3.5, 9, 16);
spot.angle = 0.65;
spot.penumbra = 0.45;
if (SHADOWS) {
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.camera.near = 5;
  spot.shadow.camera.far = 50;
  spot.shadow.bias = 0.0003;
  spot.shadow.normalBias = 0.02;
}
scene.add(spot, spot.target);
scene.add(new THREE.HemisphereLight(0xf7f1e4, 0x4c463c, 0.85));
const fill = new THREE.DirectionalLight(0xdfe8ff, 0.32);
fill.position.set(4, -2, 6);
scene.add(fill);

/* ---------------- 织纹 bump ---------------- */
function makeWeaveTexture() {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const warp = Math.sin(x * Math.PI / 3.1) * 0.5 + 0.5;
    const weft = Math.sin(y * Math.PI / 3.1) * 0.5 + 0.5;
    const n = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    const v = 110 + (warp + weft - 1) * 46 + (Math.abs(n) * 14 - 7);
    const i = (y * S + x) * 4;
    img.data[i] = img.data[i+1] = img.data[i+2] = Math.max(0, Math.min(255, v));
    img.data[i+3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(panEnabled ? 20 : 9, panEnabled ? 9 : 20);
  return t;
}

/* ---------------- 纹理与材质 ---------------- */
const loader = new THREE.TextureLoader();
const TEX_FILE = isMobile ? './assets/painting_mobile.jpg' : './assets/painting.jpg';
const paintingTex = loader.load(TEX_FILE, () => {
  document.getElementById('loading').hidden = true;
  stage.classList.add('interactive');
  stage.setAttribute('aria-describedby', 'stage-hint');
  if (panEnabled) {
    stage.tabIndex = 0;
    document.querySelector('.pan-tools').hidden = false;
  }
  renderer.render(scene, camera);
}, undefined, () => window.dispatchEvent(new Event('art-unavailable')));
paintingTex.colorSpace = THREE.SRGBColorSpace;
paintingTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
if (panEnabled) paintingTex.wrapS = THREE.RepeatWrapping;
paintingTex.repeat.set(REPEAT_X, 1);
const roughTex = loader.load('./assets/roughness.jpg');
if (panEnabled) roughTex.wrapS = THREE.RepeatWrapping;
roughTex.repeat.set(REPEAT_X, 1);
const weave = makeWeaveTexture();

const matParams = {
  map: paintingTex,
  roughnessMap: roughTex,
  roughness: 1.0,
  metalness: 0.0,
  bumpMap: weave,
  bumpScale: 0.0035,
};
const material = isMobile
  ? new THREE.MeshStandardMaterial(matParams)
  : new THREE.MeshPhysicalMaterial({
      ...matParams,
      sheen: 0.55,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xfff3dd),
      specularIntensity: 0.9,
    });
/* 法线 z 分量伪 AO：凹陷/陡折处自动变暗 */
material.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <aomap_fragment>',
    `#include <aomap_fragment>
    float cavityAO = smoothstep(0.0, 0.85, vNormal.z);
    reflectedLight.directDiffuse *= mix(0.55, 1.0, cavityAO);
    reflectedLight.indirectDiffuse *= mix(0.6, 1.0, cavityAO);`
  );
};

/* ---------------- 控制点与弹簧网 ---------------- */
const controlGeo = new THREE.PlaneGeometry(PLANE_W, PLANE_H, CP_W - 1, CP_H - 1);
const controlPos = controlGeo.attributes.position;
const pts = [];
for (let u = 0; u < CP_W; u++) {
  pts[u] = [];
  for (let v = 0; v < CP_H; v++) {
    const idx = v * CP_W + u;
    const p = new Point(controlPos.getX(idx), controlPos.getY(idx), controlPos.getZ(idx));
    pts[u][v] = p;
    if (u < BORDER_LOCK || v < BORDER_LOCK || u >= CP_W - BORDER_LOCK || v >= CP_H - BORDER_LOCK) {
      p.locked = true;
    }
  }
}

const springs = [];
function addSpring(a, b, s, d) { springs.push(new Spring(a, b, s, d)); }
const STRUCT_S = 0.05, STRUCT_D = 0.008;
const SHEAR_S = 0.035, SHEAR_D = 0.008;
const BEND_S = 0.035, BEND_D = 0.008;

for (let u = 1; u < CP_W - 1; u++) for (let v = 1; v < CP_H - 1; v++) {
  addSpring(pts[u][v], pts[u-1][v], STRUCT_S, STRUCT_D);
  addSpring(pts[u][v], pts[u][v-1], STRUCT_S, STRUCT_D);
  addSpring(pts[u][v], pts[u-1][v-1], SHEAR_S, SHEAR_D);
}
for (let u = 0; u < CP_W; u++) for (let v = 0; v < CP_H; v++) {
  if (u + 2 < CP_W && !pts[u][v].locked && !pts[u+2][v].locked) addSpring(pts[u][v], pts[u+2][v], BEND_S, BEND_D);
  if (v + 2 < CP_H && !pts[u][v].locked && !pts[u][v+2].locked) addSpring(pts[u][v], pts[u][v+2], BEND_S, BEND_D);
}

/* ---------------- NURBS 曲面 ---------------- */
function generateKnots(n, degree) {
  const knots = [];
  for (let i = 0; i <= degree; i++) knots.push(0);
  for (let i = 1; i <= n - degree - 1; i++) knots.push(i);
  const max = n - degree;
  for (let i = 0; i <= degree; i++) knots.push(max);
  return knots;
}
const controlPoints = [];
for (let u = 0; u < CP_W; u++) {
  controlPoints[u] = [];
  for (let v = 0; v < CP_H; v++) {
    const p = pts[u][v];
    controlPoints[u][v] = new THREE.Vector4(p.x, p.y, p.z, 1);
  }
}
const nurbsSurface = new NURBSSurface(
  NURB_DEGREE, NURB_DEGREE,
  generateKnots(CP_W, NURB_DEGREE), generateKnots(CP_H, NURB_DEGREE),
  controlPoints
);

const surfGeo = new THREE.PlaneGeometry(PLANE_W, PLANE_H, CP_W * SUBD, CP_H * SUBD);
const _uvAttr = surfGeo.attributes.uv;
const nurbsUVs = new Array(_uvAttr.count);
for (let i = 0; i < _uvAttr.count; i++) nurbsUVs[i] = [_uvAttr.getX(i), 1 - _uvAttr.getY(i)];

const cloth = new THREE.Mesh(surfGeo, material);
cloth.frustumCulled = false;
if (SHADOWS) { cloth.castShadow = true; cloth.receiveShadow = true; }
scene.add(cloth);

/* ---------------- 交互 ---------------- */
const mousePlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.01);
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const dragPoint = new Point();
const _worldPoint = new THREE.Vector3();
const mouseSprings = [];
const releaseSprings = [];
let MOUSE_DOWN = false;
let activePointer = null;
let touchPan = null;
let isSettled = false, settledFrames = 0;
const SETTLE_THRESHOLD = 0.00001, SETTLE_FRAMES = 30;
const RELEASE_KICK = 0.045, RELEASE_DECAY = 0.9, RELEASE_GOAL_WEIGHT = 0.014;

function setMouse(e) {
  const rect = stage.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function addMouseSprings(e) {
  mousePlane.constant = 0.01;
  setMouse(e);
  raycaster.setFromCamera(mouse, camera);
  if (!raycaster.ray.intersectPlane(mousePlane, _worldPoint)) return false;
  cloth.worldToLocal(_worldPoint);
  dragPoint.copy(_worldPoint);
  const candidates = [];
  for (let u = 0; u < CP_W; u++) for (let v = 0; v < CP_H; v++) {
    const p = pts[u][v];
    if (!p.locked) { p.tempDist = p.distanceToSquared(dragPoint); candidates.push(p); }
  }
  candidates.sort((a, b) => a.tempDist - b.tempDist);
  for (let i = 0; i < NUM_MOUSE_SPRINGS && i < candidates.length; i++)
    mouseSprings.push(new DragSpring(dragPoint, candidates[i]));
  return true;
}

function removeMouseSprings() {
  for (const ms of mouseSprings) {
    const pt = ms.b;
    if (!pt.locked) {
      pt.goalWeight = RELEASE_GOAL_WEIGHT;
      releaseSprings.push({ point: pt, strength: RELEASE_KICK });
    }
  }
  mouseSprings.length = 0;
}

stage.addEventListener('pointerdown', (e) => {
  if (!stage.classList.contains('interactive') || activePointer !== null || e.button !== 0) return;
  if (panEnabled && e.pointerType === 'touch' && touchMode.getAttribute('aria-pressed') === 'false') {
    setAutoPan(false);
    touchPan = { x: e.clientX, offset: panTarget };
  } else {
    if (!addMouseSprings(e)) return;
    stage.classList.add('dragging');
    MOUSE_DOWN = true;
    isSettled = false;
    settledFrames = 0;
  }
  activePointer = e.pointerId;
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointer) return;
  if (touchPan) {
    const distance = (e.clientX - touchPan.x) / Math.max(stage.clientWidth, 1);
    setPanTarget(touchPan.offset - distance * paintingTex.repeat.x);
  } else if (MOUSE_DOWN) {
    setMouse(e);
  }
});
function endDrag(e) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  touchPan = null;
  MOUSE_DOWN = false;
  removeMouseSprings();
  stage.classList.remove('dragging');
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('lostpointercapture', endDrag);
stage.addEventListener('contextmenu', (e) => {
  if (stage.classList.contains('interactive')) e.preventDefault();
});

// Slide along the painted surface independently of dragging the cloth.
let travel = 1 - REPEAT_X;
let panTarget = travel;
let panCurrent = travel;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.getElementById('play-scroll');
const position = document.getElementById('scroll-position');
const touchMode = document.getElementById('touch-mode');
let autoPan = !motion.matches;
function setAutoPan(on) {
  autoPan = on;
  toggle.setAttribute('aria-pressed', String(on));
  toggle.textContent = on ? '暂停展卷' : '自动展卷';
}
function setPanTarget(offset) {
  panTarget = THREE.MathUtils.clamp(offset, 0, travel);
  const progress = Math.round((1 - panTarget / travel) * 1000);
  const percent = `${Math.round(progress / 10)}%`;
  if (position.valueAsNumber !== progress) position.value = String(progress);
  if (position.getAttribute('aria-valuetext') !== percent) position.setAttribute('aria-valuetext', percent);
}
if (panEnabled) {
  setAutoPan(autoPan);
  toggle.addEventListener('click', () => setAutoPan(!autoPan));
  motion.addEventListener('change', () => {
    if (motion.matches) setAutoPan(false);
  });
  touchMode.addEventListener('click', () => {
    const dragCloth = touchMode.getAttribute('aria-pressed') === 'false';
    touchMode.setAttribute('aria-pressed', String(dragCloth));
    if (dragCloth) setAutoPan(false);
    document.querySelector('.touch-hint').textContent = dragCloth
      ? '拖动画面体验回弹，再点「拖拽绢面」可继续滑动展卷。'
      : '左右滑动展卷，点「拖拽绢面」可体验回弹。';
  });
  position.addEventListener('input', () => {
    setAutoPan(false);
    setPanTarget(travel * (1 - position.valueAsNumber / 1000));
  });
  stage.addEventListener('wheel', event => {
    if (!stage.classList.contains('interactive') || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    setAutoPan(false);
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    setPanTarget(panTarget - delta * 0.00035);
  }, {passive: false});
  stage.addEventListener('keydown', event => {
    const offset = {
      ArrowLeft: panTarget - paintingTex.repeat.x * 0.25,
      ArrowRight: panTarget + paintingTex.repeat.x * 0.25,
      Home: travel,
      End: 0,
    }[event.key];
    if (offset === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    setAutoPan(false);
    setPanTarget(offset);
  });
}
/* ---------------- 相机自适应 ---------------- */
function fitCamera() {
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const winA = stage.clientWidth / stage.clientHeight;
  // A portrait phone shows a narrower part of the handscroll, preserving a useful
  // image height. Panning still spans the artwork from end to end.
  const portraitStage = stage.clientWidth < 680 && stage.clientWidth < stage.clientHeight;
  const visibleWidth = panEnabled && portraitStage ? PLANE_H * 1.08 : PLANE_W;
  cloth.scale.x = visibleWidth / PLANE_W;
  if (panEnabled) {
    const repeat = visibleWidth / PLANE_H / artAspect;
    const newTravel = 1 - repeat;
    panCurrent = panCurrent / travel * newTravel;
    panTarget = panTarget / travel * newTravel;
    travel = newTravel;
    paintingTex.repeat.x = roughTex.repeat.x = repeat;
  }
  const planeA = visibleWidth / PLANE_H;
  let dist;
  if (winA <= planeA) dist = (visibleWidth / 2) / (Math.tan(halfFov) * winA);
  else dist = PLANE_H / (2 * Math.tan(halfFov));
  camera.position.set(0, 0, dist * 1.04);
  camera.lookAt(0, 0, 0);
}
fitCamera();
function onResize() {
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  fitCamera();
  isSettled = false; settledFrames = 0;
}
new ResizeObserver(onResize).observe(stage);

/* ---------------- 主循环 ---------------- */
const target = new THREE.Vector3();
function update() {
  if (panEnabled) {
    if (autoPan && !MOUSE_DOWN) {
      const next = panTarget - .006 * lastDt;
      if (next < 0) panCurrent = travel;
      setPanTarget(next < 0 ? travel : next);
    }
    panCurrent += (panTarget - panCurrent) * Math.min(1, lastDt * 5);
    paintingTex.offset.x = panCurrent;
    roughTex.offset.x = panCurrent;
  }
  if (isSettled && !MOUSE_DOWN) {
    if (panEnabled) renderer.render(scene, camera);
    return;
  }

  if (MOUSE_DOWN) {
    raycaster.setFromCamera(mouse, camera);
    if (raycaster.ray.intersectPlane(mousePlane, _worldPoint)) {
      cloth.worldToLocal(_worldPoint);
      dragPoint.copy(_worldPoint);
    }
    mousePlane.constant = THREE.MathUtils.lerp(mousePlane.constant, DRAG_DEPTH, 0.06); // 深度渐进
  }

  for (let i = 0; i < springs.length; i++) springs[i].update(DAMP);
  for (let i = 0; i < mouseSprings.length; i++) mouseSprings[i].update();

  for (let i = releaseSprings.length - 1; i >= 0; i--) {
    const rs = releaseSprings[i];
    if (rs.point.distanceToSquared(rs.point.goal) < 0.0001 && rs.point.velocity.lengthSq() < 0.000001) {
      rs.point.copy(rs.point.goal);
      rs.point.velocity.set(0, 0, 0);
      rs.point.goalWeight = 0;
      releaseSprings.splice(i, 1);
      continue;
    }
    _goalDelta.copy(rs.point.goal).sub(rs.point).multiplyScalar(rs.strength);
    rs.point.velocity.add(_goalDelta);
    rs.strength *= RELEASE_DECAY;
    if (rs.strength < 0.001) rs.strength = 0;
  }

  for (let u = 0; u < CP_W; u++) for (let v = 0; v < CP_H; v++) {
    const pt = pts[u][v];
    if (!pt.locked) {
      pt.update(DAMP);
      if (pt.z < Z_MIN) { pt.z = Z_MIN; if (pt.velocity.z < 0) pt.velocity.z = 0; }
      if (pt.z > Z_MAX) { pt.z = Z_MAX; if (pt.velocity.z > 0) pt.velocity.z = 0; }
    }
  }

  let maxVelSq = 0;
  for (let u = 0; u < CP_W; u++) for (let v = 0; v < CP_H; v++) {
    const pt = pts[u][v];
    if (!pt.locked) { const s = pt.velocity.lengthSq(); if (s > maxVelSq) maxVelSq = s; }
    nurbsSurface.controlPoints[u][v].set(pt.x, pt.y, pt.z, 1);
  }

  if (maxVelSq < SETTLE_THRESHOLD && !MOUSE_DOWN) {
    if (++settledFrames >= SETTLE_FRAMES) { isSettled = true; return; }
  } else { settledFrames = 0; isSettled = false; }

  const posArr = surfGeo.attributes.position.array;
  for (let i = 0; i < nurbsUVs.length; i++) {
    nurbsSurface.getPoint(nurbsUVs[i][0], nurbsUVs[i][1], target);
    const i3 = i * 3;
    posArr[i3] = target.x; posArr[i3+1] = target.y; posArr[i3+2] = target.z;
  }
  surfGeo.attributes.position.needsUpdate = true;
  surfGeo.computeVertexNormals();
}

let lastDt = 1 / 60, lastT = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  lastDt = Math.min((now - lastT) / 1000, 1 / 20) || 1 / 60;
  lastT = now;
  if (document.hidden) return;
  update();
  if (!isSettled) renderer.render(scene, camera);
}
requestAnimationFrame(animate);
