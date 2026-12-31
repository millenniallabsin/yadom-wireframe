/* The two products in 3D for the Reset and Relax section (section v5-flip). Brought in by v5-flip.js when the section is near.
   Inhaler: v5-inhaler.glb. Lotion: v5-lotion.glb, front of the label facing +Z.
   Both stand on a turntable: as it turns, one goes round the back and the other comes to the front, each spinning on the way. */
import * as THREE from "./v5-three.module.min.js";
import { GLTFLoader } from "./v5-gltf-loader.js";
import { MeshoptDecoder } from "./v5-meshopt.js";

const base = new URL(".", import.meta.url).href;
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

async function create(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  const load = (f) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base + f);
  const [gltf, lotion] = await Promise.all([
    load("v5-inhaler.glb"),
    load("v5-lotion.glb")
  ]);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
  scene.environment = studio(renderer); scene.environmentIntensity = .9;
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-2, 3, 4); scene.add(key);

  /* any model -> 1 unit tall, centred, standing on y = 0 */
  const stand = (m) => {
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), h = b.max.y - b.min.y, g = new THREE.Group();
    m.position.x -= c.x; m.position.y -= b.min.y; m.position.z -= c.z; g.add(m); g.scale.setScalar(1 / h); g.userData.wide = (b.max.x - b.min.x) / h; return g;
  };
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  lotion.scene.traverse((o) => { if (o.material && o.material.map) { o.material.map.anisotropy = sharp; o.material.roughness = .6; o.material.envMapIntensity = .7; } /* keeps the print dark, not washed out by reflections */ });
  const mat = shade();
  const items = [stand(gltf.scene), stand(lotion.scene)].map((m, i) => {
    const slot = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(); spin.add(m); tilt.add(spin); slot.add(tilt);
    const w = m.userData.wide, sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, w * .62), mat); sh.rotation.x = -Math.PI / 2 + .35; sh.position.y = .002; sh.renderOrder = -1; slot.add(sh);
    scene.add(slot); return { slot, tilt, spin };
  });
  let W = 0, H = 0;
  function size() {
    const r = canvas.getBoundingClientRect(); if (!r.width || (r.width === W && r.height === H)) return;
    W = r.width; H = r.height; renderer.setSize(W, H, false);
    /* one unit is one pixel where the front product stands */
    const d = H / 2 / Math.tan(FOV * Math.PI / 360); cam.aspect = W / H; cam.position.set(0, 0, d); cam.updateProjectionMatrix();
  }
  /* s: t 0 = inhaler in front, 1 = lotion; x, y = where the front one stands, in pixels; tall = heights in pixels; r = turntable; lean = small turn from scrolling and dragging; bob */
  function draw(s) {
    size(); if (!W) return;
    items.forEach((o, i) => {
      const a = (s.t - i) * Math.PI, d = (Math.cos(a) + 1) / 2; /* d 1 = in front, 0 = right at the back */
      o.slot.visible = d > .015; if (!o.slot.visible) return;
      const k = s.tall[i] * Math.min(1, d * 5) * (.55 + .45 * d), arc = Math.sin(s.t * Math.PI);
      o.slot.position.set(s.x - W / 2 - Math.sin(a) * s.r, H / 2 - s.y + (1 - d) * s.tall[i] * .3, (d - 1) * s.r * 1.1);
      o.slot.scale.setScalar(k);
      o.tilt.position.y = s.bob * .012 + arc * d * .06;
      o.tilt.rotation.set(.07, 0, Math.sin(a) * .3);
      o.spin.rotation.y = -a * 2 + s.lean;
    });
    renderer.render(scene, cam);
  }
  return { draw };
}

window.YFlip3D = { create };
window.dispatchEvent(new Event("yflip3d-ready"));
