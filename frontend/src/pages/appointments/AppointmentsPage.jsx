import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Calendar as CalendarIcon, List, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { APPOINTMENT_STATUSES, APPOINTMENT_TYPES } from '../../constants'
import { PageHeader, EmptyState } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { NewAppointmentModal } from './NewAppointmentModal'
import { formatDate, getTodayISO } from '../../utils'

export function AppointmentsPage() {
  const { appointments, patients, doctors, departments, addAppointment, updateAppointment, deleteAppointment } = useClinicalData()
  const toast = useToast()

  const [viewMode, setViewMode] = useState('list') // list | daily | weekly | monthly
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedDate, setSelectedDate] = useState(getTodayISO())
  const [newWizardOpen, setNewWizardOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { register, handleSubmit, reset, watch } = useForm()
  const watchDoctorId = watch('doctorId')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return appointments.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false
      if (q && !a.patientName.toLowerCase().includes(q) && !a.doctorName.toLowerCase().includes(q) && !a.id.toLowerCase().includes(q)) return false
      if (viewMode === 'daily' && a.date !== selectedDate) return false
      return true
    })
  }, [appointments, search, statusFilter, viewMode, selectedDate])

  // Build 7-day window for weekly view
  const weekDays = useMemo(() => {
    const base = new Date(selectedDate)
    const start = new Date(base)
    start.setDate(base.getDate() - base.getDay())
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d.toISOString().split('T')[0]
    })
  }, [selectedDate])

  // Build month grid for monthly view
  const monthDays = useMemo(() => {
    const base = new Date(selectedDate)
    const year = base.getFullYear()
    const month = base.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells = []
    for (let i = 0; i < firstDay; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      cells.push(iso)
    }
    return cells
  }, [selectedDate])

  const activeDoctors = doctors.filter((d) => d.status !== 'On Leave')

  const openCreate = () => {
    setNewWizardOpen(true)
  }

  const openEdit = (apt) => {
    setEditing(apt)
    reset({
      patientId: apt.patientId,
      doctorId: apt.doctorId,
      department: apt.department,
      date: apt.date,
      time: apt.time,
      type: apt.type,
      status: apt.status,
      notes: apt.notes,
    })
    setModalOpen(true)
  }

  const onSubmit = (data) => {
    const today = getTodayISO()
    if (data.date && data.date < today) {
      toast.error('Appointment date cannot be in the past.')
      return
    }
    const conflict = appointments.find(
      (a) =>
        (!editing || a.id !== editing.id) &&
        a.doctorId === data.doctorId &&
        a.date === data.date &&
        a.time === data.time &&
        a.status !== 'Cancelled' &&
        a.status !== 'No Show'
    )
    if (conflict) {
      toast.error(`Time slot ${data.time} on ${formatDate(data.date)} is already booked for this doctor.`)
      return
    }
    const doc = doctors.find((d) => d.id === data.doctorId)
    const pat = patients.find((p) => p.id === data.patientId)
    const payload = {
      ...data,
      doctorName: doc?.name || 'Assigned Doctor',
      patientName: pat?.name || 'Patient',
      department: data.department || doc?.department || '',
    }
    if (editing) {
      updateAppointment(editing.id, payload)
      toast.success(`Updated appointment ${editing.id}.`)
    } else {
      const created = addAppointment(payload)
      toast.success(`Appointment ${created.id} scheduled.`)
    }
    setModalOpen(false)
  }

  const handleStatusChange = (apt, newStatus) => {
    updateAppointment(apt.id, { status: newStatus })
    toast.info(`${apt.patientName}: status changed to ${newStatus}.`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Appointment Management"
        subtitle="Register new patients, book follow-ups, reschedule, check in, and track outpatient appointments"
        actions={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" />
            New Appointment
          </button>
        }
      />

      {/* Controls */}
      <div className="card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {[
              { id: 'list', label: 'List', icon: List },
              { id: 'daily', label: 'Daily' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  viewMode === v.id ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input-field w-[136px] text-xs py-1.5"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1 lg:max-w-md justify-end">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, doctor..."
              className="input-field pl-9 py-1.5"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="select-field w-auto py-1.5 text-xs"
          >
            <option value="All">All Statuses</option>
            {APPOINTMENT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* List / Daily view */}
      {(viewMode === 'list' || viewMode === 'daily') && (
        <div className="card overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title="No appointments scheduled"
              description={viewMode === 'daily' ? `No appointments found for ${formatDate(selectedDate)}.` : 'Adjust your filters or schedule a new appointment.'}
              action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Create Appointment</button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th">Patient</th>
                    <th className="table-th">Doctor & Dept</th>
                    <th className="table-th">Date & Time</th>
                    <th className="table-th">Type</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((apt) => (
                    <tr key={apt.id} className="hover:bg-slate-50/70">
                      <td className="table-td">
                        <p className="font-medium text-navy-900">{apt.patientName}</p>
                        <p className="text-[11px] text-slate-400 font-mono">{apt.id}</p>
                      </td>
                      <td className="table-td text-xs">
                        <p className="font-medium text-slate-700">{apt.doctorName}</p>
                        <p className="text-[11px] text-slate-400">{apt.department}</p>
                      </td>
                      <td className="table-td text-xs tabular-nums">
                        {formatDate(apt.date)}
                        <span className="block text-[11px] text-slate-400">{apt.time}</span>
                      </td>
                      <td className="table-td text-xs">{apt.type}</td>
                      <td className="table-td">
                        <select
                          value={apt.status}
                          onChange={(e) => handleStatusChange(apt, e.target.value)}
                          className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-navy-600 focus:outline-none"
                        >
                          {APPOINTMENT_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="table-td text-right">
                        <div className="inline-flex items-center gap-1">
                          <button onClick={() => openEdit(apt)} className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700" title="Reschedule / Edit">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteTarget(apt)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Weekly Calendar View */}
      {viewMode === 'weekly' && (
        <div className="card p-4 overflow-x-auto">
          <div className="grid grid-cols-7 gap-2.5 min-w-[1120px]">
            {weekDays.map((iso) => {
              const dayApts = appointments.filter((a) => a.date === iso)
              const isToday = iso === getTodayISO()
              return (
                <div
                  key={iso}
                  className={`rounded-xl border p-2.5 min-h-[260px] flex flex-col min-w-0 overflow-hidden ${
                    isToday ? 'border-teal-300 bg-teal-50/30' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-slate-200/70">
                    <span className={`text-xs font-semibold ${isToday ? 'text-teal-700' : 'text-navy-900'}`}>
                      {new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">{dayApts.length}</span>
                  </div>
                  <div className="space-y-2 flex-1 min-w-0">
                    {dayApts.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => openEdit(a)}
                        className="w-full text-left rounded-lg bg-white border border-slate-200 p-2.5 shadow-sm hover:border-navy-300 transition-colors overflow-hidden"
                      >
                        <p className="text-[11px] font-semibold text-navy-900 truncate">{a.time} · {a.patientName}</p>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{a.doctorName}</p>
                        <div className="mt-1.5">
                          <StatusBadge status={a.status} dot={false} className="text-[10px] px-2 py-0.5" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Monthly Calendar View */}
      {viewMode === 'monthly' && (
        <div className="card p-4 overflow-x-auto">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">
              {new Date(selectedDate).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h3>
          </div>
          <div className="grid grid-cols-7 gap-1.5 min-w-[720px]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400 py-1.5">
                {d}
              </div>
            ))}
            {monthDays.map((iso, idx) => {
              if (!iso) return <div key={`empty-${idx}`} className="h-24 rounded-lg bg-slate-50/50" />
              const dayApts = appointments.filter((a) => a.date === iso)
              const isToday = iso === getTodayISO()
              return (
                <div
                  key={iso}
                  onClick={() => {
                    setSelectedDate(iso)
                    setViewMode('daily')
                  }}
                  className={`h-24 rounded-lg border p-1.5 cursor-pointer transition-colors hover:border-navy-300 ${
                    isToday ? 'border-teal-400 bg-teal-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <p className={`text-xs font-semibold ${isToday ? 'text-teal-700' : 'text-slate-700'}`}>
                    {Number(iso.split('-')[2])}
                  </p>
                  <div className="mt-1 space-y-1">
                    {dayApts.slice(0, 2).map((a) => (
                      <div key={a.id} className="rounded bg-navy-900/90 text-white text-[10px] px-1.5 py-0.5 truncate">
                        {a.time} {a.patientName}
                      </div>
                    ))}
                    {dayApts.length > 2 && (
                      <p className="text-[10px] font-medium text-teal-700 px-1">+{dayApts.length - 2} more</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Appointment · ${editing.id}` : 'Schedule New Appointment'}
        size="lg"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="apt-form" className="btn-primary">
              {editing ? 'Save Changes' : 'Schedule Appointment'}
            </button>
          </>
        }
      >
        <form id="apt-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Patient *</label>
            <select className="select-field" {...register('patientId', { required: true })}>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Doctor *</label>
            <select className="select-field" {...register('doctorId', { required: true })}>
              {activeDoctors.length === 0 ? (
                <option value="">No active doctors available</option>
              ) : (
                activeDoctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} — {d.department}</option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="label-text">Department</label>
            <select className="select-field" {...register('department')} defaultValue={doctors.find((d) => d.id === watchDoctorId)?.department}>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Appointment Type</label>
            <select className="select-field" {...register('type')}>
              {APPOINTMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Date *</label>
            <input type="date" className="input-field" {...register('date', { required: true })} />
          </div>
          <div>
            <label className="label-text">Time *</label>
            <input type="time" className="input-field" {...register('time', { required: true })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Status</label>
            <select className="select-field" {...register('status')}>
              {APPOINTMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Appointment Notes</label>
            <textarea rows={3} className="input-field" {...register('notes')} placeholder="Reason for visit, prep instructions..." />
          </div>
        </form>
      </Modal>

      {/* 3-Step Coordinated Patient Registration & New Appointment Wizard */}
      <NewAppointmentModal
        open={newWizardOpen}
        onClose={() => setNewWizardOpen(false)}
        initialDate={selectedDate}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteAppointment(deleteTarget.id)
          toast.success(`Deleted appointment ${deleteTarget.id}.`)
        }}
        title="Delete Appointment"
        message={`Are you sure you want to remove appointment ${deleteTarget?.id} for ${deleteTarget?.patientName}?`}
      />
    </div>
  )
}
