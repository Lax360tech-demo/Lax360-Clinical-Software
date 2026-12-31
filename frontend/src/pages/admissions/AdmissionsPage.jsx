import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { ArrowRightLeft, BedDouble, LogOut, Plus } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader, StatCard } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { formatDate } from '../../utils'

export function AdmissionsPage() {
  const { admissions, beds, patients, doctors, departments, admitPatient, transferPatientBed, dischargePatient } = useClinicalData()
  const toast = useToast()

  const [admitModal, setAdmitModal] = useState(false)
  const [transferTarget, setTransferTarget] = useState(null)
  const [selectedNewBed, setSelectedNewBed] = useState('')
  const [deptFilter, setDeptFilter] = useState('All')

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm()

  const selectedDeptName = watch('department')

  const availableBeds = beds.filter((b) => b.status === 'Available')
  const occupiedBeds = beds.filter((b) => b.status === 'Occupied').length

  const admittedPatientIds = new Set([
    ...admissions.filter((a) => a.status === 'Admitted').map((a) => a.patientId),
    ...patients.filter((p) => p.status === 'Admitted').map((p) => p.id),
  ])
  const eligiblePatients = patients.filter((p) => !admittedPatientIds.has(p.id))

  const filteredBeds =
    deptFilter === 'All'
      ? beds
      : beds.filter(
          (b) =>
            (b.department && b.department.toLowerCase() === deptFilter.toLowerCase()) ||
            (b.ward && b.ward.toLowerCase() === `${deptFilter} Ward`.toLowerCase())
        )

  const modalAvailableBeds = selectedDeptName
    ? availableBeds.filter(
        (b) =>
          (b.department && b.department.toLowerCase() === selectedDeptName.toLowerCase()) ||
          (b.ward && b.ward.toLowerCase() === `${selectedDeptName} Ward`.toLowerCase())
      )
    : availableBeds

  const onAdmit = (data) => {
    if (!data.patientId || !data.bedId) {
      toast.error('Please select a patient and an available bed.')
      return
    }
    if (admittedPatientIds.has(data.patientId)) {
      toast.error('This patient is already admitted to a bed.')
      return
    }
    const doc = doctors.find((d) => d.id === data.doctorId)
    admitPatient({ ...data, doctorName: doc?.name || 'Assigned Doctor' })
    toast.success('Patient admitted and bed assigned.')
    setAdmitModal(false)
    reset()
  }

  const handleTransfer = () => {
    if (!transferTarget || !selectedNewBed) return
    transferPatientBed(transferTarget.id, selectedNewBed)
    toast.success(`Transferred ${transferTarget.patientName} to ${selectedNewBed}.`)
    setTransferTarget(null)
    setSelectedNewBed('')
  }

  const activeDoctors = doctors.filter((d) => d.status !== 'On Leave')

  const openAdmitModal = () => {
    const defaultDept = departments[0]?.name || ''
    const deptBeds = defaultDept
      ? availableBeds.filter(
          (b) =>
            (b.department && b.department.toLowerCase() === defaultDept.toLowerCase()) ||
            (b.ward && b.ward.toLowerCase() === `${defaultDept} Ward`.toLowerCase())
        )
      : availableBeds

    reset({
      patientId: eligiblePatients[0]?.id || '',
      doctorId: activeDoctors[0]?.id || '',
      department: defaultDept,
      bedId: deptBeds[0]?.id || availableBeds[0]?.id || '',
      reason: '',
    })
    setAdmitModal(true)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inpatient & Admission Management"
        subtitle="Ward bed availability, admissions, transfers, and discharge workflow"
        actions={
          <button onClick={openAdmitModal} className="btn-primary">
            <Plus className="w-4 h-4" /> Admit Patient
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Admissions" value={admissions.filter((a) => a.status === 'Admitted').length} icon={BedDouble} accent="navy" />
        <StatCard title="Occupied Beds" value={`${occupiedBeds}/${beds.length}`} icon={BedDouble} accent="amber" />
        <StatCard title="Available Beds" value={availableBeds.length} icon={BedDouble} accent="emerald" />
        <StatCard title="Occupancy Rate" value={`${Math.round((occupiedBeds / Math.max(1, beds.length)) * 100)}%`} icon={BedDouble} accent="teal" />
      </div>

      {/* Ward Bed Grid */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-navy-900">Live Ward & Bed Availability</h3>
          {departments.length > 0 && (
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="select-field w-full sm:w-52 py-1.5 text-xs"
            >
              <option value="All">All Departments ({beds.length})</option>
              {departments.map((d) => {
                const count = beds.filter(
                  (b) =>
                    b.departmentId === d.id ||
                    (b.department && b.department.toLowerCase() === d.name.toLowerCase()) ||
                    (b.ward && b.ward.toLowerCase() === `${d.name} Ward`.toLowerCase())
                ).length
                return (
                  <option key={d.id} value={d.name}>
                    {d.name} ({count})
                  </option>
                )
              })}
            </select>
          )}
        </div>

        {filteredBeds.length === 0 ? (
          <EmptyState
            icon={BedDouble}
            title="No beds available"
            description="Create a department with bed capacity in Departments to automatically populate live ward beds here."
            action={
              <Link to="/departments" className="btn-secondary">
                Go to Departments
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {filteredBeds.map((b) => {
              const color =
                b.status === 'Available'
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : b.status === 'Occupied'
                  ? 'border-navy-200 bg-navy-50/60'
                  : 'border-amber-200 bg-amber-50/60'
              return (
                <div key={b.id} className={`rounded-xl border p-3 ${color}`}>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-mono text-xs font-bold text-navy-900 truncate">
                      {b.room}-{b.bed}
                    </span>
                    <StatusBadge
                      status={b.status}
                      variant={b.status === 'Available' ? 'success' : b.status === 'Occupied' ? 'navy' : 'warning'}
                      dot={false}
                      className="text-[10px] px-1.5 py-0 shrink-0"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{b.ward}</p>
                  <p className="text-xs font-medium text-navy-900 mt-2 truncate">
                    {b.patientName || 'Ready for admission'}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Admission History */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-navy-900">Admissions & Discharge Register</h3>
        </div>
        {admissions.length === 0 ? (
          <EmptyState
            icon={BedDouble}
            title="No admissions recorded"
            description="Click Admit Patient to assign an available ward bed and start tracking inpatient stays."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th">Admission ID</th>
                  <th className="table-th">Patient</th>
                  <th className="table-th">Ward / Bed</th>
                  <th className="table-th">Doctor & Dept</th>
                  <th className="table-th">Admitted</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admissions.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="table-td font-mono text-xs">{a.id}</td>
                    <td className="table-td">
                      <p className="font-medium text-navy-900">{a.patientName}</p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[200px]">{a.reason}</p>
                    </td>
                    <td className="table-td text-xs">
                      <span className="font-medium text-slate-800">{a.ward}</span>
                      <span className="block text-[11px] text-slate-400 font-mono">{a.bedId}</span>
                    </td>
                    <td className="table-td text-xs">
                      {a.doctorName}
                      <span className="block text-[11px] text-slate-400">{a.department}</span>
                    </td>
                    <td className="table-td text-xs tabular-nums">
                      {formatDate(a.admittedDate)}
                      {a.dischargeDate && <span className="block text-[10px] text-slate-400">Out: {formatDate(a.dischargeDate)}</span>}
                    </td>
                    <td className="table-td"><StatusBadge status={a.status} /></td>
                    <td className="table-td text-right">
                      {a.status === 'Admitted' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setTransferTarget(a)
                              setSelectedNewBed(availableBeds[0]?.id || '')
                            }}
                            className="btn-secondary text-xs py-1 px-2.5"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> Transfer
                          </button>
                          <button
                            onClick={() => {
                              dischargePatient(a.id)
                              toast.success(`${a.patientName} discharged. Bed ${a.bedId} is now available.`)
                            }}
                            className="btn-teal text-xs py-1 px-2.5"
                          >
                            <LogOut className="w-3.5 h-3.5" /> Discharge
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admit Patient Modal */}
      <Modal
        open={admitModal}
        onClose={() => setAdmitModal(false)}
        title="Admit Patient"
        footer={
          <>
            <button onClick={() => setAdmitModal(false)} className="btn-secondary">Cancel</button>
            <button
              type="submit"
              form="admit-form"
              disabled={eligiblePatients.length === 0 || availableBeds.length === 0}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirm Admission
            </button>
          </>
        }
      >
        <form id="admit-form" onSubmit={handleSubmit(onAdmit)} className="space-y-4">
          <div>
            <label className="label-text">Patient *</label>
            <select className="select-field" {...register('patientId', { required: 'Select a patient' })}>
              {patients.length === 0 ? (
                <option value="">No patients registered</option>
              ) : eligiblePatients.length === 0 ? (
                <option value="">All patients are already admitted</option>
              ) : (
                eligiblePatients.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
                ))
              )}
            </select>
            {errors.patientId && <p className="text-[11px] text-rose-600 mt-1">{errors.patientId.message}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-text">Admitting Doctor</label>
              <select className="select-field" {...register('doctorId')}>
                {activeDoctors.length === 0 ? (
                  <option value="">No active doctors available</option>
                ) : (
                  activeDoctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)
                )}
              </select>
            </div>
            <div>
              <label className="label-text">Department</label>
              <select
                className="select-field"
                {...register('department', {
                  onChange: (e) => {
                    const dept = e.target.value
                    const deptMatch = availableBeds.find(
                      (b) =>
                        (b.department && b.department.toLowerCase() === dept.toLowerCase()) ||
                        (b.ward && b.ward.toLowerCase() === `${dept} Ward`.toLowerCase())
                    )
                    setValue('bedId', deptMatch?.id || availableBeds[0]?.id || '')
                  },
                })}
              >
                {departments.length === 0 ? (
                  <option value="">No departments</option>
                ) : (
                  departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)
                )}
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Assign Available Bed *</label>
            <select className="select-field" {...register('bedId', { required: 'Select an available bed' })}>
              {availableBeds.length === 0 ? (
                <option value="">No beds available</option>
              ) : (
                <>
                  {modalAvailableBeds.length > 0 ? (
                    <optgroup label={`${selectedDeptName} (${modalAvailableBeds.length} available)`}>
                      {modalAvailableBeds.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.ward} — Room {b.room} Bed {b.bed}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  {availableBeds.filter((b) => !modalAvailableBeds.some((mb) => mb.id === b.id)).length > 0 ? (
                    <optgroup label={modalAvailableBeds.length > 0 ? 'Other Departments' : 'All Available Beds'}>
                      {availableBeds
                        .filter((b) => !modalAvailableBeds.some((mb) => mb.id === b.id))
                        .map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.ward} — Room {b.room} Bed {b.bed}
                          </option>
                        ))}
                    </optgroup>
                  ) : null}
                </>
              )}
            </select>
            {errors.bedId && <p className="text-[11px] text-rose-600 mt-1">{errors.bedId.message}</p>}
          </div>
          <div>
            <label className="label-text">Admission Reason *</label>
            <textarea
              rows={2}
              className={`input-field ${errors.reason ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
              {...register('reason', { required: 'Admission reason is required' })}
              placeholder="Reason for inpatient admission..."
            />
            {errors.reason && <p className="text-[11px] text-rose-600 mt-1">{errors.reason.message}</p>}
          </div>
        </form>
      </Modal>

      {/* Transfer Modal */}
      <Modal
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        title={`Transfer Patient · ${transferTarget?.patientName || ''}`}
        size="sm"
        footer={
          <>
            <button onClick={() => setTransferTarget(null)} className="btn-secondary">Cancel</button>
            <button onClick={handleTransfer} disabled={!selectedNewBed} className="btn-primary disabled:opacity-50">
              Confirm Transfer
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Current assignment: <strong>{transferTarget?.ward} ({transferTarget?.bedId})</strong>
          </p>
          <div>
            <label className="label-text">Select New Bed</label>
            <select value={selectedNewBed} onChange={(e) => setSelectedNewBed(e.target.value)} className="select-field">
              {availableBeds.length === 0 ? (
                <option value="">No available beds</option>
              ) : (
                availableBeds.map((b) => (
                  <option key={b.id} value={b.id}>{b.ward} — Room {b.room} Bed {b.bed}</option>
                ))
              )}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
