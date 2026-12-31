import { useState } from 'react'
import { Bell, CheckCheck, Calendar, Users, Trash2 } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { PageHeader, EmptyState } from '../../components/common/ui'

const TYPE_ICONS = {
  appointment: { icon: Calendar, cls: 'bg-sky-50 text-sky-600' },
  patient: { icon: Users, cls: 'bg-emerald-50 text-emerald-600' },
  staff: { icon: Bell, cls: 'bg-navy-50 text-navy-700' },
}

export function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead, deleteNotification } = useClinicalData()
  const toast = useToast()
  const [filter, setFilter] = useState('all')

  const displayed = notifications.filter((n) => {
    if (filter === 'unread') return !n.read
    if (filter !== 'all') return n.type === filter
    return true
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notification Centre"
        subtitle="Appointment reminders, patient activity, and staff notifications"
        actions={
          <button
            onClick={() => {
              markAllNotificationsRead()
              toast.success('All notifications marked as read.')
            }}
            className="btn-secondary"
          >
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        }
      />

      <div className="card p-3 flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'appointment', label: 'Appointments' },
          { id: 'patient', label: 'Patients' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f.id ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden divide-y divide-slate-100">
        {displayed.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications here" description="You are all caught up with clinical alerts." />
        ) : (
          displayed.map((n) => {
            const meta = TYPE_ICONS[n.type] || TYPE_ICONS.staff
            const Icon = meta.icon
            return (
              <div
                key={n.id}
                className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                  !n.read ? 'bg-navy-50/35' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${meta.cls}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-navy-900">{n.title}</h4>
                      {!n.read && <span className="w-2 h-2 rounded-full bg-teal-500" />}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{n.time}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!n.read && (
                    <button
                      onClick={() => markNotificationRead(n.id)}
                      className="btn-ghost text-xs py-1 px-2 text-teal-700"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotification(n.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
