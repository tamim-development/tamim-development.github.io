{
  const root = document.documentElement, $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)]
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  const mouse = matchMedia('(hover:hover) and (pointer:fine)').matches

  // language
  const btn = $('#lang')
  const texts = all('[data-en]').map(e => [e, e.textContent, e.dataset.en])
  const pics = all('[data-en-src]').map(e => [e, e.getAttribute('src'), e.dataset.enSrc])
  const attrs = ['alt', 'aria-label'].flatMap(a => all(`[data-en-${a}]`).map(e => [e, a, e.getAttribute(a), e.getAttribute('data-en-' + a)]))
  const title = [document.title, $('meta[name=title-en]').content]
  const store = { get: () => { try { return localStorage.lang } catch { } }, set: v => { try { localStorage.lang = v } catch { } } }
  let now = 'ar'
  const show = l => {
    const en = l === 'en'
    now = l; root.lang = l; root.dir = en ? 'ltr' : 'rtl'; document.title = title[+en]
    for (const [e, a, b] of texts) e.textContent = en ? b : a
    for (const [e, a, b] of pics) e.src = en ? b : a
    for (const [e, k, a, b] of attrs) e.setAttribute(k, en ? b : a)
    btn.textContent = en ? 'العربية' : 'English'; btn.lang = en ? 'ar' : 'en'
  }
  if (store.get() === 'en') show('en')
  btn.onclick = () => { show(now === 'en' ? 'ar' : 'en'); store.set(now) }

  // appear on scroll
  const seen = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { x.target.classList.add('on'); seen.unobserve(x.target) } }, { threshold: .08 })
  all('.rv').forEach(e => seen.observe(e))

  // reading line, and the line that joins the steps
  const lines = all('.steps')
  let due = false
  const scrolled = () => {
    due = false
    const h = root.scrollHeight - innerHeight
    root.style.setProperty('--read', h > 0 ? Math.min(1, scrollY / h) : 0)
    for (const s of lines) { const r = s.getBoundingClientRect(); s.style.setProperty('--go', Math.max(0, Math.min(1, (innerHeight * .8 - r.top) / (r.height + innerHeight * .3)))) }
  }
  const ask = () => { if (!due) { due = true; requestAnimationFrame(scrolled) } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); scrolled()

  // the word that changes in the title
  const words = all('.roll>span')
  if (words.length && !calm) {
    let i = 0
    setInterval(() => {
      if (document.hidden) return
      words.forEach(w => w.classList.remove('off'))
      words[i].classList.replace('on', 'off'); i = (i + 1) % words.length; words[i].classList.add('on')
    }, 2400)
  }

  // follow the mouse
  if (mouse && !calm) {
    const stage = $('.stage')
    if (stage) stage.closest('.hero').addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect()
      stage.style.setProperty('--px', Math.max(-1.4, Math.min(1.4, (e.clientX - r.left - r.width / 2) / r.width)))
      stage.style.setProperty('--py', Math.max(-1.2, Math.min(1.2, (e.clientY - r.top - r.height / 2) / r.height)))
    })
    for (const e of all('.door,.card')) e.addEventListener('pointermove', v => { const r = e.getBoundingClientRect(); e.style.setProperty('--mx', v.clientX - r.left + 'px'); e.style.setProperty('--my', v.clientY - r.top + 'px') })
    for (const e of all('.tilt')) {
      e.addEventListener('pointermove', v => { const r = e.getBoundingClientRect(); e.style.setProperty('--rx', (v.clientX - r.left) / r.width * 2 - 1); e.style.setProperty('--ry', (v.clientY - r.top) / r.height * 2 - 1) })
      e.addEventListener('pointerleave', () => { e.style.setProperty('--rx', 0); e.style.setProperty('--ry', 0) })
    }
  }

  // picture tabs
  for (const box of all('.show')) {
    const tabs = [...box.querySelectorAll('[role=tab]')], imgs = [...box.querySelectorAll('.view img')]
    const go = n => { tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1 }); imgs.forEach((m, i) => m.classList.toggle('on', i === n)) }
    tabs.forEach((t, i) => {
      t.onclick = () => go(i)
      t.onkeydown = e => {
        const back = root.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft', next = root.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
        const d = e.key === 'ArrowDown' || e.key === next ? 1 : e.key === 'ArrowUp' || e.key === back ? -1 : 0
        if (d) { e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; go(n); tabs[n].focus() }
      }
    })
  }

  // version, date, size and news come from the newest GitHub release. If GitHub does not answer,
  // the page says "latest" and never shows a number that may be old
  const say = (e, ar, en) => {
    const x = texts.find(x => x[0] === e)
    if (x) { x[1] = ar; x[2] = en } else texts.push([e, ar, en])
    e.textContent = now === 'en' ? en : ar
  }
  const date = (d, l) => new Date(d).toLocaleDateString(l, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const newest = async r => {
    const k = 'rel-' + r
    try { const c = JSON.parse(localStorage[k]); if (Math.abs(Date.now() - c.at) < 6e5) return c } catch { }
    const x = await fetch(`https://api.github.com/repos/tamim-97/${r}/releases/latest`, { cache: 'no-cache' })
    if (!x.ok) return
    const d = await x.json(), n = /^v?(\d+(?:\.\d+)+)$/.exec(d.tag_name)
    if (!n) return
    const c = { v: n[1], d: d.published_at, files: Object.fromEntries(d.assets.map(a => [a.name, a.size])), at: Date.now() }
    try { localStorage[k] = JSON.stringify(c) } catch { }
    return c
  }
  const fill = (r, c) => {
    for (const e of all(`[data-ver="${r}"]`)) say(e, c.v, c.v)
    for (const e of all(`[data-size="${r}"]`)) {
      const n = Math.round(c.files[e.dataset.file] / 1048576), x = texts.find(x => x[0] === e)
      if (n) say(e, x[1].replace(/^\d+/, n), x[2].replace(/^\d+/, n))
    }
    for (const li of all(`.news [data-rel="${r}"]`)) {
      const b = li.querySelector('b'), x = texts.find(x => x[0] === b), ar = x ? x[1] : b.textContent, en = x ? x[2] : ar, w = li.querySelector('time')
      say(b, ar + ' ' + c.v, en + ' ' + c.v)
      w.dateTime = c.d; say(w, date(c.d, 'ar-IQ-u-nu-latn'), date(c.d, 'en-GB'))
      if (li.dataset.for === c.v) say(li.querySelector('p'), li.dataset.note, li.dataset.noteEn)
    }
  }
  Promise.all([...new Set(all('[data-ver],[data-rel]').map(e => e.dataset.ver || e.dataset.rel))].map(r => newest(r).then(c => { if (c) fill(r, c) }).catch(() => { }))).then(() => {
    const at = li => li.querySelector('time').dateTime
    for (const ul of all('.news')) ul.append(...[...ul.children].sort((a, b) => at(a) < at(b) ? 1 : at(a) > at(b) ? -1 : 0))
  })
  // circuit lines with light running through them
  for (const cv of all('.wire')) {
    const c = cv.getContext('2d'), G = 36
    let W, H, set = [], live = false, at = { x: -999, y: -999 }, last = 0
    const make = () => {
      const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5)
      W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0)
      set = Array.from({ length: Math.min(46, Math.round(W * H / 22000)) }, () => {
        let x = Math.round(Math.random() * W / G) * G, y = Math.round(Math.random() * H / G) * G
        const p = [[x, y]], dir = Math.random() < .5 ? 1 : -1
        for (let i = 0, n = 2 + Math.random() * 3; i < n; i++) {
          x += dir * G * (1 + Math.floor(Math.random() * 4)); p.push([x, y])
          const v = (Math.random() < .5 ? 1 : -1) * G * (1 + Math.floor(Math.random() * 2)); x += dir * Math.abs(v); y += v; p.push([x, y])
        }
        const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
        return { p, len, all: len.at(-1), pos: Math.random() * 900, sp: 70 + Math.random() * 110 }
      })
    }
    const spot = (t, d) => { let i = 1; while (i < t.len.length - 1 && t.len[i] < d) i++; const f = (d - t.len[i - 1]) / (t.len[i] - t.len[i - 1]), a = t.p[i - 1], b = t.p[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] }
    const draw = dt => {
      c.clearRect(0, 0, W, H); c.lineJoin = 'round'
      for (const t of set) {
        const near = t.p.some(q => Math.hypot(q[0] - at.x, q[1] - at.y) < 130)
        c.strokeStyle = c.fillStyle = near ? '#2f62ffcc' : '#2b4be04d'; c.lineWidth = 1.5
        c.beginPath(); t.p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke()
        for (const q of [t.p[0], t.p.at(-1)]) { c.beginPath(); c.arc(q[0], q[1], 3.5, 0, 7); c.fill() }
        if (calm) continue
        t.pos = (t.pos + t.sp * dt) % (t.all + 500)
        const a = Math.max(0, t.pos - 46), b = Math.min(t.all, t.pos)
        if (b > a) {
          c.strokeStyle = '#12e6ff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(...spot(t, a))
          t.len.forEach((l, i) => { if (l > a && l < b) c.lineTo(...t.p[i]) }); c.lineTo(...spot(t, b)); c.stroke()
        }
      }
    }
    const tick = n => { if (!live) return; draw(Math.min(.05, (n - last) / 1000)); last = n; requestAnimationFrame(tick) }
    let w0 = 0
    const size = new ResizeObserver(() => { const w = cv.clientWidth; if (Math.abs(w - w0) > 1 || !set.length) { w0 = w; make() } if (!live) draw(0) })
    size.observe(cv)
    const look = new IntersectionObserver(([e]) => { const v = e.isIntersecting && !calm; if (v && !live) { live = true; last = performance.now(); requestAnimationFrame(tick) } else if (!v) live = false })
    look.observe(cv)
    if (mouse) cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); at = { x: e.clientX - r.left, y: e.clientY - r.top } })
  }
}
