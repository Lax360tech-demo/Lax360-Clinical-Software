import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { CheckCircle2, Plus, Stethoscope, User } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { formatDate } from '../../utils'

export function ConsultationsPage() {
  const { consultations, patients, doctors, vitals, addConsultation } = useClinicalData()
  const toast = useToast()

  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id || '')
  const [modalOpen, setModalOpen] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) || patients[0]
  const latestVital = vitals.find((v) => v.patientId === selectedPatient?.id)
  const patientConsultations = consultations.filter((c) => c.patientId === selectedPatient?.id)

  const activeDoctors = doctors.filter((d) => d.status !== 'On Leave')

  const openNewConsultation = () => {
    reset({
      patientId: selectedPatient?.id || patients[0]?.id || '',
      doctorId: activeDoctors[0]?.id || '',
      chiefComplaint: '',
      hpi: '',
      pastHistory: selectedPatient?.medicalHistory || '',
      examination: '',
      assessment: '',
      diagnosis: '',
      treatmentPlan: '',
      notes: '',
      followUp: '',
      status: 'Completed',
    })
    setModalOpen(true)
  }

  const onSubmit = (data) => {
    const created = addConsultation(data)
    setSelectedPatientId(created.patientId)
    toast.success(`Saved clinical consultation ${created.id}.`)
    setModalOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clinical Consultation Workspace"
        subtitle="Structured SOAP-aligned physician consultations and treatment plans"
        actions={
          <button onClick={openNewConsultation} className="btn-primary">
            <Plus className="w-4 h-4" /> New Consultation
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left patient selector */}
        <div className="xl:col-span-4 space-y-4 min-w-0">
          <div className="card p-4">
            <label className="label-text">Select Patient</label>
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="select-field"
              disabled={patients.length === 0}
            >
              {patients.length === 0 ? (
                <option value="">No patients registered</option>
              ) : (
                patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))
              )}
            </select>

            {selectedPatient && (
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-navy-900 text-sm flex items-center gap-1.5">
                    <User className="w-4 h-4 text-teal-600" /> {selectedPatient.name}
                  </span>
                  <StatusBadge status={selectedPatient.status} />
                </div>
                <p className="text-slate-500">
                  {selectedPatient.gender} · Blood Group <strong className="text-navy-800">{selectedPatient.bloodGroup}</strong> · {selectedPatient.department}
                </p>
                <div className="rounded-lg bg-rose-50 border border-rose-200/60 p-2.5 text-rose-800">
                  <span className="font-semibold">Allergies:</span> {(selectedPatient.allergies || []).join(', ') || 'None Known'}
                </div>
                <div>
                  <span className="font-semibold text-slate-600">Conditions:</span>{' '}
                  <span className="text-slate-700">{(selectedPatient.conditions || []).join(', ') || 'None'}</span>
                </div>
                {latestVital && (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2">
                      <span className="text-[10px] text-slate-400 uppercase block">Blood Pressure</span>
                      <span className="font-semibold text-navy-900">{latestVital.systolic}/{latestVital.diastolic} mmHg</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2">
                      <span className="text-[10px] text-slate-400 uppercase block">Heart Rate / SpO2</span>
                      <span className="font-semibold text-navy-900">{latestVital.heartRate} bpm · {latestVital.oxygenSat}%</span>
                    </div>
                  </div>
                )}
                <Link to={`/patients/${selectedPatient.id}`} className="btn-secondary w-full mt-2 text-xs">
                  Open Full Patient Profile
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right consultation history */}
        <div className="xl:col-span-8 space-y-4 min-w-0">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-navy-900">
                {selectedPatient
                  ? `Consultations for ${selectedPatient.name} (${patientConsultations.length})`
                  : 'Patient Consultations'}
              </h3>
              <button
                onClick={openNewConsultation}
                disabled={patients.length === 0}
                className="btn-teal text-xs py-1.5 px-3 disabled:opacity-50"
              >
                <Stethoscope className="w-3.5 h-3.5" /> Document Visit
              </button>
            </div>

            {!selectedPatient ? (
              <EmptyState
                icon={Stethoscope}
                title="No patients registered yet"
                description="Register a patient first to start documenting structured clinical consultations."
                action={
                  <Link to="/patients" className="btn-primary">
                    Go to Patients
                  </Link>
                }
              />
            ) : patientConsultations.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500">
                No consultation records logged for this patient yet. Click &ldquo;Document Visit&rdquo; to create one.
              </div>
            ) : (
              <div className="space-y-4">
                {patientConsultations.map((c) => (
                  <div key={c.id} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/30">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <p className="text-sm font-semibold text-navy-900">{c.chiefComplaint}</p>
                        <p className="text-xs text-slate-500">{c.doctorName} · {c.department} · {formatDate(c.date)} · {c.id}</p>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-500 uppercase text-[10px]">History of Present Illness</p>
                        <p className="text-slate-700 mt-0.5 leading-relaxed">{c.hpi || '—'}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 uppercase text-[10px]">Examination Findings</p>
                        <p className="text-slate-700 mt-0.5 leading-relaxed">{c.examination || '—'}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 uppercase text-[10px]">Clinical Assessment & Diagnosis</p>
                        <p className="text-slate-700 mt-0.5 leading-relaxed">{c.assessment} — <strong>{c.diagnosis}</strong></p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 uppercase text-[10px]">Treatment Plan</p>
                        <p className="text-slate-700 mt-0.5 leading-relaxed">{c.treatmentPlan || '—'}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                      <span><strong>Notes:</strong> {c.notes || 'None'}</span>
                      <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Follow-up: {c.followUp || 'As needed'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Clinical Consultation Note"
        subtitle="Structured documentation (Subjective, Objective, Assessment, Plan)"
        size="xl"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="consult-form" className="btn-primary">Save Consultation</button>
          </>
        }
      >
        <form id="consult-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Patient *</label>
            <select className="select-field" {...register('patientId', { required: true })}>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Attending Doctor *</label>
            <select className="select-field" {...register('doctorId', { required: true })}>
              {activeDoctors.length === 0 ? (
                <option value="">No active doctors available</option>
              ) : (
                activeDoctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.department}</option>)
              )}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Chief Complaint *</label>
            <input className="input-field" {...register('chiefComplaint', { required: true })} placeholder="Primary reason for consultation" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">History of Present Illness</label>
            <textarea rows={2} className="input-field" {...register('hpi')} placeholder="Onset, duration, severity, associated symptoms..." />
          </div>
          <div>
            <label className="label-text">Past Medical History</label>
            <textarea rows={2} className="input-field" {...register('pastHistory')} />
          </div>
          <div>
            <label className="label-text">Examination Findings</label>
            <textarea rows={2} className="input-field" {...register('examination')} placeholder="General appearance, system exam..." />
          </div>
          <div>
            <label className="label-text">Clinical Assessment</label>
            <input className="input-field" {...register('assessment')} placeholder="Clinical impression" />
          </div>
          <div>
            <label className="label-text">Primary Diagnosis</label>
            <input className="input-field" {...register('diagnosis')} placeholder="e.g. Essential Hypertension (I10)" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Treatment Plan</label>
            <textarea rows={2} className="input-field" {...register('treatmentPlan')} placeholder="Medications, procedures, lifestyle advice..." />
          </div>
          <div>
            <label className="label-text">Follow-Up Recommendation</label>
            <input className="input-field" {...register('followUp')} placeholder="e.g. Review in 2 weeks" />
          </div>
          <div>
            <label className="label-text">Status</label>
            <select className="select-field" {...register('status')}>
              <option>Completed</option>
              <option>In Progress</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Additional Clinical Notes</label>
            <textarea rows={2} className="input-field" {...register('notes')} />
          </div>
        </form>
      </Modal>
    </div>
  )
}
