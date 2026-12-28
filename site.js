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

  // every strike of the storm writes the next word of the title
  const words = all('.roll>span'), sky = $('#scene')
  if (sky && !calm) {
    let i = 0, timer
    const strike = () => {
      sky.classList.remove('strike'); void sky.getBoundingClientRect(); sky.classList.add('strike')
      words[i].classList.remove('on'); i = (i + 1) % words.length; words[i].classList.add('on')
    }
    const again = () => { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) strike() }, 4200) }
    sky.addEventListener('click', () => { strike(); again() }); again()
  }

  // follow the mouse
  if (mouse && !calm) {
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
  // service status: every service is asked from here. A service that does not answer in 10 seconds counts as down.
  const rows = all('[data-st]')
  if (rows.length) {
    const get = (u, good) => fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(1e4) }).then(async r => r.ok && good(await r.json())).catch(() => false)
    const ASK = {
      mail: () => get('https://api.barqmail.dpdns.org/api/status', j => j.ok === true),
      key: () => get('https://barq-license.tamimraji1997.workers.dev/health', j => j.ok === true),
      get: () => get('https://api.github.com/repos/tamim-97/barq-mail/releases/latest', j => !!j.tag_name)
    }
    const again = $('#st-again'), line = $('#st-say')
    const check = async () => {
      if (again.disabled) return
      again.disabled = true
      const up = await Promise.all(rows.map(async li => {
        const ok = await ASK[li.dataset.st](), e = li.querySelector('.st')
        li.className = ok ? 'up' : 'down'; say(e, ok ? 'تعمل' : 'لا تستجيب', ok ? 'Working' : 'Not answering')
        return ok
      }))
      const n = up.filter(x => !x).length
      if (!n) say(line, 'جميع الخدمات تعمل.', 'All services are working.')
      else if (n === rows.length) say(line, 'لم تصل الصفحة إلى أي خدمة. تحقق من اتصالك بالإنترنت.', 'This page could not reach any service. Check your internet connection.')
      else say(line, 'بعض الخدمات لا تستجيب الآن.', 'Some services are not answering right now.')
      again.disabled = false
    }
    again.onclick = check; check()
    setInterval(() => { if (!document.hidden) check() }, 12e4)
  }
}
