import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowUpDown, Calendar, Download, Eye, Pencil, Search, Trash2, Users } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { useTable } from '../../hooks/useTable'
import { BLOOD_GROUPS, PATIENT_STATUSES } from '../../constants'
import { Avatar, EmptyState, PageHeader, Pagination } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { PhoneInput } from '../../components/common/PhoneInput'
import { formatPhoneDisplay, validatePhoneForCountry } from '../../constants/countries'
import { calculateAge, exportToCsv, formatDate } from '../../utils'

export function PatientsPage() {
  const { patients, doctors, departments, addPatient, updatePatient, deletePatient } = useClinicalData()
  const toast = useToast()

  const [statusFilter, setStatusFilter] = useState('All')
  const [deptFilter, setDeptFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingPatient, setEditingPatient] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [countryCode, setCountryCode] = useState('+91')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [emergencyCC, setEmergencyCC] = useState('+91')
  const [emergencyPhone, setEmergencyPhone] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  const filtered = useMemo(() => {
    const q = ''
    return patients.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false
      if (deptFilter !== 'All' && p.department !== deptFilter) return false
      return true || q
    })
  }, [patients, statusFilter, deptFilter])

  const table = useTable(filtered, { defaultSortKey: 'registeredDate', defaultSortDir: 'desc', pageSize: 8 })

  const visibleFiltered = useMemo(() => {
    const q = table.search.trim().toLowerCase()
    if (!q) return filtered
    return filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
    )
  }, [filtered, table.search])

  const displayTable = useTable(visibleFiltered, { defaultSortKey: 'registeredDate', defaultSortDir: 'desc', pageSize: 8 })

  const activeDoctors = useMemo(() => doctors.filter((d) => d.status !== 'On Leave'), [doctors])

  const openCreateModal = () => {
    setEditingPatient(null)
    setCountryCode('+91')
    setPhoneNumber('')
    setEmergencyCC('+91')
    setEmergencyPhone('')
    reset({
      name: '',
      dob: '1990-01-15',
      gender: 'Female',
      bloodGroup: 'O+',
      phone: '',
      email: '',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyRelation: 'Spouse',
      department: departments[0]?.name || '',
      assignedDoctor: activeDoctors[0]?.name || '',
      status: 'Active',
      insurance: '',
      allergies: '',
      conditions: '',
      medications: '',
      medicalHistory: '',
    })
    setModalOpen(true)
  }

  const openEditModal = (patient) => {
    setEditingPatient(patient)
    setCountryCode(patient.countryCode || '+91')
    setPhoneNumber(patient.phone || '')
    setEmergencyCC(patient.emergencyCountryCode || '+91')
    setEmergencyPhone(patient.emergencyContactPhone || '')
    reset({
      ...patient,
      allergies: Array.isArray(patient.allergies) ? patient.allergies.join(', ') : patient.allergies || '',
      conditions: Array.isArray(patient.conditions) ? patient.conditions.join(', ') : patient.conditions || '',
      medications: Array.isArray(patient.medications) ? patient.medications.join(', ') : patient.medications || '',
    })
    setModalOpen(true)
  }

  const onSubmit = (data) => {
    if (!phoneNumber.trim()) {
      toast.error('Patient phone number is required.')
      return
    }
    const pErr = validatePhoneForCountry(phoneNumber, countryCode)
    if (pErr) {
      toast.error(pErr)
      return
    }
    const eErr = validatePhoneForCountry(emergencyPhone, emergencyCC)
    if (eErr) {
      toast.error(`Emergency contact: ${eErr}`)
      return
    }
    const payload = {
      ...data,
      countryCode,
      phone: phoneNumber,
      emergencyCountryCode: emergencyCC,
      emergencyContactPhone: emergencyPhone,
    }
    if (editingPatient) {
      updatePatient(editingPatient.id, payload)
      toast.success(`Updated patient record for ${data.name}.`)
    } else {
      const created = addPatient(payload)
      toast.success(`Registered ${created.name} (${created.id}).`)
    }
    setModalOpen(false)
  }

  const handleExport = () => {
    exportToCsv(
      'lax360-patients.csv',
      visibleFiltered.map((p) => ({
        ID: p.id,
        Name: p.name,
        Gender: p.gender,
        DOB: p.dob,
        BloodGroup: p.bloodGroup,
        Phone: formatPhoneDisplay(p.phone, p.countryCode),
        Department: p.department,
        Doctor: p.assignedDoctor,
        Status: p.status,
      }))
    )
    toast.success('Patient directory exported as CSV.')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Patient Management"
        subtitle="View, search, edit, and manage patients registered through New Appointment"
        actions={
          <>
            <button onClick={handleExport} className="btn-secondary">
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <Link to="/appointments" className="btn-primary">
              <Calendar className="w-4 h-4" />
              New Appointment
            </Link>
          </>
        }
      />

      {/* Filter toolbar */}
      <div className="card p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={table.search}
            onChange={(e) => {
              table.setSearch(e.target.value)
              displayTable.setPage(1)
            }}
            placeholder="Search by patient name, ID, phone, or department..."
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              displayTable.setPage(1)
            }}
            className="select-field w-auto min-w-[140px]"
          >
            <option value="All">All Statuses</option>
            {PATIENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value)
              displayTable.setPage(1)
            }}
            className="select-field w-auto min-w-[170px]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Directory table */}
      <div className="card overflow-hidden">
        {displayTable.paginatedData.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No patients found"
            description={
              patients.length === 0
                ? 'New patients are registered through the New Appointment workflow. Once booked, they appear here automatically.'
                : 'Adjust your search or filter criteria.'
            }
            action={
              patients.length === 0 ? (
                <Link to="/appointments" className="btn-primary">
                  <Calendar className="w-4 h-4" /> Book New Appointment
                </Link>
              ) : null
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th px-3">
                      <button onClick={() => displayTable.handleSort('name')} className="inline-flex items-center gap-1 hover:text-navy-900">
                        Patient <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="table-th px-3">Details</th>
                    <th className="table-th px-3">Contact</th>
                    <th className="table-th px-3">Dept & Doctor</th>
                    <th className="table-th px-3">Allergies</th>
                    <th className="table-th px-3">
                      <button onClick={() => displayTable.handleSort('status')} className="inline-flex items-center gap-1 hover:text-navy-900">
                        Status <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="table-th px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayTable.paginatedData.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="table-td px-3">
                        <Link to={`/patients/${p.id}`} className="flex items-center gap-2 group">
                          <Avatar name={p.name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-navy-900 group-hover:text-teal-700 text-[13px]">{p.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">{p.id}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="table-td px-3 text-xs">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-700">{calculateAge(p.dob)}y · {p.gender[0]}</span>
                          <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-navy-800">
                            {p.bloodGroup}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 tabular-nums mt-0.5">{formatDate(p.registeredDate)}</p>
                      </td>
                      <td className="table-td px-3 text-xs">
                        <p className="text-slate-700 tabular-nums">{formatPhoneDisplay(p.phone, p.countryCode)}</p>
                        <p className="text-[10px] text-slate-400 max-w-[125px] truncate">{p.email}</p>
                      </td>
                      <td className="table-td px-3 text-xs">
                        <p className="font-medium text-slate-700">{p.department}</p>
                        <p className="text-[10px] text-slate-400 max-w-[130px] truncate">{p.assignedDoctor}</p>
                      </td>
                      <td className="table-td px-3">
                        <div className="flex flex-wrap gap-1 max-w-[115px]">
                          {(p.allergies || []).slice(0, 1).map((al) => (
                            <span
                              key={al}
                              className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                                al === 'None Known'
                                  ? 'bg-slate-100 text-slate-500'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                              }`}
                            >
                              {al}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="table-td px-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="table-td px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/patients/${p.id}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-navy-50 hover:text-navy-800 transition-colors"
                            title="View Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                            title="Edit Patient"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            title="Delete Patient"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={displayTable.page}
              totalPages={displayTable.totalPages}
              totalItems={displayTable.totalItems}
              pageSize={displayTable.pageSize}
              onPageChange={displayTable.setPage}
            />
          </>
        )}
      </div>

      {/* Register / Edit Patient Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPatient ? `Edit Patient · ${editingPatient.id}` : 'Register New Patient'}
        subtitle={editingPatient ? 'Update demographics and clinical intake details' : 'A unique Patient ID (PAT-XXXX) will be generated automatically'}
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="patient-form" className="btn-primary">
              {editingPatient ? 'Save Changes' : 'Register Patient'}
            </button>
          </>
        }
      >
        <form id="patient-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Personal Information</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="label-text">Full Name *</label>
                <input className="input-field" {...register('name', { required: 'Name is required' })} placeholder="Enter full name" />
                {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="label-text">Date of Birth *</label>
                <input type="date" className="input-field" {...register('dob', { required: true })} />
              </div>
              <div>
                <label className="label-text">Gender</label>
                <select className="select-field" {...register('gender')}>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="label-text">Blood Group</label>
                <select className="select-field" {...register('bloodGroup')}>
                  {BLOOD_GROUPS.map((bg) => <option key={bg}>{bg}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text">Phone Number *</label>
                <PhoneInput
                  countryCode={countryCode}
                  phoneNumber={phoneNumber}
                  onCountryCodeChange={setCountryCode}
                  onPhoneNumberChange={setPhoneNumber}
                  required
                />
              </div>
              <div>
                <label className="label-text">Email</label>
                <input type="email" className="input-field" {...register('email')} placeholder="patient@example.com" />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Address</label>
                <input className="input-field" {...register('address')} placeholder="Street address, city" />
              </div>
              <div>
                <label className="label-text">Insurance Provider</label>
                <input className="input-field" {...register('insurance')} placeholder="Enter insurance provider" />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Emergency Contact & Assignment</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="label-text">Emergency Contact Name</label>
                <input className="input-field" {...register('emergencyContactName')} placeholder="Full name" />
              </div>
              <div>
                <label className="label-text">Emergency Contact Phone</label>
                <PhoneInput
                  countryCode={emergencyCC}
                  phoneNumber={emergencyPhone}
                  onCountryCodeChange={setEmergencyCC}
                  onPhoneNumberChange={setEmergencyPhone}
                />
              </div>
              <div>
                <label className="label-text">Relationship</label>
                <input className="input-field" {...register('emergencyRelation')} placeholder="Spouse / Parent" />
              </div>
              <div>
                <label className="label-text">Department</label>
                <select className="select-field" {...register('department')}>
                  {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text">Assigned Doctor</label>
                <select className="select-field" {...register('assignedDoctor')}>
                  {activeDoctors.length === 0 ? (
                    <option value="">No active doctors available</option>
                  ) : (
                    activeDoctors.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)
                  )}
                </select>
              </div>
              <div>
                <label className="label-text">Patient Status</label>
                <select className="select-field" {...register('status')}>
                  {PATIENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Clinical Background</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Allergies (comma separated)</label>
                <input className="input-field" {...register('allergies')} placeholder="e.g. Penicillin, Latex" />
              </div>
              <div>
                <label className="label-text">Existing Conditions (comma separated)</label>
                <input className="input-field" {...register('conditions')} placeholder="e.g. Hypertension, Asthma" />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Current Medications (comma separated)</label>
                <input className="input-field" {...register('medications')} placeholder="e.g. Lisinopril 10mg, Metformin 500mg" />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Medical History Summary</label>
                <textarea rows={3} className="input-field" {...register('medicalHistory')} placeholder="Past surgeries, chronic conditions, family history..." />
              </div>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deletePatient(deleteTarget.id)
          toast.success(`Removed patient ${deleteTarget.name}.`)
        }}
        title="Delete Patient Record"
        message={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.id}) from the patient directory?`}
      />
    </div>
  )
}
