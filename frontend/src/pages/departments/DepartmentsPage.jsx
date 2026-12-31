import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { BedDouble, Building2, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'

export function DepartmentsPage() {
  const { departments, beds, doctors, addDepartment, updateDepartment, deleteDepartment } = useClinicalData()
  const toast = useToast()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  const getDeptBedStats = (dept) => {
    const deptBeds = beds.filter(
      (b) =>
        b.departmentId === dept.id ||
        (b.department && dept.name && b.department.toLowerCase() === dept.name.toLowerCase()) ||
        (b.ward && dept.name && b.ward.toLowerCase() === `${dept.name} Ward`.toLowerCase())
    )
    const available = deptBeds.filter((b) => b.status === 'Available').length
    const occupied = deptBeds.filter((b) => b.status === 'Occupied').length
    return { total: deptBeds.length, available, occupied }
  }

  const activeDoctors = doctors.filter((d) => d.status !== 'On Leave')

  const openCreate = () => {
    setEditing(null)
    reset({
      name: '',
      code: '',
      floor: 'Floor 1, Wing A',
      rooms: 6,
      beds: 10,
      activeDoctors: activeDoctors.length || 0,
      status: 'Active',
      description: '',
    })
    setModalOpen(true)
  }

  const openEdit = (dept) => {
    setEditing(dept)
    reset({
      ...dept,
      rooms: Number(dept.rooms ?? 0),
      beds: Number(dept.beds ?? 0),
      activeDoctors: Number(dept.activeDoctors ?? 0),
    })
    setModalOpen(true)
  }

  const onSubmit = (data) => {
    const payload = {
      ...data,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      rooms: Number.isNaN(Number(data.rooms)) ? 0 : Math.max(0, Number(data.rooms)),
      beds: Number.isNaN(Number(data.beds)) ? 0 : Math.max(0, Number(data.beds)),
      activeDoctors: Number.isNaN(Number(data.activeDoctors)) ? 0 : Math.max(0, Number(data.activeDoctors)),
    }

    if (editing) {
      const result = updateDepartment(editing.id, payload)
      if (result?.clampedByOccupied) {
        toast.info(
          `Updated ${payload.name}. Bed count kept at ${result.finalBedCount} because some beds are currently occupied.`
        )
      } else {
        toast.success(`Updated ${payload.name} department (${payload.beds} beds synced).`)
      }
    } else {
      addDepartment(payload)
      toast.success(
        payload.beds > 0
          ? `Created ${payload.name} department with ${payload.beds} available beds.`
          : `Created ${payload.name} department.`
      )
    }
    setModalOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Department Management"
        subtitle="Clinical specialties, room allocations, and synced bed capacity"
        actions={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Department
          </button>
        }
      />

      {departments.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Building2}
            title="No departments yet"
            description="Create a clinical department to allocate rooms, assign doctors, and automatically generate available ward beds."
            action={
              <button onClick={openCreate} className="btn-primary">
                <Plus className="w-4 h-4" /> Add Department
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {departments.map((d) => {
            const bedStats = getDeptBedStats(d)
            return (
              <div key={d.id} className="card-hover p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-navy-900 text-teal-300 flex items-center justify-center font-bold text-xs shrink-0 uppercase">
                        {d.code}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-navy-900 truncate">{d.name}</h3>
                        <p className="text-[11px] text-slate-400 truncate">{d.floor || 'Location not set'}</p>
                      </div>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>

                  {d.description ? (
                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">{d.description}</p>
                  ) : null}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-slate-50 py-1.5 px-1">
                      <span className="font-bold text-navy-900 block tabular-nums">{Number(d.rooms ?? 0)}</span>
                      <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                        <Building2 className="w-3 h-3" /> Rooms
                      </span>
                    </div>
                    <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 py-1.5 px-1">
                      <span className="font-bold text-emerald-700 block tabular-nums">
                        {bedStats.available}/{bedStats.total || Number(d.beds ?? 0)}
                      </span>
                      <span className="text-[10px] text-emerald-600 flex items-center justify-center gap-1">
                        <BedDouble className="w-3 h-3" /> Beds Avail
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-50 py-1.5 px-1">
                      <span className="font-bold text-teal-700 block tabular-nums">{Number(d.activeDoctors ?? 0)}</span>
                      <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                        <Users className="w-3 h-3" /> Doctors
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end text-xs gap-2">
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(d)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(d)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create Department'}
        subtitle="Beds entered here are automatically created and synced with Admissions / Beds."
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="dept-form" className="btn-primary">
              {editing ? 'Save Changes' : 'Create Department'}
            </button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Department Name *</label>
            <input
              className={`input-field ${errors.name ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
              {...register('name', {
                required: 'Department name is required',
                validate: (v) => v.trim().length >= 2 || 'Enter at least 2 characters',
              })}
              placeholder="e.g. Cardiology"
            />
            {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label-text">Code *</label>
            <input
              className={`input-field uppercase ${errors.code ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
              {...register('code', {
                required: 'Department code is required',
                maxLength: { value: 4, message: 'Max 4 characters' },
                validate: (v) => v.trim().length >= 2 || 'Enter 2–4 characters',
              })}
              placeholder="CARD"
              maxLength={4}
            />
            {errors.code && <p className="text-[11px] text-rose-600 mt-1">{errors.code.message}</p>}
          </div>
          <div>
            <label className="label-text">Location / Floor</label>
            <input className="input-field" {...register('floor')} placeholder="Floor 1, Wing A" />
          </div>
          <div>
            <label className="label-text">Rooms</label>
            <input
              type="number"
              min={0}
              className="input-field"
              {...register('rooms', { valueAsNumber: true, min: { value: 0, message: 'Cannot be negative' } })}
            />
            {errors.rooms && <p className="text-[11px] text-rose-600 mt-1">{errors.rooms.message}</p>}
          </div>
          <div>
            <label className="label-text">Beds (Synced to Ward Availability)</label>
            <input
              type="number"
              min={0}
              className="input-field"
              {...register('beds', { valueAsNumber: true, min: { value: 0, message: 'Cannot be negative' } })}
            />
            {errors.beds && <p className="text-[11px] text-rose-600 mt-1">{errors.beds.message}</p>}
          </div>
          <div>
            <label className="label-text">Active Doctors</label>
            <input
              type="number"
              min={0}
              className="input-field"
              {...register('activeDoctors', { valueAsNumber: true, min: { value: 0, message: 'Cannot be negative' } })}
            />
            {errors.activeDoctors && <p className="text-[11px] text-rose-600 mt-1">{errors.activeDoctors.message}</p>}
          </div>
          <div>
            <label className="label-text">Status</label>
            <select className="select-field" {...register('status')}>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Description</label>
            <textarea rows={2} className="input-field" {...register('description')} placeholder="Brief overview of specialty services..." />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteDepartment(deleteTarget.id)
          toast.success(`Deleted ${deleteTarget.name} and removed its unoccupied beds.`)
        }}
        title="Delete Department"
        message={`Remove ${deleteTarget?.name} from the clinical department list? Unoccupied beds in this department will also be removed.`}
      />
    </div>
  )
}
