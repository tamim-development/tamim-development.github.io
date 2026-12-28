{
const FX = (() => {
  const c = document.getElementById('fx'), g = c.getContext('2d')
  let live = [], dots = [], rings = [], raf = 0, last = 0, on = !matchMedia('(prefers-reduced-motion:reduce)').matches
  const size = () => { const r = devicePixelRatio || 1; c.width = innerWidth * r; c.height = innerHeight * r; g.setTransform(r, 0, 0, r, 0, 0) }
  addEventListener('resize', size); size()

  function jag(x1, y1, x2, y2, rough) {
    let pts = [[x1, y1], [x2, y2]], d = Math.hypot(x2 - x1, y2 - y1) * rough
    const nx = -(y2 - y1), ny = x2 - x1, len = Math.hypot(nx, ny) || 1
    for (let i = 0; i < 6; i++) {
      const out = [pts[0]]
      for (let k = 1; k < pts.length; k++) {
        const [a, b] = pts[k - 1], [e, f] = pts[k], o = (Math.random() - .5) * d
        out.push([(a + e) / 2 + nx / len * o, (b + f) / 2 + ny / len * o], [e, f])
      }
      pts = out; d /= 1.9
    }
    return pts
  }
  const line = (pts, upto) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < upto; i++) g.lineTo(...pts[i]); g.stroke() }

  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
  const COL = ['#ffdb3f', '#fffbe2', '#58d6c6', '#ffdb3f']
  const burst = (x, y, n, v = 9) => { if (!on) return; for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, s = v * (.25 + Math.random()); dots.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s - v * .2, w: 1 + Math.random() * 2.4, c: COL[i % 4], at: performance.now(), life: 500 + Math.random() * 900, g: .16 }) } wake() }
  const gather = (x, y, n, far, ms) => { if (!on) return; for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, d = far * (.5 + Math.random() * .7); dots.push({ fx: x + Math.cos(q) * d, fy: y + Math.sin(q) * d * .75, tx: x, ty: y, tw: (Math.random() - .5) * 1.6, w: 1 + Math.random() * 1.8, c: COL[i % 4], at: performance.now() + Math.random() * ms, life: 520 + Math.random() * 380 }) } wake() }
  const fly = (a, b, n = 16) => { if (!on || !a || !b) return; const r = a.getBoundingClientRect(), [x, y] = mid(b); for (let i = 0; i < n; i++) dots.push({ fx: r.left + Math.random() * r.width, fy: r.top + Math.random() * r.height, tx: x, ty: y, tw: (Math.random() - .5) * 1.1, w: 1.4 + Math.random() * 2.2, c: COL[i % 4], at: performance.now() + Math.random() * 260, life: 520 + Math.random() * 320 }); wake() }
  const ring = (x, y, max, life = 620, w = 7) => { if (!on) return; rings.push({ x, y, max, life, w, at: performance.now() }); wake() }

  function frame(t) {
    g.clearRect(0, 0, innerWidth, innerHeight)
    const k = Math.min(3, (t - last) / 16.7); last = t
    g.lineCap = 'round'
    rings = rings.filter(o => t - o.at < o.life)
    for (const o of rings) { const p = Math.max(0, (t - o.at) / o.life), e = 1 - (1 - p) ** 3; g.globalAlpha = 1 - p; g.strokeStyle = '#ffdb3f'; g.lineWidth = Math.max(.1, o.w * (1 - p)); g.beginPath(); g.arc(o.x, o.y, o.max * e, 0, 6.283); g.stroke() }
    dots = dots.filter(o => t - o.at < o.life)
    for (const o of dots) {
      const p = (t - o.at) / o.life; if (p < 0) continue
      let x, y, px, py
      if (o.tx !== undefined) {
        const at = q => { const e = q * q * q, a = o.tw * (1 - e), dx = (o.fx - o.tx) * (1 - e), dy = (o.fy - o.ty) * (1 - e); return [o.tx + dx * Math.cos(a) - dy * Math.sin(a), o.ty + dx * Math.sin(a) + dy * Math.cos(a)] }
        ;[x, y] = at(p); [px, py] = at(Math.max(0, p - .05)); g.globalAlpha = Math.min(1, p * 3)
      } else { px = o.x; py = o.y; o.vy += o.g * k; o.vx *= .985; o.x += o.vx * k; o.y += o.vy * k; x = o.x; y = o.y; px -= o.vx; py -= o.vy; g.globalAlpha = 1 - p * p }
      g.strokeStyle = o.c; g.lineWidth = o.w; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke()
    }
    live = live.filter(b => t - b.at < b.life)
    for (const b of live) {
      const p = Math.max(0, (t - b.at) / b.life), grow = Math.min(1, p / .22)
      const a = p < .22 ? 1 : (1 - (p - .22) / .78) * (Math.random() > .18 ? 1 : .35) * (b.dim || 1)
      g.lineJoin = g.lineCap = 'round'
      for (const s of b.arms) {
        const n = Math.max(2, Math.ceil(s.pts.length * grow))
        g.globalAlpha = a * s.k
        g.shadowColor = '#ffdb3f'; g.shadowBlur = 22
        g.strokeStyle = '#ffdb3f'; g.lineWidth = b.w * s.k * 2.4; line(s.pts, n)
        g.shadowBlur = 0; g.strokeStyle = '#fffbe2'; g.lineWidth = b.w * s.k; line(s.pts, n)
      }
    }
    g.globalAlpha = 1
    raf = live.length || dots.length || rings.length ? requestAnimationFrame(frame) : 0
  }
  function strike(x1, y1, x2, y2, o = {}) {
    if (!on) return
    const main = jag(x1, y1, x2, y2, o.rough || .24), arms = [{ pts: main, k: 1 }]
    for (let i = 0; i < (o.arms ?? 3); i++) {
      const [x, y] = main[Math.floor(main.length * (.2 + Math.random() * .6))], q = Math.atan2(y2 - y1, x2 - x1) + (Math.random() - .5) * 1.7, l = Math.hypot(x2 - x1, y2 - y1) * (.12 + Math.random() * .2)
      arms.push({ pts: jag(x, y, x + Math.cos(q) * l, y + Math.sin(q) * l, .3), k: .5 })
    }
    live.push({ arms, w: o.w || 2.4, dim: o.dim, at: performance.now(), life: o.life || 480 })
    wake()
  }
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
  return {
    strike, mid, burst, gather, fly, ring, clear: () => { live = []; dots = []; rings = [] },
    between: (a, b, o) => a && b && strike(...mid(a), ...mid(b), o),
    get on() { return on },
    set on(v) { on = v; document.documentElement.classList.toggle('still', !v) }
  }
})()
if (!FX.on) document.documentElement.classList.add('still')
const root = document.documentElement, one = (s, e = document) => e.querySelector(s), every = (s, e = document) => [...e.querySelectorAll(s)]
const pics = every('.live'), wait = {}
const RUN = 2600
const speed = (box, v, max = 1000) => {
  const stops = [0, 5, 10, 50, 100, 250, 500, 1000], i = Math.min(6, stops.findLastIndex(x => v >= x)), p = (i + (v - stops[i]) / (stops[i + 1] - stops[i])) / 7
  one('#nw-needle', box).style.transform = `rotate(${-120 + p * 240}deg)`; one('#nw-arc', box).style.strokeDashoffset = 100 - p * 100; one('#nw-num', box).textContent = Math.round(v)
}
const work = box => {
  const k = box.dataset.live, s = one('.scn', box), nw = one('.nw', box)
  if (wait[k]) return
  s.classList.add('run'); nw?.classList.add('run')
  const t0 = performance.now()
  const tick = setInterval(() => {
    const q = Math.min(1, (performance.now() - t0) / RUN)
    if (k === 'speed') speed(box, 186 * (1 - (1 - q) ** 3) * (q < 1 ? .92 + Math.random() * .12 : 1))
    if (k === 'ip') one('#nw-ip', box).textContent = '192.168.1.' + (q < 1 ? 10 + Math.random() * 90 | 0 : 24)
    if (k === 'hide') { const n = Math.min(3, q * 4 | 0); nw.className = `nw nw-hide run lv${n} ${n > 2 ? 'sealed' : ''}`; every('.sh', nw).forEach((e, i) => e.classList.toggle('on', i < n)); one('.quest text', nw).textContent = n > 2 ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022' : 'youtube.com' }
  }, 70)
  if (k === 'lock') { const l = one('.lk', box); l.classList.remove('open', 'in', 'turn'); setTimeout(() => l.classList.add('in'), 700); setTimeout(() => l.classList.add('turn'), 1300); setTimeout(() => l.classList.add('open'), 1700) }
  wait[k] = setTimeout(() => {
    setTimeout(() => clearInterval(tick), 90); s.classList.remove('run'); nw?.classList.remove('run'); s.classList.add('good')
    setTimeout(() => { s.classList.remove('good'); wait[k] = 0 }, 900)
  }, RUN)
}
for (const e of pics) if (e.dataset.live === 'speed') speed(e, 186)
if (FX.on && pics.length) {
  const eye = new IntersectionObserver(l => { for (const x of l) x.target.classList.toggle('play', x.isIntersecting) }, { threshold: .15 })
  pics.forEach(e => {
    eye.observe(e)
    e.addEventListener('click', () => { if (e.closest('a')) return; const [x, y] = FX.mid(e); FX.strike(x + 60, Math.max(0, y - 340), x, y, { w: 3.4, arms: 5, life: 560 }); FX.ring(x, y, 170, 700, 6); FX.burst(x, y, 40, 9); work(e) })
  })
  let n = 0
  setInterval(() => { if (document.hidden || root.classList.contains('intro')) return; const l = pics.filter(e => e.classList.contains('play')); if (l.length) work(l[n++ % l.length]) }, 1900)
}
const x = one('#intro')
if (root.classList.contains('intro') && x) {
  const mk = one('.mk', x), Q = [], at = (t, f) => Q.push(setTimeout(f, t)), W = innerWidth, V = innerHeight
  x.classList.add('go')
  const r = mk.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2, far = Math.hypot(W, V) / 2, few = W < 700 ? .5 : 1
  FX.gather(mx, my, 170 * few, far, 950)
  at(120, () => FX.strike(W * .14, 0, W * .22, V, { w: 1.2, dim: .4, life: 420 }))
  at(560, () => FX.strike(W * .88, 0, W * .8, V, { w: 1.2, dim: .4, life: 420 }))
  for (let n = 0; n < 4; n++) at(700 + n * 130, () => { const ox = (n % 2 ? -1 : 1) * 50, oy = (n < 2 ? -1 : 1) * 50; FX.strike(n % 2 ? 0 : W, n < 2 ? 0 : V, mx + ox, my + oy, { w: 2.2, arms: 4, life: 460 }); FX.burst(mx + ox, my + oy, 14, 4) })
  at(1560, () => { FX.strike(mx + 60, -20, mx, my, { w: 7, arms: 9, life: 760 }); for (const s of [-1, 1]) FX.strike(mx + s * W * .3, -20, mx, my, { w: 3, arms: 6, life: 620 }); FX.ring(mx, my, far * .95, 900, 12); FX.burst(mx, my, 150 * few, 15) })
  at(1690, () => { FX.ring(mx, my, far * .6, 700, 5); for (let q = 0; q < 6; q++) { const g = q * 1.047 + .4; FX.strike(mx, my, mx + Math.cos(g) * far, my + Math.sin(g) * far, { w: 1.8, arms: 3, life: 520 }) } })
  every('.four4 img', x).forEach((e, n) => at(2330 + n * 110, () => { FX.strike(mx, my, ...FX.mid(e), { w: 1.8, arms: 2, life: 360 }); FX.burst(...FX.mid(e), 10, 4) }))
  const end = () => {
    if (x.classList.contains('gone')) return
    Q.forEach(clearTimeout); x.classList.add('gone'); removeEventListener('keydown', skip)
    const to = one('.brand svg').getBoundingClientRect(), m = mk.getBoundingClientRect()
    mk.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - m.left - m.width / 2}px,${to.top + to.height / 2 - m.top - m.height / 2}px) scale(${to.width / m.width})` }], { duration: 480, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' })
    setTimeout(() => { root.classList.remove('intro'); x.remove(); FX.ring(to.left + to.width / 2, to.top + to.height / 2, 130, 520, 5); const sky = one('#scene'); if (sky) { sky.classList.remove('strike'); void sky.getBoundingClientRect(); sky.classList.add('strike') } }, 490)
  }
  const skip = () => { FX.clear(); end() }
  at(3400, end); x.addEventListener('click', skip); addEventListener('keydown', skip)
}
}
