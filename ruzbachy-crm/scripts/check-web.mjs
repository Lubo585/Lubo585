// Kontrola zostaveného verejného webu (dist-web) pred nasadením.
//
// Web je verejný a repozitár tiež – do výstupu sa nesmie dostať nič zo súkromného priečinka.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist-web')
const fail = (text) => {
  console.error(`✗ ${text}`)
  process.exit(1)
}

const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else files.push(path)
  }
}
if (!existsSync(dist)) fail('Priečinok dist-web neexistuje – najprv spustite zostavenie.')
walk(dist)

// Aplikácia s prihlásením a súbory servera.
const need = ['index.html', 'crm/index.html', 'data/apartmany.json', 'robots.txt', 'favicon.svg', '.htaccess']
for (const f of need) if (!existsSync(join(dist, f))) fail(`Vo výstupe chýba ${f}.`)

const text = (path) => readFileSync(path, 'utf8')
const textual = files.filter((f) => ['.html', '.js', '.css', '.svg', '.txt', '.json'].includes(extname(f)))

// 1. Adresa a kľúč projektu Supabase musia byť doplnené.
// Bez nich sa stránka zostaví, ale prihlásenie do CRM ani dopytový formulár nefungujú;
// pri nasadení (`--strict`) je to chyba.
const strict = process.argv.includes('--strict')
const crmPage = text(join(dist, 'crm/index.html'))
const unset = crmPage.includes('%VITE_') || /connect-src\s+;/.test(crmPage) || /connect-src\s{2,}/.test(crmPage)
if (unset) {
  if (strict) fail('Chýba nastavenie Supabase v súbore .env.web – prihlásenie do CRM by nefungovalo.')
  console.warn('! Supabase nie je nastavený (.env.web): prihlásenie do CRM a dopytový formulár nebudú fungovať.')
}

// 2. Nič zo súkromných podkladov projektu.
const privateDir = join(root, 'private')
if (existsSync(privateDir)) {
  const secrets = new Set()
  for (const f of readdirSync(privateDir).filter((n) => n.endsWith('.params.json'))) {
    const p = JSON.parse(text(join(privateDir, f)))
    const add = (v) => typeof v === 'string' && v.trim().length >= 6 && secrets.add(v.trim())
    add(p.project?.investor)
    add(p.project?.investorId)
    add(p.project?.investorAddress)
    add(p.project?.cadastral)
    for (const c of p.contacts ?? []) {
      add(c.email)
      add(c.phone)
      add(c.name)
    }
    for (const b of p.buildings ?? []) add(b.designRef)
    for (const d of p.documents ?? []) add(d.url)
  }
  const media = existsSync(join(privateDir, 'media')) ? readdirSync(join(privateDir, 'media')) : []
  for (const f of textual) {
    const body = text(f)
    for (const s of secrets) if (body.includes(s)) fail(`${relative(dist, f)} obsahuje súkromný údaj projektu – zostavenie zastavené.`)
  }
  const names = new Set(files.map((f) => f.slice(f.lastIndexOf('/') + 1)))
  for (const m of media) {
    const stem = m.slice(0, m.lastIndexOf('.'))
    if ([...names].some((n) => n.startsWith(`${stem}-`) || n === m)) fail(`Vo výstupe je súkromný obrázok ${m}.`)
  }
}

// 3. Bezpečnostné pravidlá stránky (CSP) nespustia vložený skript.
const inlineScript = /<script(?![^>]*\bsrc=)[^>]*>/
if (inlineScript.test(text(join(dist, 'crm/index.html')))) {
  fail('crm/index.html: stránka obsahuje vložený skript – bezpečnostné pravidlá stránky (CSP) ho nespustia.')
}

const total = files.reduce((sum, f) => sum + statSync(f).size, 0)
if (inlineScript.test(text(join(dist, 'index.html')))) fail('index.html: stránka obsahuje vložený skript.')
console.log(`✓ Web je pripravený v dist-web: ${files.length} súborov, ${(total / 1048576).toFixed(1)} MB. Obsah priečinka nahrajte do koreňa webu.`)
