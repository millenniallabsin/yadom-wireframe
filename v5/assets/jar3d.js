/* Real-time 3D jar (three.js + yadom-inhaler.glb, meshopt + WebP compressed). Smooth, slow turn; drag to spin.
   Usage from any script: YJar.mount(canvas) -> { start(), stop() } */
import * as THREE from "three";
import { GLTFLoader } from "./vendor/three/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./vendor/three/jsm/libs/meshopt_decoder.module.js";

const base = new URL(".", import.meta.url).href;
let gltfPromise = null;
function loadModel() {
  if (!gltfPromise) gltfPromise = new Promise((res, rej) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(base + "3d/yadom-inhaler.glb", res, undefined, rej));
  return gltfPromise;
}

function mount(canvas, opts) {
  opts = Object.assign({ speed: 0.45, tilt: 0.12 }, opts || {});
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a3a, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff1c2, 1.4); rim.position.set(3, 2, -3); scene.add(rim);
  const pivot = new THREE.Group(); scene.add(pivot);
  let model = null, running = false, raf = 0, last = 0, angle = 0.4, vel = 0, drag = false, lx = 0;

  loadModel().then((g) => {
    model = g.scene.clone(true);
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const s = 1 / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(s);
    model.position.copy(ctr).multiplyScalar(-s);  /* centre after scaling */
    pivot.add(model);
    pivot.rotation.x = opts.tilt;
    camera.position.set(0, 0.05, 2.9);
    camera.lookAt(0, 0, 0);
    resize(); render();
    canvas.dispatchEvent(new CustomEvent("jar-ready"));
  }).catch((e) => console.warn("3D jar failed to load", e));

  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  function render() { renderer.render(scene, camera); }
  function loop(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (!drag) { if (Math.abs(vel) > 0.001) { angle += vel; vel *= 0.94; } else if (!reduce) angle += opts.speed * dt; }
    pivot.rotation.y = angle;
    render();
    raf = requestAnimationFrame(loop);
  }
  canvas.addEventListener("pointerdown", (e) => { drag = true; lx = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!drag) return; const d = (e.clientX - lx) * 0.012; lx = e.clientX; angle += d; vel = d; });
  const up = () => { drag = false; }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  window.addEventListener("resize", () => { resize(); if (!running) render(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { resize(); if (!running) render(); }).observe(canvas);
  return {
    start() { if (running) return; running = true; resize(); last = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); }
  };
}

window.YJar = { mount };
window.dispatchEvent(new Event("yjar-ready"));
