// Построение three.js-сцены из документа.
import * as THREE from 'three';
import { app } from './state.js';
import { cubeQuads, FACE_SHADE } from './model.js';
import { sample, restHidden } from './anim.js';

const RAD = Math.PI / 180;
const INSET = 0.02;

export function cubeGeometry(c, W, H) {
  const quads = cubeQuads(c), pos = [], uv = [], col = [], idx = [], names = [];
  for (const q of quads) {
    const b = pos.length / 3, t = q.uv, sh = FACE_SHADE[q.face];
    q.pts.forEach((v) => { pos.push(...v); col.push(sh, sh, sh); });
    // края грани чуть сдвинуты внутрь (2% пикселя): иначе на самой кромке видеокарта берёт соседний пиксель текстуры,
    // и вдоль края появляется тонкая полоска чужой грани — особенно заметно на прозрачных плоскостях
    const eu = Math.sign(t[2] - t[0]) * INSET, ev = Math.sign(t[3] - t[1]) * INSET;
    const [u1, v1, u2, v2] = [(t[0] + eu) / W, 1 - (t[1] + ev) / H, (t[2] - eu) / W, 1 - (t[3] - ev) / H];
    uv.push(u1, v1, u2, v1, u2, v2, u1, v2);
    idx.push(b, b + 3, b + 2, b, b + 2, b + 1);
    names.push(q.face);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.userData.faces = names;
  g.userData.min = quads.min;
  return g;
}

export class ModelView {
  constructor() {
    this.group = new THREE.Group();
    this.objs = new Map(); this.meshes = []; this.texture = null; this.material = null; this.doc = null;
  }
  build(doc) {
    this.dispose();
    this.doc = doc;
    const tex = (this.texture = new THREE.CanvasTexture(doc.display));
    tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
    this.material = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.05, vertexColors: app.shading });
    // кубы с полупрозрачными пикселями (оболочка как у слизня) — отдельным материалом: смешиваются с тем, что за ними,
    // рисуются после непрозрачных и не закрывают собой то, что внутри
    this.glass = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.05, vertexColors: app.shading, transparent: true, depthWrite: false });
    const px = doc.img.data;
    const translucent = (c) => cubeQuads(c).some(({ uv: [u1, v1, u2, v2] }) => {
      for (let y = Math.min(v1, v2); y < Math.max(v1, v2); y++) for (let x = Math.min(u1, u2); x < Math.max(u1, u2); x++) {
        if (x < 0 || y < 0 || x >= doc.W || y >= doc.H) continue;
        const a = px[(Math.floor(y) * doc.W + Math.floor(x)) * 4 + 3];
        if (a >= 13 && a < 243) return true;
      }
      return false;
    });
    const add = (list, parentObj, po, vis) => {
      for (const n of list) {
        const v = vis && n.visible !== false;
        const g = new THREE.Group();
        g.position.set(n.origin[0] - po[0], n.origin[1] - po[1], n.origin[2] - po[2]);
        g.rotation.order = 'ZYX';
        g.rotation.set(n.rotation[0] * RAD, n.rotation[1] * RAD, n.rotation[2] * RAD);
        g.userData.base = g.rotation.clone(); g.userData.basePos = g.position.clone();
        g.userData.node = n;
        parentObj.add(g); this.objs.set(n.id, g);
        if (n.type === 'bone') { g.visible = n.visible !== false; add(n.children, g, n.origin, v); continue; }
        const glass = translucent(n);
        const mesh = new THREE.Mesh(cubeGeometry(n, doc.W, doc.H), glass ? this.glass : this.material);
        if (glass) mesh.renderOrder = 1;
        mesh.userData.cube = n; mesh.userData.pick = v;
        mesh.visible = n.visible !== false;
        g.add(mesh); this.meshes.push(mesh);
        // parentObj для куба — кость; позиция пивота относительно кости уже учтена через po
      }
    };
    add(doc.children, this.group, [0, 0, 0], true);
    this.spares = restHidden(doc);   // спрятаны в покое (см. restHidden)
  }
  /** Ставит кости в позу анимации на момент t (anim=null — исходная поза; кости, спрятанные в покое, не видны, если не showSpares). */
  applyPose(anim, t, showSpares = false) {
    for (const [id, g] of this.objs) {
      const n = g.userData.node; if (n.type !== 'bone') continue;
      g.rotation.copy(g.userData.base); g.position.copy(g.userData.basePos); g.scale.set(1, 1, 1);
      g.visible = n.visible !== false && (anim || showSpares || !this.spares?.has(id));
      const tr = anim && anim.bones[id]; if (!tr) continue;
      if (tr.scale) { const v = sample(tr.scale, t, 'scale'); g.scale.set(v[0], v[1], v[2]); }
      if (tr.rotation) { const v = sample(tr.rotation, t); g.rotation.x += v[0] * RAD; g.rotation.y += v[1] * RAD; g.rotation.z += v[2] * RAD; }
      if (tr.position) { const v = sample(tr.position, t); g.position.x += v[0]; g.position.y += v[1]; g.position.z += v[2]; }
    }
  }
  pickables() { return this.meshes.filter((m) => { if (!m.userData.pick) return false; let v = true; m.traverseAncestors((o) => { if (!o.visible) v = false; }); return v; }); }
  touch() { if (this.texture) this.texture.needsUpdate = true; }
  bounds() {
    const box = new THREE.Box3();
    this.group.updateMatrixWorld(true);
    const shown = (m) => { let v = true; m.traverseAncestors((o) => { if (!o.visible) v = false; }); return v && m.visible; };
    for (const m of this.meshes) { if (!shown(m)) continue; m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); }
    if (box.isEmpty()) box.set(new THREE.Vector3(-8, 0, -8), new THREE.Vector3(8, 16, 8));
    return box;
  }
  dispose() {
    for (const m of this.meshes) m.geometry.dispose();
    this.material?.dispose(); this.glass?.dispose(); this.texture?.dispose();
    this.group.clear(); this.objs.clear(); this.meshes = [];
  }
}
