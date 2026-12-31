import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ClipboardList, FileText, Pill, Stethoscope, AlertTriangle } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { Avatar, EmptyState, PageHeader } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { calculateAge, formatDate } from '../../utils'

export function EMRPage() {
  const { patients, consultations, vitals, diagnoses, prescriptions } = useClinicalData()
  const [selectedId, setSelectedId] = useState(patients[0]?.id || '')
  const [search, setSearch] = useState('')

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase())
  )
  const patient = patients.find((p) => p.id === selectedId) || patients[0]

  const pVitals = vitals.filter((v) => v.patientId === patient?.id)
  const pConsults = consultations.filter((c) => c.patientId === patient?.id)
  const pDx = diagnoses.filter((d) => d.patientId === patient?.id)
  const pRx = prescriptions.filter((r) => r.patientId === patient?.id)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Electronic Medical Records (EMR)"
        subtitle="Unified longitudinal patient chart and clinical timeline"
        actions={
          patient && (
            <Link to={`/patients/${patient.id}`} className="btn-secondary">
              <FileText className="w-4 h-4" /> Full Patient Profile
            </Link>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Patient list sidebar */}
        <div className="lg:col-span-4 xl:col-span-3 card overflow-hidden flex flex-col max-h-[calc(100vh-220px)]">
          <div className="p-3 border-b border-slate-100">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter patient chart..."
              className="input-field py-1.5 text-xs"
            />
          </div>
          <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
            {filteredPatients.length === 0 ? (
              <p className="p-4 text-xs text-slate-400 text-center">No patient charts found.</p>
            ) : (
              filteredPatients.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left px-3.5 py-3 flex items-center gap-2.5 transition-colors ${
                    selectedId === p.id ? 'bg-navy-900 text-white' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <Avatar
                    name={p.name}
                    size="sm"
                    className={selectedId === p.id ? 'bg-white/15 text-white border-white/20' : ''}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">{p.name}</p>
                    <p className={`text-[10px] truncate ${selectedId === p.id ? 'text-slate-300' : 'text-slate-400'}`}>
                      {p.id} · {p.department}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* EMR longitudinal chart */}
        {!patient ? (
          <div className="lg:col-span-8 xl:col-span-9 card">
            <EmptyState
              icon={FileText}
              title="No patient chart selected"
              description="Register a patient through New Appointment to view their unified longitudinal EMR chart, vitals, diagnoses, and prescriptions."
              action={
                <Link to="/appointments" className="btn-primary">
                  Book New Appointment
                </Link>
              }
            />
          </div>
        ) : (
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            {/* Summary banner */}
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <Avatar name={patient.name} size="lg" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold text-navy-900">{patient.name}</h2>
                      <StatusBadge status={patient.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {patient.id} · {calculateAge(patient.dob)} yrs · {patient.gender} · Blood {patient.bloodGroup} · Primary Physician: {patient.assignedDoctor}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200/70 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" /> Allergies: {(patient.allergies || []).join(', ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Problem list / Diagnoses */}
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-2 mb-3">
                  <ClipboardList className="w-4 h-4 text-navy-700" /> Active Problem List ({pDx.length})
                </h3>
                <div className="space-y-2">
                  {pDx.length === 0 ? (
                    <p className="text-xs text-slate-400">No active diagnoses recorded.</p>
                  ) : (
                    pDx.map((d) => (
                      <div key={d.id} className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-navy-900">{d.title}</span>
                          <span className="font-mono text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded">{d.code}</span>
                        </div>
                        <p className="text-slate-500 mt-1">{d.type} · {d.doctorName} · {formatDate(d.date)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Latest Vitals */}
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-2 mb-3">
                  <Activity className="w-4 h-4 text-teal-600" /> Latest Vital Signs
                </h3>
                {pVitals[0] ? (
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {[
                      ['Blood Pressure', `${pVitals[0].systolic}/${pVitals[0].diastolic} mmHg`],
                      ['Heart Rate', `${pVitals[0].heartRate} bpm`],
                      ['Resp. Rate', `${pVitals[0].respiratoryRate} /min`],
                      ['Temperature', `${pVitals[0].temperature} °C`],
                      ['Oxygen Sat.', `${pVitals[0].oxygenSat}%`],
                      ['BMI', `${pVitals[0].bmi} kg/m²`],
                    ].map(([label, val]) => (
                      <div key={label} className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5">
                        <p className="text-[10px] text-slate-400 uppercase font-semibold">{label}</p>
                        <p className="text-sm font-bold text-navy-900 mt-0.5">{val}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No vitals logged yet.</p>
                )}
              </div>

              {/* Active Medications */}
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-2 mb-3">
                  <Pill className="w-4 h-4 text-sky-600" /> Active Prescriptions ({pRx.length})
                </h3>
                <div className="space-y-2.5">
                  {pRx.length === 0 ? (
                    <p className="text-xs text-slate-400">No prescriptions on file.</p>
                  ) : (
                    pRx.map((r) => (
                      <div key={r.id} className="rounded-lg border border-slate-200/80 p-3 text-xs">
                        <div className="flex justify-between mb-1">
                          <span className="font-semibold text-navy-900">{r.id} · {formatDate(r.date)}</span>
                          <StatusBadge status={r.status} />
                        </div>
                        {r.medications.map((m, idx) => (
                          <p key={idx} className="text-slate-600">• {m.name} {m.dosage} — {m.frequency}</p>
                        ))}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Encounter Timeline */}
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-2 mb-3">
                <Stethoscope className="w-4 h-4 text-navy-700" /> Clinical Encounter Notes
              </h3>
              {pConsults.length === 0 ? (
                <p className="text-xs text-slate-400">No consultation notes recorded for this patient.</p>
              ) : (
                <div className="space-y-3">
                  {pConsults.map((c) => (
                    <div key={c.id} className="border-l-2 border-teal-500 pl-4 py-1">
                      <p className="text-xs font-semibold text-navy-900">
                        {formatDate(c.date)} — {c.chiefComplaint} ({c.doctorName})
                      </p>
                      <p className="text-xs text-slate-600 mt-1">{c.assessment} — Plan: {c.treatmentPlan}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
