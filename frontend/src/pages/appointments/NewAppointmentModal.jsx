import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { APPOINTMENT_TYPES, BLOOD_GROUPS } from '../../constants'
import { formatPhoneDisplay, validatePhoneForCountry } from '../../constants/countries'
import { Modal } from '../../components/common/Modal'
import { PhoneInput } from '../../components/common/PhoneInput'
import { calculateAge, formatDate, getTodayISO } from '../../utils'

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '14:00', '14:30', '15:00', '15:30', '16:00',
  '16:30', '17:00', '17:30',
]

const EMPTY_PATIENT = {
  name: '',
  dob: '',
  gender: 'Male',
  bloodGroup: 'O+',
  countryCode: '+91',
  phone: '',
  altCountryCode: '+91',
  altPhone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  emergencyContactName: '',
  emergencyCountryCode: '+91',
  emergencyContactPhone: '',
}

const EMPTY_APPOINTMENT = {
  department: '',
  doctorId: '',
  date: getTodayISO(),
  time: '',
  type: 'New Consultation',
  visitType: 'New Patient',
  reason: '',
  notes: '',
}

export function NewAppointmentModal({ open, onClose, initialDate }) {
  const { patients, doctors, departments, appointments, addPatient, addAppointment } = useClinicalData()
  const toast = useToast()

  const [step, setStep] = useState(1) // 1 | 2 | 3 | 4 (confirmed)
  const [visitMode, setVisitMode] = useState('new') // 'new' | 'existing'
  const [existingSearch, setExistingSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState(null)

  const [patientForm, setPatientForm] = useState(EMPTY_PATIENT)
  const [aptForm, setAptForm] = useState({ ...EMPTY_APPOINTMENT, date: initialDate || getTodayISO() })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  // Reset modal cleanly when opened
  useEffect(() => {
    if (!open) return
    setStep(1)
    setVisitMode('new')
    setExistingSearch('')
    setSelectedPatient(null)
    setPatientForm(EMPTY_PATIENT)
    setAptForm({ ...EMPTY_APPOINTMENT, date: initialDate || getTodayISO() })
    setErrors({})
    setIsSubmitting(false)
    setConfirmation(null)
  }, [open, initialDate])

  // Auto-calculated age from DOB
  const calculatedAge = useMemo(() => {
    if (!patientForm.dob) return ''
    const age = calculateAge(patientForm.dob)
    return typeof age === 'number' && age >= 0 ? `${age} yrs` : ''
  }, [patientForm.dob])

  // Search matching existing patients
  const matchedExistingPatients = useMemo(() => {
    const q = existingSearch.trim().toLowerCase()
    if (!q) return patients.slice(0, 6)
    return patients
      .filter(
        (p) =>
          String(p.id || '').toLowerCase().includes(q) ||
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.phone || '').replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))
      )
      .slice(0, 8)
  }, [patients, existingSearch])

  // Potential duplicate detection while typing new patient info
  const potentialDuplicate = useMemo(() => {
    if (visitMode !== 'new') return null
    const cleanPhone = patientForm.phone.replace(/\D/g, '')
    const cleanName = patientForm.name.trim().toLowerCase()
    if (cleanPhone.length < 7 && cleanName.length < 4) return null
    return (
      patients.find((p) => {
        const pPhone = String(p.phone || '').replace(/\D/g, '')
        const pName = String(p.name || '').trim().toLowerCase()
        if (cleanPhone.length >= 7 && pPhone && pPhone === cleanPhone) return true
        if (cleanName.length >= 4 && pName === cleanName && patientForm.dob && p.dob === patientForm.dob) return true
        return false
      }) || null
    )
  }, [visitMode, patientForm.phone, patientForm.name, patientForm.dob, patients])

  // Active doctors (exclude On Leave) filtered by selected department when applicable
  const availableDoctors = useMemo(() => {
    const active = doctors.filter((d) => d.status !== 'On Leave')
    if (!aptForm.department) return active
    const inDept = active.filter((d) => (d.department || '').toLowerCase() === aptForm.department.toLowerCase())
    return inDept
  }, [doctors, aptForm.department])

  // Booked time slots for selected doctor + date
  const bookedSlots = useMemo(() => {
    if (!aptForm.doctorId || !aptForm.date) return new Set()
    const taken = appointments
      .filter(
        (a) =>
          a.doctorId === aptForm.doctorId &&
          a.date === aptForm.date &&
          a.status !== 'Cancelled' &&
          a.status !== 'No Show'
      )
      .map((a) => a.time)
    return new Set(taken)
  }, [appointments, aptForm.doctorId, aptForm.date])

  const selectExistingPatient = (pat) => {
    setVisitMode('existing')
    setSelectedPatient(pat)
    setPatientForm({
      name: pat.name || '',
      dob: pat.dob || '',
      gender: pat.gender || 'Male',
      bloodGroup: pat.bloodGroup || 'O+',
      countryCode: pat.countryCode || '+91',
      phone: pat.phone || '',
      altCountryCode: pat.altCountryCode || '+91',
      altPhone: pat.altPhone || '',
      email: pat.email || '',
      address: pat.address || '',
      city: pat.city || '',
      state: pat.state || '',
      pinCode: pat.pinCode || '',
      emergencyContactName: pat.emergencyContactName || '',
      emergencyCountryCode: pat.emergencyCountryCode || '+91',
      emergencyContactPhone: pat.emergencyContactPhone || '',
    })
    setAptForm((prev) => ({
      ...prev,
      visitType: 'Follow-up',
      type: prev.type === 'New Consultation' ? 'Follow-Up' : prev.type,
    }))
    setErrors({})
  }

  const switchMode = (mode) => {
    setVisitMode(mode)
    setErrors({})
    if (mode === 'new') {
      setSelectedPatient(null)
      setPatientForm(EMPTY_PATIENT)
      setAptForm((prev) => ({ ...prev, visitType: 'New Patient', type: 'New Consultation' }))
    } else {
      setAptForm((prev) => ({ ...prev, visitType: 'Follow-up', type: 'Follow-Up' }))
    }
  }

  const validateStep1 = () => {
    const next = {}
    if (visitMode === 'existing') {
      if (!selectedPatient) {
        next.existing = 'Please search and select an existing patient for follow-up.'
      }
      setErrors(next)
      return Object.keys(next).length === 0
    }

    if (!patientForm.name.trim()) next.name = 'Full name is required.'
    if (!patientForm.dob) next.dob = 'Date of birth is required.'
    if (!patientForm.phone.trim()) {
      next.phone = 'Mobile number is required.'
    } else {
      const pErr = validatePhoneForCountry(patientForm.phone, patientForm.countryCode)
      if (pErr) next.phone = pErr
    }
    if (patientForm.altPhone.trim()) {
      const aErr = validatePhoneForCountry(patientForm.altPhone, patientForm.altCountryCode)
      if (aErr) next.altPhone = aErr
    }
    if (patientForm.emergencyContactPhone.trim()) {
      const eErr = validatePhoneForCountry(patientForm.emergencyContactPhone, patientForm.emergencyCountryCode)
      if (eErr) next.emergencyContactPhone = eErr
    }
    if (patientForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patientForm.email.trim())) {
      next.email = 'Enter a valid email address.'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const validateStep2 = () => {
    const next = {}
    if (departments.length > 0 && !aptForm.department) next.department = 'Please select a department.'
    if (!aptForm.doctorId) next.doctorId = 'Please select an available doctor.'
    if (!aptForm.date) next.date = 'Please select an appointment date.'
    if (!aptForm.time) next.time = 'Please choose an available time slot.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2)
    else if (step === 2 && validateStep2()) setStep(3)
  }

  const handleConfirm = () => {
    if (isSubmitting) return
    setIsSubmitting(true)

    try {
      let patientRecord = selectedPatient
      let isNewPatient = false

      if (visitMode === 'new' || !patientRecord) {
        isNewPatient = true
        const doc = doctors.find((d) => d.id === aptForm.doctorId)
        patientRecord = addPatient({
          name: patientForm.name.trim(),
          dob: patientForm.dob,
          gender: patientForm.gender,
          bloodGroup: patientForm.bloodGroup,
          countryCode: patientForm.countryCode,
          phone: patientForm.phone.trim(),
          altCountryCode: patientForm.altCountryCode,
          altPhone: patientForm.altPhone.trim(),
          email: patientForm.email.trim(),
          address: patientForm.address.trim(),
          city: patientForm.city.trim(),
          state: patientForm.state.trim(),
          pinCode: patientForm.pinCode.trim(),
          emergencyContactName: patientForm.emergencyContactName.trim(),
          emergencyCountryCode: patientForm.emergencyCountryCode,
          emergencyContactPhone: patientForm.emergencyContactPhone.trim(),
          emergencyRelation: 'Family / Contact',
          department: aptForm.department || doc?.department || '',
          assignedDoctor: doc?.name || '',
          status: 'Active',
        })
      }

      const doc = doctors.find((d) => d.id === aptForm.doctorId)
      const createdApt = addAppointment({
        patientId: patientRecord.id,
        patientName: patientRecord.name,
        doctorId: aptForm.doctorId,
        doctorName: doc?.name || 'Assigned Doctor',
        department: aptForm.department || doc?.department || '',
        date: aptForm.date,
        time: aptForm.time,
        type: aptForm.type,
        visitType: aptForm.visitType,
        reason: aptForm.reason.trim(),
        notes: [aptForm.reason.trim(), aptForm.notes.trim()].filter(Boolean).join(' — '),
        status: 'Scheduled',
      })

      setConfirmation({
        patient: patientRecord,
        appointment: createdApt,
        isNewPatient,
      })
      setStep(4)
      toast.success(
        isNewPatient
          ? `Registered ${patientRecord.name} (${patientRecord.id}) and booked ${createdApt.id}.`
          : `Follow-up appointment ${createdApt.id} booked for ${patientRecord.name}.`
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedDocObj = doctors.find((d) => d.id === aptForm.doctorId)

  const modalFooter =
    step === 4 ? (
      <>
        {confirmation?.patient?.id && (
          <Link to={`/patients/${confirmation.patient.id}`} onClick={onClose} className="btn-secondary">
            View Patient Profile
          </Link>
        )}
        <button type="button" onClick={onClose} className="btn-primary">
          Done
        </button>
      </>
    ) : (
      <>
        <button type="button" onClick={onClose} className="btn-secondary">
          Cancel
        </button>
        {step > 1 && (
          <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-secondary">
            <ArrowLeft className="w-4 h-4" /> Previous
          </button>
        )}
        {step < 3 ? (
          <button type="button" onClick={handleNext} className="btn-primary">
            Continue <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button type="button" onClick={handleConfirm} disabled={isSubmitting} className="btn-teal">
            <CheckCircle2 className="w-4 h-4" />
            {isSubmitting ? 'Confirming...' : 'Confirm Appointment'}
          </button>
        )}
      </>
    )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={step === 4 ? 'Appointment Confirmed' : 'New Appointment & Patient Registration'}
      subtitle={
        step === 4
          ? 'Patient record and appointment have been created together.'
          : 'Register new patients or book follow-ups linked to an existing Patient ID.'
      }
      size="xl"
      footer={modalFooter}
    >
      {/* Progress Indicator */}
      {step < 4 && (
        <div className="mb-6">
          <div className="flex items-center justify-between gap-2">
            {[
              { id: 1, label: 'Patient Information' },
              { id: 2, label: 'Appointment Details' },
              { id: 3, label: 'Review & Confirm' },
            ].map((item, idx) => {
              const active = step === item.id
              const completed = step > item.id
              return (
                <div key={item.id} className="flex items-center flex-1 last:flex-none">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                        completed
                          ? 'bg-teal-600 text-white'
                          : active
                          ? 'bg-navy-900 text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {completed ? <CheckCircle2 className="w-4 h-4" /> : item.id}
                    </div>
                    <span
                      className={`text-xs font-semibold hidden sm:inline whitespace-nowrap ${
                        active ? 'text-navy-900' : completed ? 'text-teal-700' : 'text-slate-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div className={`h-0.5 flex-1 mx-3 rounded ${completed ? 'bg-teal-500' : 'bg-slate-200'}`} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* STEP 1: PATIENT INFORMATION */}
      {step === 1 && (
        <div className="space-y-5">
          {/* New vs Existing toggle */}
          <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => switchMode('new')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                visitMode === 'new' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              <UserPlus className="w-4 h-4" /> New Patient Registration
            </button>
            <button
              type="button"
              onClick={() => switchMode('existing')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                visitMode === 'existing' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              <UserCheck className="w-4 h-4" /> Existing / Follow-up Patient
            </button>
          </div>

          {visitMode === 'existing' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={existingSearch}
                  onChange={(e) => setExistingSearch(e.target.value)}
                  placeholder="Search by Patient ID, name, or mobile number..."
                  className="input-field pl-9"
                />
              </div>
              {errors.existing && <p className="text-xs text-rose-600">{errors.existing}</p>}

              {matchedExistingPatients.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  No matching patients found. Switch to <strong>New Patient Registration</strong> to register.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto pr-1">
                  {matchedExistingPatients.map((p) => {
                    const isSel = selectedPatient?.id === p.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => selectExistingPatient(p)}
                        className={`text-left rounded-xl border p-3 transition-all ${
                          isSel
                            ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-navy-900 truncate">{p.name}</span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{p.id}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {formatPhoneDisplay(p.phone, p.countryCode)} · {p.gender} · {p.bloodGroup}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}

              {selectedPatient && (
                <div className="rounded-xl bg-teal-50/60 border border-teal-200 p-3.5 text-xs text-teal-900 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Selected: {selectedPatient.name} ({selectedPatient.id})</p>
                    <p className="text-teal-700 mt-0.5">
                      Follow-up appointment will link to this existing Patient ID without creating a duplicate record.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPatient(null)
                      setPatientForm(EMPTY_PATIENT)
                    }}
                    className="text-xs font-semibold text-teal-800 hover:underline shrink-0"
                  >
                    Change
                  </button>
                </div>
              )}
            </div>
          )}

          {visitMode === 'new' && (
            <>
              {potentialDuplicate && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Possible Existing Patient Found</p>
                      <p className="text-amber-800 mt-0.5">
                        <strong>{potentialDuplicate.name}</strong> ({potentialDuplicate.id}) · {formatPhoneDisplay(potentialDuplicate.phone, potentialDuplicate.countryCode)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectExistingPatient(potentialDuplicate)}
                    className="btn-secondary text-xs py-1.5 px-3 shrink-0"
                  >
                    Select Existing Patient
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="label-text">Full Name <span className="text-rose-500">*</span></label>
                  <input
                    className={`input-field ${errors.name ? 'border-rose-400' : ''}`}
                    value={patientForm.name}
                    onChange={(e) => setPatientForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Enter full name"
                  />
                  {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="label-text">Date of Birth <span className="text-rose-500">*</span></label>
                  <input
                    type="date"
                    max={getTodayISO()}
                    className={`input-field ${errors.dob ? 'border-rose-400' : ''}`}
                    value={patientForm.dob}
                    onChange={(e) => setPatientForm((p) => ({ ...p, dob: e.target.value }))}
                  />
                  {errors.dob && <p className="text-[11px] text-rose-600 mt-1">{errors.dob}</p>}
                </div>

                <div>
                  <label className="label-text">Age (Auto-calculated)</label>
                  <input className="input-field bg-slate-50" value={calculatedAge} readOnly placeholder="Auto from DOB" />
                </div>

                <div>
                  <label className="label-text">Gender</label>
                  <select className="select-field" value={patientForm.gender} onChange={(e) => setPatientForm((p) => ({ ...p, gender: e.target.value }))}>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="label-text">Blood Group</label>
                  <select className="select-field" value={patientForm.bloodGroup} onChange={(e) => setPatientForm((p) => ({ ...p, bloodGroup: e.target.value }))}>
                    {BLOOD_GROUPS.map((bg) => <option key={bg}>{bg}</option>)}
                  </select>
                </div>

                <div>
                  <label className="label-text">Email Address</label>
                  <input
                    type="email"
                    className={`input-field ${errors.email ? 'border-rose-400' : ''}`}
                    value={patientForm.email}
                    onChange={(e) => setPatientForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="Enter email address"
                  />
                  {errors.email && <p className="text-[11px] text-rose-600 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="label-text">Mobile Number <span className="text-rose-500">*</span></label>
                  <PhoneInput
                    countryCode={patientForm.countryCode}
                    phoneNumber={patientForm.phone}
                    onCountryCodeChange={(cc) => setPatientForm((p) => ({ ...p, countryCode: cc }))}
                    onPhoneNumberChange={(num) => setPatientForm((p) => ({ ...p, phone: num }))}
                    placeholder="Enter mobile number"
                    error={errors.phone}
                    required
                  />
                </div>

                <div>
                  <label className="label-text">Alternative Contact Number</label>
                  <PhoneInput
                    countryCode={patientForm.altCountryCode}
                    phoneNumber={patientForm.altPhone}
                    onCountryCodeChange={(cc) => setPatientForm((p) => ({ ...p, altCountryCode: cc }))}
                    onPhoneNumberChange={(num) => setPatientForm((p) => ({ ...p, altPhone: num }))}
                    placeholder="Enter alternative number"
                    error={errors.altPhone}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="label-text">Address</label>
                  <input
                    className="input-field"
                    value={patientForm.address}
                    onChange={(e) => setPatientForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Enter street address"
                  />
                </div>

                <div>
                  <label className="label-text">City</label>
                  <input
                    className="input-field"
                    value={patientForm.city}
                    onChange={(e) => setPatientForm((p) => ({ ...p, city: e.target.value }))}
                    placeholder="Enter city"
                  />
                </div>

                <div>
                  <label className="label-text">State</label>
                  <input
                    className="input-field"
                    value={patientForm.state}
                    onChange={(e) => setPatientForm((p) => ({ ...p, state: e.target.value }))}
                    placeholder="Enter state"
                  />
                </div>

                <div>
                  <label className="label-text">PIN Code</label>
                  <input
                    className="input-field"
                    value={patientForm.pinCode}
                    onChange={(e) => setPatientForm((p) => ({ ...p, pinCode: e.target.value }))}
                    placeholder="Enter PIN code"
                  />
                </div>

                <div>
                  <label className="label-text">Emergency Contact Name</label>
                  <input
                    className="input-field"
                    value={patientForm.emergencyContactName}
                    onChange={(e) => setPatientForm((p) => ({ ...p, emergencyContactName: e.target.value }))}
                    placeholder="Enter emergency contact name"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="label-text">Emergency Contact Number</label>
                  <PhoneInput
                    countryCode={patientForm.emergencyCountryCode}
                    phoneNumber={patientForm.emergencyContactPhone}
                    onCountryCodeChange={(cc) => setPatientForm((p) => ({ ...p, emergencyCountryCode: cc }))}
                    onPhoneNumberChange={(num) => setPatientForm((p) => ({ ...p, emergencyContactPhone: num }))}
                    placeholder="Enter emergency contact number"
                    error={errors.emergencyContactPhone}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* STEP 2: APPOINTMENT DETAILS */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Department {departments.length > 0 && <span className="text-rose-500">*</span>}</label>
              <select
                className={`select-field ${errors.department ? 'border-rose-400' : ''}`}
                disabled={departments.length === 0}
                value={aptForm.department}
                onChange={(e) =>
                  setAptForm((a) => ({ ...a, department: e.target.value, doctorId: '', time: '' }))
                }
              >
                {departments.length === 0 ? (
                  <option value="">No departments available. Please add a department first.</option>
                ) : (
                  <>
                    <option value="">Select department</option>
                    {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </>
                )}
              </select>
              {errors.department && <p className="text-[11px] text-rose-600 mt-1">{errors.department}</p>}
            </div>

            <div>
              <label className="label-text">Doctor <span className="text-rose-500">*</span></label>
              <select
                className={`select-field ${errors.doctorId ? 'border-rose-400' : ''}`}
                value={aptForm.doctorId}
                onChange={(e) => setAptForm((a) => ({ ...a, doctorId: e.target.value, time: '' }))}
              >
                {availableDoctors.length === 0 ? (
                  <option value="">
                    {aptForm.department ? 'No active doctors in this department' : 'No active doctors available'}
                  </option>
                ) : (
                  <>
                    <option value="">Select doctor</option>
                    {availableDoctors.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} — {d.department || d.specialization}</option>
                    ))}
                  </>
                )}
              </select>
              {errors.doctorId && <p className="text-[11px] text-rose-600 mt-1">{errors.doctorId}</p>}
            </div>

            <div>
              <label className="label-text">Appointment Date <span className="text-rose-500">*</span></label>
              <input
                type="date"
                min={getTodayISO()}
                className={`input-field ${errors.date ? 'border-rose-400' : ''}`}
                value={aptForm.date}
                onChange={(e) => setAptForm((a) => ({ ...a, date: e.target.value, time: '' }))}
              />
              {errors.date && <p className="text-[11px] text-rose-600 mt-1">{errors.date}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Appointment Type</label>
                <select className="select-field" value={aptForm.type} onChange={(e) => setAptForm((a) => ({ ...a, type: e.target.value }))}>
                  {APPOINTMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text">Visit Type</label>
                <select className="select-field" value={aptForm.visitType} onChange={(e) => setAptForm((a) => ({ ...a, visitType: e.target.value }))}>
                  <option>New Patient</option>
                  <option>Follow-up</option>
                </select>
              </div>
            </div>
          </div>

          {/* Available Time Slots Grid */}
          <div>
            <label className="label-text flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-teal-600" />
              Available Time Slots <span className="text-rose-500">*</span>
            </label>
            {!aptForm.doctorId || !aptForm.date ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-400 text-center">
                Select a doctor and date to view available appointment slots.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {TIME_SLOTS.map((slot) => {
                  const isBooked = bookedSlots.has(slot)
                  const isSelected = aptForm.time === slot
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isBooked}
                      onClick={() => setAptForm((a) => ({ ...a, time: slot }))}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold tabular-nums border transition-all ${
                        isBooked
                          ? 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                          : isSelected
                          ? 'bg-navy-900 border-navy-900 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400 hover:bg-teal-50/40'
                      }`}
                    >
                      {slot}
                    </button>
                  )
                })}
              </div>
            )}
            {errors.time && <p className="text-[11px] text-rose-600 mt-1">{errors.time}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Reason for Visit</label>
              <input
                className="input-field"
                value={aptForm.reason}
                onChange={(e) => setAptForm((a) => ({ ...a, reason: e.target.value }))}
                placeholder="Enter reason for visit"
              />
            </div>
            <div>
              <label className="label-text">Additional Notes</label>
              <input
                className="input-field"
                value={aptForm.notes}
                onChange={(e) => setAptForm((a) => ({ ...a, notes: e.target.value }))}
                placeholder="Enter any additional notes"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW & CONFIRM */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                {visitMode === 'existing' ? 'Existing Patient Summary' : 'New Patient Registration Summary'}
              </p>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Patient Name</span><strong className="text-navy-900">{patientForm.name}</strong></div>
              {selectedPatient && (
                <div className="flex justify-between gap-2"><span className="text-slate-500">Patient ID</span><strong className="font-mono text-navy-900">{selectedPatient.id}</strong></div>
              )}
              <div className="flex justify-between gap-2"><span className="text-slate-500">DOB / Age</span><span>{patientForm.dob ? `${formatDate(patientForm.dob)} (${calculatedAge})` : '—'}</span></div>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Gender / Blood Group</span><span>{patientForm.gender} · {patientForm.bloodGroup}</span></div>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Mobile</span><strong className="tabular-nums">{formatPhoneDisplay(patientForm.phone, patientForm.countryCode)}</strong></div>
              {patientForm.email && <div className="flex justify-between gap-2"><span className="text-slate-500">Email</span><span>{patientForm.email}</span></div>}
              {(patientForm.city || patientForm.state) && (
                <div className="flex justify-between gap-2"><span className="text-slate-500">Location</span><span>{[patientForm.city, patientForm.state, patientForm.pinCode].filter(Boolean).join(', ')}</span></div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-700">Appointment Details</p>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Department</span><strong className="text-navy-900">{aptForm.department || selectedDocObj?.department || '—'}</strong></div>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Doctor</span><strong className="text-navy-900">{selectedDocObj?.name || '—'}</strong></div>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Date & Time</span><strong className="tabular-nums">{formatDate(aptForm.date)} · {aptForm.time}</strong></div>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Visit Type</span><span>{aptForm.visitType}</span></div>
              <div className="flex justify-between gap-2"><span className="text-slate-500">Appointment Type</span><span>{aptForm.type}</span></div>
              {aptForm.reason && <div className="flex justify-between gap-2"><span className="text-slate-500">Reason</span><span className="text-right">{aptForm.reason}</span></div>}
            </div>
          </div>

          <div className="rounded-xl bg-navy-50/70 border border-navy-200/70 px-4 py-3 text-xs text-navy-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-700 shrink-0" />
            <span>
              {visitMode === 'new'
                ? 'Confirming will generate a unique Patient ID, register the patient in the Patient module, and book this appointment together.'
                : `Confirming will link this follow-up appointment to existing Patient ID ${selectedPatient?.id} without creating a duplicate record.`}
            </span>
          </div>
        </div>
      )}

      {/* STEP 4: CONFIRMATION */}
      {step === 4 && confirmation && (
        <div className="py-4 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-navy-900">
              {confirmation.isNewPatient ? 'Patient Registered & Appointment Booked!' : 'Follow-up Appointment Confirmed!'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {confirmation.isNewPatient
                ? 'The patient now appears automatically in the Patient module.'
                : 'The new appointment is linked to the existing patient profile.'}
            </p>
          </div>
          <div className="max-w-md mx-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2 text-left">
            <div className="flex justify-between"><span className="text-slate-500">Patient ID</span><strong className="font-mono text-navy-900">{confirmation.patient.id}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Patient Name</span><strong className="text-navy-900">{confirmation.patient.name}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Appointment Ref</span><strong className="font-mono text-teal-700">{confirmation.appointment.id}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Doctor</span><strong>{confirmation.appointment.doctorName}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Date & Time</span><strong className="tabular-nums">{formatDate(confirmation.appointment.date)} · {confirmation.appointment.time}</strong></div>
          </div>
        </div>
      )}
    </Modal>
  )
}
