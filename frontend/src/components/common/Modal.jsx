import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export function Modal({ open, onClose, title, subtitle, size = 'md', children, footer, printable = false }) {
  useEffect(() => {
    if (!open) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className={`${printable ? 'print-modal-root' : 'no-print'} fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6`}>
      <div
        className="no-print fixed inset-0 bg-navy-950/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`${printable ? 'print-modal-dialog' : ''} relative z-10 w-full ${SIZE_MAP[size] || SIZE_MAP.md} max-h-[88vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-modal animate-fade-in`}
      >
        <div className="no-print flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-navy-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className={`${printable ? 'print-modal-body' : ''} flex-1 min-h-0 overflow-y-auto px-6 py-5`}>{children}</div>
        {footer && (
          <div className="no-print flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 rounded-b-2xl shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
