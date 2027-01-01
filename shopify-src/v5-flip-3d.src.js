/* The two products in 3D for the Reset and Relax section (section v5-flip). Brought in by v5-flip.js when the section is near.
   This is the readable source. shopify/assets/v5-flip-3d.js is made from it: one small file instead of five, see shopify-src/README.md.
   Inhaler: v5-inhaler.glb. Lotion: v5-lotion.glb, front of the label facing +Z.
   Both float over the scene. The inhaler rolls out to the left while the lotion rolls in from the right. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const FOV = 24;

/* soft studio light for the reflections, drawn once */
function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x8d8578);
  const box = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(0xffffff, 7, 2.2, 7, -5, 1.5, 3.2); box(0xfff3d6, 4, 1.4, 7, 5.5, 1, 2); box(0xffffff, 3, 8, 8, 0, 7, 0); box(0x4a3b2a, 1, 14, 14, 0, -5, 0);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .03).texture; pm.dispose(); return t;
}

function shade() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "rgba(8,0,11,.62)"); g.addColorStop(.5, "rgba(8,0,11,.3)"); g.addColorStop(1, "rgba(8,0,11,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
}

/* files: one promise of bytes per product. The product on screen (first) is set up at once; the other follows when its file is there.
   ready(i) is called as each one can be seen */
async function create(canvas, files, first, ready) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  const load = async (i) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await files[i], "");
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
  scene.environment = studio(renderer); scene.environmentIntensity = .9;
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-2, 3, 4); scene.add(key);

  /* any model -> 1 unit tall, centred, standing on y = 0 */
  const stand = (m) => {
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), h = b.max.y - b.min.y, g = new THREE.Group();
    m.position.x -= c.x; m.position.y -= b.min.y; m.position.z -= c.z; g.add(m); g.scale.setScalar(1 / h); g.userData.wide = (b.max.x - b.min.x) / h; return g;
  };
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mat = shade(), items = [];
  async function add(i) {
    const model = (await load(i)).scene;
    /* keeps the lotion's print dark, not washed out by reflections */
    if (i === 1) model.traverse((o) => { if (o.material && o.material.map) { o.material.map.anisotropy = sharp; o.material.roughness = .6; o.material.envMapIntensity = .7; } });
    const m = stand(model), slot = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(); spin.add(m); tilt.add(spin); slot.add(tilt);
    const w = m.userData.wide, sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, w * .62), mat); sh.rotation.x = -Math.PI / 2 + .35; sh.position.y = .002; sh.renderOrder = -1; slot.add(sh);
    /* prepared before it is shown, so nothing stutters the first time it slides in */
    await renderer.compileAsync(slot, cam, scene).catch(() => {});
    slot.traverse((o) => { if (o.material) for (const k in o.material) if (o.material[k] && o.material[k].isTexture) renderer.initTexture(o.material[k]); });
    scene.add(slot); items[i] = { slot, tilt, spin, shadow: sh }; ready(i);
  }
  let W = 0, H = 0;
  function size() {
    const r = canvas.getBoundingClientRect(); if (!r.width || (r.width === W && r.height === H)) return;
    W = r.width; H = r.height; renderer.setSize(W, H, false);
    /* one unit is one pixel where the front product stands */
    const d = H / 2 / Math.tan(FOV * Math.PI / 360); cam.aspect = W / H; cam.position.set(0, 0, d); cam.updateProjectionMatrix();
  }
  /* s: t 0 = inhaler in the middle, 1 = lotion; x = middle, y = where the products hang, ground = where the shadow falls, in pixels;
     tall = heights in pixels; go = how far they slide; now = seconds, for the floating; lean = small turn from scrolling and dragging */
  function draw(s) {
    size(); if (!W) return;
    items.forEach((o, i) => { /* skips a product that is still on its way */
      const off = i - s.t; /* 0 = in the middle, -1 = gone to the left, 1 = waiting on the right */
      o.slot.visible = Math.abs(off) < .985; if (!o.slot.visible) return;
      const k = s.tall[i], f = s.still ? 0 : Math.sin(s.now * 1.5 + i * 2), hop = Math.sin(Math.min(1, Math.abs(off)) * Math.PI) * .1;
      o.slot.position.set(s.x - W / 2 + off * s.go, H / 2 - s.ground, 0);
      o.slot.scale.setScalar(k);
      o.tilt.position.y = (s.ground - s.y) / k + f * .022 + hop;
      o.tilt.rotation.set(.08 + (s.still ? 0 : Math.sin(s.now * 1.1) * .03), 0, -off * .5 + (s.still ? 0 : Math.sin(s.now * .9 + i) * .05));
      o.spin.rotation.y = off * Math.PI * 2 + s.lean + (s.still ? 0 : Math.sin(s.now * .7) * .32);
      o.shadow.scale.setScalar(.82 - f * .07 - hop * 2);
    });
    renderer.render(scene, cam);
  }
  await add(first); add(1 - first).catch((e) => console.warn("second 3D product did not load", e));
  return { draw };
}

window.YFlip3D = { create };
window.dispatchEvent(new Event("yflip3d-ready"));
