// Vygeneruje PNG ikony pre PWA z public/favicon.svg.
// Ikony sú už v repozitári; skript treba spustiť iba po zmene loga.
// Vyžaduje Playwright s Chromiom: NODE_PATH=$(npm root -g) node scripts/make-icons.mjs
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8')
// Maskovateľná ikona: plné pozadie bez zaoblenia a motív zmenšený do bezpečnej zóny.
const inner = svg.replace(/<svg[^>]*>/, '').replace('</svg>', '').replace(/<rect[^>]*\/>/, '')
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1f5f5b"/><g transform="translate(256 256) scale(.74) translate(-256 -256)">${inner}</g></svg>`
// iOS si rohy zaobľuje sám, preto ikona pre plochu nemá priehľadné rohy.
const square = svg.replace('rx="112"', 'rx="0"')

const targets = [
  { file: 'pwa-192.png', size: 192, source: svg },
  { file: 'pwa-512.png', size: 512, source: svg },
  { file: 'pwa-maskable-512.png', size: 512, source: maskable },
  { file: 'apple-touch-icon.png', size: 180, source: square },
]

const browser = await chromium.launch()
for (const { file, size, source } of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${source}`,
  )
  const png = await page.screenshot({ omitBackground: true })
  await writeFile(new URL(`../public/${file}`, import.meta.url), png)
  await page.close()
  console.log(file)
}
await browser.close()
