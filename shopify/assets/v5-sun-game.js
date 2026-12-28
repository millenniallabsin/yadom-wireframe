/* Yadom sun game. Plain canvas, no libraries.
   Everything you may want to tune is in SETTINGS. */
{
const SETTINGS = {
  startSeconds: 30,
  lastSeconds: 10,            // clocks only fall when this much time, or less, is left
  clockSeconds: 5,            // what one clock is worth
  clockGap: [.8, 3],        // wait before the next clock: at first, after ten clocks
  points: { inhaler: 10, lotion: 20 },
  lose: { bomb: 4, client: 3, ping: 2, stress: 3, auto: 4 },   // seconds lost per hit
  calmSeconds: 2.5,           // slow motion after a lotion (the timer slows down too)
  inhalersToClear: 10,        // every tenth inhaler clears the sky
  fallSeconds: [3, 1.7],    // time to cross the screen: at the start, at full speed
  beatSeconds: [.42, .27],     // gap between rows of falling things: at the start, at full speed
  rampSeconds: 40,            // time until full speed
  clockHeat: .03,             // every clock caught makes everything this much faster, up to a third
  wideBeat: 1.75,             // on laptops each lane is this much calmer, as there are several
  learnSeconds: 3,            // nothing plays tricks this early
  trickShare: [.3, .6],       // how many falling things misbehave: at the start, at full speed
  surpriseEvery: [8, 11],     // seconds between big surprises
  surprises: ['Power cut', 'Traffic', 'Client storm', 'Dust storm'],
  clientMessages: ['Make the logo bigger', 'Can we hop on a call?', 'One small change', 'Need this by EOD',
    'Can we go back to the first one?', 'Make it pop', 'Final final v9?', 'Any update on this?', 'Just one more option'],
  smallMessages: ['ASAP', 'Hi', 'Ping!', '99+', 'You there?', 'Urgent', '???']
};
const C = { yellow:'#FFD300', green:'#06911B', dgreen:'#046312', red:'#BB1B1B', cream:'#FFE8A2', white:'#F7F5F5', ink:'#08000B', maroon:'#7B1E2B', dmaroon:'#571320' };
const root = document.getElementById('sun-game'), q = s => root.querySelector('[data-' + s + ']');
const cv = root.querySelector('canvas'); let g = cv.getContext('2d');
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const HEAD = '"Shoulders",Impact,sans-serif';

if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };   // older iPhones

/* ---------- Illustrations ---------- */
const S = `stroke="${C.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const line = (d, w = 1.5, c = C.ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ART = {
  inhaler: { w:104, h:128, logo:[14, 54, 76], svg:`
    <path d="M12 46q0-7 8-7h64q8 0 8 7v64q0 14-15 14H27q-15 0-15-14z" fill="${C.dgreen}" ${S}/>
    <path d="M12 51h80v60H12z" fill="${C.yellow}" ${S}/><path d="M12 105h80v6.500H12z" fill="${C.maroon}"/>
    <path d="M20 32h64v8H20z" fill="${C.dgreen}" ${S}/>
    <path d="M8 13q0-8 9-8h70q9 0 9 8v15q0 5-6 5H14q-6 0-6-5z" fill="${C.green}" ${S}/>
    ${line('M8 13.500h88', 1.8)}${[20, 31, 42, 53, 64, 75, 85].map(x => line(`M${x} 18v10`, 2)).join('')}${line('M18 9.500h26', 2.4, C.white)}` },
  lotion: { w:88, h:168, logo:[12, 86, 65], svg:`
    <path d="M28 10q0-5 6-5l26-1q10 0 9 9l-1 3H51v12H33V15z" fill="${C.ink}" ${S}/><path d="M25 27h38v24H25z" fill="${C.ink}" ${S}/>${line('M32 32v14M35 10h14', 2.2, C.white)}
    <path d="M6 66q0-15 16-16h44q16 1 16 16v78q0 20-22 20H28Q6 164 6 144z" fill="${C.yellow}" ${S}/>
    <path d="M6 68h76v74H6z" fill="${C.maroon}" ${S}/><path d="M12 136V86q0-13 32-13t32 13v50z" fill="${C.cream}"/>
    ${line('M14 150q2 7 9 8', 2.6, C.white)}` },
  clock: { w:112, h:120, svg:`
    ${line('M32 99l-9 13M80 99l9 13', 7)}
    <path d="M12 39A22 22 0 0 1 47 15z" fill="${C.yellow}" ${S}/><path d="M100 39A22 22 0 0 0 65 15z" fill="${C.yellow}" ${S}/>${line('M56 21V9M48 7h16', 5)}
    <circle cx="56" cy="65" r="43" fill="${C.red}" ${S}/><circle cx="56" cy="65" r="31" fill="${C.white}" ${S}/>
    ${[0, 3, 6, 9].map(i => { const a = i * TAU / 12; return line(`M${56 + Math.sin(a) * 22} ${65 - Math.cos(a) * 22}L${56 + Math.sin(a) * 26} ${65 - Math.cos(a) * 26}`, 4); }).join('')}
    ${line('M56 65V47M56 65l12 8', 5)}<circle cx="56" cy="65" r="4.500" fill="${C.red}"/>${line('M22 52q4-12 14-18', 3, C.white)}` },
  bomb: { w:116, h:130, svg:`
    <path d="M76 36q4-20 19-16" fill="none" stroke="${C.cream}" stroke-width="8" stroke-linecap="round"/>${line('M76 36q4-20 19-16', 4, C.maroon)}
    <path d="M98 2l4 10 11-2-6 9 8 8-11 1-1 11-8-8-10 5 4-10-8-7 11-2z" fill="${C.yellow}" stroke="${C.red}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="50" cy="80" r="46" fill="${C.ink}" stroke="${C.cream}" stroke-width="2.4"/><path d="M60 34l23 12-6 12-23-12z" fill="${C.ink}" stroke="${C.cream}" stroke-width="2.4" stroke-linejoin="round"/>
    ${line('M16 74q3-16 17-24', 4, C.white)}
    ${line('M25 70l15 8M75 70l-15 8', 5, C.red)}<circle cx="35" cy="86" r="5" fill="${C.white}"/><circle cx="65" cy="86" r="5" fill="${C.white}"/>${line('M38 106q12-11 24 0', 4, C.white)}` },
  auto: { w:172, h:128, svg:`
    <path d="M24 46Q28 10 58 8h58q18 0 26 32l6 18H22z" fill="${C.yellow}" ${S}/>
    <path d="M22 56h126l14 26q4 8 2 24H14q-6-28 8-50z" fill="${C.green}" ${S}/>
    <path d="M62 20h46v78H62z" fill="${C.ink}"/><path d="M116 20q12 2 19 32h-19z" fill="${C.white}" ${S}/><path d="M34 26q2-6 8-6h12v32H28q1-14 6-26z" fill="${C.white}" ${S}/>
    <path d="M68 90q0-28 17-28t17 28z" fill="${C.red}"/><circle cx="86" cy="48" r="12" fill="${C.cream}"/><path d="M74 46q0-12 12-12t12 12z" fill="${C.maroon}"/>${line('M96 76l14-6', 5, C.cream)}
    ${line('M20 86h36M114 86h44', 4, C.yellow)}<circle cx="157" cy="74" r="7" fill="${C.cream}" ${S}/>
    ${[40, 138].map(x => `<circle cx="${x}" cy="106" r="19" fill="${C.ink}" ${S}/><circle cx="${x}" cy="106" r="8" fill="${C.white}"/>`).join('')}` },
  stress: { w:136, h:128, svg:`
    <path d="M72 74l-28 30h19l-12 22 40-34H72l16-18z" fill="${C.yellow}" ${S}/>
    <g stroke="${C.cream}" stroke-width="5.500" stroke-linejoin="round">${'@'}</g><g fill="${C.dmaroon}">${'@'}</g>
    ${line('M20 52q0-13 13-16', 4, C.white)}
    ${line('M46 46l16 8M90 46l-16 8', 5, C.red)}<circle cx="56" cy="61" r="5" fill="${C.white}"/><circle cx="80" cy="61" r="5" fill="${C.white}"/>${line('M58 77q10-9 20 0', 4, C.white)}`.replaceAll('@', '<circle cx="32" cy="58" r="22"/><circle cx="62" cy="36" r="30"/><circle cx="98" cy="48" r="26"/><circle cx="114" cy="66" r="17"/><rect x="10" y="56" width="121" height="32" rx="16"/>') }
};

/* ---------- Background: only the Taj Mahal, the Agra Fort wall, clouds and the road.
   Flat shapes, no outlines, in a few tones of one colour, so falling things stay easy to see. ---------- */
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const blend = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const tones = (sky, deep) => ({
  sky, ray:blend(sky, deep, .28), glow:blend(sky, C.cream, .16), cloud:blend(sky, C.cream, .2), cloudHi:blend(sky, C.cream, .32),
  t1:blend(sky, C.cream, .3), t2:blend(sky, C.cream, .23), t3:blend(sky, C.cream, .16), t4:blend(sky, C.cream, .07),   // the Taj: far away, so very light
  k1:blend(sky, C.cream, .6), k2:blend(sky, C.cream, .46),
  leaf:deep, leafHi:blend(deep, sky, .35)
});
const TONES = [
  { ...tones(C.green, C.dgreen), f1:blend(C.maroon, C.red, .45), f2:C.maroon, f3:C.dmaroon, road:blend(C.dgreen, C.ink, .72) },
  { ...tones(C.maroon, C.dmaroon), f1:blend(C.dmaroon, C.maroon, .55), f2:C.dmaroon, f3:blend(C.dmaroon, C.ink, .5), road:blend(C.dmaroon, C.ink, .75) }
];
const P = (d, f) => `<path d="${d}" fill="${f}"/>`, B = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
// pointed Mughal arch: x and y are the bottom left corner
const A = (x, y, w, h, f) => P(`M${x} ${y}V${y - h + w * .62}C${x} ${y - h + w * .3} ${x + w * .28} ${y - h + w * .14} ${x + w / 2} ${y - h}C${x + w * .72} ${y - h + w * .14} ${x + w} ${y - h + w * .3} ${x + w} ${y - h + w * .62}V${y}z`, f);
// onion dome: centre x, base y, widest width, height
const dome = (x, y, w, h, f) => P(`M${x - w * .39} ${y}C${x - w * .56} ${y - h * .2} ${x - w * .56} ${y - h * .5} ${x - w * .27} ${y - h * .74}C${x - w * .1} ${y - h * .87} ${x - w * .03} ${y - h * .92} ${x} ${y - h}C${x + w * .03} ${y - h * .92} ${x + w * .1} ${y - h * .87} ${x + w * .27} ${y - h * .74}C${x + w * .56} ${y - h * .5} ${x + w * .56} ${y - h * .2} ${x + w * .39} ${y}z`, f);
const domeShade = (x, y, w, h, f) => P(`M${x + w * .39} ${y}C${x + w * .56} ${y - h * .2} ${x + w * .56} ${y - h * .5} ${x + w * .27} ${y - h * .74}C${x + w * .1} ${y - h * .87} ${x + w * .03} ${y - h * .92} ${x} ${y - h}C${x + w * .3} ${y - h * .6} ${x + w * .34} ${y - h * .3} ${x + w * .16} ${y}z`, f);
const finial = (x, y, s, f) => B(x - s * .09, y - s, s * .18, s + 1, f) + `<circle cx="${x}" cy="${y - s * .3}" r="${s * .2}" fill="${f}"/><circle cx="${x}" cy="${y - s * .66}" r="${s * .14}" fill="${f}"/>`;
const kiosk = (x, y, w, h, c) => {   // small domed pavilion standing on y
  const d = h * .5, body = h - d;
  return B(x - w * .42, y - body, w * .84, body, c.a) + [-.27, 0, .27].map(k => A(x + w * k - w * .09, y, w * .18, body * .8, c.d)).join('') + B(x - w * .54, y - body - h * .05, w * 1.08, h * .08, c.b) + dome(x, y - body - h * .04, w * .84, d, c.a) + domeShade(x, y - body - h * .04, w * .84, d, c.b) + finial(x, y - h - h * .02, h * .16, c.a);
};
function tajSVG(t) {
  const a = t.t1, b = t.t2, c = t.t3, d = t.t4, k = { a, b, d };
  const minar = (x, top, w, m) => { const y = 270, l = q => w / 2 * mix(.72, 1, q), at = q => top + (y - top) * q;
    return P(`M${x - l(0)} ${top}H${x + l(0)}L${x + l(1)} ${y}H${x - l(1)}z`, m.a) + P(`M${x + l(0) * .15} ${top}H${x + l(0)}L${x + l(1)} ${y}H${x + l(1) * .15}z`, m.b)
      + [.02, .34, .67].map(q => B(x - l(q) - 3, at(q), l(q) * 2 + 6, 4, m.a, 1) + B(x - l(q) - 1, at(q) + 4, l(q) * 2 + 2, 2.5, m.b)).join('') + kiosk(x, top + 2, w * 1.25, 30, m); };
  const far = { a:b, b:c, d };
  const niche = (x, y, w, h) => B(x - 3, y - h - 5, w + 6, h + 5, a) + A(x, y, w, h, c) + A(x + w * .2, y, w * .6, h * .62, d);
  return minar(50, 132, 10, far) + minar(310, 132, 10, far)
    + kiosk(116, 160, 36, 50, k) + kiosk(244, 160, 36, 50, k)
    + B(148, 122, 64, 28, b) + B(145, 141, 70, 5, a) + B(146, 120, 68, 5, a) + dome(180, 121, 98, 88, a) + domeShade(180, 121, 98, 88, b) + P('M168 45Q180 27 192 45Q180 40 168 45z', b) + finial(180, 34, 24, a)
    + B(74, 162, 28, 108, c) + B(258, 162, 28, 108, c) + B(100, 160, 160, 110, b)
    + B(72, 158, 30, 5, b) + B(258, 158, 30, 5, b) + B(99, 156, 162, 5, a)
    + [[81, 14], [265, 14]].map(([x, w]) => [214, 266].map(y => A(x, y, w, 38, b) + A(x + 3, y, w - 6, 26, d)).join('')).join('')
    + [[110, 24], [226, 24]].map(([x, w]) => [214, 266].map(y => niche(x, y, w, 40)).join('')).join('')
    + B(144, 142, 72, 128, a) + B(144, 138, 5, 132, a) + B(211, 138, 5, 132, a) + A(153, 270, 54, 112, c) + A(161, 270, 38, 78, b) + A(166, 270, 28, 60, d) + B(149, 148, 62, 2, b)
    + B(6, 270, 348, 6, a) + B(10, 276, 340, 24, b) + [...Array(20)].map((_, i) => A(17 + i * 16.6, 300, 10, 17, c)).join('')
    + minar(20, 100, 13, k) + minar(340, 100, 13, k);
}
const merlon = (x, y, w, h, f, slit) => P(`M${x} ${y}V${y - h * .45}C${x} ${y - h * .8} ${x + w * .3} ${y - h * .86} ${x + w / 2} ${y - h}C${x + w * .7} ${y - h * .86} ${x + w} ${y - h * .8} ${x + w} ${y - h * .45}V${y}z`, f) + B(x + w * .42, y - h * .55, w * .16, h * .34, slit);
function bastionSVG(t) {   // one round tower of the Agra Fort, 120 x 190
  const a = t.f1, b = t.f2, c = t.f3, k = { a:t.k1, b:t.k2, d:c };
  const cone = (l, r, f) => P(`M${mix(14, 106, l)} 88H${mix(14, 106, r)}L${mix(6, 114, r)} 190H${mix(6, 114, l)}z`, f);
  return kiosk(60, 66, 46, 60, k) + B(28, 64, 64, 30, b) + B(26, 60, 68, 7, a)
    + cone(0, 1, b) + cone(0, .6, a) + cone(.86, 1, c)
    + [0, 1, 2, 3, 4].map(i => merlon(9 + i * 21, 90, 18, 20, i < 3 ? a : b, c)).join('')
    + B(6, 88, 108, 6, a) + B(69, 88, 45, 6, b) + B(10, 97, 100, 3, t.k2)
    + [0, 1, 2, 3, 4].map(i => A(16.5 + i * 18.5, 138, 13, 30, c)).join('')
    + B(7, 146, 106, 4, b) + B(70, 146, 43, 4, c);
}
function wallSVG(t) {   // one repeat of the wall, 60 x 84
  const a = t.f1, b = t.f2, c = t.f3;
  return merlon(2, 22, 16.5, 18, b, c) + merlon(22, 22, 16.5, 18, b, c) + merlon(42, 22, 16.5, 18, b, c) + B(0, 21, 60, 63, b) + B(0, 21, 60, 5, a) + B(0, 30, 60, 2, c) + A(8, 72, 18, 32, c) + A(34, 72, 18, 32, c) + A(12, 72, 10, 22, b) + A(38, 72, 10, 22, b) + B(0, 76, 60, 8, c);
}
const PUFF = '<circle cx="42" cy="58" r="20"/><circle cx="76" cy="40" r="30"/><circle cx="116" cy="48" r="24"/><circle cx="146" cy="62" r="16"/><rect x="14" y="52" width="156" height="28" rx="14"/>';
const cloudSVG = t => `<defs><clipPath id="c">${PUFF}</clipPath></defs><g fill="${t.cloudHi}">${PUFF}</g><g clip-path="url(#c)"><g fill="${t.cloud}" transform="translate(9 13)">${PUFF}</g></g>`;
const SCENERY = { taj:[360, 300, tajSVG], bastion:[120, 190, bastionSVG], wall:[60, 84, wallSVG], cloud:[180, 84, cloudSVG] };
const scenery = [{}, {}];
const sprites = {}, img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
let sunRays, sunFace, redRays, redFace;
async function loadArt() {
  const K = 4, [sun, logo] = await Promise.all([img(root.dataset.sun), img(root.dataset.logo),
    document.fonts.load('900 20px "Shoulders"').catch(() => 0)]);
  await Promise.all(Object.entries(ART).map(async ([k, a]) => {
    const i = await img('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${a.w * K}" height="${a.h * K}" viewBox="0 0 ${a.w} ${a.h}">${a.svg}</svg>`));
    const c = canvas(a.w * K, a.h * K), x = c.getContext('2d');
    x.drawImage(i, 0, 0, c.width, c.height);
    if (a.logo) { const [lx, ly, lw] = a.logo; x.drawImage(logo, lx * K, ly * K, lw * K, lw * K * logo.height / logo.width); }
    sprites[k] = c;
  }));
  await Promise.all(Object.entries(SCENERY).flatMap(([k, [w, h, make]]) => TONES.map(async (t, i) => {
    const z = 4, im = await img('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * z}" height="${h * z}" viewBox="0 0 ${w} ${h}">${make(t)}</svg>`));
    const c = canvas(w * z, h * z); c.getContext('2d').drawImage(im, 0, 0); scenery[i][k] = c;
  })));
  // The brand sun, split so the rays can turn while the face stays upright
  const part = (colour, face) => {
    const c = canvas(700, 700), x = c.getContext('2d');
    x.drawImage(sun, 0, 0);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = colour; x.fillRect(0, 0, 700, 700);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(sun, 0, 0);
    x.globalCompositeOperation = face ? 'destination-in' : 'destination-out';
    x.beginPath(); x.arc(SUN.x, SUN.y, face ? SUN.r + 3 : SUN.r - 4, 0, TAU); x.fill();
    return c;
  };
  sunRays = part('#fff', false); sunFace = part('#fff', true); redRays = part(C.red, false); redFace = part(C.red, true);
}
const SUN = { x:354, y:363, r:143 };   // face circle inside sun.png

/* ---------- Scene ---------- */
let W = 0, H = 0, D = 1, scenes = [], L = {};
function layout() {   // everything is measured in u, the CSS unit --u: 1 u is 1 px on a 390 x 693 phone and on a 1244 x 700 laptop window
  const u = root.querySelector('.yg-hud').getBoundingClientRect().height / 52, wide = W >= H;
  L = { u, wide, lanes:Math.max(1, Math.round(W / u / 390)), road:34 * u, wall:38 * u, taj:(wide && H / u > 620 ? 400 : 300) * u, tajSeen:.54, cx:W / 2, top:52 * u };   // a lane is one phone width; a wide screen plays several side by side
}
function paintScene(i) {   // everything that doesn't move, painted once
  const t = TONES[i], a = scenery[i], c = canvas(W * D, H * D), x = c.getContext('2d'); x.scale(D, D); x.imageSmoothingQuality = 'high';
  const { u, road, wall, taj, tajSeen, cx } = L, ground = H - road, th = taj * 300 / 360, top = ground - wall;
  const gl = x.createRadialGradient(cx, top, 0, cx, top, taj * .95); gl.addColorStop(0, t.glow); gl.addColorStop(1, t.glow + '00');
  x.fillStyle = gl; x.fillRect(0, 0, W, ground);
  x.save(); x.beginPath(); x.rect(0, 0, W, top); x.clip(); x.drawImage(a.taj, cx - taj / 2, top - th * tajSeen, taj, th); x.restore();   // only the domes and minaret tops show
  // garden hedge between the Taj and the fort wall
  x.fillStyle = t.leaf; x.beginPath(); x.rect(0, top - 2 * u, W, 20 * u); const n = Math.ceil(W / (26 * u)) | 1, st = W / n;
  for (let k = 0; k <= n; k++) x.arc(k * st, top - 1 * u, st * .62, 0, TAU); x.fill();
  // Agra Fort: wall across the front, a tower at each edge
  const n2 = Math.max(3, Math.round(W / (32 * u))), tw = W / n2, wh = tw * 84 / 60;
  for (let k = 0; k < n2; k++) x.drawImage(a.wall, k * tw - .5, ground - wall, tw + 1, wh);
  const bw = (L.wide ? 82 : 62) * u, bh = bw * 190 / 120, out = .2;
  x.drawImage(a.bastion, -bw * out, ground - bh + 1, bw, bh); x.save(); x.translate(W + bw * out, 0); x.scale(-1, 1); x.drawImage(a.bastion, 0, ground - bh + 1, bw, bh); x.restore();
  // road with Delhi's yellow and black kerb
  const kerb = 7 * u; x.fillStyle = t.road; x.fillRect(0, ground, W, road + 1);
  const n3 = Math.ceil(W / (22 * u)) | 1, kw = W / n3; for (let k = 0; k < n3; k++) { x.fillStyle = k % 2 ? C.ink : C.yellow; x.fillRect(k * kw, ground, kw + .5, kerb); }
  const n4 = Math.ceil(W / (46 * u)) | 1, dw = W / n4; x.fillStyle = t.k1; for (let k = 0; k < n4; k++) x.fillRect(k * dw + dw * .25, ground + kerb + (road - kerb) / 2 - 1.500 * u, dw * .5, 3 * u);
  return c;
}
let sharp = 1;   // drops a little if the device can't keep up, so movement stays smooth
function resize() {
  const b = root.getBoundingClientRect(); if (!b.width || !b.height) return;
  const was = W, fx = W ? b.width / W : 1, fy = H ? b.height / H : 1;
  W = b.width; H = b.height; D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(6e6 / (W * H))) * sharp;
  cv.width = W * D; cv.height = H * D;
  layout(); scenes = [0, 1].map(i => ({ t:TONES[i], art:scenery[i], still:paintScene(i) }));
  for (const k of ['x', 'tx']) sun[k] *= fx; for (const k of ['y', 'ty']) sun[k] *= fy;
  if (was && Math.abs(fx - 1) > .1) { items = []; queue = []; G.lanes = newLanes(); }   // turned the phone or changed the window: start with a clear sky
}
const CLOUDS = [[.1, .17, .74, 5, .05, .32], [.62, .33, 1, 7, .17, .4]];   // across, down, size, drift speed, then down on the end and start screens (clear of the words)
const WIDE_CLOUDS = [[.04, .2, 1, 6, .2, .3], [.3, .42, .7, 4, .44, .46], [.58, .24, .8, 5, .26, .34], [.84, .36, 1.15, 7, .38, .42]];
function drawScene(s, t) {
  g.fillStyle = s.t.sky; g.fillRect(0, 0, W, H);
  const cx = L.cx, cy = H - L.road - L.wall, R = Math.hypot(W, H), n = 12, a0 = calmMotion ? 0 : t * .015;
  g.fillStyle = s.t.ray; g.beginPath();
  for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a + TAU / n / 2) * R, cy + Math.sin(a + TAU / n / 2) * R); }
  g.fill();
  (L.wide ? WIDE_CLOUDS : CLOUDS).forEach(([x, y, k, v, y0, y1]) => { const w = 150 * k * L.u, h = w * 84 / 180, span = W + w; g.drawImage(s.art.cloud, (x * span + (calmMotion ? 0 : t * v)) % span - w, mix(y, mix(y0, y1, G.introA), G.menuA) * H, w, h); });
  g.drawImage(s.still, 0, 0, W, H);
}

/* ---------- Sun ---------- */
const sun = { x:0, y:0, tx:0, ty:0, r:34, spin:0, hurt:0 };
const HURT = 1.2;   // seconds of blinking; nothing can hit the sun meanwhile
function drawSun() {
  const k = sun.r / SUN.r, red = sun.hurt > 0 && (calmMotion || Math.floor((HURT - sun.hurt) * 6) % 2 === 0);   // three red blinks after a hit
  g.save(); g.translate(sun.x, sun.y); g.scale(k, k);
  g.save(); g.rotate(sun.spin); g.drawImage(red ? redRays : sunRays, -SUN.x, -SUN.y); g.restore();
  g.drawImage(red ? redFace : sunFace, -SUN.x, -SUN.y); g.restore();
}

/* ---------- Falling things ---------- */
const GOOD = { inhaler:1, lotion:1, clock:1 };
let items = [], bits = [], notes = [], bubbles = new Map();
function bubble(kind, text) {   // chat bubbles are drawn once per message, then reused
  const key = kind + text; if (bubbles.has(key)) return bubbles.get(key);
  const client = kind === 'client', fs = client ? 21 : 23, c = canvas(1, 1), x = c.getContext('2d'), F = `900 ${fs}px ${HEAD}`;
  x.font = F; let lines = [text];
  if (client && x.measureText(text).width > 120) { const w = text.split(' '); let best = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(x.measureText(a).width, x.measureText(b).width); if (m < best) { best = m; lines = [a, b]; } } }
  const tw = Math.max(client ? 56 : 24, ...lines.map(l => x.measureText(l).width)), w = tw + 28, h = lines.length * fs * 1.08 + (client ? 38 : 20), K = 3;
  c.width = (w + 8) * K; c.height = (h + 18) * K; x.scale(K, K); x.translate(4, 4);
  x.beginPath(); x.roundRect(0, 0, w, h, 13); x.fillStyle = client ? C.white : C.red; x.strokeStyle = C.ink; x.lineWidth = 2; x.lineJoin = 'round';
  const p = new Path2D(); p.moveTo(18, h - 1); p.lineTo(14, h + 12); p.lineTo(34, h - 1);
  x.stroke(); x.stroke(p); x.fill(); x.fill(p);
  x.textBaseline = 'middle';
  if (client) { x.fillStyle = C.red; x.beginPath(); x.arc(19, 17, 5, 0, TAU); x.fill(); x.font = `900 15px ${HEAD}`; x.fillText('Client', 29, 18); }
  x.font = F; x.fillStyle = client ? C.ink : C.white;
  lines.forEach((l, i) => x.fillText(l, 14, (client ? 29 : 10) + fs * 1.08 * (i + .5) + 1));
  const o = { c, w:w + 8, h:h + 18 }; bubbles.set(key, o); return o;
}
function star(x, y, r, a, colour) { g.fillStyle = colour; g.beginPath(); for (let i = 0; i < 32; i++) { const q = a + i * TAU / 32, k = i % 2 ? r * .84 : r; g.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } g.fill(); }
const itemScale = () => .84 * L.u;
// Tricks. dash: hangs, then drops. home: follows the sun. zig: swings wide. blast: blows up in mid air. split: bursts into small messages. side: flies in from the edge.
const TRICKS = { bomb:['dash', 'home', 'blast', 'blast'], client:['split', 'split', 'side', 'dash'], ping:['side', 'home', 'zig'], stress:['home', 'zig', 'dash'], inhaler:['zig', 'dash'], lotion:['zig', 'dash'], clock:['zig', 'side', 'dash'] };
function spawn(type, trick, dir, at, lane) {   // at: 0 to 1 across the screen, or nothing to find a free spot (in one lane, if given)
  const s = itemScale(), o = { type, a:rnd(-.14, .14), va:rnd(-.35, .35), ph:rnd(0, 6), sway:rnd(8, 34) * s, v:rnd(.88, 1.16) };
  if (type === 'client' || type === 'ping') {
    const b = bubble(type, pick(type === 'client' ? SETTINGS.clientMessages : SETTINGS.smallMessages)); o.art = b.c; o.w = b.w * .7 * L.u; o.h = b.h * .7 * L.u; o.a *= .5; o.va *= .3;
  } else { const a = ART[type], z = s * ({ lotion:.44, inhaler:.5, clock:.54, auto:.72, bomb:.54, stress:.54 }[type]); o.art = sprites[type]; o.w = a.w * z; o.h = a.h * z; }
  const pad = o.w / 2 + 8 * L.u, lw = W / L.lanes, from = lane === undefined ? 0 : lane * lw, to = lane === undefined ? W : from + lw, near = items.filter(n => n.y < L.top + H * .22 && n.trick !== 'side'), bad = !GOOD[type]; let best = -Infinity;
  if (at !== undefined) o.x0 = clamp(at * W, pad, W - pad);
  else for (let i = 0; i < 10; i++) {
    const x = rnd(from + pad, to - pad); let d = Math.min(999, ...near.map(n => Math.abs(n.x - x) - (n.w + o.w) / 2));
    if (bad && sun.y < L.top + H * .25) d = Math.min(d, Math.abs(sun.x - x) - o.w / 2 - sun.r * 2);   // never drop trouble straight onto a sun that is up at the top
    if (d > best) { best = d; o.x0 = x; } if (d > 16 * L.u) break;
  }
  o.x = o.x0; o.y = L.top - o.h / 2 - (GOOD[type] ? 20 : 4) * L.u; o.trick = trick; o.at = rnd(.26, .48) * H; o.wait = .5;
  if (trick === 'zig') { o.sway = Math.min(W * .28, 130 * L.u); o.x0 = clamp(o.x0, o.w / 2 + o.sway * .6, W - o.w / 2 - o.sway * .6); }
  if (trick === 'side') { o.dir = dir || (Math.random() < .5 ? 1 : -1); o.y = rnd(.24, .6) * H; o.x = o.dir > 0 ? -o.w / 2 - 20 : W + o.w / 2 + 20; o.warn = type === 'auto' ? (items.some(n => n.type === 'auto') ? .01 : .9) : .45; o.va = 0; if (type === 'auto') { o.a = 0; o.y = H - L.road * .42 - o.h / 2; } }
  items.push(o); return o;
}
const blastR = () => 64 * L.u;
function drawItem(o, t) {
  if (o.warn > 0) {   // something is about to come in from this side
    const x = o.dir > 0 ? 24 * L.u : W - 24 * L.u; g.fillStyle = GOOD[o.type] ? C.cream : C.red; g.beginPath(); g.arc(x, o.y, 16 * L.u, 0, TAU); g.fill();
    g.fillStyle = GOOD[o.type] ? C.ink : C.white; g.font = `900 ${23 * L.u}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x, o.y + 1); g.textBaseline = 'alphabetic'; return;
  }
  if (o.trick === 'blast' && o.lit) { const k = 1 - o.wait / .8; g.fillStyle = C.red; g.globalAlpha = .18 + .3 * k; g.beginPath(); g.arc(o.x, o.y, blastR(), 0, TAU); g.fill(); g.globalAlpha = .9; g.beginPath(); g.arc(o.x, o.y, blastR() * k, 0, TAU); g.strokeStyle = C.white; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; }
  const clock = o.type === 'clock', R = Math.hypot(o.w, o.h) * (clock ? .6 : .53);
  if (GOOD[o.type]) star(o.x, o.y, R * (clock && !calmMotion ? 1 + Math.sin(t * 7) * .06 : 1), calmMotion ? 0 : t * (clock ? 1.4 : .5) + o.ph, clock ? C.yellow : C.cream);
  g.save(); g.translate(o.x, o.y); g.rotate(o.a); if (o.type === 'auto' && o.dir < 0) g.scale(-1, 1); if ((o.lit || o.hang) && !calmMotion) g.translate(rnd(-2, 2), rnd(-2, 2)); g.drawImage(o.art, -o.w / 2, -o.h / 2, o.w, o.h); g.restore();
  if (clock) {   // a tag that says what it is worth
    const u = L.u, x = o.x + R * .62, y = o.y + R * .66; g.fillStyle = C.ink; g.beginPath(); g.roundRect(x - 17 * u, y - 12 * u, 34 * u, 24 * u, 12 * u); g.fill();
    g.fillStyle = C.yellow; g.font = `900 ${19 * u}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+' + SETTINGS.clockSeconds, x, y + u); g.textBaseline = 'alphabetic';
  }
}
function touching(o) {   // distance from the sun's face to the item's rotated box, kinder for things you want to miss
  const c = Math.cos(-o.a), s = Math.sin(-o.a), dx = sun.x - o.x, dy = sun.y - o.y, x = dx * c - dy * s, y = dx * s + dy * c, good = GOOD[o.type], k = good ? .5 : .4;
  return Math.hypot(Math.max(Math.abs(x) - o.w * k, 0), Math.max(Math.abs(y) - o.h * k, 0)) < sun.r * (good ? 1.2 : .95);
}

/* ---------- Sound ---------- */
let ac, muted = false; try { muted = localStorage.getItem('yadom-sun-muted') === '1'; } catch {}
function tone(f, at = 0, len = .13, type = 'triangle', to = f, vol = .13) {
  if (muted || !ac) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
const SFX = {
  inhaler: () => { tone(523 + 40 * Math.min(G.combo, 10)); tone(784 + 40 * Math.min(G.combo, 10), .07); },
  lotion: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * .08, .3, 'sine')),
  clock: () => [880, 1175, 880, 1175].forEach((f, i) => tone(f, i * .06, .07, 'square', f, .05)),
  clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .06, .25)),
  bomb: () => tone(170, 0, .4, 'sawtooth', 38, .2), hit: () => tone(230, 0, .2, 'square', 110, .07),
  warn: () => { tone(420, 0, .16, 'square', 420, .05); tone(420, .22, .24, 'square', 420, .05); },
  tick: () => tone(980, 0, .04, 'square', 980, .04), beat: s => { tone(s > 5 ? 150 : 190, 0, .12, 'sine', 70, .28); if (s <= 5) tone(980, 0, .05, 'square', 980, .045); }, end: () => [523, 440, 349, 262].forEach((f, i) => tone(f, i * .16, .28))
};

/* ---------- Game ---------- */
const G = { mode:'menu', time:0, score:0, combo:0, jars:0, bottles:0, t:0, lanes:[], clockT:0, clocks:0, hot:false, hotA:0, calm:0, calmA:0, shake:0, last:'', pips:0, dark:0, darkA:0, wind:0, menuA:1, introA:1, intro:true, beat:.6 };
let best = 0; try { best = +localStorage.getItem('yadom-sun-best') || 0; } catch {}
const set = (el, v) => { if (el.textContent !== String(v)) el.textContent = v; };
const newLanes = () => Array.from({ length:L.lanes }, (_, i) => ({ t:.2 + i * .3, pattern:'' }));
function start() {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {}
  Object.assign(G, { mode:'play', time:SETTINGS.startSeconds, score:0, combo:0, jars:0, bottles:0, t:0, lanes:newLanes(), clockT:0, clocks:0, hot:false, warned:false, hotA:0, calm:0, shake:0, last:'', pips:0, eventT:rnd(7, 9), dark:0, darkA:0, wind:0, event:'', beat:G.intro ? 1.2 : .6, intro:false }); G.ready = G.beat * 3; q('how').hidden = G.beat < 1; queue = [];   // the first countdown is slower and shows how to play
  caught = [];
  Object.assign(sun, { tx:W / 2, ty:H * .48, hurt:0 });
  items = []; bits = []; notes = []; hud(); mode(); root.focus({ preventScroll:true });
}
function mode() {
  root.classList.toggle('on', G.mode === 'play'); if (G.mode !== 'play') root.classList.remove('hot'); root.classList.toggle('paused', G.mode === 'pause');
  q('panel').hidden = G.mode === 'play'; q('panel').classList.toggle('yg-menu', G.mode === 'menu'); if (G.mode !== 'play') q('how').hidden = true;
}
function pause() { if (G.mode !== 'play') return; G.mode = 'pause'; keys.clear(); drag = null; set(q('title'), 'Paused'); set(q('text'), 'Take a breath. The game will wait.'); set(q('play'), 'Keep playing'); mode(); }
function resume() { G.mode = 'play'; G.beat = .6; G.ready = 1.8;   // count down again, so nobody comes back to a bomb
  mode(); root.focus({ preventScroll:true }); }
function over() {
  G.mode = 'over'; SFX.end(); keys.clear(); drag = null; items = [];
  const fresh = G.score > best; if (fresh) { best = G.score; try { localStorage.setItem('yadom-sun-best', best); } catch {} }
  const n = (k, w) => k + '\u00a0' + w + (k === 1 ? '' : 's');
  set(q('title'), G.score + ' points'); set(q('text'), `You kept going for ${n(Math.round(G.t), 'second')}${G.clocks ? ' and caught ' + n(G.clocks, 'clock') : ''}.\n${fresh && G.score ? 'That is your best score yet.' : 'Your best score is ' + best + '.'}`);
  set(q('play'), 'Play again'); set(q('live'), 'Time is up. ' + G.score + ' points.'); mode();
  q('play').disabled = true; setTimeout(() => q('play').disabled = false, 500);
}
function hud() {
  set(q('score'), G.score); const m = Math.min(4, 1 + (G.combo / 5 | 0)); set(q('unit'), m > 1 ? 'x' + m : 'points'); q('unit').classList.toggle('yg-x', m > 1); const s = Math.ceil(G.time); set(q('time'), s); const hot = G.mode === 'play' && G.time <= SETTINGS.lastSeconds; q('timebox').classList.toggle('low', hot); root.classList.toggle('hot', hot);
  if (hot && s !== G.last && s > 0) { G.last = s; SFX.beat(s); bump(q('timebox'), false, 1.1); }
}
const note = (x, y, text, colour = C.yellow, size = 26) => notes.push({ x:clamp(x, 80 * L.u, W - 80 * L.u), y:Math.max(y, L.top + 40 * L.u), text, colour, size, l:1 });
const bump = (el, shake, big = 1.22) => { if (!calmMotion && el.animate) el.animate(shake ? [{ translate:'0' }, { translate:'-6px' }, { translate:'6px' }, { translate:'-4px' }, { translate:'0' }] : [{ scale:1 }, { scale:big }, { scale:1 }], { duration:260, easing:'ease-out' }); };
function burst(x, y, n, colours) { for (let i = 0; i < (calmMotion ? n / 3 : n); i++) { const a = rnd(0, TAU), v = rnd(60, 300) * L.u; bits.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, a:rnd(0, 6), va:rnd(-8, 8), r:rnd(4, 10) * L.u, l:1, c:pick(colours) }); } }
function hit(o) {
  const good = GOOD[o.type]; if (!good && sun.hurt > 0) return false;
  if (o.type === 'clock') { G.clocks++; G.flash = 1; caught.push({ ...o, l:1 }); if (G.clocks % 3 === 0) note(W / 2, H * .36, 'Still going', C.cream, 84); G.time += SETTINGS.clockSeconds; note(o.x, o.y, `+${SETTINGS.clockSeconds} seconds`, C.white, 28); burst(o.x, o.y, 14, [C.white, C.red, C.yellow]); SFX.clock(); }
  else if (good) {
    caught.push({ ...o, l:1 }); G.combo++; bump(q('score')); const m = Math.min(4, 1 + (G.combo / 5 | 0)), p = SETTINGS.points[o.type] * m; G.score += p; SFX[o.type]();
    note(o.x, o.y, '+' + p);
    burst(o.x, o.y, 14, o.type === 'lotion' ? [C.yellow, C.cream, C.red] : [C.yellow, C.white, C.cream]);
    if (o.type === 'lotion') { G.bottles++; G.calm = SETTINGS.calmSeconds; note(W / 2, H * .36, 'Relax', C.cream, 84); }
    else { G.jars++; if (++G.pips >= SETTINGS.inhalersToClear) { G.pips = 0; items = items.filter(n => { if (GOOD[n.type]) return true; burst(n.x, n.y, 8, [C.cream, C.yellow]); return false; }); note(W / 2, H * .36, 'Reset', C.cream, 84); SFX.clear(); } }
  } else {
    const s = SETTINGS.lose[o.type]; G.time = Math.max(0, G.time - s); G.combo = 0; bump(q('timebox'), true); sun.hurt = HURT; try { navigator.vibrate && navigator.vibrate(45); } catch {} G.shake = o.type === 'bomb' || o.type === 'auto' ? .6 : 0;
    note(sun.x, sun.y - sun.r * 2.5, `\u2212${s} seconds`, C.white, 26);
    burst(o.x, o.y, o.type === 'bomb' ? 30 : 12, [C.red, C.ink, C.yellow]); SFX[o.type === 'bomb' ? 'bomb' : 'hit']();
  }
  return true;
}
/* Things fall in short patterns, so there is always something to aim for and always a way through.
   Each pattern is a list of rows; a row is what falls together. Numbers are columns, 0 to 4. */
const trouble = () => { const r = Math.random(); return r < .32 ? 'bomb' : r < .62 ? 'client' : r < .82 ? 'ping' : 'stress'; };
const PATTERNS = {
  trail() { const c = 1 + rnd(0, 2), d = pick([-1, 1]); return [0, 1, 2, 3, 4].map(i => [['inhaler', c + d * Math.sin(i * 1.1) * 1.25], ...(i % 2 ? [[trouble(), c > 2 ? 0 : 4]] : [])]); },   // a curved line of inhalers to sweep up
  gap() { const c = Math.random() * 5 | 0, row = [0, 1, 2, 3, 4].filter(i => Math.abs(i - c) > 1); return [[[c === 0 || c === 4 ? 'lotion' : 'inhaler', c]], [], row.filter((_, i) => i % 2 === 0 || row.length < 3).map(i => ['bomb', i])]; },   // bombs across, one way through
  bait() { const c = pick([1, 2, 3]); return [[[trouble(), c - 1.15], ['lotion', c], [trouble(), c + 1.15]], [], [['inhaler', 4 - c]]]; },   // a lotion between two bad things
  rain(p) { return [...Array(5)].map(() => [[Math.random() < mix(.5, .38, p) ? 'inhaler' : trouble()], ...(Math.random() < mix(.25, .6, p) ? [[Math.random() < .3 ? 'inhaler' : trouble()]] : [])]); }
};
function nextPattern(p, k) {   // k: which lane
  const lane = G.lanes[k], name = G.t < 1 ? 'trail' : pick(Object.keys(PATTERNS).filter(n => n !== lane.pattern)), beat = mix(...SETTINGS.beatSeconds, p) * (L.wide ? SETTINGS.wideBeat : 1), rows = PATTERNS[name](p); lane.pattern = name;
  rows.forEach((row, i) => row.forEach(([type, col]) => queue.push({ t:i * beat, type, lane:k, at:col === undefined ? undefined : (k + (col + .5) / 5) / L.lanes,
    trick:G.t > SETTINGS.learnSeconds && name === 'rain' && Math.random() < mix(...SETTINGS.trickShare, p) * 1.6 ? pick(TRICKS[type]) : '' })));
  lane.t = rows.length * beat + beat * .3;
}
// The last ten seconds: one clock at a time. The first is easy; later ones are quicker, dodge about, or come with company.
function sendClock() {
  const n = G.clocks, u = L.u, pad = 100 * u, far = Math.min(W * .36, 200 * u), reach = 480 * u; let x = W / 2;
  for (let i = 0; i < 20; i++) { x = rnd(pad, W - pad); const d = Math.abs(x - sun.x); if (d > far && d < reach) break; }   // you have to go and get it
  const trick = n && Math.random() < Math.min(.75, .25 + n * .08) ? pick(TRICKS.clock) : '', o = spawn('clock', trick, 0, x / W); o.v = Math.min(1.25, .85 + n * .05);
  if (n > 1 && !trick) { o.sway = 0; for (const d of n > 4 ? [-1, 1] : [pick([-1, 1])]) { const b = spawn(n > 3 ? 'bomb' : 'ping', '', 0, .5); b.x = b.x0 = x + d * 74 * u; b.y = o.y + 6 * u; b.sway = 0; b.v = o.v; } }
}
const born = []; let queue = [];
function move(o, dt, v, slow) {
  o.ph += dt * slow; o.a += o.va * dt * slow;
  if (o.trick === 'side') { if ((o.warn -= dt) > 0) return; o.x += o.dir * dt * slow * (o.type === 'auto' ? Math.min(W / 1.25, 520 * L.u) : Math.min(W / 2, 330 * L.u)); if (o.type !== 'auto') o.y += Math.sin(o.ph * 3) * 20 * dt; return; }
  let k = 1;
  if (o.trick === 'dash' && o.y > o.at) { o.hang = o.wait > 0; o.wait -= dt * slow; k = o.wait > 0 ? .05 : 2.700; }
  if (o.trick === 'blast' && o.y > o.at && !o.done) {
    if (!o.lit) { o.lit = true; o.wait = .8; } k = .1;
    if ((o.wait -= dt * slow) <= 0) { o.gone = true; burst(o.x, o.y, 34, [C.red, C.yellow, C.white]); if (Math.hypot(sun.x - o.x, sun.y - o.y) < blastR() + sun.r * .7) hit(o); else SFX.bomb(); }
  }
  if (o.trick === 'split' && o.y > o.at) { o.gone = true; burst(o.x, o.y, 8, [C.white, C.cream]); for (const d of o.x < W * .3 ? [0, 1, 2] : o.x > W * .7 ? [-2, -1, 0] : [-1, 0, 1]) { const n = spawn('ping'); items.pop(); n.x = n.x0 = o.x; n.y = o.y; n.vx = d * rnd(130, 190) * L.u; n.v = 1.25; born.push(n); } }
  if (o.trick === 'home' && o.y < sun.y - sun.r) o.x0 += clamp(sun.x - o.x0, -1, 1) * Math.min(Math.abs(sun.x - o.x0), 80 * L.u) * dt * 1.5 * slow;
  if (GOOD[o.type]) { const dx = sun.x - o.x, dy = sun.y - o.y, d = Math.hypot(dx, dy); if (d < sun.r * 2.4 + o.w / 2) { o.x0 += dx * dt * 4; o.y += dy * dt * 4; } }   // a little pull, so near catches count
  if (o.vx) { o.x0 += o.vx * dt * slow; o.vx *= Math.exp(-dt * 1.2); }
  if (G.wind > 0) o.x0 += G.windDir * 115 * L.u * dt * slow;
  if (o.x0 < o.w / 2 && G.wind > 0) o.x0 = W - o.w / 2; else if (o.x0 > W - o.w / 2 && G.wind > 0) o.x0 = o.w / 2;   // blown off one side, back on the other
  o.y += v * o.v * k * dt; o.x = clamp(o.x0 + Math.sin(o.ph * (o.trick === 'zig' ? 2.600 : 1.7)) * o.sway, o.w / 2, W - o.w / 2);
}
function surprise() {
  const name = pick(SETTINGS.surprises.filter(n => n !== G.event)); G.event = name; note(W / 2, H * .36, name, C.cream, 84); set(q('live'), name); SFX.warn();
  if (name === 'Power cut') G.dark = 4.500;
  if (name === 'Dust storm') { G.wind = 4; G.windDir = Math.random() < .5 ? 1 : -1; }
  if (name === 'Traffic') for (let i = 0, d = Math.random() < .5 ? 1 : -1; i < (L.wide ? 8 : 5); i++) queue.push({ dir:d, t:i ? 1 + i * .9 : .1, type:'auto', trick:'side' });
  if (name === 'Client storm') {   // a flood of messages, with one clear lane to stand in
    for (let k = 0; k < L.lanes; k++) {
      const lane = 1 + (Math.random() * 3 | 0), cols = [0, 1, 2, 3, 4].filter(c => c !== lane), at = c => (k + (c + .5) / 5) / L.lanes;
      for (let i = 0; i < 9; i++) queue.push({ t:.7 + i * .24 + k * .08, type:i % 3 ? 'ping' : 'client', at:at(cols[(i * 3) % 4]) }); queue.push({ t:1.6, type:'inhaler', at:at(lane) });
    }
  }
  if (name === 'Client storm') G.lanes.forEach(l => l.t = Math.max(l.t, 3));
}
const keys = new Set(); let drag = null;
const INTRO = [['inhaler', -143, -58, -.16, .52], ['clock', 138, -60, .1, .48], ['lotion', -138, 66, .14, .46], ['bomb', 140, 60, .12, .56]];   // across and down from the sun, tilt, size
const WIDE_INTRO = [['inhaler', -262, -74, -.16, .66], ['clock', -404, 14, -.08, .62], ['lotion', -258, 96, .14, .6], ['client', 270, -82, .07, .86], ['stress', 404, 14, .06, .66], ['bomb', 258, 94, .12, .66]];   // catch on the left, dodge on the right
const look = { x:0, y:0, tx:0, ty:0 };   // where the mouse is, -1 to 1, so the title screen can lean towards it
const slot = () => { const a = q('slot').getBoundingClientRect(), b = root.getBoundingClientRect(); return slot.at = { x:a.left - b.left + a.width / 2, y:a.top - b.top + a.height / 2, r:a.height * .21 }; };
function steer(dt) {   // arrow keys and WASD
  const kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), ky = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
  if (kx || ky) { const v = 620 * L.u * dt / Math.hypot(kx, ky); sun.tx = sun.x + kx * v * 1.6; sun.ty = sun.y + ky * v * 1.6; }
}
let caught = [];   // good things on their way into the sun
function step(dt, t) {
  const play = G.mode === 'play', full = 22 * L.u;
  if (play && G.ready > 0) {
    const n = Math.ceil(G.ready / G.beat); G.ready -= dt; if (n !== Math.ceil(G.ready / G.beat) && G.ready > 0) SFX.tick(); if (G.ready <= 0) q('how').hidden = true; steer(dt);
  } else if (play) {
    const p = Math.min(1, G.t / SETTINGS.rampSeconds), slow = mix(1, .42, G.calmA); G.t += dt; G.time -= dt * slow;
    steer(dt);
    G.lanes.forEach((l, k) => { if ((l.t -= dt * slow) <= 0) nextPattern(p, k); });
    const hot = G.time <= SETTINGS.lastSeconds;
    if (hot && !G.hot) {
      if (!G.warned) { G.warned = true; G.clockT = .3; note(W / 2, H * .36, 'Last 10 seconds', C.cream, 84); note(W / 2, H * .36 + 40 * L.u, 'Catch the clocks', C.yellow, 32); set(q('live'), 'Last 10 seconds. Catch the clocks.'); G.eventT = Math.max(G.eventT, 3); SFX.warn(); }
    }
    G.hot = hot;
    if (!items.some(o => o.type === 'clock') && (G.clockT -= dt) <= 0 && hot) { sendClock(); G.clockT = mix(...SETTINGS.clockGap, Math.min(1, G.clocks / 10)); }
    const v = H / mix(...SETTINGS.fallSeconds, p) * slow * (1 + Math.min(.33, G.clocks * SETTINGS.clockHeat));
    items = items.filter(o => {
      move(o, dt, v, slow); return !o.gone && o.y < H + o.h && !(o.trick === 'side' && !(o.warn > 0) && (o.dir > 0 ? o.x > W + o.w : o.x < -o.w)) && !(!(o.warn > 0) && touching(o) && hit(o));
    }); items.push(...born.splice(0));
    if ((G.eventT -= dt) <= 0) { surprise(); G.eventT = rnd(...SETTINGS.surpriseEvery) - p * 2; }
    queue = queue.filter(n => (n.t -= dt * slow) > 0 || (spawn(n.type, n.trick, n.dir, n.at, n.lane), false)); G.dark -= dt; G.wind -= dt;
    hud(); if (G.time <= 0) over();
  } else if (G.mode !== 'pause') {   // the sun waits in the space above the title
    const p = slot(); sun.tx = p.x + look.x * 14 * L.u; sun.ty = p.y + (calmMotion ? 0 : Math.sin(t * 1.6) * 5 * L.u) + look.y * 10 * L.u; sun.slotR = p.r;
  }
  if (G.mode === 'pause') return;
  G.introA = clamp(G.introA + (G.intro ? dt : -dt) * 4, 0, 1);
  G.menuA += ((play ? 0 : 1) - G.menuA) * (1 - Math.exp(-dt * 5));
  sun.tx = clamp(sun.tx, full, W - full); sun.ty = clamp(sun.ty, full + (play ? L.top : 0), H - full);
  const ease = 1 - Math.exp(-dt * (play ? 17 : 7)), dx = (sun.tx - sun.x) * ease;
  sun.x += dx; sun.y += (sun.ty - sun.y) * ease; sun.r += ((play ? full : sun.slotR || full) - sun.r) * (1 - Math.exp(-dt * 7));
  if (!calmMotion) {   // the rays roll the way the sun travels, and a quick move leaves a few petals of light behind
    sun.spin += dt * .3 + (play ? dx / (sun.r * 7) : 0); look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 5)); look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 5));
    const px = sun.px === undefined ? sun.x : sun.px, py = sun.py === undefined ? sun.y : sun.py, far = Math.hypot(sun.x - px, sun.y - py); sun.px = sun.x; sun.py = sun.y;
    if (play && far > dt * 420 * L.u) { sun.trail = (sun.trail || 0) + far; while (sun.trail > 26 * L.u) { sun.trail -= 26 * L.u; bits.push({ x:sun.x + rnd(-1, 1) * sun.r, y:sun.y + rnd(-1, 1) * sun.r, vx:0, vy:-40 * L.u, a:rnd(0, 6), va:rnd(-3, 3), r:rnd(3, 6) * L.u, l:.6, c:pick([C.white, C.cream]) }); } }
  }
  sun.hurt -= dt; G.calm -= dt; G.shake = Math.max(0, G.shake - dt * 2.4);
  G.calmA = clamp(G.calmA + (G.calm > 0 && play ? dt : -dt) * 3.500, 0, 1);
  G.hotA = clamp(G.hotA + (G.hot && play ? dt : -dt) * 4, 0, 1); G.flash = Math.max(0, (G.flash || 0) - dt * 2);
  G.darkA = clamp(G.darkA + (G.dark > 0 && play ? dt : -dt) * 4, 0, 1);
  if (G.wind > 0 && play && !calmMotion) for (let i = 0; i < 1 + L.lanes; i++) bits.push({ x:rnd(0, W), y:rnd(0, H), vx:G.windDir * rnd(500, 900) * L.u, vy:-60, a:Math.PI / 2, va:0, r:rnd(5, 13), l:.6, c:C.cream });
  bits = bits.filter(b => { b.l -= dt * 1.6; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; return b.l > 0; });
  caught = caught.filter(o => (o.l -= dt * (o.type === 'clock' ? 3 : 6)) > 0);
  notes = notes.filter(n => { n.l -= dt * 1.15; n.y -= 46 * dt; return n.l > 0; });
}
let fade;
function draw(t) {
  if (G.mode === 'pause' && !draw.held) {   // paused: show the sun and clouds as on the start screen, then put everything back
    const { x, y, r, hurt } = sun, m = G.menuA; Object.assign(sun, slot(), { hurt:0 }); G.menuA = 1; draw.held = true; draw(t); drawSun(); draw.held = false; Object.assign(sun, { x, y, r, hurt }); G.menuA = m; return;
  }
  g.setTransform(D, 0, 0, D, 0, 0); g.imageSmoothingQuality = 'high'; g.globalAlpha = 1;
  if (G.calmA < 1) drawScene(scenes[0], t);
  if (G.calmA >= 1) drawScene(scenes[1], t);
  else if (G.calmA > 0) { const main = g; fade = fade && fade.width === cv.width && fade.height === cv.height ? fade : canvas(cv.width, cv.height); g = fade.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); drawScene(scenes[1], t); g = main; g.globalAlpha = G.calmA; g.drawImage(fade, 0, 0, W, H); g.globalAlpha = 1; }
  if (G.hotA > 0 && G.mode === 'play') {   // last ten seconds: the time left, huge in the sky behind everything
    const word = Math.max(0, ...notes.map(n => n.size > 60 ? Math.min(1, n.l * 2.5) : 0)), beat = calmMotion ? 0 : (G.time % 1 + 1) % 1;
    g.globalAlpha = G.hotA * (1 - word) * mix(.2, .75, G.flash); g.fillStyle = G.flash > 0 ? C.yellow : C.cream; g.font = `900 ${(300 + 26 * beat * beat) * L.u}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.max(0, Math.ceil(G.time)), W / 2, H * .43); g.textBaseline = 'alphabetic'; g.globalAlpha = 1;
  }
  notes.forEach(n => { if (n.size > 60) drawNote(n); });
  if (G.mode === 'pause') return;
  if (G.shake && !calmMotion) g.translate(rnd(-1, 1) * 10 * G.shake, rnd(-1, 1) * 10 * G.shake);
  for (const top of [false, true]) items.forEach(o => { if (!(o.warn > 0) && (o.type === 'clock') === top) drawItem(o, t); });   // clocks last, so nothing hides them
  if (G.darkA > 0) {   // power cut: only the sun lights the screen
    const l = g.createRadialGradient(sun.x, sun.y, sun.r * 2.4, sun.x, sun.y, sun.r * (L.wide ? 8 : 5.5)); l.addColorStop(0, 'rgba(8,0,11,0)'); l.addColorStop(1, 'rgba(8,0,11,.93)');
    g.globalAlpha = G.darkA; g.fillStyle = l; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; notes.forEach(n => { if (n.size > 60) drawNote(n); });
  }
  items.forEach(o => { if (o.warn > 0 || G.darkA > 0 && o.type === 'clock') drawItem(o, t); });   // a clock shines through a power cut
  caught.forEach(o => { const k = o.l, clock = o.type === 'clock', e = k * k, x = mix(clock ? W / 2 : sun.x, o.x, e), y = mix(clock ? L.top / 2 : sun.y, o.y, e), z = clock ? mix(.6, 1.1, k) : k; g.drawImage(o.art, x - o.w * z / 2, y - o.h * z / 2, o.w * z, o.h * z); });   // a clock flies up into the timer
  drawSun();
  if (G.introA > 0) {   // title screen: the main things floating around the sun
    g.globalAlpha = G.introA; const u = L.u, p = slot.at, fit = L.wide ? Math.min(1, (W / u / 2 - 70) / 404) : 1, tall = L.wide ? 1 : mix(.92, 1, clamp((H / u - 640) / 60, 0, 1));
    (L.wide ? WIDE_INTRO : INTRO).forEach(([type, x, y, a, z], i) => {
      const b = type === 'client' ? bubble('client', 'Make it pop') : { c:sprites[type], w:ART[type].w, h:ART[type].h }, bob = calmMotion ? 0 : Math.sin(t * 1.5 + i * 1.7) * 6 * u, f = z * u * mix(.7, 1, fit), lean = 1.4 + i % 3 * .7;
      drawItem({ type, art:b.c, x:p.x + (x * fit + look.x * 14 * lean) * u, y:p.y + (y * tall + look.y * 10 * lean) * u + bob, w:b.w * f, h:b.h * f, a, ph:i }, t);
    });
    g.globalAlpha = 1;
  }
  if (G.mode === 'play' && G.ready > 0) { const k = G.ready / G.beat % 1; g.font = `900 ${mix(90, 130, k) * L.u}px ${HEAD}`; g.textAlign = 'center'; g.fillStyle = C.cream; g.fillText(Math.ceil(G.ready / G.beat), W / 2, H * .39); }
  bits.forEach(b => { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = Math.min(1, b.l * 2); g.fillStyle = b.c; g.beginPath(); g.moveTo(0, -b.r); g.quadraticCurveTo(b.r * .8, 0, 0, b.r); g.quadraticCurveTo(-b.r * .8, 0, 0, -b.r); g.fill(); g.restore(); });
  notes.forEach(n => { if (n.size <= 60) drawNote(n); });
}
function drawNote(n) { g.globalAlpha = Math.min(1, n.l * 2.500); g.font = `900 ${(n.size > 60 ? 56 : n.size) * L.u}px ${HEAD}`; g.textAlign = 'center'; g.fillStyle = n.colour; g.fillText(n.text, n.x, n.y); g.globalAlpha = 1; }

/* ---------- Controls ---------- */
const at = e => { const b = root.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
addEventListener('pointermove', e => {   // on the window, so a mouse that slips out of the frame still steers
  const [x, y] = at(e); if (G.mode !== 'play') { if (L.wide && e.pointerType === 'mouse') { look.tx = clamp(x / W * 2 - 1, -1, 1); look.ty = clamp(y / H * 2 - 1, -1, 1); } return; }
  if (e.pointerType === 'mouse') { sun.tx = x; sun.ty = y; }
  else if (drag && drag.id === e.pointerId) { sun.tx = clamp(sun.tx + (x - drag.x) * 1.35, 0, W); sun.ty = clamp(sun.ty + (y - drag.y) * 1.35, 0, H); drag.x = x; drag.y = y; }
});
cv.addEventListener('pointerdown', e => {
  if (G.mode !== 'play') return; const [x, y] = at(e);
  if (e.pointerType === 'mouse') { sun.tx = x; sun.ty = y; } else { drag = { id:e.pointerId, x, y }; try { cv.setPointerCapture(e.pointerId); } catch {} }
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (drag && drag.id === e.pointerId) drag = null; });
const KEY = { ArrowLeft:'l', ArrowRight:'r', ArrowUp:'u', ArrowDown:'d', KeyA:'l', KeyD:'r', KeyW:'u', KeyS:'d' };
root.addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') return G.mode === 'play' ? pause() : G.mode === 'pause' ? resume() : 0;
  if (e.code === 'Space' && e.target === root && G.mode !== 'play') { e.preventDefault(); return q('play').click(); }
  if (G.mode === 'play' && KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault(); }
});
root.addEventListener('keyup', e => { const k = KEY[e.code]; if (k) { keys.delete(k); if (!keys.size) { sun.tx = sun.x; sun.ty = sun.y; } } });
const muteIcon = () => {
  q('mute').innerHTML = `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M2 8h4l5-4v14l-5-4H2z" fill="currentColor" stroke-linejoin="round"/>${muted ? '<path d="M15 8l5 6M20 8l-5 6"/>' : '<path d="M14.500 8q2 3 0 6M17.500 5.500q4 5.500 0 11"/>'}</svg>`;
  q('mute').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
};
q('mute').onclick = () => { muted = !muted; try { localStorage.setItem('yadom-sun-muted', muted ? '1' : '0'); } catch {} muteIcon(); root.focus({ preventScroll:true }); };
q('pause').onclick = () => G.mode === 'pause' ? resume() : pause();
q('play').onclick = () => G.mode === 'pause' ? resume() : start();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', () => keys.clear());
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (!seen) pause(); }, { threshold:.15 }).observe(root);
let seen = true, lastT = 0, pace = .016;
function keyArt(el, kinds) {   // the small pictures on the start screen, each centred in an equal box
  const K = 3, box = 56; kinds.forEach(k => {
    const a = k === 'ping' ? bubble('ping', 'ASAP') : { c:sprites[k], w:ART[k].w, h:ART[k].h }, z = Math.min(box / a.w, box / a.h), c = canvas(box * K, box * K), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.scale(K, K); x.drawImage(a.c, (box - a.w * z) / 2, (box - a.h * z) / 2, a.w * z, a.h * z); el.appendChild(c);
  });
}
function frame(now) {
  const real = (now - lastT) / 1000 || .016, dt = Math.min(.04, real); lastT = now;
  if (G.mode === 'play' && real < .2) { pace += (real - pace) * .03; if (pace > .024 && sharp > .5 && D > 1) { sharp *= .75; pace = .016; resize(); } }
  if (seen && W) { step(dt, now / 1000); draw(now / 1000); }
  requestAnimationFrame(frame);
}
if (matchMedia('(pointer: coarse)').matches) set(q('move'), 'Slide your thumb to move the sun');
muteIcon();
loadArt().then(() => {
  keyArt(q('good'), ['inhaler', 'lotion', 'clock']); keyArt(q('bad'), ['bomb', 'ping', 'stress']);
  resize(); const ro = new ResizeObserver(resize); ro.observe(root); requestAnimationFrame(frame);
}).catch(() => set(q('text'), 'The game could not load. Please refresh the page.'));
window.yadomSunGame = { G, sun, SETTINGS, get items() { return items; }, get L() { return L; }, spawn, pause, step, draw };
}
