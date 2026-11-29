// Verejná stránka projektu: navigácia, prehliadač apartmánov, 3D model a dopytový formulár.
// Obsah je v HTML a číta sa aj bez tohto skriptu; skript pridáva výber jednotiek a odoslanie dopytu.

import './site.css'

const $ = (sel, from = document) => from.querySelector(sel)
const $$ = (sel, from = document) => [...from.querySelectorAll(sel)]
const eur = (n) => `${Math.round(n).toLocaleString('sk-SK')} €`
const num = (n, d = 1) => n.toLocaleString('sk-SK', { minimumFractionDigits: d, maximumFractionDigits: d })

// ───────────────────────── Navigácia ─────────────────────────

function nav() {
  const bar = $('[data-nav]')
  if (!bar) return
  const links = $$('.nav-links a')
  const sections = links.map((a) => document.getElementById(a.hash.slice(1)))
  let queued = false
  const update = () => {
    queued = false
    bar.classList.toggle('is-stuck', window.scrollY > 16)
    const mid = window.innerHeight * 0.4
    let here = -1
    sections.forEach((s, i) => {
      const r = s?.getBoundingClientRect()
      if (r && r.top <= mid && r.bottom > mid) here = i
    })
    links.forEach((a, i) => a.classList.toggle('is-here', i === here))
  }
  const schedule = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(update)
  }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
  update()
}

// ───────────────────────── Apartmány ─────────────────────────

const TYPE = { s: 'Štúdio', b: 'Apartmán so spálňou' }

async function apartments() {
  const box = $('[data-units]')
  const plan = $('[data-plan]')
  const img = $('[data-plan-img]')
  const tabs = $('[data-floors]')
  const sum = $('[data-floor-sum]')
  if (!box || !plan || !img || !tabs) return
  let data
  try {
    const res = await fetch('./data/apartmany.json')
    if (!res.ok) throw new Error(String(res.status))
    data = await res.json()
  } catch {
    const wait = $('[data-units-wait]')
    if (wait) wait.textContent = 'Zoznam apartmánov sa nepodarilo načítať. Skúste stránku obnoviť.'
    return
  }
  let floor = 2
  let type = 'all'
  let picked = ''

  const from = $('[data-price-from]')
  const lowest = Math.min(...data.floors.flatMap((f) => f.units.map((u) => u.price)))
  if (from && Number.isFinite(lowest)) from.textContent = eur(lowest)

  const pick = (no, scroll) => {
    picked = picked === no && !scroll ? '' : no
    for (const p of $$('.pin', plan)) p.classList.toggle('is-on', p.dataset.no === picked)
    for (const c of $$('.unit', box)) c.classList.toggle('is-on', c.dataset.no === picked)
    if (scroll && picked) $(`.unit[data-no="${picked}"]`, box)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  const render = () => {
    const f = data.floors[floor]
    img.src = `./${f.img}`
    img.width = f.w
    img.height = f.h
    img.alt = `Pôdorys podlažia ${f.name} s číslami jednotiek`
    for (const n of $$('.pin, .pin-rest', plan)) n.remove()
    for (const r of f.rest) {
      const s = document.createElement('span')
      s.className = 'pin-rest'
      s.style.left = `${r[0]}%`
      s.style.top = `${r[1]}%`
      s.textContent = r[2] || 'reštaurácia'
      plan.appendChild(s)
    }
    box.textContent = ''
    const shown = f.units.filter((u) => type === 'all' || u.t === type)
    for (const u of f.units) {
      const p = document.createElement('button')
      p.type = 'button'
      p.className = 'pin'
      p.dataset.no = u.no
      p.style.left = `${u.x}%`
      p.style.top = `${u.y}%`
      p.textContent = u.no
      p.setAttribute('aria-label', `Jednotka ${u.no}, ${TYPE[u.t]}, ${num(u.a)} m²`)
      if (type !== 'all' && u.t !== type) p.classList.add('is-dim')
      p.addEventListener('click', () => pick(u.no, true))
      plan.appendChild(p)
    }
    for (const u of shown) {
      const card = document.createElement('article')
      card.className = 'unit'
      card.dataset.no = u.no
      const head = document.createElement('header')
      const b = document.createElement('b')
      b.textContent = u.no
      const t = document.createElement('span')
      t.textContent = `${TYPE[u.t]} · ${f.name}`
      head.append(b, t)
      const draw = document.createElement('div')
      draw.className = 'draw'
      draw.innerHTML = u.svg // kresba zo súboru dát tejto stránky
      const meta = document.createElement('div')
      meta.className = 'meta'
      const price = document.createElement('b')
      price.textContent = eur(u.price)
      const area = document.createElement('span')
      area.textContent = `${num(u.a)} m²`
      meta.append(price, area)
      card.append(head, draw, meta)
      if (u.pending) {
        const note = document.createElement('div')
        note.className = 'note'
        note.textContent = 'Dispozícia a vstup tejto jednotky sa ešte upravujú.'
        card.appendChild(note)
      }
      const ask = document.createElement('a')
      ask.className = 'ask'
      ask.href = '#kontakt'
      ask.textContent = 'Mám záujem o túto jednotku'
      ask.addEventListener('click', () => prefill(u, f.name))
      card.appendChild(ask)
      card.addEventListener('mouseenter', () => {
        for (const p of $$('.pin', plan)) p.classList.toggle('is-on', p.dataset.no === u.no)
      })
      card.addEventListener('mouseleave', () => {
        for (const p of $$('.pin', plan)) p.classList.toggle('is-on', p.dataset.no === picked)
      })
      box.appendChild(card)
    }
    const st = f.units.filter((u) => u.t === 's').length
    const bd = f.units.length - st
    if (sum) sum.textContent = `${f.name}: ${f.units.length} jednotiek, ${st} štúdií a ${bd} so spálňou`
    for (const [i, b] of [...tabs.children].entries()) b.setAttribute('aria-pressed', String(i === floor))
    for (const b of $$('[data-type]')) b.setAttribute('aria-pressed', String(b.dataset.type === type))
    picked = ''
  }

  data.floors.forEach((f, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = f.name
    b.addEventListener('click', () => {
      floor = i
      render()
    })
    tabs.appendChild(b)
  })
  for (const b of $$('[data-type]')) {
    b.addEventListener('click', () => {
      type = b.dataset.type ?? 'all'
      render()
    })
  }
  render()
}

/** Predvyplní dopyt jednotkou, o ktorú má návštevník záujem. */
function prefill(u, floorName) {
  const form = $('[data-form]')
  if (!form) return
  const interest = form.elements.namedItem('interest')
  const message = form.elements.namedItem('message')
  if (interest) interest.value = u.t === 'b' ? 'Apartmán so spálňou' : 'Štúdio'
  if (message && !message.value.trim()) message.value = `Mám záujem o jednotku ${u.no} (${floorName}, ${num(u.a)} m², ${eur(u.price)}).`
}

// ───────────────────────── 3D model ─────────────────────────

function viz() {
  const stage = $('[data-viz]')
  const start = $('[data-viz-start]')
  const bar = $('[data-viz-bar]')
  if (!stage || !start) return
  start.addEventListener('click', async () => {
    start.disabled = true
    start.textContent = 'Načítavam model…'
    try {
      const { initViz } = await import('./viz.js')
      if (bar) bar.hidden = false
      if (!initViz(stage)) throw new Error('webgl')
      $('.viz-poster', stage)?.remove()
      start.remove()
      // mimo obrazovky sa model neprekresľuje
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          for (const e of entries) stage.dataset.live = e.isIntersecting ? '1' : '0'
        }).observe(stage)
      }
    } catch {
      if (bar) bar.hidden = true
      start.disabled = false
      start.textContent = '3D model sa v tomto prehliadači nepodarilo spustiť'
    }
  })
}

// ───────────────────────── Dopyt ─────────────────────────

const API = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_KEY ?? ''
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const opened = Date.now()

function form() {
  const el = $('[data-form]')
  if (!el) return
  const fields = $('[data-form-fields]', el)
  const done = $('[data-form-done]', el)
  const error = $('[data-form-error]', el)
  const submit = $('[data-form-submit]', el)
  const label = $('[data-form-label]', el)
  const consent = $('.consent', el)
  const input = (name) => el.elements.namedItem(name)
  const say = (key) => el.getAttribute(`data-msg-${key}`) ?? ''
  const idle = label?.textContent ?? ''

  const fail = (text, at) => {
    if (error) {
      error.textContent = text
      error.hidden = false
    }
    at?.setAttribute('aria-invalid', 'true')
    at?.focus()
  }
  for (const f of $$('input, select, textarea', el)) {
    f.addEventListener('input', () => {
      f.removeAttribute('aria-invalid')
      consent?.removeAttribute('data-invalid')
      if (error) error.hidden = true
    })
  }

  el.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    if (error) error.hidden = true
    const name = input('name').value.trim()
    const email = input('email').value.trim()
    const phone = input('phone').value.trim()
    const message = input('message').value.trim()
    const interest = input('interest').value
    if (name.length < 2) return fail(say('name'), input('name'))
    if (!EMAIL.test(email)) return fail(say('email'), input('email'))
    if (!input('consent').checked) {
      consent?.setAttribute('data-invalid', '')
      return fail(say('consent'))
    }
    const finish = () => {
      if (fields) fields.hidden = true
      if (done) done.hidden = false
    }
    // Pole, ktoré človek nevidí, a odoslanie do pár sekúnd po načítaní prezrádzajú robota.
    if (input('website').value !== '' || Date.now() - opened < 2500) return finish()
    if (!API || !KEY) return fail(say('unavailable'))

    if (submit) submit.disabled = true
    if (label) label.textContent = say('sending')
    try {
      const res = await fetch(`${API}/rest/v1/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: KEY, Prefer: 'return=minimal' },
        body: JSON.stringify({ name, email, phone, message, interest, consent: true, lang: 'sk' }),
      })
      if (res.ok) return finish()
      const text = await res.text().catch(() => '')
      fail(say(text.includes('too_many_inquiries') ? 'busy' : 'failed'))
    } catch {
      fail(say('offline'))
    } finally {
      if (submit) submit.disabled = false
      if (label) label.textContent = idle
    }
  })
}

/** Kontaktný e-mail a prevádzkovateľ sa doplnia z nastavenia zostavenia; prázdne ostanú skryté. */
function contact() {
  const mail = $('[data-mail]')
  const address = mail?.dataset.mail ?? ''
  if (mail && EMAIL.test(address)) {
    const a = document.createElement('a')
    a.href = `mailto:${address}`
    a.textContent = address
    mail.append('Alebo e-mailom: ', a)
    mail.hidden = false
  }
  const op = $('[data-operator]')
  const who = op?.dataset.operator ?? ''
  if (op && who && !who.startsWith('%')) op.textContent = ` (${who})`
}

nav()
apartments()
viz()
form()
contact()
