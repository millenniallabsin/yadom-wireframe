/* Scroll drives the opening: the flap lifts, the letter slides up out of the envelope, the envelope drops away.
   From then on the letter is ordinary page content with ordinary scrolling, and the envelope is waiting at its end. */
{
  const root = document.querySelector('.yletter'), $ = s => root.querySelector(s);
  const box = $('.lt-in'), group = $('.lt-group'), paper = $('.lt-paper'), flap = $('.lt-flap'), lid = $('.lt-flap > div'), front = $('.lt-front'), btn = $('.lt-open');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.min(1, Math.max(0, v)), part = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  root.classList.add('on');
  const BAR = () => parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 64; // height of the site header
  let bar = BAR();
  const PAD = 28, PI = Math.PI;
  let vh, eh, lh, sc, run, p = -1, busy = false;

  function measure() {
    bar = BAR(); vh = innerHeight - bar; const probe = $('.lt-sky').offsetHeight; if (probe) vh = probe; // svh, steady while phone toolbars move
    eh = front.offsetHeight; lh = paper.offsetHeight; const ew = front.offsetWidth;
    sc = Math.min(1, root.clientWidth * .88 / ew, 640 / ew, vh * .6 / eh);
    run = calm.matches ? 0 : Math.round(vh * 1.25);
    group.style.paddingBottom = eh * .72 + 40 + 'px';
    root.style.height = box.offsetHeight + run + 'px';
    p = -1; draw();
  }
  function draw() {
    const now = run ? clamp((bar - root.getBoundingClientRect().top) / run) : 1; if (now === p) return; p = now;
    const s = mix(sc, 1, part(p, .35, .9)), up = part(p, .2, .72), away = part(p, .42, 1);
    const y0 = ((vh - 72) / 2 + 6) / sc - eh / 2;                   // closed envelope, centred above the button
    const f = part(p, .02, .26), y1 = mix(y0, Math.max(y0, 22 / sc + eh * .54), f); // moves down a little when the open flap needs the room
    const envY = p === 1 ? PAD + lh - eh * .28 : mix(y1, vh / s + eh * .6, away); // off screen by the end, then parked at the foot of the letter
    const tilt = 3 * (1 - part(p, .1, .5));
    const topY = mix(y1 + eh * .06, PAD, up);
    group.style.transform = p === 1 ? 'none' : `translateX(${-Math.sin(tilt * PI / 180) * (envY + eh / 2) * s}px) scale(${s}) rotate(${-tilt}deg)`;
    group.style.transformOrigin = '50% 0';
    paper.style.transform = p === 1 ? 'none' : `translateY(${topY - PAD}px)`;
    paper.style.clipPath = p === 1 ? 'none' : `inset(-12px -12px ${Math.max(0, lh - (envY + eh * .97 - topY))}px -12px)`;
    front.style.transform = flap.style.transform = `translateY(${envY}px)`;
    lid.style.transform = `perspective(1400px) rotateX(${mix(179, 0, f)}deg)`; flap.style.visibility = f > .5 || p === 1 ? 'visible' : 'hidden';
    btn.style.opacity = p < .12 ? 1 : 0; btn.style.visibility = p < .2 ? '' : 'hidden';
    front.style.cursor = p < .2 ? 'pointer' : 'default';
  }
  const wake = () => { if (!busy) { busy = true; requestAnimationFrame(() => { busy = false; draw(); }); } };
  const open = () => { // a tap plays the whole opening at a readable pace
    const from = scrollY, to = from + root.getBoundingClientRect().top - bar + run, t0 = performance.now(); let stop = false;
    const quit = () => stop = true; for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, quit, { once: true, passive: true });
    const step = n => { const t = clamp((n - t0) / 2200); if (stop) return; scrollTo({ top: mix(from, to, t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), behavior: 'instant' }); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  btn.onclick = open; front.onclick = () => { if (p < .2) open(); };
  addEventListener('scroll', wake, { passive: true });
  let seen = ''; const ro = new ResizeObserver(() => { const k = [root.clientWidth, $('.lt-sky').offsetHeight, paper.offsetHeight].join(); if (k !== seen) { seen = k; measure(); } });
  ro.observe(paper); ro.observe($('.lt-sky')); measure();
}
