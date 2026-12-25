import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Dialog } from './Dialog'

interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn>(async () => false)

// oxlint-disable-next-line react/only-export-components
export function useConfirm(): ConfirmFn {
  return useContext(ConfirmContext)
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<(value: boolean) => void>(undefined)

  const confirm = useCallback<ConfirmFn>((opts) => {
    setOptions(opts)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const answer = (value: boolean) => {
    resolver.current?.(value)
    resolver.current = undefined
    setOptions(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={options !== null}
        onClose={() => answer(false)}
        title={options?.title ?? ''}
        footer={
          <>
            <button type="button" className="btn ml-auto" onClick={() => answer(false)}>
              Zrušiť
            </button>
            <button
              type="button"
              className={`btn ${options?.danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => answer(true)}
            >
              {options?.confirmLabel ?? 'Potvrdiť'}
            </button>
          </>
        }
      >
        <p className="text-sm text-muted">{options?.message}</p>
      </Dialog>
    </ConfirmContext.Provider>
  )
}
