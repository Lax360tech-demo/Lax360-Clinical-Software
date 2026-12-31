import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { Pill, Plus, Printer, Trash2, Eye } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { FREQUENCY_OPTIONS, ROUTES_OF_ADMINISTRATION } from '../../constants'
import { EmptyState, PageHeader } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { BrandLogo } from '../../components/common/BrandLogo'
import { formatDate } from '../../utils'

export function PrescriptionsPage() {
  const { prescriptions, patients, doctors, settings, addPrescription, deletePrescription } = useClinicalData()
  const toast = useToast()

  const [createOpen, setCreateOpen] = useState(false)
  const [previewRx, setPreviewRx] = useState(null)

  const activeDoctors = doctors.filter((d) => d.status !== 'On Leave')

  const { register, control, handleSubmit, reset } = useForm({
    defaultValues: {
      patientId: patients[0]?.id || '',
      doctorId: activeDoctors[0]?.id || '',
      notes: '',
      medications: [
        { name: '', dosage: '', frequency: FREQUENCY_OPTIONS[0], duration: '7 days', route: 'Oral', instructions: '' },
      ],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'medications' })

  const openCreate = () => {
    reset({
      patientId: patients[0]?.id || '',
      doctorId: activeDoctors[0]?.id || '',
      notes: '',
      medications: [
        { name: '', dosage: '', frequency: FREQUENCY_OPTIONS[0], duration: '7 days', route: 'Oral', instructions: '' },
      ],
    })
    setCreateOpen(true)
  }

  const onSubmit = (data) => {
    const created = addPrescription(data)
    toast.success(`Prescription ${created.id} created.`)
    setCreateOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Prescription Management"
        subtitle="Create medication orders and view printable clinical prescriptions"
        actions={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Create Prescription
          </button>
        }
      />

      {prescriptions.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Pill}
            title="No prescriptions issued yet"
            description="Click Create Prescription to generate a structured prescription with instant print preview."
            action={
              <button onClick={openCreate} className="btn-primary">
                <Plus className="w-4 h-4" /> Create Prescription
              </button>
            }
          />
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {prescriptions.map((rx) => (
          <div key={rx.id} className="card p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy-900 bg-slate-100 px-2 py-0.5 rounded">{rx.id}</span>
                    <StatusBadge status={rx.status} />
                  </div>
                  <h3 className="text-base font-semibold text-navy-900 mt-1.5">{rx.patientName}</h3>
                  <p className="text-xs text-slate-500">{rx.doctorName} · {rx.department} · {formatDate(rx.date)}</p>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {rx.medications.map((m, i) => (
                  <div key={i} className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-navy-900">{m.name} · {m.dosage}</span>
                      <span className="text-[11px] text-teal-700 font-medium">{m.route}</span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{m.frequency} · {m.duration} {m.instructions ? `· ${m.instructions}` : ''}</p>
                  </div>
                ))}
              </div>
              {rx.notes && <p className="text-xs text-slate-500 mt-3 italic">Note: {rx.notes}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => {
                  deletePrescription(rx.id)
                  toast.info(`Removed ${rx.id}.`)
                }}
                className="btn-ghost text-xs text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
              <button onClick={() => setPreviewRx(rx)} className="btn-secondary text-xs py-1.5 px-3">
                <Eye className="w-3.5 h-3.5" /> Print Preview
              </button>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Create Prescription Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Prescription"
        subtitle="Add one or more medications manually (no automated clinical suggestions)"
        size="xl"
        footer={
          <>
            <button onClick={() => setCreateOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="rx-form" className="btn-primary">Issue Prescription</button>
          </>
        }
      >
        <form id="rx-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Patient *</label>
              <select className="select-field" {...register('patientId', { required: true })}>
                {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Prescribing Doctor *</label>
              <select className="select-field" {...register('doctorId', { required: true })}>
                {activeDoctors.length === 0 ? (
                  <option value="">No active doctors available</option>
                ) : (
                  activeDoctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.department}</option>)
                )}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Medications</h4>
              <button
                type="button"
                onClick={() =>
                  append({ name: '', dosage: '', frequency: FREQUENCY_OPTIONS[0], duration: '7 days', route: 'Oral', instructions: '' })
                }
                className="text-xs font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Medication
              </button>
            </div>

            {fields.map((field, index) => (
              <div key={field.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="label-text">Medication Name *</label>
                    <input className="input-field" {...register(`medications.${index}.name`, { required: true })} placeholder="e.g. Amoxicillin" />
                  </div>
                  <div>
                    <label className="label-text">Dosage *</label>
                    <input className="input-field" {...register(`medications.${index}.dosage`, { required: true })} placeholder="e.g. 500 mg" />
                  </div>
                  <div>
                    <label className="label-text">Frequency</label>
                    <select className="select-field" {...register(`medications.${index}.frequency`)}>
                      {FREQUENCY_OPTIONS.map((f) => <option key={f}>{f}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Duration</label>
                    <input className="input-field" {...register(`medications.${index}.duration`)} placeholder="e.g. 7 days" />
                  </div>
                  <div>
                    <label className="label-text">Route</label>
                    <select className="select-field" {...register(`medications.${index}.route`)}>
                      {ROUTES_OF_ADMINISTRATION.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Instructions</label>
                    <input className="input-field" {...register(`medications.${index}.instructions`)} placeholder="e.g. After meals" />
                  </div>
                </div>
                {fields.length > 1 && (
                  <div className="flex justify-end">
                    <button type="button" onClick={() => remove(index)} className="text-xs text-rose-600 hover:underline">
                      Remove line
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="label-text">Prescription Notes</label>
            <textarea rows={2} className="input-field" {...register('notes')} placeholder="General guidance or medication instructions..." />
          </div>
        </form>
      </Modal>

      {/* Printable Preview Modal */}
      <Modal
        open={Boolean(previewRx)}
        onClose={() => setPreviewRx(null)}
        title={`Prescription Preview · ${previewRx?.id || ''}`}
        size="lg"
        printable
        footer={
          <>
            <button onClick={() => setPreviewRx(null)} className="btn-secondary">Close</button>
            <button onClick={() => window.print()} className="btn-primary">
              <Printer className="w-4 h-4" /> Print Prescription
            </button>
          </>
        }
      >
        {previewRx && (
          <div className="print-area border border-slate-200 rounded-xl p-6 bg-white space-y-6">
            <div className="flex items-start justify-between border-b-2 border-navy-900 pb-4">
              <div>
                <BrandLogo size="md" />
                <p className="text-xs text-slate-500 mt-1">{settings.hospitalName}</p>
              </div>
              <div className="text-right text-xs text-slate-600">
                <p className="font-mono font-bold text-navy-900 text-sm">{previewRx.id}</p>
                <p>Date: {formatDate(previewRx.date)}</p>
                <p>{previewRx.department}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-3.5 rounded-lg">
              <div>
                <span className="text-slate-400 uppercase font-semibold text-[10px]">Patient</span>
                <p className="text-sm font-semibold text-navy-900">{previewRx.patientName}</p>
                <p className="text-slate-500 font-mono">{previewRx.patientId}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase font-semibold text-[10px]">Prescribing Physician</span>
                <p className="text-sm font-semibold text-navy-900">{previewRx.doctorName}</p>
                <p className="text-slate-500">{previewRx.department}</p>
              </div>
            </div>

            <div>
              <p className="text-2xl font-serif font-bold text-navy-900 mb-3">Rx</p>
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {previewRx.medications.map((m, idx) => (
                  <div key={idx} className="py-3 text-sm">
                    <p className="font-semibold text-navy-900">
                      {idx + 1}. {m.name} — {m.dosage} <span className="text-xs font-normal text-slate-500">({m.route})</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Sig: {m.frequency} for {m.duration}. {m.instructions}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {previewRx.notes && (
              <p className="text-xs text-slate-600">
                <strong>Remarks:</strong> {previewRx.notes}
              </p>
            )}

            <div className="pt-8 flex items-end justify-between text-xs text-slate-500">
              <p>Generated by LAX360 Clinical</p>
              <div className="text-center">
                <div className="w-44 border-b border-slate-400 mb-1" />
                <p className="font-medium text-navy-900">{previewRx.doctorName}</p>
                <p className="text-[10px]">Authorized Signature</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
