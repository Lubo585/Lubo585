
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
      ['cena', 'Cena s DPH €', 'number'], ['stav', 'Stav', 'select', opts('byty')], ['zaujemca', 'Kupujúci / záujemca', 'ref'], ['poznamka', 'Poznámka', 'area']] },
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
  var TABS = [['prehlad', 'Prehľad'], ['byty', 'Byty'], ['zaujemcovia', 'Záujemcovia'], ['najomcovia', 'Nájomcovia'], ['investori', 'Investori'], ['dodavatelia', 'Dodávatelia'], ['ulohy', 'Úlohy']];
  var COLS = ['byty', 'zaujemcovia', 'najomcovia', 'investori', 'dodavatelia', 'ulohy'];
  M.tim = { title: 'Tím', one: 'člen tímu', primary: 'email', fields: [
    ['email', 'E-mail účtu', 'text', null, true], ['meno', 'Meno', 'text'], ['rola', 'Rola', 'select', ['clen', 'spravca']]],
    row: function (d) { return { t: d.meno || d.email, d: d.meno ? d.email : '', amt: d.rola === 'spravca' ? 'správca' : 'člen' }; } };

  var S = { tab: 'prehlad', data: {}, loaded: {}, db: null, canWrite: true, q: '', f: '', slow: false, dbDown: false };
  COLS.forEach(function (c) { S.data[c] = []; });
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
    if (S.tab === 'prehlad') return;
    if (S.tab !== 'byty') {
      el.appendChild(h('input', { class: 'field', type: 'search', id: 'q', placeholder: 'Hľadať', 'aria-label': 'Hľadať', value: S.q, oninput: function (e) { S.q = e.target.value; renderView(); } }));
    }
    if (ST[S.tab]) {
      var sel = h('select', { class: 'field', id: 'f', 'aria-label': 'Filter podľa stavu', onchange: function (e) { S.f = e.target.value; renderView(); } }, h('option', { value: '' }, 'Všetky stavy'));
      ST[S.tab].forEach(function (s) { sel.appendChild(h('option', { value: s[0] }, s[0])); });
      sel.value = S.f; el.appendChild(sel);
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
    v.appendChild(S.tab === 'prehlad' ? overview() : S.tab === 'byty' ? flatsView() : S.tab === 'ulohy' ? tasksView() : listView(S.tab));
  }

  // ---------- hárok na úpravu ----------
  var sheetOpen = null;
  function closeSheet() { $('sheet-root').textContent = ''; sheetOpen = null; document.removeEventListener('keydown', onEsc); }
  function onEsc(e) { if (e.key === 'Escape') closeSheet(); }
  function openSheet(col, doc) {
    closeSheet();
    var m = M[col], isNew = !doc, inputs = {}, body = h('div', { class: 'body' }), err = h('p', { class: 'err', hidden: true });
    m.fields.forEach(function (f) {
      var key = f[0], label = f[1], type = f[2], o = f[3], wide = f[4] || type === 'area', val = doc ? doc[key] : (key === 'stav' ? ST[col][0][0] : null), inp;
      var id = 'f-' + col + '-' + key;
      if (type === 'select' || type === 'ref') {
        inp = h('select', { class: 'field', id: id });
        if (type === 'ref') { inp.appendChild(h('option', { value: '' }, '–')); S.data.zaujemcovia.slice().sort(function (a, b) { return str(a.meno).localeCompare(str(b.meno), 'sk'); }).forEach(function (z) { inp.appendChild(h('option', { value: z.id }, z.meno || '(bez mena)')); }); }
        else { if (key !== 'stav') inp.appendChild(h('option', { value: '' }, '–')); o.forEach(function (x) { inp.appendChild(h('option', { value: x }, x)); }); }
        inp.value = val == null ? (key === 'stav' ? ST[col][0][0] : '') : String(val);
      } else if (type === 'area') { inp = h('textarea', { class: 'field', id: id, rows: '3' }); inp.value = str(val); }
      else if (type === 'check') { inp = h('input', { type: 'checkbox', id: id }); inp.checked = !!val; }
      else { inp = h('input', { class: 'field', id: id, type: type === 'number' ? 'text' : type, inputmode: type === 'number' ? 'decimal' : null, autocomplete: 'off' }); inp.value = type === 'number' && typeof val === 'number' ? String(val).replace('.', ',') : str(val); }
      if (!S.canWrite) inp.disabled = true;
      inputs[key] = [inp, type];
      body.appendChild(type === 'check' ? h('label', { class: 'check wide', for: id }, inp, label) : h('label', { class: wide ? 'wide' : '', for: id }, label, inp));
    });
    body.appendChild(err);
    var save = h('button', { class: 'btn primary', type: 'submit' }, 'Uložiť');
    var del = isNew || !S.canWrite ? null : h('button', { class: 'btn danger', type: 'button' }, 'Zmazať');
    var armed = false;
    if (del) del.addEventListener('click', function () {
      if (!armed) { armed = true; del.textContent = 'Naozaj zmazať?'; setTimeout(function () { armed = false; del.textContent = 'Zmazať'; }, 4000); return; }
      del.disabled = save.disabled = true;
      S.db.collection(col).doc(doc.id).delete().then(function () { closeSheet(); toast('Zmazané'); }).catch(function (e) { del.disabled = save.disabled = false; err.textContent = errText(e); err.hidden = false; });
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
    window.addEventListener('focus', function () { if (db.reloadAll) db.reloadAll(); });
  }

  // ---------- účet ----------
  function toLogin() { location.replace('./index.html#prihlasenie'); }
  function account(email) {
    var el = $('account'); el.textContent = '';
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
