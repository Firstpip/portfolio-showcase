/* 3D 보기 — three.js(MIT, 로컬 파일) + 얼굴 모델 LeePerrySmith.glb(CC BY 3.0, 로컬 파일). 외부 요청 없음.
 * 좌우 −45°~+45°에서 멈춘다. 디자인 상담에서 고른 눈썹·입술을 얼굴 표면에 붙여 함께 돌린다.
 */
import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';

// 모델 정면(직교 투영 100px = 1단위, 900×900) 화면에서 잰 기준점. 사진 기준점과 같은 형식(y 아래로 증가).
const LM3 = {
  brR: { h: [416, 252], p: [376, 241], t: [336, 254] },
  brL: { h: [459, 252], p: [499, 241], t: [539, 254] },
  lip: { cR: [399, 410], cL: [467, 410], ut: [433, 399], m: [433, 410], lb: [433, 423] }
};
const toW = (p) => new THREE.Vector2((p[0] - 450) / 100, (450 - p[1]) / 100);
const FACE_X = -0.14; // 얼굴 중심선(모델 좌표) — 회전축을 얼굴 가운데로

let gltfCache = null;

export function mount(el, opts) {
  const SIZE = 417;
  let ready = false, ctrl = null;
  let disposed = false, angle = opts.angle || 0, design = opts.design, styles = opts.styles, show = Object.assign({}, opts.show);
  el.innerHTML = '';
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (e) {
    el.innerHTML = '<div class="fallback"><img src="' + opts.fallbackPhoto + '" alt="" width="160"><p>이 기기에서는 3D를 표시할 수 없습니다</p></div>';
    return { setAngle() {}, setDesign() {}, dispose() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(SIZE, SIZE);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  el.appendChild(renderer.domElement);
  const loading = document.createElement('div'); loading.className = 'loading'; loading.textContent = '3D 모델 불러오는 중…'; el.appendChild(loading);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  camera.position.set(0, 1.7, 16.5);
  camera.lookAt(0, 1.35, 0);
  scene.add(new THREE.HemisphereLight(0xfff6f0, 0x8a7a70, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-4, 6, 9); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe9dc, 0.8); fill.position.set(6, 1, 6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.6); rim.position.set(0, 4, -8); scene.add(rim);

  const pivot = new THREE.Group(); scene.add(pivot);
  const head = new THREE.Group(); pivot.add(head);
  let headMesh = null; const decals = new THREE.Group(); head.add(decals);

  function draw() { if (!disposed) renderer.render(scene, camera); }
  function apply() { pivot.rotation.y = THREE.MathUtils.degToRad(angle); draw(); }

  function surfaceGeometry(pts2d) {
    // 2D 윤곽(사진 기준점 형식) → 얼굴 정면 투영 → 표면에 붙인 얇은 막
    // 윤곽만으로 삼각형을 만들면 긴 삼각형이 피부 안으로 파고들어 줄무늬가 생기므로 2단계로 잘게 나눈 뒤 표면에 붙인다
    const shape = new THREE.Shape(pts2d.map((p) => toW(p)));
    let tris = [];
    const sg = new THREE.ShapeGeometry(shape, 1).toNonIndexed(), sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i += 3) tris.push([[sp.getX(i), sp.getY(i)], [sp.getX(i + 1), sp.getY(i + 1)], [sp.getX(i + 2), sp.getY(i + 2)]]);
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (let lv = 0; lv < 2; lv++) {
      const nt = [];
      tris.forEach(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nt.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); });
      tris = nt;
    }
    const target = faceMesh || headMesh, ray = new THREE.Raycaster(), o = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, -1), cache = new Map();
    const project = (p) => {
      const k = p[0].toFixed(4) + ',' + p[1].toFixed(4);
      if (cache.has(k)) return cache.get(k);
      o.set(p[0], p[1], 10); ray.set(o, dir);
      const hit = ray.intersectObject(target, false)[0];
      let r;
      if (hit) { const n = hit.face ? hit.face.normal.clone().transformDirection(target.matrixWorld) : new THREE.Vector3(0, 0, 1); const q = hit.point.clone().addScaledVector(n, 0.016); r = [q.x, q.y, q.z, n.x, n.y, n.z]; }
      else r = [p[0], p[1], 2.3, 0, 0, 1];
      cache.set(k, r); return r;
    };
    const pos = new Float32Array(tris.length * 9), nor = new Float32Array(tris.length * 9);
    tris.forEach((t, i) => t.forEach((p, j) => { const r = project(p), b = (i * 3 + j) * 3; pos[b] = r[0]; pos[b + 1] = r[1]; pos[b + 2] = r[2]; nor[b] = r[3]; nor[b + 1] = r[4]; nor[b + 2] = r[5]; }));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return geo;
  }
  // 얼굴 앞쪽 삼각형만 모은 레이캐스트용 메시(장면에는 넣지 않음)
  let faceMesh = null;
  function buildFaceMesh(mesh) {
    const g = mesh.geometry, P = g.attributes.position, idx = g.index.array, ind = [];
    const inR = (i) => Math.abs(P.getX(i)) < 1.9 && P.getY(i) > -0.9 && P.getY(i) < 3.0 && P.getZ(i) > 0.6;
    for (let t = 0; t < idx.length; t += 3) if (inR(idx[t]) && inR(idx[t + 1]) && inR(idx[t + 2])) ind.push(idx[t], idx[t + 1], idx[t + 2]);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', P); fg.setIndex(ind);
    faceMesh = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    faceMesh.matrixAutoUpdate = false; faceMesh.matrixWorld.copy(mesh.matrixWorld);
  }
  // 각도별 비교 사진(작은 PNG). 현재 각도는 되돌린다.
  function snapshots(angles, size) {
    if (!headMesh || disposed) return [];
    const out = [], c = document.createElement('canvas'); c.width = c.height = size; const cx = c.getContext('2d');
    const keep = pivot.rotation.y;
    angles.forEach((a) => { pivot.rotation.y = THREE.MathUtils.degToRad(a); renderer.render(scene, camera); cx.clearRect(0, 0, size, size); cx.drawImage(renderer.domElement, 0, 0, size, size); out.push(c.toDataURL('image/png')); });
    pivot.rotation.y = keep; draw(); return out;
  }
  function find(id) { return styles.find((s) => s.id === id) || null; }
  function rebuildDecals() {
    if (!headMesh) return;
    while (decals.children.length) { const c = decals.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    const saveRot = pivot.rotation.y; pivot.rotation.y = 0; pivot.updateMatrixWorld(true);
    const bs = find(design.browStyleId), ls = find(design.lipStyleId);
    const DFm = window.DF;
    if (bs && show.brow) {
      ['R', 'L'].forEach((sd) => {
        const g = DFm.browPoly(sd === 'R' ? L3.brR : L3.brL, bs.shape, design.brow[sd]);
        const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(design.browColor), roughness: 0.95, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
        const m = new THREE.Mesh(surfaceGeometry(g.pts), mat); m.position.x -= 0; decals.add(m);
      });
    }
    if (ls && show.lip) {
      const lp = DFm.lipPaths(L3.lip, ls.shape, design.lip.R, design.lip.L);
      [lp.upper, lp.lower].forEach((d) => {
        const pts = pathToPoints(d);
        const op = ls.shape === 'natural' ? 0.55 : ls.shape === 'gradient' ? 0.72 : 0.85;
        const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(design.lipColor), roughness: ls.shape === 'glossy' ? 0.35 : 0.7, side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
        decals.add(new THREE.Mesh(surfaceGeometry(pts), mat));
      });
    }
    pivot.rotation.y = saveRot; draw();
  }
  // SVG 경로(M/L/C/Q/Z, 절대 좌표) → 점 배열
  function pathToPoints(d) {
    const tok = d.match(/[MLCQZ]|-?\d*\.?\d+/g), pts = []; let i = 0, cmd = '', cx = 0, cy = 0;
    const n = () => parseFloat(tok[i++]);
    while (i < tok.length) {
      if (/[MLCQZ]/.test(tok[i])) cmd = tok[i++];
      if (cmd === 'Z') break;
      if (cmd === 'M' || cmd === 'L') { cx = n(); cy = n(); pts.push([cx, cy]); }
      else if (cmd === 'C') { const x1 = n(), y1 = n(), x2 = n(), y2 = n(), x = n(), y = n(); for (let t = 1; t <= 10; t++) { const s = t / 10, a = 1 - s; pts.push([a * a * a * cx + 3 * a * a * s * x1 + 3 * a * s * s * x2 + s * s * s * x, a * a * a * cy + 3 * a * a * s * y1 + 3 * a * s * s * y2 + s * s * s * y]); } cx = x; cy = y; }
      else if (cmd === 'Q') { const x1 = n(), y1 = n(), x = n(), y = n(); for (let t = 1; t <= 8; t++) { const s = t / 8, a = 1 - s; pts.push([a * a * cx + 2 * a * s * x1 + s * s * x, a * a * cy + 2 * a * s * y1 + s * s * y]); } cx = x; cy = y; }
    }
    return pts;
  }

  function onModel(gltf) {
    if (disposed) return;
    const src = gltf.scene.clone(true);
    src.traverse((o) => {
      if (o.isMesh) {
        o.material = new THREE.MeshStandardMaterial({ color: 0xf0d2bf, roughness: 0.55, metalness: 0 });
        if (!headMesh) headMesh = o;
      }
    });
    src.position.x = -FACE_X;
    head.add(src);
    head.position.set(0, 0, 0);
    pivot.updateMatrixWorld(true);
    // 기준점 좌표도 같은 이동을 따르도록 decals는 head 안, 모델 이동만큼 보정
    decals.position.x = 0;
    loading.remove();
    rebuildDecals(); apply();
    ready = true; if (opts.onReady) opts.onReady(ctrl);
  }
  // 모델을 얼굴 중심으로 옮겼으므로 레이캐스트용 기준점도 옮긴다(원본 LM3는 그대로 둠)
  const shift = (p) => [p[0] - FACE_X * 100, p[1]];
  const L3 = {
    brR: { h: shift(LM3.brR.h), p: shift(LM3.brR.p), t: shift(LM3.brR.t) },
    brL: { h: shift(LM3.brL.h), p: shift(LM3.brL.p), t: shift(LM3.brL.t) },
    lip: { cR: shift(LM3.lip.cR), cL: shift(LM3.lip.cL), ut: shift(LM3.lip.ut), m: shift(LM3.lip.m), lb: shift(LM3.lip.lb) }
  };

  if (gltfCache) Promise.resolve().then(() => onModel(gltfCache));
  else new GLTFLoader().load('assets/models/LeePerrySmith.glb', (g) => { gltfCache = g; onModel(g); }, undefined, () => {
    if (disposed) return; loading.textContent = '이 기기에서는 3D를 표시할 수 없습니다';
  });

  // 끌어서 돌리기
  let dragging = false, lastX = 0;
  const cv = renderer.domElement;
  const down = (e) => { dragging = true; lastX = e.clientX; try { el.setPointerCapture(e.pointerId); } catch (_) { } };
  const move = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX;
    const na = Math.max(-45, Math.min(45, angle + dx * 0.4));
    if (Math.round(na) !== Math.round(angle) || na !== angle) { angle = na; apply(); opts.onAngle && opts.onAngle(Math.round(angle)); }
  };
  const up = () => { dragging = false; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  draw();

  ctrl = {
    snapshots, isReady: () => ready,
    setAngle(a) { angle = Math.max(-45, Math.min(45, a)); apply(); },
    setDesign(d, s, sh) { design = d; styles = s; show = Object.assign({}, sh); rebuildDecals(); },
    dispose() {
      disposed = true;
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      while (decals.children.length) { const c = decals.children.pop(); c.geometry.dispose(); c.material.dispose(); }
      renderer.dispose(); try { renderer.forceContextLoss(); } catch (_) { }
    }
  };
  return ctrl;
}
