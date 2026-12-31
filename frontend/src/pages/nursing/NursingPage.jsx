import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { CheckCircle2, ClipboardCheck, HeartPulse, Pill, Plus, FileText } from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader, StatCard, Tabs } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { formatDateTime } from '../../utils'

export function NursingPage() {
  const { nursing, patients, toggleNursingTask, addNursingTask, addNursingNote, administerMedication } = useClinicalData()
  const { user } = useAuth()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState('tasks')
  const [taskModal, setTaskModal] = useState(false)
  const [noteModal, setNoteModal] = useState(false)

  const taskForm = useForm()
  const noteForm = useForm()

  const completedTasks = nursing.tasks.filter((t) => t.completed).length
  const pendingMar = nursing.marRecords.filter((m) => m.status !== 'Administered').length

  const onAddTask = (data) => {
    if (!data.patientName) {
      toast.error('Please select a patient.')
      return
    }
    addNursingTask({ ...data, nurse: user?.name || 'Clinical Staff' })
    toast.success('Nursing task added.')
    setTaskModal(false)
    taskForm.reset()
  }

  const onAddNote = (data) => {
    if (!data.patientName) {
      toast.error('Please select a patient.')
      return
    }
    addNursingNote({ ...data, nurse: user?.name || 'Clinical Staff' })
    toast.success('Nursing observation note logged.')
    setNoteModal(false)
    noteForm.reset()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Nursing Management"
        subtitle="Patient assignments, nursing tasks, medication administration records (MAR), and observations"
        actions={
          <>
            <button onClick={() => setNoteModal(true)} className="btn-secondary">
              <FileText className="w-4 h-4" /> Add Nursing Note
            </button>
            <button onClick={() => setTaskModal(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Assign Task
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Assigned Patients" value={nursing.assignments.length} subtitle="active shift" icon={HeartPulse} accent="teal" />
        <StatCard title="Tasks Completed" value={`${completedTasks}/${nursing.tasks.length}`} subtitle="shift progress" icon={ClipboardCheck} accent="emerald" />
        <StatCard title="Pending Medications" value={pendingMar} subtitle="MAR schedule" icon={Pill} accent="amber" />
        <StatCard title="Observation Notes" value={nursing.notes.length} subtitle="recorded today" icon={FileText} accent="navy" />
      </div>

      <div className="card overflow-hidden">
        <div className="px-4 pt-1">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'tasks', label: 'Nursing Tasks', count: nursing.tasks.length },
              { id: 'assignments', label: 'Patient Assignments', count: nursing.assignments.length },
              { id: 'mar', label: 'Medication Administration (MAR)', count: nursing.marRecords.length },
              { id: 'notes', label: 'Observation Notes', count: nursing.notes.length },
            ]}
          />
        </div>

        <div className="p-5">
          {activeTab === 'tasks' && (
            nursing.tasks.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No nursing tasks assigned"
                description="Click Add Task to assign bedside monitoring, dressing changes, or vitals checks."
              />
            ) : (
            <div className="space-y-2.5">
              {nursing.tasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => {
                    toggleNursingTask(t.id)
                    toast.info(t.completed ? 'Task reopened.' : 'Task marked complete.')
                  }}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                    t.completed ? 'bg-slate-50 border-slate-200/70 opacity-75' : 'bg-white border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input type="checkbox" checked={t.completed} readOnly className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
                    <div>
                      <p className={`text-sm font-medium ${t.completed ? 'line-through text-slate-400' : 'text-navy-900'}`}>
                        {t.task}
                      </p>
                      <p className="text-xs text-slate-500">{t.patientName} · Due {t.dueTime} · {t.nurse}</p>
                    </div>
                  </div>
                  <StatusBadge status={t.completed ? 'Completed' : t.priority} variant={t.completed ? 'success' : t.priority === 'High' ? 'warning' : 'info'} />
                </div>
              ))}
            </div>
            )
          )}

          {activeTab === 'assignments' && (
            nursing.assignments.length === 0 ? (
              <EmptyState
                icon={HeartPulse}
                title="No patient assignments yet"
                description="Ward nurse-to-patient assignments will appear here once scheduled."
              />
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th">Patient</th>
                    <th className="table-th">Room / Bed</th>
                    <th className="table-th">Assigned Nurse</th>
                    <th className="table-th">Shift</th>
                    <th className="table-th">Acuity</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {nursing.assignments.map((a) => (
                    <tr key={a.id}>
                      <td className="table-td font-medium text-navy-900">{a.patientName}</td>
                      <td className="table-td text-xs">{a.room}</td>
                      <td className="table-td text-xs">{a.nurse}</td>
                      <td className="table-td text-xs">{a.shift}</td>
                      <td className="table-td"><StatusBadge status={a.acuity} variant={a.acuity === 'High' ? 'danger' : a.acuity === 'Moderate' ? 'warning' : 'success'} /></td>
                      <td className="table-td"><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )
          )}

          {activeTab === 'mar' && (
            nursing.marRecords.length === 0 ? (
              <EmptyState
                icon={Pill}
                title="No MAR entries"
                description="Scheduled medication administration records will appear here."
              />
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th">Patient</th>
                    <th className="table-th">Medication</th>
                    <th className="table-th">Scheduled Time</th>
                    <th className="table-th">Administered By</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {nursing.marRecords.map((m) => (
                    <tr key={m.id}>
                      <td className="table-td font-medium text-navy-900">{m.patientName}</td>
                      <td className="table-td text-xs font-medium">{m.medication}</td>
                      <td className="table-td text-xs">{m.scheduledTime}</td>
                      <td className="table-td text-xs text-slate-500">{m.administeredBy}</td>
                      <td className="table-td"><StatusBadge status={m.status} variant={m.status === 'Administered' ? 'success' : 'warning'} /></td>
                      <td className="table-td text-right">
                        {m.status !== 'Administered' ? (
                          <button
                            onClick={() => {
                              administerMedication(m.id, user?.name || 'Clinical Staff')
                              toast.success(`Marked ${m.medication} administered.`)
                            }}
                            className="btn-teal text-xs py-1 px-2.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Record Given
                          </button>
                        ) : (
                          <span className="text-xs text-emerald-600 font-medium">Done</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )
          )}

          {activeTab === 'notes' && (
            nursing.notes.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No observation notes"
                description="Click Add Note to document nursing shift observations and handoff updates."
              />
            ) : (
            <div className="space-y-3">
              {nursing.notes.map((n) => (
                <div key={n.id} className="rounded-xl border border-slate-200 bg-slate-50/40 p-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-navy-900">{n.patientName} · <span className="font-normal text-slate-500">{n.nurse}</span></span>
                    <span className="text-slate-400">{formatDateTime(n.timestamp)}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{n.observation}</p>
                </div>
              ))}
            </div>
            )
          )}
        </div>
      </div>

      <Modal
        open={taskModal}
        onClose={() => setTaskModal(false)}
        title="Assign Nursing Task"
        footer={
          <>
            <button onClick={() => setTaskModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="task-form" disabled={patients.length === 0} className="btn-primary disabled:opacity-50">Create Task</button>
          </>
        }
      >
        <form id="task-form" onSubmit={taskForm.handleSubmit(onAddTask)} className="space-y-4">
          <div>
            <label className="label-text">Patient</label>
            <select className="select-field" {...taskForm.register('patientName', { required: true })}>
              {patients.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Task Description *</label>
            <input className="input-field" {...taskForm.register('task', { required: true })} placeholder="e.g. Recheck blood pressure and fluid intake" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Due Time</label>
              <input className="input-field" {...taskForm.register('dueTime')} defaultValue="02:00 PM" />
            </div>
            <div>
              <label className="label-text">Priority</label>
              <select className="select-field" {...taskForm.register('priority')}>
                <option>Normal</option>
                <option>High</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={noteModal}
        onClose={() => setNoteModal(false)}
        title="Add Nursing Observation Note"
        footer={
          <>
            <button onClick={() => setNoteModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="note-form" disabled={patients.length === 0} className="btn-primary disabled:opacity-50">Save Note</button>
          </>
        }
      >
        <form id="note-form" onSubmit={noteForm.handleSubmit(onAddNote)} className="space-y-4">
          <div>
            <label className="label-text">Patient</label>
            <select className="select-field" {...noteForm.register('patientName', { required: true })}>
              {patients.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Observation Note *</label>
            <textarea rows={4} className="input-field" {...noteForm.register('observation', { required: true })} placeholder="Patient status, comfort level, vital response..." />
          </div>
        </form>
      </Modal>
    </div>
  )
}
