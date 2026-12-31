import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  FileText,
  Paperclip,
  Pencil,
  Pill,
  Phone,
  Mail,
  MapPin,
  Receipt,
  Shield,
  Stethoscope,
  User,
} from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { BLOOD_GROUPS } from '../../constants'
import { Avatar, EmptyState, Tabs } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { PhoneInput } from '../../components/common/PhoneInput'
import { formatPhoneDisplay, validatePhoneForCountry } from '../../constants/countries'
import { calculateAge, formatCurrency, formatDate, formatDateTime, getTodayISO } from '../../utils'

export function PatientProfilePage() {
  const { id } = useParams()
  const { patients, appointments, vitals, consultations, prescriptions, diagnoses, invoices, updatePatient } = useClinicalData()
  const toast = useToast()
  const [activeTab, setActiveTab] = useState('overview')
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({})

  const patient = patients.find((p) => p.id === id)

  if (!patient) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-lg font-semibold text-navy-900">Patient not found</h2>
        <p className="text-sm text-slate-500 mt-1">The requested patient record ({id}) could not be located.</p>
        <Link to="/patients" className="btn-primary mt-5 inline-flex">
          <ArrowLeft className="w-4 h-4" /> Back to Patients
        </Link>
      </div>
    )
  }

  const pAppointments = appointments.filter((a) => a.patientId === patient.id)
  const pVitals = vitals.filter((v) => v.patientId === patient.id)
  const pConsultations = consultations.filter((c) => c.patientId === patient.id)
  const pPrescriptions = prescriptions.filter((r) => r.patientId === patient.id)
  const pDiagnoses = diagnoses.filter((d) => d.patientId === patient.id)
  const pInvoices = invoices.filter((inv) => inv.patientId === patient.id)

  const latestVital = pVitals[0]

  const openEditProfile = () => {
    setEditForm({
      name: patient.name || '',
      dob: patient.dob || '',
      gender: patient.gender || 'Male',
      bloodGroup: patient.bloodGroup || 'O+',
      countryCode: patient.countryCode || '+91',
      phone: patient.phone || '',
      email: patient.email || '',
      address: patient.address || '',
      city: patient.city || '',
      state: patient.state || '',
      pinCode: patient.pinCode || '',
      emergencyContactName: patient.emergencyContactName || '',
      emergencyCountryCode: patient.emergencyCountryCode || '+91',
      emergencyContactPhone: patient.emergencyContactPhone || '',
    })
    setEditOpen(true)
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    if (!editForm.name?.trim()) {
      toast.error('Patient name is required.')
      return
    }
    const pErr = validatePhoneForCountry(editForm.phone, editForm.countryCode)
    if (pErr) {
      toast.error(pErr)
      return
    }
    const eErr = validatePhoneForCountry(editForm.emergencyContactPhone, editForm.emergencyCountryCode)
    if (eErr) {
      toast.error(`Emergency contact: ${eErr}`)
      return
    }
    // Preserve original Patient ID and all linked records
    updatePatient(patient.id, editForm)
    toast.success(`Updated profile for ${editForm.name} (${patient.id}).`)
    setEditOpen(false)
  }

  const mockDocuments = [
    { id: 'DOC-01', name: 'Patient Intake & Consent Form.pdf', type: 'Consent', uploaded: patient.registeredDate, size: '420 KB' },
    { id: 'DOC-02', name: 'Insurance Verification Card.png', type: 'Insurance', uploaded: patient.registeredDate, size: '185 KB' },
    { id: 'DOC-03', name: 'Prior Clinical Summary.pdf', type: 'Clinical Summary', uploaded: patient.registeredDate, size: '640 KB' },
  ]

  const tabs = [
    { id: 'overview', label: 'Personal & History', icon: User },
    { id: 'vitals', label: 'Vitals', icon: Activity, count: pVitals.length },
    { id: 'appointments', label: 'Appointments', icon: Calendar, count: pAppointments.length },
    { id: 'billing', label: 'Billing History', icon: Receipt, count: pInvoices.length },
    { id: 'notes', label: 'Clinical Notes', icon: Stethoscope, count: pConsultations.length },
    { id: 'prescriptions', label: 'Prescriptions', icon: Pill, count: pPrescriptions.length },
    { id: 'documents', label: 'Documents', icon: Paperclip, count: mockDocuments.length },
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link to="/patients" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900">
          <ArrowLeft className="w-4 h-4" /> Back to Patient Directory
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={openEditProfile} className="btn-secondary">
            <Pencil className="w-4 h-4" /> Edit Profile
          </button>
          <Link to="/consultations" className="btn-secondary">
            <Stethoscope className="w-4 h-4" /> Open Consultation
          </Link>
          <Link to="/prescriptions" className="btn-primary">
            <Pill className="w-4 h-4" /> New Prescription
          </Link>
        </div>
      </div>

      {/* Header card */}
      <div className="card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-4">
            <Avatar name={patient.name} size="lg" className="w-16 h-16 text-lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold text-navy-900">{patient.name}</h1>
                <StatusBadge status={patient.status} />
                <span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{patient.id}</span>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                {calculateAge(patient.dob)} years old · {patient.gender} · Blood Group{' '}
                <strong className="text-navy-800">{patient.bloodGroup}</strong> · DOB {formatDate(patient.dob)}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {formatPhoneDisplay(patient.phone, patient.countryCode)}</span>
                <span className="inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {patient.email}</span>
                <span className="inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {patient.address}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:min-w-[380px]">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-[10px] font-semibold uppercase text-slate-400">BP (Latest)</p>
              <p className="text-base font-bold text-navy-900 mt-0.5">{latestVital ? `${latestVital.systolic}/${latestVital.diastolic}` : '—'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-[10px] font-semibold uppercase text-slate-400">Heart Rate</p>
              <p className="text-base font-bold text-navy-900 mt-0.5">{latestVital ? `${latestVital.heartRate} bpm` : '—'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-[10px] font-semibold uppercase text-slate-400">SpO2</p>
              <p className="text-base font-bold text-teal-700 mt-0.5">{latestVital ? `${latestVital.oxygenSat}%` : '—'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-[10px] font-semibold uppercase text-slate-400">BMI</p>
              <p className="text-base font-bold text-navy-900 mt-0.5">{latestVital ? latestVital.bmi : '—'}</p>
            </div>
          </div>
        </div>

        {/* Allergy warning strip */}
        {(patient.allergies || []).some((a) => a !== 'None Known') && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200/70 px-3.5 py-2 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">Recorded Allergies:</span>
            <span>{patient.allergies.join(', ')}</span>
          </div>
        )}
      </div>

      {/* Tabs container */}
      <div className="card overflow-hidden">
        <div className="px-4 pt-1">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-navy-900">Medical History & Conditions</h3>
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-sm text-slate-700 leading-relaxed">
                  {patient.medicalHistory || 'No medical history recorded.'}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Existing Conditions</p>
                  <div className="flex flex-wrap gap-2">
                    {(patient.conditions || []).map((c) => (
                      <span key={c} className="px-2.5 py-1 rounded-full bg-navy-50 border border-navy-200/60 text-xs font-medium text-navy-800">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Current Medications</p>
                  <div className="flex flex-wrap gap-2">
                    {(patient.medications || []).length > 0 ? (
                      patient.medications.map((m) => (
                        <span key={m} className="px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200/60 text-xs font-medium text-teal-800">
                          {m}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">None listed</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Active Diagnoses</p>
                  <div className="space-y-2">
                    {pDiagnoses.length === 0 ? (
                      <p className="text-xs text-slate-400">No diagnoses logged yet.</p>
                    ) : (
                      pDiagnoses.map((d) => (
                        <div key={d.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs">
                          <div>
                            <span className="font-mono font-semibold text-navy-800 mr-2">{d.code}</span>
                            <span className="text-slate-700 font-medium">{d.title}</span>
                          </div>
                          <StatusBadge status={d.type} variant={d.type === 'Primary' ? 'navy' : 'neutral'} dot={false} />
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-navy-900">Care Team & Emergency Details</h3>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  <div className="px-4 py-3 flex justify-between text-sm">
                    <span className="text-slate-500">Department</span>
                    <span className="font-medium text-navy-900">{patient.department}</span>
                  </div>
                  <div className="px-4 py-3 flex justify-between text-sm">
                    <span className="text-slate-500">Assigned Physician</span>
                    <span className="font-medium text-navy-900">{patient.assignedDoctor}</span>
                  </div>
                  <div className="px-4 py-3 flex justify-between text-sm">
                    <span className="text-slate-500">Insurance Plan</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-navy-900">
                      <Shield className="w-3.5 h-3.5 text-teal-600" /> {patient.insurance || 'Self-Pay'}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between text-sm">
                    <span className="text-slate-500">Emergency Contact</span>
                    <span className="font-medium text-navy-900">
                      {patient.emergencyContactName} ({patient.emergencyRelation})
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between text-sm">
                    <span className="text-slate-500">Emergency Phone</span>
                    <span className="font-medium text-navy-900 tabular-nums">{formatPhoneDisplay(patient.emergencyContactPhone, patient.emergencyCountryCode)}</span>
                  </div>
                  <div className="px-4 py-3 flex justify-between text-sm">
                    <span className="text-slate-500">Registered Date</span>
                    <span className="font-medium text-navy-900">{formatDate(patient.registeredDate)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vitals' && (
            pVitals.length === 0 ? (
              <EmptyState icon={Activity} title="No vitals recorded" description="Record patient vitals from the Vitals module." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-th">Recorded</th>
                      <th className="table-th">BP (mmHg)</th>
                      <th className="table-th">HR (bpm)</th>
                      <th className="table-th">RR</th>
                      <th className="table-th">Temp (°C)</th>
                      <th className="table-th">SpO2</th>
                      <th className="table-th">BMI</th>
                      <th className="table-th">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pVitals.map((v) => (
                      <tr key={v.id}>
                        <td className="table-td text-xs">{formatDateTime(v.recordedAt)}</td>
                        <td className="table-td font-medium">{v.systolic}/{v.diastolic}</td>
                        <td className="table-td">{v.heartRate}</td>
                        <td className="table-td">{v.respiratoryRate}</td>
                        <td className="table-td">{v.temperature}</td>
                        <td className="table-td">{v.oxygenSat}%</td>
                        <td className="table-td">{v.bmi}</td>
                        <td className="table-td text-xs text-slate-500">{v.recordedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'appointments' && (
            pAppointments.length === 0 ? (
              <EmptyState icon={Calendar} title="No appointments found" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-th">ID</th>
                      <th className="table-th">Date & Time</th>
                      <th className="table-th">Doctor</th>
                      <th className="table-th">Type</th>
                      <th className="table-th">Notes</th>
                      <th className="table-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pAppointments.map((a) => (
                      <tr key={a.id}>
                        <td className="table-td font-mono text-xs">{a.id}</td>
                        <td className="table-td text-xs">{formatDate(a.date)} · {a.time}</td>
                        <td className="table-td text-xs">{a.doctorName}</td>
                        <td className="table-td text-xs">{a.type}</td>
                        <td className="table-td text-xs max-w-xs truncate">{a.notes}</td>
                        <td className="table-td"><StatusBadge status={a.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'billing' && (
            pInvoices.length === 0 ? (
              <EmptyState icon={Receipt} title="No billing records" description="Invoices generated for this patient will appear here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-th">Invoice ID</th>
                      <th className="table-th">Date</th>
                      <th className="table-th">Department</th>
                      <th className="table-th text-right">Total</th>
                      <th className="table-th text-right">Paid</th>
                      <th className="table-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pInvoices.map((inv) => {
                      const sub = (inv.items || []).reduce((s, item) => s + Number(item.qty || 1) * Number(item.unitPrice || 0), 0)
                      const taxable = Math.max(0, sub - Number(inv.discount || 0))
                      const total = taxable + taxable * (Number(inv.taxRate || 0) / 100)
                      return (
                        <tr key={inv.id}>
                          <td className="table-td font-mono text-xs">{inv.id}</td>
                          <td className="table-td text-xs">{formatDate(inv.date)}</td>
                          <td className="table-td text-xs">{inv.department}</td>
                          <td className="table-td text-right font-semibold tabular-nums">{formatCurrency(total)}</td>
                          <td className="table-td text-right text-emerald-700 tabular-nums">{formatCurrency(inv.paidAmount)}</td>
                          <td className="table-td"><StatusBadge status={inv.status} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'notes' && (
            pConsultations.length === 0 ? (
              <EmptyState icon={FileText} title="No consultation notes" />
            ) : (
              <div className="space-y-4">
                {pConsultations.map((c) => (
                  <div key={c.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-navy-900">{c.chiefComplaint}</p>
                        <p className="text-xs text-slate-500">{c.doctorName} · {c.department} · {formatDate(c.date)}</p>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-xs text-slate-600"><strong>Assessment:</strong> {c.assessment}</p>
                    <p className="text-xs text-slate-600"><strong>Treatment Plan:</strong> {c.treatmentPlan}</p>
                    <p className="text-xs text-slate-500"><strong>Follow-up:</strong> {c.followUp}</p>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'prescriptions' && (
            pPrescriptions.length === 0 ? (
              <EmptyState icon={Pill} title="No prescriptions issued" />
            ) : (
              <div className="space-y-4">
                {pPrescriptions.map((rx) => (
                  <div key={rx.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-sm font-semibold text-navy-900">{rx.id} · {rx.doctorName}</p>
                        <p className="text-xs text-slate-500">{formatDate(rx.date)}</p>
                      </div>
                      <StatusBadge status={rx.status} />
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {rx.medications.map((m, i) => (
                        <li key={i} className="flex flex-wrap gap-x-2">
                          <strong className="text-navy-900">{m.name} {m.dosage}</strong>
                          <span>· {m.frequency} · {m.duration} · {m.route}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'documents' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockDocuments.map((doc) => (
                <div key={doc.id} className="rounded-xl border border-slate-200 p-4 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-700 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-navy-900 truncate">{doc.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{doc.type} · {doc.size}</p>
                    <p className="text-[11px] text-slate-400 mt-1">Uploaded {formatDate(doc.uploaded)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Patient Profile Modal (Preserves Patient ID & All History) */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit Patient Profile · ${patient.id}`}
        subtitle="Patient ID, appointments, billing, and medical history remain intact."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setEditOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="edit-patient-profile-form" className="btn-primary">Save Changes</button>
          </>
        }
      >
        <form id="edit-patient-profile-form" onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-text">Full Name *</label>
            <input className="input-field" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="label-text">Date of Birth</label>
            <input type="date" max={getTodayISO()} className="input-field" value={editForm.dob || ''} onChange={(e) => setEditForm((f) => ({ ...f, dob: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Gender</label>
              <select className="select-field" value={editForm.gender || 'Male'} onChange={(e) => setEditForm((f) => ({ ...f, gender: e.target.value }))}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="label-text">Blood Group</label>
              <select className="select-field" value={editForm.bloodGroup || 'O+'} onChange={(e) => setEditForm((f) => ({ ...f, bloodGroup: e.target.value }))}>
                {BLOOD_GROUPS.map((bg) => <option key={bg}>{bg}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Contact Number *</label>
            <PhoneInput
              countryCode={editForm.countryCode || '+91'}
              phoneNumber={editForm.phone || ''}
              onCountryCodeChange={(cc) => setEditForm((f) => ({ ...f, countryCode: cc }))}
              onPhoneNumberChange={(num) => setEditForm((f) => ({ ...f, phone: num }))}
              required
            />
          </div>
          <div>
            <label className="label-text">Email Address</label>
            <input type="email" className="input-field" value={editForm.email || ''} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Address</label>
            <input className="input-field" value={editForm.address || ''} onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))} />
          </div>
          <div>
            <label className="label-text">City</label>
            <input className="input-field" value={editForm.city || ''} onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">State</label>
              <input className="input-field" value={editForm.state || ''} onChange={(e) => setEditForm((f) => ({ ...f, state: e.target.value }))} />
            </div>
            <div>
              <label className="label-text">PIN Code</label>
              <input className="input-field" value={editForm.pinCode || ''} onChange={(e) => setEditForm((f) => ({ ...f, pinCode: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label-text">Emergency Contact Name</label>
            <input className="input-field" value={editForm.emergencyContactName || ''} onChange={(e) => setEditForm((f) => ({ ...f, emergencyContactName: e.target.value }))} />
          </div>
          <div>
            <label className="label-text">Emergency Contact Phone</label>
            <PhoneInput
              countryCode={editForm.emergencyCountryCode || '+91'}
              phoneNumber={editForm.emergencyContactPhone || ''}
              onCountryCodeChange={(cc) => setEditForm((f) => ({ ...f, emergencyCountryCode: cc }))}
              onPhoneNumberChange={(num) => setEditForm((f) => ({ ...f, emergencyContactPhone: num }))}
            />
          </div>
        </form>
      </Modal>
    </div>
  )
}
