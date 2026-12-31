import { classNames, getStatusVariant } from '../../utils'

const VARIANT_CLASSES = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  info: 'bg-sky-50 text-sky-700 border-sky-200/70',
  warning: 'bg-amber-50 text-amber-700 border-amber-200/70',
  danger: 'bg-rose-50 text-rose-700 border-rose-200/70',
  teal: 'bg-teal-50 text-teal-700 border-teal-200/70',
  navy: 'bg-navy-50 text-navy-800 border-navy-200/70',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200/80',
}

const DOT_CLASSES = {
  success: 'bg-emerald-500',
  info: 'bg-sky-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  teal: 'bg-teal-500',
  navy: 'bg-navy-700',
  neutral: 'bg-slate-400',
}

export function StatusBadge({ status, variant, dot = true, className = '' }) {
  const resolved = variant || getStatusVariant(status)
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        VARIANT_CLASSES[resolved] || VARIANT_CLASSES.neutral,
        className
      )}
    >
      {dot && <span className={classNames('w-1.5 h-1.5 rounded-full', DOT_CLASSES[resolved] || DOT_CLASSES.neutral)} />}
      {status}
    </span>
  )
}
