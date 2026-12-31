import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Calendar, Mail, Pencil, Phone, Plus, Search, Stethoscope, Trash2, Clock, Award } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { Avatar, EmptyState, PageHeader } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { PhoneInput } from '../../components/common/PhoneInput'
import { formatPhoneDisplay, validatePhoneForCountry } from '../../constants/countries'
import { formatCurrency } from '../../utils'

export function DoctorsPage() {
  const { doctors, departments, appointments, addDoctor, updateDoctor, deleteDoctor } = useClinicalData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [countryCode, setCountryCode] = useState('+91')
  const [phoneNumber, setPhoneNumber] = useState('')

  const { register, handleSubmit, reset } = useForm()

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return doctors.filter((d) => {
      if (deptFilter !== 'All' && d.department !== deptFilter) return false
      if (!q) return true
      return (
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q)
      )
    })
  }, [doctors, search, deptFilter])

  const openCreate = () => {
    setEditing(null)
    setCountryCode('+91')
    setPhoneNumber('')
    reset({
      name: '',
      specialization: '',
      department: departments[0]?.name || '',
      qualification: 'MD',
      experience: 5,
      email: '',
      phone: '',
      availability: 'Mon - Fri',
      schedule: '09:00 AM - 04:00 PM',
      status: 'Available',
      room: '',
      fee: 140,
    })
    setModalOpen(true)
  }

  const openEdit = (doc) => {
    setEditing(doc)
    setCountryCode(doc.countryCode || '+91')
    setPhoneNumber(doc.phone || '')
    reset(doc)
    setModalOpen(true)
  }

  const onSubmit = (data) => {
    const pErr = validatePhoneForCountry(phoneNumber, countryCode)
    if (pErr) {
      toast.error(pErr)
      return
    }
    const payload = { ...data, countryCode, phone: phoneNumber }
    if (editing) {
      updateDoctor(editing.id, payload)
      toast.success(`Updated ${data.name}'s profile.`)
    } else {
      addDoctor(payload)
      toast.success(`Added ${data.name} to doctor directory.`)
    }
    setModalOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Doctor Management"
        subtitle="Physician directory, specialties, schedules, and assigned consultations"
        actions={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Doctor
          </button>
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors by name, specialization, or department..."
            className="input-field pl-9"
          />
        </div>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="select-field sm:w-56">
          <option value="All">All Departments</option>
          {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Stethoscope}
            title="No doctors found"
            description={
              doctors.length === 0
                ? 'Add physicians to build your clinical directory, schedules, and consultation fees.'
                : 'No doctors match your current search or department filter.'
            }
            action={
              doctors.length === 0 ? (
                <button onClick={openCreate} className="btn-primary">
                  <Plus className="w-4 h-4" /> Add Doctor
                </button>
              ) : null
            }
          />
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((doc) => {
          const docApts = appointments.filter((a) => a.doctorId === doc.id || a.doctorName === doc.name).length
          return (
            <div key={doc.id} className="card-hover p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={doc.name} size="lg" />
                    <div>
                      <h3 className="text-sm font-semibold text-navy-900">{doc.name}</h3>
                      <p className="text-xs text-teal-700 font-medium">{doc.specialization}</p>
                      <p className="text-[11px] text-slate-400">{doc.qualification}</p>
                    </div>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2"><Award className="w-3.5 h-3.5 text-slate-400" /> {doc.department} · Room {doc.room || '—'} · {doc.experience} yrs exp</p>
                  <p className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-slate-400" /> {doc.availability} ({doc.schedule})</p>
                  <p className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {docApts} assigned appointment{docApts === 1 ? '' : 's'}</p>
                  <p className="flex items-center gap-2 truncate"><Mail className="w-3.5 h-3.5 text-slate-400" /> {doc.email}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs font-semibold text-navy-900">{formatCurrency(doc.fee)} <span className="font-normal text-slate-400">/ visit</span></span>
                <div className="flex items-center gap-1">
                  <button onClick={() => setSelectedDoctor(doc)} className="btn-ghost text-xs py-1 px-2">Profile</button>
                  <button onClick={() => openEdit(doc)} className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700" title="Edit">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setDeleteTarget(doc)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add New Doctor'}
        size="lg"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="doc-form" className="btn-primary">{editing ? 'Save Changes' : 'Add Doctor'}</button>
          </>
        }
      >
        <form id="doc-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Full Name *</label>
            <input className="input-field" {...register('name', { required: true })} placeholder="Dr. Full Name" />
          </div>
          <div>
            <label className="label-text">Specialization *</label>
            <input className="input-field" {...register('specialization', { required: true })} placeholder="e.g. Cardiology" />
          </div>
          <div>
            <label className="label-text">Department</label>
            <select className="select-field" {...register('department')}>
              {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Qualification</label>
            <input className="input-field" {...register('qualification')} placeholder="MD, FACP" />
          </div>
          <div>
            <label className="label-text">Experience (Years)</label>
            <input type="number" className="input-field" {...register('experience')} />
          </div>
          <div>
            <label className="label-text">Consultation Fee (INR ₹)</label>
            <input type="number" className="input-field" {...register('fee')} />
          </div>
          <div>
            <label className="label-text">Email</label>
            <input type="email" className="input-field" {...register('email')} />
          </div>
          <div>
            <label className="label-text">Phone</label>
            <PhoneInput
              countryCode={countryCode}
              phoneNumber={phoneNumber}
              onCountryCodeChange={setCountryCode}
              onPhoneNumberChange={setPhoneNumber}
            />
          </div>
          <div>
            <label className="label-text">Availability Days</label>
            <input className="input-field" {...register('availability')} placeholder="Mon - Fri" />
          </div>
          <div>
            <label className="label-text">Schedule Hours</label>
            <input className="input-field" {...register('schedule')} placeholder="09:00 AM - 04:00 PM" />
          </div>
          <div>
            <label className="label-text">Room / Office</label>
            <input className="input-field" {...register('room')} placeholder="204A" />
          </div>
          <div>
            <label className="label-text">Status</label>
            <select className="select-field" {...register('status')}>
              <option>Available</option>
              <option>Busy</option>
              <option>On Leave</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Profile Modal */}
      <Modal
        open={Boolean(selectedDoctor)}
        onClose={() => setSelectedDoctor(null)}
        title="Doctor Profile"
        size="md"
        footer={<button onClick={() => setSelectedDoctor(null)} className="btn-secondary">Close</button>}
      >
        {selectedDoctor && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={selectedDoctor.name} size="lg" className="w-14 h-14 text-base" />
              <div>
                <h3 className="text-lg font-semibold text-navy-900">{selectedDoctor.name}</h3>
                <p className="text-sm text-teal-700 font-medium">{selectedDoctor.specialization}</p>
                <p className="text-xs text-slate-500">{selectedDoctor.qualification} · {selectedDoctor.department}</p>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 divide-y divide-slate-200/60 text-xs">
              <div className="flex justify-between px-4 py-2.5"><span className="text-slate-500">Status</span><StatusBadge status={selectedDoctor.status} /></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-slate-500">Room</span><span className="font-medium">{selectedDoctor.room}</span></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-slate-500">Schedule</span><span className="font-medium">{selectedDoctor.availability} · {selectedDoctor.schedule}</span></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-slate-500">Contact</span><span className="font-medium flex items-center gap-1 tabular-nums"><Phone className="w-3 h-3" /> {formatPhoneDisplay(selectedDoctor.phone, selectedDoctor.countryCode)}</span></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-slate-500">Consultation Fee</span><span className="font-semibold text-navy-900">{formatCurrency(selectedDoctor.fee)}</span></div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteDoctor(deleteTarget.id)
          toast.success(`Removed ${deleteTarget.name}.`)
        }}
        title="Delete Doctor"
        message={`Remove ${deleteTarget?.name} from the directory?`}
      />
    </div>
  )
}
