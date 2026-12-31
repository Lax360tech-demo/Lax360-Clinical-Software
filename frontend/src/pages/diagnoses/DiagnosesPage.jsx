import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { ClipboardList, Plus, Search, Trash2 } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { formatDate } from '../../utils'

export function DiagnosesPage() {
  const { diagnoses, patients, doctors, addDiagnosis, deleteDiagnosis } = useClinicalData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { register, handleSubmit, reset } = useForm()

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return diagnoses.filter((d) => {
      if (typeFilter !== 'All' && d.type !== typeFilter) return false
      if (!q) return true
      return (
        d.title.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.patientName.toLowerCase().includes(q)
      )
    })
  }, [diagnoses, search, typeFilter])

  const activeDoctors = doctors.filter((d) => d.status !== 'On Leave')

  const openModal = () => {
    reset({
      patientId: patients[0]?.id || '',
      doctorName: activeDoctors[0]?.name || '',
      code: '',
      title: '',
      type: 'Primary',
      status: 'Active',
      notes: '',
    })
    setModalOpen(true)
  }

  const onSubmit = (data) => {
    addDiagnosis(data)
    toast.success(`Added diagnosis ${data.code} — ${data.title}.`)
    setModalOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Diagnosis Management"
        subtitle="Manage primary and secondary diagnoses with ICD-style coding"
        actions={
          <button onClick={openModal} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Diagnosis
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
            placeholder="Search by code (e.g. I10), diagnosis title, or patient..."
            className="input-field pl-9"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="select-field sm:w-44">
          <option value="All">All Types</option>
          <option value="Primary">Primary</option>
          <option value="Secondary">Secondary</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No diagnoses recorded"
            description="Click Add Diagnosis to record primary or secondary ICD-coded diagnoses for a patient."
            action={
              <button onClick={openModal} className="btn-primary">
                <Plus className="w-4 h-4" /> Add Diagnosis
              </button>
            }
          />
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-th">Code</th>
                <th className="table-th">Diagnosis</th>
                <th className="table-th">Patient</th>
                <th className="table-th">Classification</th>
                <th className="table-th">Diagnosed By</th>
                <th className="table-th">Date</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="table-td">
                    <span className="font-mono text-xs font-semibold bg-slate-100 text-navy-900 px-2 py-0.5 rounded">
                      {d.code}
                    </span>
                  </td>
                  <td className="table-td">
                    <p className="font-medium text-navy-900">{d.title}</p>
                    <p className="text-[11px] text-slate-400 truncate max-w-xs">{d.notes || '—'}</p>
                  </td>
                  <td className="table-td text-xs font-medium">{d.patientName}</td>
                  <td className="table-td">
                    <StatusBadge status={d.type} variant={d.type === 'Primary' ? 'navy' : 'neutral'} dot={false} />
                  </td>
                  <td className="table-td text-xs">{d.doctorName}</td>
                  <td className="table-td text-xs tabular-nums">{formatDate(d.date)}</td>
                  <td className="table-td"><StatusBadge status={d.status} /></td>
                  <td className="table-td text-right">
                    <button
                      onClick={() => setDeleteTarget(d)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete diagnosis"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Clinical Diagnosis"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="dx-form" className="btn-primary">Save Diagnosis</button>
          </>
        }
      >
        <form id="dx-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-text">Patient *</label>
            <select className="select-field" {...register('patientId', { required: true })}>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">ICD Code *</label>
            <input className="input-field" {...register('code', { required: true })} placeholder="e.g. I10" />
          </div>
          <div>
            <label className="label-text">Classification</label>
            <select className="select-field" {...register('type')}>
              <option>Primary</option>
              <option>Secondary</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Diagnosis Title *</label>
            <input className="input-field" {...register('title', { required: true })} placeholder="e.g. Essential Hypertension" />
          </div>
          <div>
            <label className="label-text">Physician</label>
            <select className="select-field" {...register('doctorName')}>
              {activeDoctors.length === 0 ? (
                <option value="">No active doctors available</option>
              ) : (
                activeDoctors.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)
              )}
            </select>
          </div>
          <div>
            <label className="label-text">Status</label>
            <select className="select-field" {...register('status')}>
              <option>Active</option>
              <option>Resolved</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Clinical Notes</label>
            <textarea rows={2} className="input-field" {...register('notes')} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteDiagnosis(deleteTarget.id)
          toast.success('Diagnosis record removed.')
        }}
        title="Delete Diagnosis"
        message={`Remove "${deleteTarget?.title}" (${deleteTarget?.code})?`}
      />
    </div>
  )
}
