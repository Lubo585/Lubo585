import { useSyncExternalStore } from 'react'

// Chrome, Edge a Android ponúkajú inštaláciu cez udalosť beforeinstallprompt.
// Príde krátko po načítaní stránky, preto ju zachytávame už pri štarte.
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let promptEvent: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  promptEvent = e as InstallPromptEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  promptEvent = null
  emit()
})

export function useInstallPrompt() {
  const available = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => promptEvent !== null,
  )
  const install = async () => {
    if (!promptEvent) return
    await promptEvent.prompt()
    await promptEvent.userChoice
    promptEvent = null
    emit()
  }
  return { available, install }
}

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}
