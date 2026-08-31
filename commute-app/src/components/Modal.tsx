import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  onClose: () => void
  children: ReactNode
  /** Tailwind size class for the modal panel, e.g. "max-w-2xl h-[80vh]" */
  panelClassName?: string
}

/**
 * Renders into document.body via portal so the modal is not constrained by
 * any ancestor's transform / overflow / stacking context. This is essential
 * for Leaflet maps inside the modal — a transformed ancestor would change the
 * containing block of the map's internally-fixed elements and visually push
 * the map under the rest of the UI.
 */
export function Modal({ onClose, children, panelClassName = 'max-w-2xl h-[80vh]' }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return createPortal(
    <div
      className="modal-overlay fixed inset-0 z-[1000] flex items-stretch sm:items-center justify-center bg-ink/70 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`modal-panel bg-paper shadow-2xl w-full flex flex-col overflow-hidden animate-fade-in border-rule sm:border-2 ${panelClassName}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
