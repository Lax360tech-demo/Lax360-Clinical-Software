import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Activity, Pencil, Plus } from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader } from '../../components/common/ui'
import { Modal } from '../../components/common/Modal'
import { calculateBMI, formatDateTime, getBmiCategory } from '../../utils'

const DEFAULT_VITALS = {
  systolic: 120,
  diastolic: 80,
  heartRate: 72,
  respiratoryRate: 16,
  temperature: 36.7,
  oxygenSat: 98,
  heightCm: 170,
  weightKg: 70,
}

export function VitalsPage() {
  const { vitals, patients, addVital, updateVital } = useClinicalData()
  const { user } = useAuth()
  const { currentTheme } = useTheme()
  const toast = useToast()

  const [patientFilter, setPatientFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingVital, setEditingVital] = useState(null)

  const { register, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      patientId: '',
      ...DEFAULT_VITALS,
    },
  })

  const recordedPatientIds = useMemo(
    () => new Set(vitals.map((v) => v.patientId)),
    [vitals]
  )

  const eligiblePatients = useMemo(
    () => patients.filter((p) => !recordedPatientIds.has(p.id)),
    [patients, recordedPatientIds]
  )

  const h = watch('heightCm')
  const w = watch('weightKg')
  const liveBmi = calculateBMI(h, w)

  const filtered = useMemo(() => {
    if (patientFilter === 'All') return vitals
    return vitals.filter((v) => v.patientId === patientFilter)
  }, [vitals, patientFilter])

  const chartData = useMemo(
    () =>
      [...filtered]
        .reverse()
        .map((v) => ({
          label: `${v.patientName.split(' ')[0]} (${v.recordedAt.slice(5, 10)})`,
          systolic: v.systolic,
          diastolic: v.diastolic,
          heartRate: v.heartRate,
          oxygenSat: v.oxygenSat,
        })),
    [filtered]
  )

  const openCreate = () => {
    setEditingVital(null)
    reset({
      patientId: eligiblePatients[0]?.id || '',
      ...DEFAULT_VITALS,
    })
    setModalOpen(true)
  }

  const openEdit = (vital) => {
    setEditingVital(vital)
    reset({
      patientId: vital.patientId,
      systolic: vital.systolic,
      diastolic: vital.diastolic,
      heartRate: vital.heartRate,
      respiratoryRate: vital.respiratoryRate,
      temperature: vital.temperature,
      oxygenSat: vital.oxygenSat,
      heightCm: vital.heightCm,
      weightKg: vital.weightKg,
    })
    setModalOpen(true)
  }

  const onSubmit = (data) => {
    if (editingVital) {
      updateVital(editingVital.id, {
        ...data,
        recordedBy: user?.name || editingVital.recordedBy || 'Clinical Staff',
      })
      toast.success(`Updated vitals for ${editingVital.patientName}.`)
    } else {
      if (!data.patientId) {
        toast.error('Please select a patient.')
        return
      }
      const existing = vitals.find((v) => v.patientId === data.patientId)
      if (existing) {
        updateVital(existing.id, {
          ...data,
          recordedBy: user?.name || existing.recordedBy || 'Clinical Staff',
        })
        toast.success(`Updated existing vitals for ${existing.patientName}.`)
      } else {
        addVital({ ...data, recordedBy: user?.name || 'Clinical Staff' })
        toast.success('Vital signs recorded successfully.')
      }
    }
    setModalOpen(false)
    setEditingVital(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vitals Management"
        subtitle="Track blood pressure, heart rate, temperature, oxygen saturation, and BMI"
        actions={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Record Vitals
          </button>
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Filter trend charts and history by patient</p>
        <select
          value={patientFilter}
          onChange={(e) => setPatientFilter(e.target.value)}
          className="select-field sm:w-72"
        >
          <option value="All">All Patients ({vitals.length} readings)</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
          ))}
        </select>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-navy-900 mb-1">Blood Pressure Trend (mmHg)</h3>
          <p className="text-xs text-slate-500 mb-4">Systolic vs diastolic readings across encounters</p>
          <div className="h-60">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-400">
                Record patient vitals to view blood pressure trends.
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[50, 170]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Line type="monotone" dataKey="systolic" name="Systolic" stroke={currentTheme.swatch.primary} strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="diastolic" name="Diastolic" stroke={currentTheme.swatch.accent} strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold text-navy-900 mb-1">Heart Rate & SpO2 Trend</h3>
          <p className="text-xs text-slate-500 mb-4">Pulse (bpm) and oxygen saturation (%)</p>
          <div className="h-60">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-400">
                Record patient vitals to view heart rate &amp; SpO2 trends.
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[50, 115]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Line type="monotone" dataKey="heartRate" name="Heart Rate (bpm)" stroke="#0284c7" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="oxygenSat" name="SpO2 (%)" stroke="#059669" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Historical Vitals Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-navy-900">Patient Vitals Log</h3>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No vitals recorded yet"
            description="Click Record Vitals to log baseline blood pressure, heart rate, temperature, SpO2, and BMI for a patient."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th">Patient</th>
                  <th className="table-th">Last Updated</th>
                  <th className="table-th">BP (mmHg)</th>
                  <th className="table-th">HR (bpm)</th>
                  <th className="table-th">RR (/min)</th>
                  <th className="table-th">Temp (°C)</th>
                  <th className="table-th">SpO2 (%)</th>
                  <th className="table-th">Height / Weight</th>
                  <th className="table-th">BMI</th>
                  <th className="table-th">Recorded By</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="table-td font-medium text-navy-900">{v.patientName}</td>
                    <td className="table-td text-xs tabular-nums">{formatDateTime(v.recordedAt)}</td>
                    <td className="table-td font-semibold tabular-nums">{v.systolic}/{v.diastolic}</td>
                    <td className="table-td tabular-nums">{v.heartRate}</td>
                    <td className="table-td tabular-nums">{v.respiratoryRate}</td>
                    <td className="table-td tabular-nums">{v.temperature}</td>
                    <td className="table-td font-medium text-teal-700 tabular-nums">{v.oxygenSat}%</td>
                    <td className="table-td text-xs tabular-nums">{v.heightCm} cm / {v.weightKg} kg</td>
                    <td className="table-td">
                      <span className="font-semibold text-navy-900">{v.bmi}</span>
                      <span className="block text-[10px] text-slate-400">{getBmiCategory(v.bmi)}</span>
                    </td>
                    <td className="table-td text-xs text-slate-500">{v.recordedBy}</td>
                    <td className="table-td text-right">
                      <button
                        onClick={() => openEdit(v)}
                        className="btn-secondary text-xs py-1 px-2.5"
                        title="Edit vitals"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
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
        onClose={() => {
          setModalOpen(false)
          setEditingVital(null)
        }}
        title={editingVital ? `Edit Vitals · ${editingVital.patientName}` : 'Record Patient Vitals'}
        subtitle={
          editingVital
            ? 'Update this patient’s recorded vital signs. BMI recalculates automatically.'
            : 'Patients with existing vitals are hidden here — use Edit on their row to update.'
        }
        size="lg"
        footer={
          <>
            <button
              onClick={() => {
                setModalOpen(false)
                setEditingVital(null)
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="vitals-form"
              disabled={!editingVital && eligiblePatients.length === 0}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editingVital ? 'Update Vitals' : 'Save Vitals'}
            </button>
          </>
        }
      >
        <form id="vitals-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="label-text">Patient *</label>
            {editingVital ? (
              <input
                className="input-field"
                value={`${editingVital.patientName} (${editingVital.patientId})`}
                disabled
              />
            ) : (
              <select className="select-field" {...register('patientId', { required: true })}>
                {patients.length === 0 ? (
                  <option value="">No patients registered</option>
                ) : eligiblePatients.length === 0 ? (
                  <option value="">All patients already have vitals — use Edit to update</option>
                ) : (
                  eligiblePatients.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
                  ))
                )}
              </select>
            )}
          </div>
          <div>
            <label className="label-text">Systolic BP (mmHg)</label>
            <input type="number" className="input-field" {...register('systolic', { required: true })} />
          </div>
          <div>
            <label className="label-text">Diastolic BP (mmHg)</label>
            <input type="number" className="input-field" {...register('diastolic', { required: true })} />
          </div>
          <div>
            <label className="label-text">Heart Rate (bpm)</label>
            <input type="number" className="input-field" {...register('heartRate', { required: true })} />
          </div>
          <div>
            <label className="label-text">Respiratory Rate (/min)</label>
            <input type="number" className="input-field" {...register('respiratoryRate', { required: true })} />
          </div>
          <div>
            <label className="label-text">Temperature (°C)</label>
            <input type="number" step="0.1" className="input-field" {...register('temperature', { required: true })} />
          </div>
          <div>
            <label className="label-text">Oxygen Saturation (%)</label>
            <input type="number" className="input-field" {...register('oxygenSat', { required: true })} />
          </div>
          <div>
            <label className="label-text">Height (cm)</label>
            <input type="number" className="input-field" {...register('heightCm', { required: true })} />
          </div>
          <div>
            <label className="label-text">Weight (kg)</label>
            <input type="number" step="0.1" className="input-field" {...register('weightKg', { required: true })} />
          </div>
          <div className="flex flex-col justify-end">
            <div className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-2 text-xs">
              <span className="text-teal-700 font-medium">Calculated BMI: </span>
              <strong className="text-navy-900">{liveBmi ?? '—'}</strong> ({getBmiCategory(liveBmi)})
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
