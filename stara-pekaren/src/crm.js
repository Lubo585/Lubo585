
import { supabase, configured } from './supabase.js'
import { makeDb } from './db.js'
import './crm.css'

  function h(tag, attrs) {
    var el = document.createElement(tag), k, i, c;
    if (attrs) for (k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      (Array.isArray(c) ? c : [c]).forEach(function (x) {
        if (x == null || x === false) return;
        el.appendChild(typeof x === 'string' || typeof x === 'number' ? document.createTextNode(String(x)) : x);
      });
    }
    return el;
  }
  var $ = function (id) { return document.getElementById(id); };
  var num = function (v, d) { return typeof v === 'number' && isFinite(v) ? v.toLocaleString('sk-SK', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }) : '–'; };
  var eur = function (v) { return typeof v === 'number' && isFinite(v) ? num(v) + ' €' : '–'; };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var dsk = function (s) { if (!s || typeof s !== 'string') return ''; var p = s.split('-'); return p.length === 3 ? Number(p[2]) + '. ' + Number(p[1]) + '. ' + p[0] : s; };
  var str = function (v) { return v == null ? '' : String(v); };

  // ---------- definícia modulov ----------
  var ST = {
    byty: [['Voľný', 'gray'], ['Rezervovaný', 'orange'], ['Zmluva', 'blue'], ['Predaný', 'green']],
    zaujemcovia: [['Nový', 'blue'], ['Kontaktovaný', 'gray'], ['Obhliadka', 'orange'], ['Rezervácia', 'orange'], ['Zmluva', 'green'], ['Stratený', 'red']],
    najomcovia: [['Voľné', 'gray'], ['Rokovanie', 'orange'], ['LOI', 'blue'], ['Zmluva podpísaná', 'green'], ['Odovzdané', 'green']],
    investori: [['Oslovený', 'gray'], ['Rokovanie', 'orange'], ['Podmienky dohodnuté', 'blue'], ['Zmluva podpísaná', 'green'], ['Čerpané', 'green'], ['Splatené', 'gray']],
    dodavatelia: [['Dopyt odoslaný', 'gray'], ['Ponuka prijatá', 'orange'], ['Vybraný', 'blue'], ['Zmluva podpísaná', 'green'], ['Hotovo', 'green'], ['Odmietnutý', 'red']]
  };
  var opts = function (k) { return ST[k].map(function (s) { return s[0]; }); };
  var tone = function (k, v) { var f = ST[k].filter(function (s) { return s[0] === v; })[0]; return f ? f[1] : 'gray'; };
  var M = {
    byty: { title: 'Byty', one: 'byt', primary: 'cislo', fields: [
      ['dom', 'Dom', 'select', ['A', 'B']], ['podlazie', 'Podlažie', 'number'], ['cislo', 'Číslo bytu', 'text'],
      ['dispozicia', 'Dispozícia', 'select', ['1-izbový', '2-izbový', '3-izbový', '4-izbový']], ['plocha', 'Plocha m²', 'number'], ['balkon', 'Balkón m²', 'number'],
      ['cena', 'Cena s DPH €', 'number'], ['naklad', 'Náklad bez DPH €', 'number'], ['stav', 'Stav', 'select', opts('byty')], ['zaujemca', 'Kupujúci / záujemca', 'ref'], ['poznamka', 'Poznámka', 'area']] },
    zaujemcovia: { title: 'Záujemcovia', one: 'záujemca', primary: 'meno', dateKey: 'termin', fields: [
      ['meno', 'Meno', 'text'], ['stav', 'Stav', 'select', opts('zaujemcovia')], ['telefon', 'Telefón', 'text'], ['email', 'E-mail', 'text'],
      ['zdroj', 'Zdroj', 'select', ['Web', 'Odporúčanie', 'Maklér', 'Inzerát', 'Iné']], ['rozpocet', 'Rozpočet €', 'number'],
      ['zaujem', 'O čo má záujem', 'text', null, true], ['dalsi_krok', 'Ďalší krok', 'text'], ['termin', 'Termín', 'date'], ['poznamka', 'Poznámka', 'area']],
      row: function (d) { return { t: d.meno, d: [d.zaujem, d.telefon, d.dalsi_krok].filter(Boolean).join(' · '), amt: typeof d.rozpocet === 'number' ? eur(d.rozpocet) : '' }; } },
    najomcovia: { title: 'Nájomcovia', one: 'jednotka', primary: 'jednotka', dateKey: 'otvorenie', fields: [
      ['jednotka', 'Jednotka', 'text'], ['stav', 'Stav', 'select', opts('najomcovia')], ['najomca', 'Nájomca', 'text'], ['kontakt', 'Kontakt', 'text'],
      ['plocha', 'Plocha m²', 'number'], ['najom', 'Nájom €/m²/mes.', 'number'], ['spn', 'Servisné poplatky €/m²', 'number'], ['zmluva_rokov', 'Dĺžka zmluvy (roky)', 'number'],
      ['otvorenie', 'Plánované otvorenie', 'date'], ['poznamka', 'Poznámka', 'area']],
      row: function (d) { var m = typeof d.plocha === 'number' && typeof d.najom === 'number' ? d.plocha * d.najom : null;
        return { t: d.jednotka, d: [d.najomca, typeof d.plocha === 'number' ? num(d.plocha) + ' m²' : '', typeof d.najom === 'number' ? num(d.najom, 2) + ' €/m²' : ''].filter(Boolean).join(' · '), amt: m != null ? eur(Math.round(m)) + ' / mes.' : '' }; } },
    investori: { title: 'Investori a úver', one: 'záznam', primary: 'nazov', dateKey: 'splatnost', fields: [
      ['nazov', 'Názov', 'text'], ['stav', 'Stav', 'select', opts('investori')], ['typ', 'Typ', 'select', ['Investor', 'Banka', 'Iné']], ['kontakt', 'Kontakt', 'text'],
      ['suma', 'Suma €', 'number'], ['urok', 'Úrok % p. a.', 'number'], ['splatnost', 'Splatnosť', 'date'], ['poznamka', 'Poznámka', 'area']],
      row: function (d) { return { t: d.nazov, d: [d.typ, typeof d.urok === 'number' ? num(d.urok, 1) + ' % p. a.' : '', d.kontakt].filter(Boolean).join(' · '), amt: eur(d.suma) }; } },
    dodavatelia: { title: 'Dodávatelia', one: 'dodávateľ', primary: 'firma', dateKey: 'termin', fields: [
      ['firma', 'Firma', 'text'], ['stav', 'Stav', 'select', opts('dodavatelia')],
      ['oblast', 'Oblasť', 'select', ['Projekt a architekt', 'Statika', 'Búranie', 'Rekonštrukcia hál', 'Bytové domy', 'Siete a prípojky', 'Parkovisko a sadové úpravy', 'Dozor', 'Posudky', 'Iné']],
      ['kontakt', 'Kontakt', 'text'], ['ponuka', 'Ponuka bez DPH €', 'number'], ['termin', 'Termín', 'date'], ['poznamka', 'Poznámka', 'area']],
      row: function (d) { return { t: d.firma, d: [d.oblast, d.kontakt].filter(Boolean).join(' · '), amt: typeof d.ponuka === 'number' ? eur(d.ponuka) : '' }; } },
    ulohy: { title: 'Úlohy', one: 'úloha', primary: 'text', dateKey: 'termin', fields: [
      ['text', 'Úloha', 'text', null, true], ['oblast', 'Oblasť', 'select', ['Byty', 'Nájomcovia', 'Financovanie', 'Stavba', 'Povolenia']], ['termin', 'Termín', 'date'],
      ['hotovo', 'Hotovo', 'check'], ['poznamka', 'Poznámka', 'area']] }
  };
  var TABS = [['prehlad', 'Prehľad'], ['byty', 'Byty'], ['dokumenty', 'Dokumenty'], ['zaujemcovia', 'Záujemcovia'], ['najomcovia', 'Nájomcovia'], ['investori', 'Investori'], ['dodavatelia', 'Dodávatelia'], ['ulohy', 'Úlohy'], ['ekonomika', 'Ekonomika']];
  var COLS = ['byty', 'zaujemcovia', 'najomcovia', 'investori', 'dodavatelia', 'ulohy'];
  M.tim = { title: 'Tím', one: 'člen tímu', primary: 'email', fields: [
    ['email', 'E-mail účtu', 'text', null, true], ['meno', 'Meno', 'text'], ['rola', 'Rola', 'select', ['clen', 'spravca']]],
    row: function (d) { return { t: d.meno || d.email, d: d.meno ? d.email : '', amt: d.rola === 'spravca' ? 'správca' : 'člen' }; } };

  // Dokumenty: súbory sú v súkromnom úložisku „dokumenty“, tabuľka dokumenty drží ich popis.
  var KAT = ['Pôdorys', 'Fotodokumentácia', 'Vizualizácia', 'Dokument'];
  var KAT_DIR = { 'Pôdorys': 'podorysy', 'Fotodokumentácia': 'fotodokumentacia', 'Vizualizácia': 'vizualizacie', 'Dokument': 'dokumenty' };
  var KAT_MN = { 'Pôdorys': 'Pôdorysy', 'Fotodokumentácia': 'Fotodokumentácia', 'Vizualizácia': 'Vizualizácie', 'Dokument': 'Dokumenty' };
  M.dokumenty = { title: 'Dokumenty', one: 'dokument', primary: 'nazov', keep: ['subor', 'typ', 'velkost', 'nahral'], fields: [
    ['nazov', 'Názov', 'text', null, true], ['kategoria', 'Kategória', 'select', KAT], ['dom', 'Dom', 'select', ['A', 'B']], ['byt', 'Byt', 'refbyt'], ['poznamka', 'Poznámka', 'area']] };
  M.ekonomika = { title: 'Ekonomika' };
  var EXTRA = ['dokumenty', 'ekonomika'];
  var DPH = 1.23, MAX_MB = 50;

  var S = { tab: 'prehlad', data: {}, loaded: {}, db: null, canWrite: true, q: '', f: '', bv: 'domy', email: '', slow: false, dbDown: false };
  COLS.concat(EXTRA).forEach(function (c) { S.data[c] = []; });
  try { if (localStorage.getItem('sp-crm-byty') === 'zisk') S.bv = 'zisk'; } catch (e) {}
  try { var saved = localStorage.getItem('sp-crm-tab'); if (saved && TABS.some(function (t) { return t[0] === saved; })) S.tab = saved; } catch (e) {}

  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2600); }
  function errText(e) {
    var c = e && e.code;
    if (c === 'P0001' && e.message) return e.message;
    if (c === '23514') return 'E-mail zadajte malými písmenami.';
    if (c === '42501') return 'Zápis bol odmietnutý. Váš účet nemá právo meniť údaje.';
    if (c === '23503') return 'Záznam sa nedá uložiť, odkazuje na niečo, čo už neexistuje.';
    if (c === 'PGRST301' || (e && e.status === 401)) return 'Prihlásenie vypršalo. Prihláste sa znova.';
    return 'Uloženie sa nepodarilo. Skúste to znova.';
  }

  // ---------- lišta ----------
  function renderTabs() {
    var el = $('tabs'); el.textContent = '';
    TABS.forEach(function (t) {
      el.appendChild(h('button', { type: 'button', role: 'tab', id: 'tab-' + t[0], 'aria-selected': S.tab === t[0] ? 'true' : 'false', onclick: function () { go(t[0]); } }, t[1]));
    });
  }
  function go(tab) { S.tab = tab; S.q = ''; S.f = ''; try { localStorage.setItem('sp-crm-tab', tab); } catch (e) {} renderTabs(); renderTools(); renderView(); window.scrollTo(0, 0); }

  function renderTools() {
    var el = $('tools'); el.textContent = '';
    var title = S.tab === 'prehlad' ? 'Prehľad' : M[S.tab].title;
    el.appendChild(h('h2', { text: title }));
    if (S.tab === 'prehlad' || S.tab === 'ekonomika') return;
    if (S.tab === 'byty') {
      var seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Zobrazenie bytov' });
      [['domy', 'Domy'], ['zisk', 'Zisk']].forEach(function (o) {
        seg.appendChild(h('button', { type: 'button', id: 'bv-' + o[0], 'aria-pressed': S.bv === o[0] ? 'true' : 'false', onclick: function () { S.bv = o[0]; try { localStorage.setItem('sp-crm-byty', o[0]); } catch (e) {} renderTools(); renderView(); } }, o[1]));
      });
      el.appendChild(seg);
    }
    if (S.tab === 'dokumenty' && !supabase) return;
    if (S.tab !== 'byty') {
      el.appendChild(h('input', { class: 'field', type: 'search', id: 'q', placeholder: 'Hľadať', 'aria-label': 'Hľadať', value: S.q, oninput: function (e) { S.q = e.target.value; renderView(); } }));
    }
    if (ST[S.tab]) {
      var sel = h('select', { class: 'field', id: 'f', 'aria-label': 'Filter podľa stavu', onchange: function (e) { S.f = e.target.value; renderView(); } }, h('option', { value: '' }, 'Všetky stavy'));
      ST[S.tab].forEach(function (s) { sel.appendChild(h('option', { value: s[0] }, s[0])); });
      sel.value = S.f; el.appendChild(sel);
    }
    if (S.tab === 'dokumenty') {
      var ks = h('select', { class: 'field', id: 'f', 'aria-label': 'Filter podľa kategórie', onchange: function (e) { S.f = e.target.value; renderView(); } }, h('option', { value: '' }, 'Všetky kategórie'));
      KAT.forEach(function (k) { ks.appendChild(h('option', { value: k }, KAT_MN[k])); });
      ks.value = S.f; el.appendChild(ks);
      if (S.canWrite && S.db) el.appendChild(h('button', { class: 'btn primary', type: 'button', id: 'add', onclick: function () { uploadSheet(S.f ? { kategoria: S.f } : null); } }, 'Nahrať súbory'));
      return;
    }
    if (S.canWrite && S.db) el.appendChild(h('button', { class: 'btn primary', type: 'button', id: 'add', onclick: function () { openSheet(S.tab, null); } }, 'Pridať'));
  }

  // ---------- pohľady ----------
  function loading(col) {
    if (!S.db) return h('div', { class: 'empty' }, S.dbDown ? 'Údaje sa nedajú načítať.' : 'Pripájam sa k údajom…');
    if (!S.loaded[col]) return h('div', { class: 'empty' }, S.slow ? 'Údaje sa zatiaľ nepodarilo načítať. Skúšam ďalej.' : 'Načítavam…');
    return null;
  }
  function byStage(col, list) {
    var order = {}; (ST[col] || []).forEach(function (s, i) { order[s[0]] = i; });
    return list.slice().sort(function (a, b) {
      var x = order[a.stav] == null ? 99 : order[a.stav], y = order[b.stav] == null ? 99 : order[b.stav];
      if (x !== y) return x - y;
      return str(a[M[col].primary]).localeCompare(str(b[M[col].primary]), 'sk');
    });
  }
  function dateEl(s) { if (!s) return null; return h('span', { class: 'date' + (s < today() ? ' late' : '') }, dsk(s)); }

  function listView(col) {
    var wait = loading(col); if (wait) return h('div', { class: 'card' }, wait);
    var m = M[col], q = S.q.trim().toLowerCase();
    var teamNote = col === 'tim' ? h('p', { class: 'note' }, 'Prístup k údajom má len ten, koho e-mail je v tomto zozname. Účet s heslom sa vytvára v Supabase (Authentication → Users); tu určujete, kto smie údaje vidieť. Správca navyše spravuje tento zoznam.') : null;
    var list = S.data[col].filter(function (d) {
      if (S.f && d.stav !== S.f) return false;
      if (!q) return true;
      return Object.keys(d).some(function (k) { return k !== 'id' && str(d[k]).toLowerCase().indexOf(q) >= 0; });
    });
    var card = h('div', { class: 'card' });
    if (!S.data[col].length) { card.appendChild(h('div', { class: 'empty' }, 'Zatiaľ tu nič nie je. ' + (S.canWrite ? 'Prvý záznam pridáte tlačidlom Pridať.' : ''))); return card; }
    if (!list.length) { card.appendChild(h('div', { class: 'empty' }, 'Hľadaniu nič nezodpovedá.')); return card; }
    byStage(col, list).forEach(function (d) {
      var r = m.row(d);
      card.appendChild(h('button', { class: 'row', type: 'button', onclick: function () { openSheet(col, d); } },
        h('span', { class: 'main' }, h('span', { class: 't' }, r.t || '(bez názvu)'), r.d ? h('span', { class: 'd' }, r.d) : null),
        h('span', { class: 'r' }, d.stav ? h('span', { class: 'pill ' + tone(col, d.stav) }, d.stav) : null, r.amt ? h('span', { class: 'amt' }, r.amt) : null, m.dateKey && col !== 'investori' ? dateEl(d[m.dateKey]) : (d[m.dateKey] ? h('span', { class: 'date' }, dsk(d[m.dateKey])) : null))));
    });
    return teamNote ? h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, card, teamNote) : card;
  }

  function tasksView() {
    var wait = loading('ulohy'); if (wait) return h('div', { class: 'card' }, wait);
    var q = S.q.trim().toLowerCase();
    var list = S.data.ulohy.filter(function (d) { return !q || (str(d.text) + ' ' + str(d.oblast) + ' ' + str(d.poznamka)).toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { if (!!a.hotovo !== !!b.hotovo) return a.hotovo ? 1 : -1; return str(a.termin || '9999').localeCompare(str(b.termin || '9999')) || str(a.text).localeCompare(str(b.text), 'sk'); });
    var card = h('div', { class: 'card' });
    if (!list.length) { card.appendChild(h('div', { class: 'empty' }, S.data.ulohy.length ? 'Hľadaniu nič nezodpovedá.' : 'Žiadne úlohy. Pridajte prvú tlačidlom Pridať.')); return card; }
    list.forEach(function (d) {
      var cb = h('input', { type: 'checkbox', 'aria-label': 'Hotovo: ' + str(d.text), disabled: !S.canWrite, onclick: function (e) { e.stopPropagation(); }, onchange: function (e) { toggleTask(d, e.target); } });
      cb.checked = !!d.hotovo;
      card.appendChild(h('div', { class: 'row' + (d.hotovo ? ' done' : ''), role: 'button', tabindex: '0', onclick: function () { openSheet('ulohy', d); }, onkeydown: function (e) { if (e.key === 'Enter') openSheet('ulohy', d); } },
        cb, h('span', { class: 'main' }, h('span', { class: 't' }, d.text || '(bez textu)'), d.poznamka ? h('span', { class: 'd' }, d.poznamka) : null),
        h('span', { class: 'r' }, d.oblast ? h('span', { class: 'pill gray' }, d.oblast) : null, d.hotovo ? null : dateEl(d.termin))));
    });
    return card;
  }
  function toggleTask(d, cb) {
    cb.disabled = true;
    var body = Object.assign({}, d); delete body.id; body.hotovo = cb.checked; body.zmenene = new Date().toISOString();
    S.db.collection('ulohy').doc(d.id).set(body).catch(function (e) { cb.checked = !cb.checked; toast(errText(e)); }).then(function () { cb.disabled = false; });
  }

  function flatsView() {
    var wait = loading('byty'); if (wait) return h('div', { class: 'card' }, wait);
    var all = S.data.byty, wrap = h('div', { style: 'display:flex;flex-direction:column;gap:16px' });
    var chips = h('div', { class: 'chips' });
    ST.byty.forEach(function (s) {
      var l = all.filter(function (b) { return (b.stav || 'Voľný') === s[0]; });
      var v = l.reduce(function (a, b) { return a + (typeof b.cena === 'number' ? b.cena : 0); }, 0);
      chips.appendChild(h('span', { class: 'chip' }, h('span', { class: 'pill ' + s[1] }, s[0]), ' ', h('b', null, String(l.length)), l.length ? ' · ' + eur(v) : ''));
    });
    wrap.appendChild(chips);
    if (all.length && S.bv === 'zisk') { profitView(wrap); return wrap; }
    if (!all.length) { wrap.appendChild(h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Zatiaľ tu nie sú žiadne byty. ' + (S.canWrite ? 'Pridajte prvý tlačidlom Pridať.' : '')))); return wrap; }
    var names = {}; S.data.zaujemcovia.forEach(function (z) { names[z.id] = z.meno; });
    var doms = {}; all.forEach(function (b) { var k = b.dom || '?'; (doms[k] = doms[k] || []).push(b); });
    Object.keys(doms).sort().forEach(function (dom) {
      var floors = {}; doms[dom].forEach(function (b) { var f = typeof b.podlazie === 'number' ? b.podlazie : 0; (floors[f] = floors[f] || []).push(b); });
      var tb = h('table');
      Object.keys(floors).map(Number).sort(function (a, b) { return b - a; }).forEach(function (f) {
        var tr = h('tr', null, h('th', { scope: 'row' }, f + '. NP'));
        floors[f].sort(function (a, b) { return str(a.cislo).localeCompare(str(b.cislo), 'sk', { numeric: true }); }).forEach(function (b) {
          if (S.f && (b.stav || 'Voľný') !== S.f) { tr.appendChild(h('td', null, h('div', { class: 'flat', style: 'opacity:0.25;cursor:default' }, h('span', { class: 'n' }, dom + '-' + str(b.cislo)), h('span', { class: 'm' }, b.stav || 'Voľný')))); return; }
          var t = tone('byty', b.stav || 'Voľný');
          tr.appendChild(h('td', null, h('button', { class: 'flat ' + (t === 'gray' ? '' : t), type: 'button', onclick: function () { openSheet('byty', b); } },
            h('span', { class: 'n' }, dom + '-' + str(b.cislo)),
            h('span', { class: 'm' }, [b.dispozicia, typeof b.plocha === 'number' ? num(b.plocha) + ' m²' : ''].filter(Boolean).join(' · ')),
            h('span', { class: 'p' }, eur(b.cena)),
            h('span', { class: 'm' }, b.zaujemca && names[b.zaujemca] ? names[b.zaujemca] : (b.stav || 'Voľný')))));
        });
        tb.appendChild(tr);
      });
      wrap.appendChild(h('div', { class: 'card' }, h('h3', null, 'Bytový dom ' + dom), h('div', { class: 'stack' }, tb)));
    });
    wrap.appendChild(h('p', { class: 'note' }, 'Plochy a ceny bytov vychádzajú zo schémy pôdorysov a ceny 3 000 €/m² s DPH. Upravte ich podľa projektu architekta.'));
    return wrap;
  }

  // ---------- zisk na bytoch ----------
  var th = function (t, cls) { return h('th', { scope: 'col', class: cls || null }, t); };
  var td = function (t, cls) { return h('td', { class: cls || null }, t); };
  var sign = function (v) { return v < 0 ? ' neg' : ''; };
  function profitView(wrap) {
    var list = S.data.byty.filter(function (b) { return !S.f || (b.stav || 'Voľný') === S.f; }).sort(function (a, b) {
      return str(a.dom).localeCompare(str(b.dom)) || (a.podlazie || 0) - (b.podlazie || 0) || str(a.cislo).localeCompare(str(b.cislo), 'sk', { numeric: true });
    });
    var tb = h('tbody'), zero = function () { return { n: 0, pl: 0, cena: 0, trzba: 0, nakl: 0, bez: 0 }; }, tot = zero(), sub = zero(), cur = null;
    var sumRow = function (label, a, cls) {
      var z = a.trzba - a.nakl;
      return h('tr', { class: cls }, td(label), td(''), td(num(a.pl, 1), 'n'), td(a.n + ' bytov'), td(eur(Math.round(a.cena)), 'n'), td(eur(Math.round(a.trzba)), 'n'), td(eur(Math.round(a.nakl)), 'n'),
        td(eur(Math.round(z)), 'n' + sign(z)), td(a.trzba ? num(z / a.trzba * 100, 1) + ' %' : '–', 'n'));
    };
    var flush = function () { if (cur != null && sub.n) tb.appendChild(sumRow('Dom ' + cur + ' spolu', sub, 'sub')); sub = zero(); };
    list.forEach(function (b) {
      var k = b.dom || '?'; if (k !== cur) { flush(); cur = k; }
      var has = typeof b.cena === 'number' && typeof b.naklad === 'number', t = typeof b.cena === 'number' ? b.cena / DPH : null, z = has ? t - b.naklad : null;
      [tot, sub].forEach(function (a) { a.n++; a.pl += typeof b.plocha === 'number' ? b.plocha : 0; if (has) { a.cena += b.cena; a.trzba += t; a.nakl += b.naklad; } else a.bez++; });
      tb.appendChild(h('tr', null,
        td(h('button', { class: 'lnk', type: 'button', onclick: function () { openSheet('byty', b); } }, str(b.dom) + '-' + str(b.cislo))),
        td(typeof b.podlazie === 'number' ? b.podlazie + '. NP' : '–'), td(num(b.plocha, 1), 'n'),
        td(h('span', { class: 'pill ' + tone('byty', b.stav || 'Voľný') }, b.stav || 'Voľný')),
        td(eur(b.cena), 'n'), td(t != null ? eur(Math.round(t)) : '–', 'n'), td(typeof b.naklad === 'number' ? eur(Math.round(b.naklad)) : '–', 'n'),
        td(z != null ? eur(Math.round(z)) : '–', 'n' + (z != null ? sign(z) : '')), td(z != null && t ? num(z / t * 100, 1) + ' %' : '–', 'n')));
    });
    flush();
    if (!list.length) { wrap.appendChild(h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Filtru nezodpovedá žiadny byt.'))); return; }
    tb.appendChild(sumRow(S.f ? 'Spolu – ' + S.f : 'Byty spolu', tot, 'vysledok'));
    wrap.appendChild(h('div', { class: 'card' }, h('h3', null, 'Zisk na bytoch po jednom'), h('div', { class: 'tblw' }, h('table', { class: 'tbl wide-t' },
      h('thead', null, h('tr', null, th('Byt'), th('Podlažie'), th('Plocha m²', 'n'), th('Stav'), th('Cena s DPH', 'n'), th('Tržba bez DPH', 'n'), th('Náklad bez DPH', 'n'), th('Zisk', 'n'), th('Marža', 'n'))), tb))));
    if (tot.bez) wrap.appendChild(h('p', { class: 'note' }, 'Bytov bez ceny alebo nákladu: ' + tot.bez + '. V súčtoch nie sú.'));
    wrap.appendChild(h('p', { class: 'note' }, 'Zisk bytu je tržba bez DPH mínus náklad bez DPH, pred hodnotou areálu a úrokmi. Náklad bytu tvorí stavba počítaná z čistej plochy bytu (nižšia sadzba na existujúcich podlažiach, vyššia v nadstavbe) a podiel na výťahoch, statike, parkovaní, zeleni, projekte, rezerve a provízii z predaja podľa plochy bytu. Sadzby sú v záložke Ekonomika. Tržba za parkovacie miesto v riadkoch bytov nie je. Náklad každého bytu sa dá prepísať v jeho karte.'));
    var model = ekonCard('Zisk na bytoch'); if (model) { wrap.appendChild(model); wrap.appendChild(h('p', { class: 'note' }, 'Súhrn je z finančného modelu (realistický scenár). Od súčtu tabuľky sa líši o predaj parkovacích miest a o zaokrúhlenie plôch bytov.')); }
  }

  // ---------- ekonomika ----------
  function ekonCard(sek) {
    var rows = S.data.ekonomika.filter(function (r) { return r.sekcia === sek; }).sort(function (a, b) { return (a.poradie || 0) - (b.poradie || 0); });
    if (!rows.length) return null;
    var tb = h('tbody');
    rows.forEach(function (r) {
      var q = typeof r.mnozstvo === 'number' ? num(r.mnozstvo, r.mnozstvo % 1 ? 1 : 0) + (r.jednotka ? ' ' + r.jednotka : '') : '';
      tb.appendChild(h('tr', { class: r.druh === 'spolu' || r.druh === 'vysledok' ? r.druh : null },
        td([h('span', { class: 't' }, r.polozka), q && typeof r.cena === 'number' ? h('span', { class: 'd om' }, q + ' × ' + eur(Math.round(r.cena))) : null, r.poznamka ? h('span', { class: 'd' }, r.poznamka) : null]),
        td(q, 'n hm'), td(typeof r.cena === 'number' ? eur(Math.round(r.cena)) : '', 'n hm'),
        td(typeof r.suma === 'number' ? eur(Math.round(r.suma)) : '–', 'n' + (typeof r.suma === 'number' ? sign(r.suma) : ''))));
    });
    return h('div', { class: 'card' }, h('h3', null, sek), h('div', { class: 'tblw' }, h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, th('Položka'), th('Množstvo', 'n hm'), th('Jedn. cena', 'n hm'), th('Suma bez DPH', 'n'))), tb)));
  }
  function rentCard() {
    var list = S.data.najomcovia.slice().sort(function (a, b) { return (b.plocha || 0) * (b.najom || 0) - (a.plocha || 0) * (a.najom || 0); });
    if (!list.length) return null;
    var tb = h('tbody'), T = { pl: 0, n: 0, s: 0 };
    list.forEach(function (x) {
      var pl = typeof x.plocha === 'number' ? x.plocha : 0, n = typeof x.najom === 'number' ? pl * x.najom : null, sp = typeof x.spn === 'number' ? pl * x.spn : null;
      T.pl += pl; T.n += n || 0; T.s += sp || 0;
      tb.appendChild(h('tr', null, td([h('span', { class: 't' }, x.jednotka || '(bez názvu)'), h('span', { class: 'd' }, x.najomca || 'zatiaľ bez nájomcu'),
          h('span', { class: 'd om' }, num(pl) + ' m² · nájom ' + (typeof x.najom === 'number' ? num(x.najom, 2) : '–') + ' € · poplatky ' + (typeof x.spn === 'number' ? num(x.spn, 2) : '–') + ' € / m²')]),
        td(num(pl), 'n hm'), td(typeof x.najom === 'number' ? num(x.najom, 2) + ' €' : '–', 'n hm'), td(n != null ? eur(Math.round(n)) : '–', 'n'),
        td(typeof x.spn === 'number' ? num(x.spn, 2) + ' €' : '–', 'n hm'), td(sp != null ? eur(Math.round(sp)) : '–', 'n')));
    });
    tb.appendChild(h('tr', { class: 'vysledok' }, td('Spolu mesačne'), td(num(T.pl), 'n hm'), td('', 'n hm'), td(eur(Math.round(T.n)), 'n'), td('', 'n hm'), td(eur(Math.round(T.s)), 'n')));
    tb.appendChild(h('tr', { class: 'spolu' }, td('Spolu ročne'), td('', 'n hm'), td('', 'n hm'), td(eur(Math.round(T.n * 12)), 'n'), td('', 'n hm'), td(eur(Math.round(T.s * 12)), 'n')));
    return h('div', { class: 'card' }, h('h3', null, 'Nájomné a servisné poplatky'), h('div', { class: 'tblw' }, h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, th('Jednotka'), th('Plocha m²', 'n hm'), th('Nájom / m²', 'n hm'), th('Nájom / mes.', 'n'), th('Servisné popl. / m²', 'n hm'), th('Servisné popl. / mes.', 'n'))), tb)));
  }
  function ekonView() {
    var wait = loading('ekonomika'); if (wait) return h('div', { class: 'card' }, wait);
    var wrap = h('div', { class: 'col' }), seen = [];
    S.data.ekonomika.slice().sort(function (a, b) { return (a.poradie || 0) - (b.poradie || 0); }).forEach(function (r) { if (seen.indexOf(r.sekcia) < 0) seen.push(r.sekcia); });
    if (!seen.length) wrap.appendChild(h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Ekonomika projektu zatiaľ nie je vyplnená.')));
    seen.forEach(function (sek, i) {
      wrap.appendChild(ekonCard(sek));
      if (sek === 'Zisk na bytoch') wrap.appendChild(h('p', { class: 'note' }, 'Zisk po jednotlivých bytoch je v záložke Byty, prepínač Zisk. Spoločné náklady sú na byty rozdelené podľa plochy a podielu na stavebných nákladoch.'));
      if (i === 0) {
        wrap.appendChild(h('p', { class: 'note' }, 'Sumy sú bez DPH z finančného modelu, realistický scenár, celý projekt. Nie sú v nich hodnota areálu ani úroky.'));
        var rc = rentCard();
        if (rc) { wrap.appendChild(rc); wrap.appendChild(h('p', { class: 'note' }, 'Servisné poplatky platí nájomca popri nájomnom a kryjú prevádzku areálu vrátane parkoviska; do výnosov projektu sa nepočítajú. Energie si platí každý nájomca zvlášť podľa vlastnej spotreby. Hodnoty sa menia v záložke Nájomcovia.')); }
      }
    });
    return wrap;
  }

  // ---------- dokumenty ----------
  var URLS = {}, urlBusy = false, sheetDocs = null;
  function signed(path) { var u = URLS[path]; return u && u.url && u.exp > Date.now() ? u.url : null; }
  function ensureUrls(paths) {
    if (!supabase || urlBusy) return;
    var now = Date.now(), need = paths.filter(function (p, i) { return p && paths.indexOf(p) === i && !(URLS[p] && URLS[p].exp > now); });
    if (!need.length) return;
    urlBusy = true;
    supabase.storage.from('dokumenty').createSignedUrls(need, 3600).then(function (r) {
      urlBusy = false;
      var got = {}; ((r && r.data) || []).forEach(function (x) { if (x && x.path && x.signedUrl) got[x.path] = x.signedUrl; });
      need.forEach(function (p) { URLS[p] = got[p] ? { url: got[p], exp: Date.now() + 50 * 60000 } : { url: null, exp: Date.now() + 60000 }; });
      if (S.tab === 'dokumenty') renderView();
      if (sheetDocs) sheetDocs();
    }, function () { urlBusy = false; });
  }
  function isImg(d) { return /^image\//.test(str(d.typ)) || /\.(jpe?g|png|webp|gif|avif)$/i.test(str(d.subor)); }
  function extOf(d) { var m = /\.([a-z0-9]{1,5})$/i.exec(str(d.subor)); return m ? m[1].toUpperCase() : 'SÚBOR'; }
  function sizeOf(v) { if (typeof v !== 'number') return ''; return v >= 1048576 ? num(v / 1048576, 1) + ' MB' : num(Math.max(1, Math.round(v / 1024))) + ' kB'; }
  function flatName(id) { if (!id) return ''; var b = S.data.byty.filter(function (x) { return x.id === id; })[0]; return b ? 'Byt ' + str(b.dom) + '-' + str(b.cislo) : ''; }
  function docCard(d) {
    var url = signed(d.subor), meta = [d.byt ? flatName(d.byt) : (d.dom ? 'Dom ' + d.dom : ''), sizeOf(d.velkost)].filter(Boolean).join(' · ');
    return h('div', { class: 'doc' },
      h('a', { class: 'thumb' + (d.kategoria === 'Pôdorys' ? ' fit' : ''), href: url, target: '_blank', rel: 'noopener', 'aria-label': 'Otvoriť: ' + str(d.nazov) },
        isImg(d) && url ? h('img', { src: url, alt: '', loading: 'lazy' }) : h('span', { class: 'ext' }, extOf(d))),
      h('div', { class: 'meta' }, h('span', { class: 't' }, d.nazov || '(bez názvu)'), meta ? h('span', { class: 'd' }, meta) : null),
      h('div', { class: 'acts' }, h('a', { class: 'btn small', href: url, target: '_blank', rel: 'noopener' }, 'Otvoriť'),
        S.canWrite ? h('button', { class: 'btn small', type: 'button', onclick: function () { openSheet('dokumenty', d); } }, 'Upraviť') : null));
  }
  var docSort = function (a, b) { return str(a.dom).localeCompare(str(b.dom)) || flatName(a.byt).localeCompare(flatName(b.byt), 'sk', { numeric: true }) || str(a.nazov).localeCompare(str(b.nazov), 'sk', { numeric: true }); };
  function docsView() {
    if (!supabase) return h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Dokumenty sú dostupné až po pripojení databázy.'));
    var wait = loading('dokumenty'); if (wait) return h('div', { class: 'card' }, wait);
    var all = S.data.dokumenty, q = S.q.trim().toLowerCase(), wrap = h('div', { class: 'col' });
    var list = all.filter(function (d) {
      if (S.f && d.kategoria !== S.f) return false;
      return !q || [d.nazov, d.poznamka, flatName(d.byt), d.dom ? 'dom ' + d.dom : '', d.kategoria].map(str).join(' ').toLowerCase().indexOf(q) >= 0;
    });
    ensureUrls(list.map(function (d) { return d.subor; }));
    if (all.length && !list.length) wrap.appendChild(h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Hľadaniu nič nezodpovedá.')));
    KAT.forEach(function (k) {
      if (S.f && S.f !== k) return;
      var l = list.filter(function (d) { return d.kategoria === k; }).sort(docSort);
      if (!l.length) {
        if (!q && (k === 'Fotodokumentácia' || S.f === k || !all.length)) wrap.appendChild(h('div', { class: 'card' }, h('h3', null, KAT_MN[k]),
          h('div', { class: 'empty' }, k === 'Fotodokumentácia' ? 'Zatiaľ žiadne fotografie. Nahrajte ich tlačidlom Nahrať súbory a vyberte byt alebo dom, ku ktorému patria.' : 'Zatiaľ tu nič nie je.')));
        return;
      }
      var grid = h('div', { class: 'docs' }); l.forEach(function (d) { grid.appendChild(docCard(d)); });
      wrap.appendChild(h('div', { class: 'card' }, h('h3', null, KAT_MN[k] + ' · ' + l.length), grid));
    });
    wrap.appendChild(h('p', { class: 'note' }, 'Súbory sú v súkromnom úložisku a otvoria sa len prihlásenému členovi tímu. Jeden súbor môže mať najviac ' + MAX_MB + ' MB.'));
    return wrap;
  }
  function safeName(n) { return (str(n).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80)) || 'subor'; }
  function uploadSheet(pre) {
    closeSheet(); pre = pre || {};
    var mk = function (id, list, val) { var s = h('select', { class: 'field', id: id }); list.forEach(function (o) { s.appendChild(h('option', { value: o[0] }, o[1])); }); s.value = val || list[0][0]; return s; };
    var files = h('input', { class: 'field', id: 'up-files', type: 'file', multiple: true });
    var kat = mk('up-kat', KAT.map(function (k) { return [k, k]; }), pre.kategoria || 'Fotodokumentácia');
    var dom = mk('up-dom', [['', '–'], ['A', 'A'], ['B', 'B']], pre.dom || '');
    var flats = S.data.byty.slice().sort(function (a, b) { return (str(a.dom) + str(a.cislo)).localeCompare(str(b.dom) + str(b.cislo), 'sk', { numeric: true }); });
    var byt = mk('up-byt', [['', '–']].concat(flats.map(function (b) { return [b.id, str(b.dom) + '-' + str(b.cislo)]; })), pre.byt || '');
    byt.addEventListener('change', function () { var b = flats.filter(function (x) { return x.id === byt.value; })[0]; if (b && b.dom) dom.value = b.dom; });
    var poz = h('textarea', { class: 'field', id: 'up-poz', rows: '2' });
    var err = h('p', { class: 'err', hidden: true }), info = h('p', { class: 'note wide', hidden: true }), save = h('button', { class: 'btn primary', type: 'submit' }, 'Nahrať');
    var fail = function (msg) { err.textContent = msg; err.hidden = false; };
    var form = h('form', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Nahrať súbory', onsubmit: function (e) {
      e.preventDefault(); if (!S.canWrite || !supabase) return;
      var list = Array.prototype.slice.call(files.files || []);
      if (!list.length) { fail('Vyberte aspoň jeden súbor.'); return; }
      var big = list.filter(function (f) { return f.size > MAX_MB * 1048576; })[0];
      if (big) { fail('Súbor „' + big.name + '“ má viac ako ' + MAX_MB + ' MB.'); return; }
      save.disabled = true; err.hidden = true; info.hidden = false;
      var done = 0, failed = [], store = supabase.storage.from('dokumenty');
      (function next(i) {
        if (i >= list.length) {
          if (!failed.length) { closeSheet(); toast(done === 1 ? 'Súbor nahraný' : 'Nahrané súbory: ' + done); return; }
          save.disabled = false; info.textContent = done ? 'Nahrané: ' + done + ' z ' + list.length + '.' : ''; info.hidden = !done;
          fail('Nepodarilo sa nahrať: ' + failed.join(', ') + '.'); return;
        }
        var f = list[i], path = KAT_DIR[kat.value] + '/' + crypto.randomUUID() + '-' + safeName(f.name), now = new Date().toISOString();
        info.textContent = 'Nahrávam ' + (i + 1) + ' z ' + list.length + '…';
        store.upload(path, f, { contentType: f.type || 'application/octet-stream', upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          return S.db.collection('dokumenty').doc().set({ nazov: f.name.replace(/\.[A-Za-z0-9]{1,5}$/, '') || f.name, kategoria: kat.value, dom: dom.value || null, byt: byt.value || null, subor: path,
            typ: f.type || null, velkost: f.size, poznamka: poz.value.trim() || null, nahral: S.email || null, vytvorene: now, zmenene: now })
            .catch(function (e2) { return store.remove([path]).then(function () { throw e2; }, function () { throw e2; }); });
        }).then(function () { done++; }, function () { failed.push(f.name); }).then(function () { next(i + 1); });
      })(0);
    } },
      h('header', null, h('h3', null, 'Nahrať súbory'), h('button', { class: 'btn', type: 'button', onclick: closeSheet }, 'Zavrieť')),
      h('div', { class: 'body' },
        h('label', { class: 'wide', for: 'up-files' }, 'Súbory (fotografie, PDF, výkresy)', files),
        h('label', { for: 'up-kat' }, 'Kategória', kat), h('label', { for: 'up-dom' }, 'Dom', dom),
        h('label', { class: 'wide', for: 'up-byt' }, 'Byt (ak súbory patria ku konkrétnemu bytu)', byt),
        h('label', { class: 'wide', for: 'up-poz' }, 'Poznámka', poz), info, err),
      h('footer', null, h('span', { class: 'sp' }), save));
    var back = h('div', { class: 'back', onclick: function (e) { if (e.target === back) closeSheet(); } }, form);
    $('sheet-root').appendChild(back); sheetOpen = 'upload'; document.addEventListener('keydown', onEsc);
  }
  // Doplnok karty bytu: zisk a súbory, ktoré k bytu patria.
  function flatExtras(doc) {
    var box = h('div', { class: 'wide extras' });
    var draw = function () {
      box.textContent = '';
      var t = typeof doc.cena === 'number' ? doc.cena / DPH : null, z = t != null && typeof doc.naklad === 'number' ? t - doc.naklad : null;
      if (z != null) box.appendChild(h('p', { class: 'sum' }, 'Tržba bez DPH ' + eur(Math.round(t)) + ' · náklad ' + eur(Math.round(doc.naklad)) + ' · ',
        h('b', { class: z < 0 ? 'neg' : null }, 'zisk ' + eur(Math.round(z))), t ? ' (' + num(z / t * 100, 1) + ' %)' : ''));
      if (!supabase) return;
      var mine = S.data.dokumenty.filter(function (d) { return d.byt === doc.id; }).sort(docSort);
      var plans = S.data.dokumenty.filter(function (d) { return !d.byt && d.kategoria === 'Pôdorys' && d.dom && d.dom === doc.dom; }).sort(docSort);
      ensureUrls(mine.concat(plans).map(function (d) { return d.subor; }));
      var sec = function (title, l) { var g = h('div', { class: 'docs' }); l.forEach(function (d) { g.appendChild(docCard(d)); }); box.appendChild(h('h4', null, title)); box.appendChild(g); };
      if (mine.length) sec('Fotografie a dokumenty bytu', mine);
      if (plans.length) sec('Pôdorysy domu ' + doc.dom, plans);
      if (!mine.length) box.appendChild(h('p', { class: 'note' }, 'K tomuto bytu zatiaľ nie sú nahrané žiadne fotografie ani dokumenty.'));
      if (S.canWrite && S.db) box.appendChild(h('div', null, h('button', { class: 'btn small', type: 'button', onclick: function () { uploadSheet({ byt: doc.id, dom: doc.dom, kategoria: 'Fotodokumentácia' }); } }, 'Nahrať súbory k bytu')));
    };
    sheetDocs = draw; draw(); return box;
  }

  function overview() {
    var wrap = h('div', { style: 'display:flex;flex-direction:column;gap:16px' }), D = S.data;
    var ready = COLS.every(function (c) { return S.loaded[c]; });
    if (!S.db || !ready) { wrap.appendChild(h('div', { class: 'card' }, loading(COLS.filter(function (c) { return !S.loaded[c]; })[0] || 'byty'))); return wrap; }
    var cnt = function (l, st) { return l.filter(function (x) { return st.indexOf(x.stav) >= 0; }); };
    var sumCena = function (l) { return l.reduce(function (a, b) { return a + (typeof b.cena === 'number' ? b.cena : 0); }, 0); };
    var sold = cnt(D.byty, ['Predaný', 'Zmluva']), res = cnt(D.byty, ['Rezervovaný']);
    var rent = function (l) { return l.reduce(function (a, n) { return a + (typeof n.plocha === 'number' && typeof n.najom === 'number' ? n.plocha * n.najom : 0); }, 0); };
    var signed = cnt(D.najomcovia, ['Zmluva podpísaná', 'Odovzdané']), talks = cnt(D.najomcovia, ['Rokovanie', 'LOI']);
    var fin = cnt(D.investori, ['Zmluva podpísaná', 'Čerpané']), finTalk = cnt(D.investori, ['Oslovený', 'Rokovanie', 'Podmienky dohodnuté']);
    var sumS = function (l) { return l.reduce(function (a, b) { return a + (typeof b.suma === 'number' ? b.suma : 0); }, 0); };
    var open = D.ulohy.filter(function (u) { return !u.hotovo; }), late = open.filter(function (u) { return u.termin && u.termin < today(); });
    var active = cnt(D.zaujemcovia, ['Nový', 'Kontaktovaný', 'Obhliadka', 'Rezervácia']);
    var tile = function (tab, k, v, s) { return h('button', { class: 'tile', type: 'button', onclick: function () { go(tab); } }, h('span', { class: 'k' }, k), h('span', { class: 'v' }, v), h('span', { class: 's' }, s)); };
    wrap.appendChild(h('div', { class: 'tiles' },
      tile('byty', 'Byty predané alebo so zmluvou', sold.length + ' z ' + D.byty.length, eur(sumCena(sold)) + ' s DPH · rezervovaných ' + res.length),
      tile('zaujemcovia', 'Aktívni záujemcovia', String(active.length), 'spolu v evidencii ' + D.zaujemcovia.length),
      tile('najomcovia', 'Nájom s podpísanou zmluvou', eur(Math.round(rent(signed))) + ' / mes.', 'v rokovaní ' + eur(Math.round(rent(talks))) + ' / mes.'),
      tile('investori', 'Financovanie zmluvne kryté', eur(sumS(fin)), 'v rokovaní ' + eur(sumS(finTalk))),
      tile('ulohy', 'Otvorené úlohy', String(open.length), late.length ? 'po termíne ' + late.length : 'žiadna po termíne')));
    var items = [];
    open.forEach(function (u) { if (u.termin) items.push({ d: u.termin, t: u.text, s: 'Úloha' + (u.oblast ? ' · ' + u.oblast : ''), col: 'ulohy', doc: u }); });
    D.zaujemcovia.forEach(function (z) { if (z.termin && ['Zmluva', 'Stratený'].indexOf(z.stav) < 0) items.push({ d: z.termin, t: z.meno, s: 'Záujemca' + (z.dalsi_krok ? ' · ' + z.dalsi_krok : ''), col: 'zaujemcovia', doc: z }); });
    D.dodavatelia.forEach(function (x) { if (x.termin && ['Hotovo', 'Odmietnutý'].indexOf(x.stav) < 0) items.push({ d: x.termin, t: x.firma, s: 'Dodávateľ' + (x.oblast ? ' · ' + x.oblast : ''), col: 'dodavatelia', doc: x }); });
    D.najomcovia.forEach(function (x) { if (x.otvorenie) items.push({ d: x.otvorenie, t: x.jednotka, s: 'Plánované otvorenie' + (x.najomca ? ' · ' + x.najomca : ''), col: 'najomcovia', doc: x, soft: true }); });
    D.investori.forEach(function (x) { if (x.splatnost && x.stav !== 'Splatené') items.push({ d: x.splatnost, t: x.nazov, s: 'Splatnosť', col: 'investori', doc: x, soft: true }); });
    items.sort(function (a, b) { return a.d.localeCompare(b.d); });
    var card = h('div', { class: 'card' }, h('h3', null, 'Najbližšie termíny'));
    if (!items.length) card.appendChild(h('div', { class: 'empty' }, 'Žiadne termíny. Doplňte ich pri úlohách, záujemcoch alebo dodávateľoch.'));
    items.slice(0, 10).forEach(function (it) {
      card.appendChild(h('button', { class: 'row', type: 'button', onclick: function () { openSheet(it.col, it.doc); } },
        h('span', { class: 'main' }, h('span', { class: 't' }, it.t || '(bez názvu)'), h('span', { class: 'd' }, it.s)),
        h('span', { class: 'r' }, h('span', { class: 'date' + (!it.soft && it.d < today() ? ' late' : '') }, dsk(it.d)))));
    });
    wrap.appendChild(card);
    return wrap;
  }

  function renderView() {
    var v = $('view'); v.textContent = '';
    v.appendChild(S.tab === 'prehlad' ? overview() : S.tab === 'byty' ? flatsView() : S.tab === 'ulohy' ? tasksView() : S.tab === 'dokumenty' ? docsView() : S.tab === 'ekonomika' ? ekonView() : listView(S.tab));
  }

  // ---------- hárok na úpravu ----------
  var sheetOpen = null;
  function closeSheet() { $('sheet-root').textContent = ''; sheetOpen = null; sheetDocs = null; document.removeEventListener('keydown', onEsc); }
  function onEsc(e) { if (e.key === 'Escape') closeSheet(); }
  function openSheet(col, doc) {
    closeSheet();
    var m = M[col], isNew = !doc, inputs = {}, body = h('div', { class: 'body' }), err = h('p', { class: 'err', hidden: true });
    m.fields.forEach(function (f) {
      var key = f[0], label = f[1], type = f[2], o = f[3], wide = f[4] || type === 'area', val = doc ? doc[key] : (key === 'stav' ? ST[col][0][0] : null), inp;
      var id = 'f-' + col + '-' + key;
      if (type === 'select' || type === 'ref' || type === 'refbyt') {
        inp = h('select', { class: 'field', id: id });
        if (type === 'refbyt') { inp.appendChild(h('option', { value: '' }, '–')); S.data.byty.slice().sort(function (a, b) { return (str(a.dom) + str(a.cislo)).localeCompare(str(b.dom) + str(b.cislo), 'sk', { numeric: true }); }).forEach(function (b) { inp.appendChild(h('option', { value: b.id }, str(b.dom) + '-' + str(b.cislo))); }); }
        else if (type === 'ref') { inp.appendChild(h('option', { value: '' }, '–')); S.data.zaujemcovia.slice().sort(function (a, b) { return str(a.meno).localeCompare(str(b.meno), 'sk'); }).forEach(function (z) { inp.appendChild(h('option', { value: z.id }, z.meno || '(bez mena)')); }); }
        else { if (key !== 'stav') inp.appendChild(h('option', { value: '' }, '–')); o.forEach(function (x) { inp.appendChild(h('option', { value: x }, x)); }); }
        inp.value = val == null ? (key === 'stav' ? ST[col][0][0] : '') : String(val);
      } else if (type === 'area') { inp = h('textarea', { class: 'field', id: id, rows: '3' }); inp.value = str(val); }
      else if (type === 'check') { inp = h('input', { type: 'checkbox', id: id }); inp.checked = !!val; }
      else { inp = h('input', { class: 'field', id: id, type: type === 'number' ? 'text' : type, inputmode: type === 'number' ? 'decimal' : null, autocomplete: 'off' }); inp.value = type === 'number' && typeof val === 'number' ? String(val).replace('.', ',') : str(val); }
      if (!S.canWrite) inp.disabled = true;
      inputs[key] = [inp, type];
      body.appendChild(type === 'check' ? h('label', { class: 'check wide', for: id }, inp, label) : h('label', { class: wide ? 'wide' : '', for: id }, label, inp));
    });
    if (col === 'dokumenty' && doc) {
      ensureUrls([doc.subor]);
      var fileLine = h('p', { class: 'wide note' }), drawFile = function () {
        fileLine.textContent = ''; var u = signed(doc.subor);
        fileLine.appendChild(h('a', { class: 'btn small', href: u, target: '_blank', rel: 'noopener' }, 'Otvoriť súbor'));
        fileLine.appendChild(document.createTextNode(' ' + [extOf(doc), sizeOf(doc.velkost), doc.nahral ? 'nahral ' + doc.nahral : '', doc.vytvorene ? dsk(str(doc.vytvorene).slice(0, 10)) : ''].filter(Boolean).join(' · ')));
      };
      sheetDocs = drawFile; drawFile(); body.insertBefore(fileLine, body.firstChild);
    }
    if (col === 'byty' && doc) body.appendChild(flatExtras(doc));
    body.appendChild(err);
    var save = h('button', { class: 'btn primary', type: 'submit' }, 'Uložiť');
    var del = isNew || !S.canWrite ? null : h('button', { class: 'btn danger', type: 'button' }, 'Zmazať');
    var armed = false;
    if (del) del.addEventListener('click', function () {
      if (!armed) { armed = true; del.textContent = 'Naozaj zmazať?'; setTimeout(function () { armed = false; del.textContent = 'Zmazať'; }, 4000); return; }
      del.disabled = save.disabled = true;
      var pre = col === 'dokumenty' && supabase ? supabase.storage.from('dokumenty').remove([doc.subor]).then(function (r) { if (r.error) throw r.error; }) : Promise.resolve();
      pre.then(function () { return S.db.collection(col).doc(doc.id).delete(); }).then(function () { closeSheet(); toast('Zmazané'); }).catch(function (e) { del.disabled = save.disabled = false; err.textContent = errText(e); err.hidden = false; });
    });
    var form = h('form', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': m.title, onsubmit: function (e) {
      e.preventDefault(); if (!S.canWrite) return;
      var out = {}, bad = null;
      Object.keys(inputs).forEach(function (k) {
        var inp = inputs[k][0], type = inputs[k][1];
        if (type === 'check') out[k] = inp.checked;
        else if (type === 'number') { var raw = inp.value.trim().replace(/\s/g, '').replace(',', '.'); if (raw === '') out[k] = null; else { var n = Number(raw); if (!isFinite(n)) bad = bad || k; out[k] = n; } }
        else out[k] = inp.value.trim() === '' ? null : inp.value.trim();
      });
      if (bad) { err.textContent = 'Pole „' + m.fields.filter(function (f) { return f[0] === bad; })[0][1] + '“ musí byť číslo.'; err.hidden = false; inputs[bad][0].focus(); return; }
      if (!out[m.primary] && out[m.primary] !== 0) { err.textContent = 'Vyplňte pole „' + m.fields.filter(function (f) { return f[0] === m.primary; })[0][1] + '“.'; err.hidden = false; inputs[m.primary][0].focus(); return; }
      out.zmenene = new Date().toISOString(); out.vytvorene = doc && doc.vytvorene ? doc.vytvorene : out.zmenene;
      if (col === 'tim' && !out.rola) out.rola = 'clen';
      if (col === 'dokumenty' && !out.kategoria) out.kategoria = 'Dokument';
      if (m.keep && doc) m.keep.forEach(function (k) { out[k] = doc[k]; });
      save.disabled = true; if (del) del.disabled = true; err.hidden = true;
      var ref = isNew ? S.db.collection(col).doc() : S.db.collection(col).doc(doc.id);
      ref.set(out).then(function () { closeSheet(); toast('Uložené'); }).catch(function (e2) { save.disabled = false; if (del) del.disabled = false; err.textContent = errText(e2); err.hidden = false; });
    } },
      h('header', null, h('h3', null, isNew ? 'Nový záznam – ' + m.one : (col === 'byty' ? 'Byt ' + str(doc.dom) + '-' + str(doc.cislo) : str(doc[m.primary]) || m.title)), h('button', { class: 'btn', type: 'button', onclick: closeSheet }, 'Zavrieť')),
      body,
      h('footer', null, del, h('span', { class: 'sp' }), S.canWrite ? save : null));
    var back = h('div', { class: 'back', onclick: function (e) { if (e.target === back) closeSheet(); } }, form);
    $('sheet-root').appendChild(back); sheetOpen = col;
    document.addEventListener('keydown', onEsc);
    var first = inputs[m.primary] && inputs[m.primary][0]; if (first && isNew) first.focus();
  }

  // ---------- údaje ----------
  function notice(msg) { var n = $('notice'); n.textContent = msg || ''; n.hidden = !msg; }
  renderTabs(); renderTools(); renderView();

  function connect(db) {
    S.db = db; renderTools(); renderView();
    var timer = setTimeout(function () { S.slow = true; renderView(); }, 10000), pending = COLS.length;
    COLS.forEach(function (col) {
      db.collection(col).onSnapshot(function (snap) {
        S.data[col] = snap.docs.map(function (d) { var o = Object.assign({}, d.data() || {}); o.id = d.id; return o; });
        if (!S.loaded[col]) { S.loaded[col] = true; pending--; if (pending <= 0) { clearTimeout(timer); S.slow = false; } }
        renderView();
      }, function () {
        if (!S.loaded[col]) { S.loaded[col] = true; pending--; if (pending <= 0) clearTimeout(timer); }
        notice('Časť údajov sa nepodarilo načítať. Obnovte stránku neskôr.');
        renderView();
      });
    });
    EXTRA.forEach(function (col) {
      db.collection(col).onSnapshot(function (snap) {
        S.data[col] = snap.docs.map(function (d) { var o = Object.assign({}, d.data() || {}); o.id = d.id; return o; });
        S.loaded[col] = true; if (S.tab === col || S.tab === 'byty') renderView();
        if (sheetDocs) sheetDocs();
      }, function () { S.loaded[col] = true; if (S.tab === col) renderView(); });
    });
    window.addEventListener('focus', function () { if (db.reloadAll) db.reloadAll(); });
  }

  // ---------- účet ----------
  function toLogin() { location.replace('./index.html#prihlasenie'); }
  function account(email) {
    var el = $('account'); el.textContent = ''; S.email = email || '';
    el.appendChild(h('span', { class: 'who', text: email || '' }));
    el.appendChild(h('button', { class: 'btn small', type: 'button', onclick: passwordSheet }, 'Zmeniť heslo'));
    el.appendChild(h('button', { class: 'btn small', type: 'button', onclick: function () { supabase.auth.signOut().then(toLogin, toLogin); } }, 'Odhlásiť'));
  }
  function passwordSheet(recovery) {
    closeSheet();
    var p1 = h('input', { class: 'field', id: 'pw-1', type: 'password', autocomplete: 'new-password', minlength: '8', required: true });
    var p2 = h('input', { class: 'field', id: 'pw-2', type: 'password', autocomplete: 'new-password', minlength: '8', required: true });
    var err = h('p', { class: 'err', hidden: true }), save = h('button', { class: 'btn primary', type: 'submit' }, 'Uložiť heslo');
    var form = h('form', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Zmena hesla', onsubmit: function (e) {
      e.preventDefault();
      if (p1.value.length < 8) { err.textContent = 'Heslo musí mať aspoň 8 znakov.'; err.hidden = false; return; }
      if (p1.value !== p2.value) { err.textContent = 'Heslá sa nezhodujú.'; err.hidden = false; return; }
      save.disabled = true; err.hidden = true;
      supabase.auth.updateUser({ password: p1.value }).then(function (r) {
        if (r.error) { save.disabled = false; err.textContent = 'Heslo sa nepodarilo zmeniť. Skúste to znova.'; err.hidden = false; return; }
        closeSheet(); toast('Heslo zmenené');
      });
    } },
      h('header', null, h('h3', null, recovery === true ? 'Nastavte si nové heslo' : 'Zmena hesla'), h('button', { class: 'btn', type: 'button', onclick: closeSheet }, 'Zavrieť')),
      h('div', { class: 'body' }, h('label', { class: 'wide', for: 'pw-1' }, 'Nové heslo', p1), h('label', { class: 'wide', for: 'pw-2' }, 'Nové heslo ešte raz', p2), err),
      h('footer', null, h('span', { class: 'sp' }), save));
    var back = h('div', { class: 'back', onclick: function (e) { if (e.target === back) closeSheet(); } }, form);
    $('sheet-root').appendChild(back); document.addEventListener('keydown', onEsc); p1.focus();
  }

  // ---------- štart ----------
  if (!configured) {
    if (import.meta.env.DEV) {
      notice('Vývojový režim bez databázy: údaje sú len ukážkové a po obnovení stránky zmiznú.');
      import('./dev-mock.js').then(function (m) { connect(m.makeMockDb()); });
    } else {
      S.dbDown = true; notice('CRM zatiaľ nie je pripojené k databáze.'); renderTools(); renderView();
    }
  } else {
    supabase.auth.onAuthStateChange(function (event, session) {
      if (event === 'PASSWORD_RECOVERY') passwordSheet(true);
      if (event === 'SIGNED_OUT' || (event !== 'INITIAL_SESSION' && !session)) toLogin();
    });
    supabase.auth.getSession().then(function (r) {
      var session = r.data && r.data.session;
      if (!session) { toLogin(); return; }
      account(session.user.email);
      supabase.rpc('je_clen').then(function (res) {
        if (res.error || res.data !== true) {
          S.dbDown = true; S.canWrite = false;
          notice('Váš účet zatiaľ nemá prístup k údajom. Požiadajte správcu, aby váš e-mail pridal do tímu.');
          renderTools(); renderView(); return;
        }
        var db = makeDb(supabase);
        connect(db);
        supabase.rpc('je_spravca').then(function (r2) {
          if (r2.error || r2.data !== true) return;
          TABS.push(['tim', 'Tím']); S.data.tim = []; renderTabs();
          db.collection('tim').onSnapshot(function (snap) {
            S.data.tim = snap.docs.map(function (d) { var o = Object.assign({}, d.data() || {}); o.id = d.id; return o; });
            S.loaded.tim = true; if (S.tab === 'tim') renderView();
          }, function () { S.loaded.tim = true; });
        });
      });
    });
  }
