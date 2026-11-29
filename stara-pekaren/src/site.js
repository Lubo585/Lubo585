import { supabase, configured } from './supabase.js'
import './site.css'

const $ = (id) => document.getElementById(id)
const show = (el, text, cls) => { el.textContent = text; el.className = 'msg' + (cls ? ' ' + cls : ''); el.hidden = !text }

// ---------- prihlásenie ----------
const dlg = $('login'), loginMsg = $('login-msg'), loginBtn = $('login-open')
let signedIn = false

function openLogin() {
  if (signedIn) { location.href = './crm.html'; return }
  show(loginMsg, configured ? '' : 'Prihlásenie zatiaľ nie je pripojené k databáze.', configured ? '' : 'bad')
  $('login-send').disabled = !configured
  $('login-reset').disabled = !configured
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '')
  $('l-email').focus()
}
loginBtn.addEventListener('click', openLogin)
$('login-open-2').addEventListener('click', (e) => { e.preventDefault(); openLogin() })
$('login-close').addEventListener('click', () => dlg.close())
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close() })

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  if (!configured) return
  const email = $('l-email').value.trim(), password = $('l-heslo').value
  if (!email || !password) { show(loginMsg, 'Vyplňte e-mail aj heslo.', 'bad'); return }
  $('login-send').disabled = true
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  $('login-send').disabled = false
  if (error) { show(loginMsg, 'Nesprávny e-mail alebo heslo.', 'bad'); return }
  location.href = './crm.html'
})

$('login-reset').addEventListener('click', async () => {
  if (!configured) return
  const email = $('l-email').value.trim()
  if (!email) { show(loginMsg, 'Najprv zadajte svoj e-mail.', 'bad'); $('l-email').focus(); return }
  $('login-reset').disabled = true
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: new URL('./crm.html', location.href).href })
  $('login-reset').disabled = false
  show(loginMsg, 'Ak účet s týmto e-mailom existuje, poslali sme naň odkaz na nové heslo.', 'ok')
})

if (configured) {
  supabase.auth.getSession().then(({ data }) => {
    signedIn = Boolean(data && data.session)
    if (signedIn) loginBtn.textContent = 'Otvoriť CRM'
    else if (location.hash === '#prihlasenie') openLogin()
  })
} else if (location.hash === '#prihlasenie') openLogin()

// ---------- dopyt ----------
const form = $('dopyt'), msg = $('dopyt-msg'), send = $('dopyt-send')
if (!configured) { send.disabled = true; show(msg, 'Formulár bude fungovať po pripojení stránky k databáze.', '') }
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (!configured) return
  const v = (id) => $(id).value.trim()
  if ($('d-web').value) { show(msg, 'Ďakujeme, ozveme sa vám.', 'ok'); form.reset(); return }   // pasca na roboty
  if (v('d-meno').length < 2) { show(msg, 'Napíšte svoje meno.', 'bad'); $('d-meno').focus(); return }
  if (!v('d-telefon') && !v('d-email')) { show(msg, 'Nechajte nám telefón alebo e-mail, aby sme sa vám mohli ozvať.', 'bad'); $('d-telefon').focus(); return }
  send.disabled = true
  const { error } = await supabase.rpc('novy_dopyt', { p_meno: v('d-meno'), p_telefon: v('d-telefon'), p_email: v('d-email'), p_zaujem: v('d-zaujem'), p_sprava: v('d-sprava') })
  send.disabled = false
  if (error) { show(msg, 'Správu sa nepodarilo odoslať. Skúste to o chvíľu znova.', 'bad'); return }
  form.reset(); show(msg, 'Ďakujeme, správa je odoslaná. Ozveme sa vám.', 'ok')
})
