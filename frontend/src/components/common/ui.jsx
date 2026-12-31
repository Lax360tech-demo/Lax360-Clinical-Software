import { classNames } from '../../utils'

export function PageHeader({ title, subtitle, actions, className = '' }) {
  return (
    <div className={classNames('flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6', className)}>
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-navy-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({ title, value, subtitle, trend, trendUp = true, icon: Icon, accent = 'navy' }) {
  const accentMap = {
    navy: 'bg-navy-50 text-navy-700',
    teal: 'bg-teal-50 text-teal-700',
    sky: 'bg-sky-50 text-sky-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
    emerald: 'bg-emerald-50 text-emerald-700',
  }

  return (
    <div className="card-hover p-4 sm:p-5 flex flex-col justify-between h-full min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 leading-tight whitespace-nowrap truncate">{title}</p>
          <p className="text-2xl font-bold text-navy-900 mt-2 tracking-tight tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className={classNames('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', accentMap[accent] || accentMap.navy)}>
            <Icon className="w-[18px] h-[18px]" />
          </div>
        )}
      </div>
      {(subtitle || trend) && (
        <div className="flex items-center gap-2 mt-3.5 pt-2.5 border-t border-slate-100 min-w-0">
          {trend && (
            <span
              className={classNames(
                'text-[11px] font-semibold px-2 py-0.5 rounded whitespace-nowrap shrink-0',
                trendUp ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              )}
            >
              {trend}
            </span>
          )}
          {subtitle && <span className="text-xs text-slate-500 truncate min-w-0">{subtitle}</span>}
        </div>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title = 'No records found', description = 'Try adjusting your search or filters, or create a new record.', action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      {Icon && (
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      <p className="text-xs text-slate-500 mt-1 max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Avatar({ name, size = 'md', className = '' }) {
  const initials = String(name || 'LX')
    .replace(/^Dr\.\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

  const sizes = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-12 h-12 text-sm',
  }

  return (
    <div
      className={classNames(
        'rounded-full bg-navy-100 text-navy-800 font-semibold flex items-center justify-center shrink-0 border border-navy-200/60',
        sizes[size] || sizes.md,
        className
      )}
    >
      {initials || 'LX'}
    </div>
  )
}

export function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div className={classNames('flex items-center gap-1 border-b border-slate-200 overflow-x-auto', className)}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={classNames(
              'relative px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
              active ? 'text-navy-900' : 'text-slate-500 hover:text-slate-800'
            )}
          >
            <span className="flex items-center gap-2">
              {tab.icon && <tab.icon className="w-4 h-4" />}
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={classNames(
                    'text-[11px] font-semibold px-1.5 py-0.5 rounded-full',
                    active ? 'bg-navy-100 text-navy-800' : 'bg-slate-100 text-slate-600'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
            {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 rounded-t" />}
          </button>
        )
      })}
    </div>
  )
}

export function Pagination({ page, totalPages, totalItems, pageSize, onPageChange }) {
  if (totalItems === 0) return null
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500">
      <span>
        Showing <strong className="text-slate-700">{start}</strong>–<strong className="text-slate-700">{end}</strong> of{' '}
        <strong className="text-slate-700">{totalItems}</strong> records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
        >
          Previous
        </button>
        <span className="px-2 font-medium text-slate-700">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
        >
          Next
        </button>
      </div>
    </div>
  )
}
