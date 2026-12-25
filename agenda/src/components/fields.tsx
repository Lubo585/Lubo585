import { useEffect, useLayoutEffect, useRef, useState, type TextareaHTMLAttributes } from 'react'

/**
 * Rozpísaný text, ktorý sa uloží pri opustení poľa (a pri zatvorení panela).
 * Kým pole nemá fokus, preberá hodnotu zvonka – napríklad zmenu z iného zariadenia.
 */
// oxlint-disable-next-line react/only-export-components
export function useDraft(value: string, onCommit: (next: string) => void) {
  const [draft, setDraft] = useState(value)
  const focused = useRef(false)
  const latest = useRef({ draft, value, onCommit })
  useLayoutEffect(() => {
    latest.current = { draft, value, onCommit }
  })

  useEffect(() => {
    if (!focused.current) setDraft(value)
  }, [value])

  const commit = () => {
    const { draft: d, value: v, onCommit: save } = latest.current
    if (d !== v) save(d)
  }

  // Zatvorenie panela klávesom Esc nevyvolá blur, preto ukladáme aj pri odpojení.
  useEffect(() => commit, [])

  return {
    draft,
    setDraft,
    bind: {
      value: draft,
      onFocus: () => {
        focused.current = true
      },
      onBlur: () => {
        focused.current = false
        commit()
      },
    },
  }
}

/** Textové pole, ktoré rastie s obsahom. */
export function AutoTextarea({ value, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return <textarea ref={ref} value={value} rows={1} {...rest} />
}
