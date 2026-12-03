// Prevod HTML zdrojov štúdie do PDF (Chromium cez Playwright) a kontrola pretečenia strán.
const { chromium } = require('playwright');
const path = require('path');

const KOREN = path.resolve(__dirname, '..');
const ULOHY = [
  { html: 'studia/zdroj/Hmotova-studia-Levocska-11.html', pdf: 'studia/Hmotova-studia-Levocska-11.pdf', landscape: true, sel: '.p' },
  { html: 'studia/zdroj/Sprievodny-list-UKS.html', pdf: 'studia/Sprievodny-list-UKS.pdf', landscape: false, sel: '.l' },
  { html: 'studia/zdroj/Vykresova-priloha-A3.html', pdf: 'studia/Vykresova-priloha-A3.pdf', landscape: true, sel: '.a3', okraj: 0 },
  { html: 'studia/zdroj/Priloha-vizualizacia.html', pdf: 'studia/Priloha-vizualizacia.pdf', landscape: true, sel: '.p' },
];

(async () => {
  const browser = await chromium.launch();
  let chyba = false;
  for (const u of ULOHY) {
    const page = await browser.newPage();
    await page.goto('file://' + path.join(KOREN, u.html), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    // obsah strany nesmie presahovať pätu ani okraj
    const pretecenie = await page.evaluate((sel) => {
      const out = [];
      document.querySelectorAll(sel).forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const pat = s.querySelector('.pat, .pr');
        const limit = pat ? pat.getBoundingClientRect().top : r.bottom;
        let max = 0;
        let maxX = 0;
        s.querySelectorAll(':scope > *:not(.pat):not(.pr), :scope > * *').forEach((el) => {
          if (el.closest('.pat, .pr')) return;
          const b = el.getBoundingClientRect();
          if (b.height > 0 && b.bottom > max) max = b.bottom;
          if (b.width > 0 && b.right > maxX) maxX = b.right;
        });
        // tabuľka ani obrázok nesmie byť širší než stĺpec, v ktorom je
        let sirsie = 0;
        s.querySelectorAll('table, img').forEach((el) => {
          const rodic = el.parentElement.getBoundingClientRect();
          if (el.getBoundingClientRect().right > rodic.right + 1.5) sirsie += 1;
        });
        const rezerva = Math.round((limit - max) / 3.7795);
        out.push({ strana: i + 1, rezerva_mm: rezerva, vpravo_mm: Math.round((r.right - maxX) / 3.7795), sirsie });
      });
      return out;
    }, u.sel);
    const okraj = u.okraj === undefined ? 8 : u.okraj;   // najmenší voľný okraj vpravo (mm); výkresy A3 idú na celú stranu
    const zle = pretecenie.filter((x) => x.rezerva_mm < (okraj === 0 ? 0 : 1) || x.vpravo_mm < okraj || x.sirsie > 0);
    await page.pdf({ path: path.join(KOREN, u.pdf), format: 'A4', landscape: u.landscape, printBackground: true, preferCSSPageSize: true });
    console.log(`   ${u.pdf}: ${pretecenie.length} strán; rezerva (mm): ${pretecenie.map((x) => x.rezerva_mm).join(' ')}`);
    if (zle.length) { chyba = true; console.log('   PRETEČENIE na stranách: ' + zle.map((x) => x.strana).join(', ')); }
    await page.close();
  }
  await browser.close();
  process.exit(chyba ? 2 : 0);
})();
