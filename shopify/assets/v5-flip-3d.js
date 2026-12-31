/* The two products in 3D for the Reset and Relax section (section v5-flip). Brought in by v5-flip.js when the section is near.
   Inhaler: v5-inhaler.glb. Lotion: shape measured from the front photo, label unwrapped from the front, side and back photos (v5-lotion-label.webp).
   Both stand on a turntable: as it turns, one goes round the back and the other comes to the front, each spinning on the way. */
import * as THREE from "./v5-three.module.min.js";
import { GLTFLoader } from "./v5-gltf-loader.js";
import { MeshoptDecoder } from "./v5-meshopt.js";

const base = new URL(".", import.meta.url).href;
const FOV = 24;

/* photo pixels -> 1 unit tall, standing on y = 0 */
const PX = 1205, BOTTOM = 1238;
const P = (r, y) => new THREE.Vector2(r / PX, (BOTTOM - y) / PX);

function bottle(label, aniso) {
  const g = new THREE.Group();
  label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = aniso; label.wrapS = THREE.RepeatWrapping;
  const yellow = [[0, 1238], [60, 1237], [84, 1230], [104, 1221], [123, 1209], [138.5, 1185], [151, 1161], [161, 1137], [169, 1113], [174, 1089], [177.5, 1062], [178.5, 1035], [178.5, 720], [178.5, 411], [177.5, 398], [172, 385], [160, 375], [143, 368], [130, 362], [108, 355], [90, 352]].map((p) => P(p[0], p[1]));
  const body = new THREE.LatheGeometry(yellow, 72);
  const pos = body.attributes.position, uv = body.attributes.uv, top = (BOTTOM - 352) / PX;
  for (let i = 0; i < pos.count; i++) uv.setY(i, pos.getY(i) / top);
  body.rotateY(Math.PI); /* middle of the label faces the camera */
  g.add(new THREE.Mesh(body, new THREE.MeshPhysicalMaterial({ map: label, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 })));

  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0a0c, roughness: .3, clearcoat: .8, clearcoatRoughness: .15 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 354], [92.5, 354], [92.5, 152], [89, 147], [0, 147]].map((p) => P(p[0], p[1])), 56), black));
  /* pump head: a little narrower, its top slopes down to the spout */
  const head = new THREE.LatheGeometry([[0, 149], [76, 149], [77, 128], [79, 122], [79, 60], [76, 50], [68, 45], [0, 45]].map((p) => P(p[0], p[1])), 56), hp = head.attributes.position;
  const low = (BOTTOM - 100) / PX;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) > low) hp.setY(i, hp.getY(i) + hp.getX(i) * .17);
  head.computeVertexNormals();
  g.add(new THREE.Mesh(head, black));
  const spout = new THREE.Mesh(new THREE.CapsuleGeometry(15 / PX, 22 / PX, 6, 16), black);
  spout.rotation.z = Math.PI / 2 + .12; spout.position.set(-74 / PX, (BOTTOM - 84) / PX, 0); g.add(spout);
  return g;
}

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
  const [gltf, label] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base + "v5-inhaler.glb"),
    new THREE.TextureLoader().loadAsync(base + "v5-lotion-label.webp")
  ]);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
  scene.environment = studio(renderer); scene.environmentIntensity = .9;
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-2, 3, 4); scene.add(key);

  const jar = gltf.scene, b = new THREE.Box3().setFromObject(jar), c = b.getCenter(new THREE.Vector3()), h = b.max.y - b.min.y;
  jar.position.set(-c.x, -b.min.y, -c.z); const jarBox = new THREE.Group(); jarBox.add(jar); jarBox.scale.setScalar(1 / h);
  const jarWide = (b.max.x - b.min.x) / h;
  const mat = shade();
  const items = [jarBox, bottle(label, renderer.capabilities.getMaxAnisotropy())].map((m, i) => {
    const slot = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(); spin.add(m); tilt.add(spin); slot.add(tilt);
    const w = i ? .31 : jarWide, sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, w * .62), mat); sh.rotation.x = -Math.PI / 2 + .35; sh.position.y = .002; sh.renderOrder = -1; slot.add(sh);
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
