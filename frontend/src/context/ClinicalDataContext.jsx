import { createContext, useContext, useEffect, useState } from 'react'
import {
  initialPatients,
  initialDoctors,
  initialDepartments,
  initialAppointments,
  initialVitals,
  initialDiagnoses,
  initialConsultations,
  initialPrescriptions,
  initialNursingData,
  initialBeds,
  initialAdmissions,
  initialInvoices,
  initialStaff,
  initialNotifications,
  initialHospitalSettings,
} from '../data/mockData'
import { calculateBMI, generateId, getTodayISO } from '../utils'
import { calculateInvoiceBreakdown, round2 } from '../utils/gst'
import { api } from '../api/client'

const ClinicalDataContext = createContext(null)

export function ClinicalDataProvider({ children }) {
  const [patients, setPatients] = useState(initialPatients)
  const [doctors, setDoctors] = useState(initialDoctors)
  const [departments, setDepartments] = useState(initialDepartments)
  const [appointments, setAppointments] = useState(initialAppointments)
  const [vitals, setVitals] = useState(initialVitals)
  const [diagnoses, setDiagnoses] = useState(initialDiagnoses)
  const [consultations, setConsultations] = useState(initialConsultations)
  const [prescriptions, setPrescriptions] = useState(initialPrescriptions)
  const [nursing, setNursing] = useState(initialNursingData)
  const [beds, setBeds] = useState(initialBeds)
  const [admissions, setAdmissions] = useState(initialAdmissions)
  const [invoices, setInvoices] = useState(initialInvoices)
  const [staff, setStaff] = useState(initialStaff)
  const [notifications, setNotifications] = useState(initialNotifications)
  const [settings, setSettings] = useState(initialHospitalSettings)
  const [loading, setLoading] = useState(true)
  const [backendConnected, setBackendConnected] = useState(false)

  const refreshFromBackend = async () => {
    try {
      const data = await api.get('/api/bootstrap')
      if (!data) return
      setPatients(data.patients || [])
      setDoctors(data.doctors || [])
      setDepartments(data.departments || [])
      setBeds(data.beds || [])
      setAppointments(data.appointments || [])
      setVitals(data.vitals || [])
      setDiagnoses(data.diagnoses || [])
      setConsultations(data.consultations || [])
      setPrescriptions(data.prescriptions || [])
      setNursing(data.nursing || initialNursingData)
      setAdmissions(data.admissions || [])
      setInvoices(data.invoices || [])
      setStaff(data.staff || [])
      setNotifications(data.notifications || [])
      if (data.settings) setSettings({ ...initialHospitalSettings, ...data.settings })
      setBackendConnected(true)
    } catch (err) {
      console.error('Failed to connect to Python backend (/api/bootstrap):', err)
      setBackendConnected(false)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshFromBackend()
  }, [])

  const pushNotification = (type, title, message, severity = 'info') => {
    const tempId = generateId('NOT', notifications)
    const newNotif = { id: tempId, type, title, message, time: 'Just now', read: false, severity }
    setNotifications((prev) => [newNotif, ...prev])
    api.post('/api/notifications', { type, title, message, severity })
      .then((saved) => {
        if (saved?.id) {
          setNotifications((prev) => prev.map((n) => (n.id === tempId ? saved : n)))
        }
      })
      .catch((err) => console.error('Failed to persist notification:', err))
  }

  // Patients CRUD
  const addPatient = (data) => {
    const tempId = generateId('PAT', patients)
    const newPatient = {
      ...data,
      id: tempId,
      registeredDate: getTodayISO(),
      allergies: Array.isArray(data.allergies)
        ? data.allergies
        : String(data.allergies || 'None Known').split(',').map((s) => s.trim()).filter(Boolean),
      conditions: Array.isArray(data.conditions)
        ? data.conditions
        : String(data.conditions || 'None').split(',').map((s) => s.trim()).filter(Boolean),
      medications: Array.isArray(data.medications)
        ? data.medications
        : String(data.medications || '').split(',').map((s) => s.trim()).filter(Boolean),
    }
    setPatients((prev) => [newPatient, ...prev])
    api.post('/api/patients', data)
      .then((res) => {
        if (res?.patient) {
          setPatients((prev) => prev.map((p) => (p.id === tempId ? res.patient : p)))
        }
        if (res?.notification) {
          setNotifications((prev) => [res.notification, ...prev.filter((n) => n.id !== res.notification.id)])
        }
      })
      .catch((err) => console.error('Failed to add patient:', err))
    return newPatient
  }

  const updatePatient = (id, updates) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        return {
          ...p,
          ...updates,
          allergies: Array.isArray(updates.allergies)
            ? updates.allergies
            : updates.allergies !== undefined
            ? String(updates.allergies).split(',').map((s) => s.trim()).filter(Boolean)
            : p.allergies,
          conditions: Array.isArray(updates.conditions)
            ? updates.conditions
            : updates.conditions !== undefined
            ? String(updates.conditions).split(',').map((s) => s.trim()).filter(Boolean)
            : p.conditions,
          medications: Array.isArray(updates.medications)
            ? updates.medications
            : updates.medications !== undefined
            ? String(updates.medications).split(',').map((s) => s.trim()).filter(Boolean)
            : p.medications,
        }
      })
    )
    api.put(`/api/patients/${encodeURIComponent(id)}`, updates)
      .then((saved) => {
        if (saved?.id) setPatients((prev) => prev.map((p) => (p.id === id ? saved : p)))
      })
      .catch((err) => console.error('Failed to update patient:', err))
  }

  const deletePatient = (id) => {
    setPatients((prev) => prev.filter((p) => p.id !== id))
    api.delete(`/api/patients/${encodeURIComponent(id)}`)
      .catch((err) => console.error('Failed to delete patient:', err))
  }

  // Doctors CRUD
  const addDoctor = (data) => {
    const tempId = generateId('DOC', doctors)
    const newDoctor = { ...data, id: tempId, rating: Number(data.rating || 4.8), experience: Number(data.experience || 1), fee: Number(data.fee || 120) }
    setDoctors((prev) => [newDoctor, ...prev])
    api.post('/api/doctors', data)
      .then((saved) => {
        if (saved?.id) setDoctors((prev) => prev.map((d) => (d.id === tempId ? saved : d)))
      })
      .catch((err) => console.error('Failed to add doctor:', err))
    return newDoctor
  }

  const updateDoctor = (id, updates) => {
    setDoctors((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)))
    api.put(`/api/doctors/${encodeURIComponent(id)}`, updates)
      .then((saved) => {
        if (saved?.id) setDoctors((prev) => prev.map((d) => (d.id === id ? saved : d)))
      })
      .catch((err) => console.error('Failed to update doctor:', err))
  }

  const deleteDoctor = (id) => {
    setDoctors((prev) => prev.filter((d) => d.id !== id))
    api.delete(`/api/doctors/${encodeURIComponent(id)}`)
      .catch((err) => console.error('Failed to delete doctor:', err))
  }

  // Departments CRUD (backend automatically builds/syncs/cleans beds)
  const addDepartment = (data) => {
    const tempId = generateId('DEP', departments)
    const code = String(data.code || '').trim().toUpperCase()
    const name = String(data.name || '').trim()
    const rooms = data.rooms === '' || data.rooms == null || Number.isNaN(Number(data.rooms)) ? 0 : Math.max(0, Number(data.rooms))
    const bedCount = data.beds === '' || data.beds == null || Number.isNaN(Number(data.beds)) ? 0 : Math.max(0, Number(data.beds))
    const activeDoctors =
      data.activeDoctors === '' || data.activeDoctors == null || Number.isNaN(Number(data.activeDoctors))
        ? 0
        : Math.max(0, Number(data.activeDoctors))

    const newDep = {
      ...data,
      id: tempId,
      name,
      code,
      floor: String(data.floor || '').trim() || 'Floor 1, Wing A',
      head: data.head || 'Unassigned',
      rooms,
      beds: bedCount,
      activeDoctors,
      status: data.status || 'Active',
      description: String(data.description || '').trim(),
    }
    setDepartments((prev) => [...prev, newDep])
    api.post('/api/departments', data)
      .then((res) => {
        if (res?.department) {
          setDepartments((prev) => prev.map((d) => (d.id === tempId ? res.department : d)))
        }
        if (Array.isArray(res?.createdBeds) && res.createdBeds.length > 0) {
          setBeds((prev) => [...prev, ...res.createdBeds])
        }
      })
      .catch((err) => console.error('Failed to add department:', err))
    return newDep
  }

  const updateDepartment = (id, updates) => {
    const existing = departments.find((d) => d.id === id)
    if (!existing) return
    const desiredBeds =
      updates.beds !== undefined
        ? updates.beds === '' || updates.beds == null || Number.isNaN(Number(updates.beds))
          ? 0
          : Math.max(0, Number(updates.beds))
        : Number(existing.beds ?? 0)
    const occupiedCount = beds.filter(
      (b) => (b.departmentId === id || b.department === existing.name) && b.status === 'Occupied'
    ).length
    const finalBedCount = Math.max(desiredBeds, occupiedCount)

    setDepartments((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates, beds: finalBedCount } : d)))
    api.put(`/api/departments/${encodeURIComponent(id)}`, updates)
      .then((res) => {
        if (res?.department) {
          setDepartments((prev) => prev.map((d) => (d.id === id ? res.department : d)))
        }
        if (Array.isArray(res?.beds)) {
          setBeds(res.beds)
        }
      })
      .catch((err) => console.error('Failed to update department:', err))

    return { finalBedCount, clampedByOccupied: finalBedCount > desiredBeds }
  }

  const deleteDepartment = (id) => {
    setDepartments((prev) => prev.filter((d) => d.id !== id))
    api.delete(`/api/departments/${encodeURIComponent(id)}`)
      .then((res) => {
        if (Array.isArray(res?.beds)) setBeds(res.beds)
      })
      .catch((err) => console.error('Failed to delete department:', err))
  }

  // Appointments CRUD
  const addAppointment = (data) => {
    const patient = patients.find((p) => p.id === data.patientId)
    const doctor = doctors.find((d) => d.id === data.doctorId)
    const tempId = generateId('APT', appointments)
    const newApt = {
      ...data,
      id: tempId,
      patientName: data.patientName || patient?.name || 'Unknown Patient',
      doctorName: data.doctorName || doctor?.name || 'Assigned Doctor',
      department: data.department || doctor?.department || '',
      status: data.status || 'Scheduled',
    }
    setAppointments((prev) => [newApt, ...prev])
    api.post('/api/appointments', data)
      .then((res) => {
        if (res?.appointment) {
          setAppointments((prev) => prev.map((a) => (a.id === tempId ? res.appointment : a)))
        }
        if (res?.notification) {
          setNotifications((prev) => [res.notification, ...prev.filter((n) => n.id !== res.notification.id)])
        }
      })
      .catch((err) => console.error('Failed to add appointment:', err))
    return newApt
  }

  const updateAppointment = (id, updates) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)))
    api.put(`/api/appointments/${encodeURIComponent(id)}`, updates)
      .then((saved) => {
        if (saved?.id) setAppointments((prev) => prev.map((a) => (a.id === id ? saved : a)))
      })
      .catch((err) => console.error('Failed to update appointment:', err))
  }

  const deleteAppointment = (id) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id))
    api.delete(`/api/appointments/${encodeURIComponent(id)}`)
      .catch((err) => console.error('Failed to delete appointment:', err))
  }

  // Vitals CRUD
  const addVital = (data) => {
    const patient = patients.find((p) => p.id === data.patientId)
    const bmi = calculateBMI(data.heightCm, data.weightKg)
    const tempId = generateId('VIT', vitals)
    const newVital = {
      ...data,
      id: tempId,
      patientName: data.patientName || patient?.name || 'Unknown Patient',
      recordedAt: data.recordedAt || new Date().toISOString().slice(0, 16),
      systolic: Number(data.systolic),
      diastolic: Number(data.diastolic),
      heartRate: Number(data.heartRate),
      respiratoryRate: Number(data.respiratoryRate),
      temperature: Number(data.temperature),
      oxygenSat: Number(data.oxygenSat),
      heightCm: Number(data.heightCm),
      weightKg: Number(data.weightKg),
      bmi: bmi ?? 0,
    }
    setVitals((prev) => [newVital, ...prev])
    api.post('/api/vitals', data)
      .then((saved) => {
        if (saved?.id) setVitals((prev) => prev.map((v) => (v.id === tempId ? saved : v)))
      })
      .catch((err) => console.error('Failed to add vital:', err))
    return newVital
  }

  const updateVital = (id, updates) => {
    setVitals((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v
        const heightCm = updates.heightCm !== undefined ? Number(updates.heightCm) : v.heightCm
        const weightKg = updates.weightKg !== undefined ? Number(updates.weightKg) : v.weightKg
        const bmi = calculateBMI(heightCm, weightKg)
        return {
          ...v,
          ...updates,
          systolic: updates.systolic !== undefined ? Number(updates.systolic) : v.systolic,
          diastolic: updates.diastolic !== undefined ? Number(updates.diastolic) : v.diastolic,
          heartRate: updates.heartRate !== undefined ? Number(updates.heartRate) : v.heartRate,
          respiratoryRate: updates.respiratoryRate !== undefined ? Number(updates.respiratoryRate) : v.respiratoryRate,
          temperature: updates.temperature !== undefined ? Number(updates.temperature) : v.temperature,
          oxygenSat: updates.oxygenSat !== undefined ? Number(updates.oxygenSat) : v.oxygenSat,
          heightCm,
          weightKg,
          bmi: bmi ?? v.bmi ?? 0,
          recordedAt: new Date().toISOString().slice(0, 16),
        }
      })
    )
    api.put(`/api/vitals/${encodeURIComponent(id)}`, updates)
      .then((saved) => {
        if (saved?.id) setVitals((prev) => prev.map((v) => (v.id === id ? saved : v)))
      })
      .catch((err) => console.error('Failed to update vital:', err))
  }

  // Diagnoses CRUD
  const addDiagnosis = (data) => {
    const patient = patients.find((p) => p.id === data.patientId)
    const tempId = generateId('DX', diagnoses)
    const newDx = {
      ...data,
      id: tempId,
      patientName: data.patientName || patient?.name || 'Unknown Patient',
      date: data.date || getTodayISO(),
      status: data.status || 'Active',
    }
    setDiagnoses((prev) => [newDx, ...prev])
    api.post('/api/diagnoses', data)
      .then((saved) => {
        if (saved?.id) setDiagnoses((prev) => prev.map((d) => (d.id === tempId ? saved : d)))
      })
      .catch((err) => console.error('Failed to add diagnosis:', err))
    return newDx
  }

  const deleteDiagnosis = (id) => {
    setDiagnoses((prev) => prev.filter((d) => d.id !== id))
    api.delete(`/api/diagnoses/${encodeURIComponent(id)}`)
      .catch((err) => console.error('Failed to delete diagnosis:', err))
  }

  // Consultations CRUD
  const addConsultation = (data) => {
    const patient = patients.find((p) => p.id === data.patientId)
    const doctor = doctors.find((d) => d.id === data.doctorId)
    const tempId = generateId('CON', consultations)
    const newCon = {
      ...data,
      id: tempId,
      patientName: data.patientName || patient?.name || 'Unknown Patient',
      doctorName: data.doctorName || doctor?.name || 'Assigned Doctor',
      department: data.department || doctor?.department || '',
      date: data.date || getTodayISO(),
      status: data.status || 'Completed',
    }
    setConsultations((prev) => [newCon, ...prev])
    api.post('/api/consultations', data)
      .then((saved) => {
        if (saved?.id) setConsultations((prev) => prev.map((c) => (c.id === tempId ? saved : c)))
      })
      .catch((err) => console.error('Failed to add consultation:', err))
    return newCon
  }

  const updateConsultation = (id, updates) => {
    setConsultations((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)))
    api.put(`/api/consultations/${encodeURIComponent(id)}`, updates)
      .then((saved) => {
        if (saved?.id) setConsultations((prev) => prev.map((c) => (c.id === id ? saved : c)))
      })
      .catch((err) => console.error('Failed to update consultation:', err))
  }

  // Prescriptions CRUD
  const addPrescription = (data) => {
    const patient = patients.find((p) => p.id === data.patientId)
    const doctor = doctors.find((d) => d.id === data.doctorId)
    const tempId = generateId('RX', prescriptions)
    const newRx = {
      ...data,
      id: tempId,
      patientName: data.patientName || patient?.name || 'Unknown Patient',
      doctorName: data.doctorName || doctor?.name || 'Assigned Doctor',
      department: data.department || doctor?.department || '',
      date: data.date || getTodayISO(),
      status: data.status || 'Active',
    }
    setPrescriptions((prev) => [newRx, ...prev])
    api.post('/api/prescriptions', data)
      .then((saved) => {
        if (saved?.id) setPrescriptions((prev) => prev.map((rx) => (rx.id === tempId ? saved : rx)))
      })
      .catch((err) => console.error('Failed to add prescription:', err))
    return newRx
  }

  const updatePrescription = (id, updates) => {
    setPrescriptions((prev) => prev.map((rx) => (rx.id === id ? { ...rx, ...updates } : rx)))
    api.put(`/api/prescriptions/${encodeURIComponent(id)}`, updates)
      .then((saved) => {
        if (saved?.id) setPrescriptions((prev) => prev.map((rx) => (rx.id === id ? saved : rx)))
      })
      .catch((err) => console.error('Failed to update prescription:', err))
  }

  const deletePrescription = (id) => {
    setPrescriptions((prev) => prev.filter((rx) => rx.id !== id))
    api.delete(`/api/prescriptions/${encodeURIComponent(id)}`)
      .catch((err) => console.error('Failed to delete prescription:', err))
  }

  // Nursing helpers
  const toggleNursingTask = (taskId) => {
    setNursing((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }))
    api.patch(`/api/nursing/tasks/${encodeURIComponent(taskId)}/toggle`)
      .catch((err) => console.error('Failed to toggle nursing task:', err))
  }

  const addNursingTask = (data) => {
    const tempId = generateId('NT', nursing.tasks)
    const newTask = { ...data, id: tempId, completed: false }
    setNursing((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }))
    api.post('/api/nursing/tasks', data)
      .then((saved) => {
        if (saved?.id) {
          setNursing((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) => (t.id === tempId ? saved : t)),
          }))
        }
      })
      .catch((err) => console.error('Failed to add nursing task:', err))
  }

  const addNursingNote = (data) => {
    const tempId = generateId('NN', nursing.notes)
    const newNote = { ...data, id: tempId, timestamp: new Date().toISOString().slice(0, 16) }
    setNursing((prev) => ({ ...prev, notes: [newNote, ...prev.notes] }))
    api.post('/api/nursing/notes', data)
      .then((saved) => {
        if (saved?.id) {
          setNursing((prev) => ({
            ...prev,
            notes: prev.notes.map((n) => (n.id === tempId ? saved : n)),
          }))
        }
      })
      .catch((err) => console.error('Failed to add nursing note:', err))
  }

  const administerMedication = (marId, nurseName) => {
    setNursing((prev) => ({
      ...prev,
      marRecords: prev.marRecords.map((r) =>
        r.id === marId ? { ...r, status: 'Administered', administeredBy: nurseName } : r
      ),
    }))
    api.post(`/api/nursing/mar/${encodeURIComponent(marId)}/administer`, { nurseName })
      .catch((err) => console.error('Failed to administer medication:', err))
  }

  // Admissions & Beds
  const admitPatient = (data) => {
    const alreadyAdmitted = admissions.some(
      (a) => a.patientId === data.patientId && a.status === 'Admitted'
    )
    if (alreadyAdmitted) return null
    const patient = patients.find((p) => p.id === data.patientId)
    const bed = beds.find((b) => b.id === data.bedId)
    const tempId = generateId('ADM', admissions)
    const newAdm = {
      ...data,
      id: tempId,
      patientName: data.patientName || patient?.name || 'Unknown Patient',
      ward: bed?.ward || data.ward || 'General Medicine Ward',
      admittedDate: getTodayISO(),
      dischargeDate: '',
      status: 'Admitted',
    }
    setAdmissions((prev) => [newAdm, ...prev])
    if (bed) {
      setBeds((prev) => prev.map((b) => (b.id === bed.id ? { ...b, status: 'Occupied', patientId: newAdm.patientId, patientName: newAdm.patientName } : b)))
    }
    if (patient) {
      setPatients((prev) => prev.map((p) => (p.id === patient.id ? { ...p, status: 'Admitted' } : p)))
    }
    api.post('/api/admissions/admit', data)
      .then((res) => {
        if (res?.admission) {
          setAdmissions((prev) => prev.map((a) => (a.id === tempId ? res.admission : a)))
        }
        if (Array.isArray(res?.beds)) setBeds(res.beds)
        if (res?.patient) {
          setPatients((prev) => prev.map((p) => (p.id === res.patient.id ? res.patient : p)))
        }
      })
      .catch((err) => console.error('Failed to admit patient:', err))
    return newAdm
  }

  const transferPatientBed = (admissionId, newBedId) => {
    const adm = admissions.find((a) => a.id === admissionId)
    const newBed = beds.find((b) => b.id === newBedId)
    if (!adm || !newBed) return
    const oldBedId = adm.bedId
    setBeds((prev) =>
      prev.map((b) => {
        if (b.id === oldBedId) return { ...b, status: 'Available', patientId: '', patientName: '' }
        if (b.id === newBedId) return { ...b, status: 'Occupied', patientId: adm.patientId, patientName: adm.patientName }
        return b
      })
    )
    setAdmissions((prev) =>
      prev.map((a) => (a.id === admissionId ? { ...a, bedId: newBedId, ward: newBed.ward } : a))
    )
    api.post(`/api/admissions/${encodeURIComponent(admissionId)}/transfer`, { newBedId })
      .then((res) => {
        if (Array.isArray(res?.beds)) setBeds(res.beds)
      })
      .catch((err) => console.error('Failed to transfer patient bed:', err))
  }

  const dischargePatient = (admissionId) => {
    const adm = admissions.find((a) => a.id === admissionId)
    if (!adm) return
    setAdmissions((prev) =>
      prev.map((a) => (a.id === admissionId ? { ...a, status: 'Discharged', dischargeDate: getTodayISO() } : a))
    )
    setBeds((prev) =>
      prev.map((b) => (b.id === adm.bedId ? { ...b, status: 'Available', patientId: '', patientName: '' } : b))
    )
    setPatients((prev) => prev.map((p) => (p.id === adm.patientId ? { ...p, status: 'Discharged' } : p)))
    api.post(`/api/admissions/${encodeURIComponent(admissionId)}/discharge`)
      .then((res) => {
        if (Array.isArray(res?.beds)) setBeds(res.beds)
        if (res?.patient) {
          setPatients((prev) => prev.map((p) => (p.id === res.patient.id ? res.patient : p)))
        }
      })
      .catch((err) => console.error('Failed to discharge patient:', err))
  }

  // Billing (GST-aware)
  const addInvoice = (data) => {
    const patient = patients.find((p) => p.id === data.patientId)
    const items = Array.isArray(data.items) ? data.items : []
    const tempInv = {
      ...data,
      items,
      discount: Number(data.discount || 0),
      taxRate: Number(data.taxRate || 0),
      supplyType: data.supplyType === 'inter' ? 'inter' : 'intra',
      pricingMode: data.pricingMode === 'inclusive' ? 'inclusive' : 'exclusive',
    }
    const breakdown = calculateInvoiceBreakdown(tempInv)
    const total = breakdown.grandTotal
    const paidAmount = round2(Math.min(total, Math.max(0, Number(data.paidAmount || 0))))
    const status =
      data.status === 'Cancelled'
        ? 'Cancelled'
        : paidAmount >= total && total > 0
        ? 'Paid'
        : paidAmount > 0
        ? 'Partial'
        : 'Unpaid'
    const tempId = generateId('INV', invoices)
    const payments =
      Array.isArray(data.payments)
        ? data.payments
        : paidAmount > 0
        ? [
            {
              id: `PAY-${Date.now()}`,
              amount: paidAmount,
              method: data.paymentMethod || 'Cash',
              reference: String(data.paymentRef || '').trim(),
              date: data.paymentDate || getTodayISO(),
              type: 'payment',
              status: 'Success',
            },
          ]
        : []

    const newInv = {
      ...data,
      id: tempId,
      patientName: data.patientName || patient?.name || 'Unknown Patient',
      date: data.date || getTodayISO(),
      subtotal: breakdown.subtotal,
      discount: breakdown.discount,
      taxableAmount: breakdown.taxableAmount,
      cgst: breakdown.cgst,
      sgst: breakdown.sgst,
      igst: breakdown.igst,
      totalGst: breakdown.totalGst,
      grandTotal: breakdown.grandTotal,
      paidAmount,
      status,
      paymentMethod: paidAmount > 0 ? data.paymentMethod || 'Cash' : '',
      payments,
    }
    setInvoices((prev) => [newInv, ...prev])
    api.post('/api/invoices', data)
      .then((saved) => {
        if (saved?.id) setInvoices((prev) => prev.map((inv) => (inv.id === tempId ? saved : inv)))
      })
      .catch((err) => console.error('Failed to add invoice:', err))
    return newInv
  }

  const updateInvoiceStatus = (id, status, paidAmount, paymentMeta = {}) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== id) return inv
        const breakdown = calculateInvoiceBreakdown(inv)
        const total = breakdown.grandTotal
        const existingPayments = Array.isArray(inv.payments) ? inv.payments : []
        let nextPayments = existingPayments
        let nextPaid = breakdown.netPaid

        if (paymentMeta.type === 'refund') {
          const refundAmt = round2(Math.max(0, Number(paymentMeta.amount || 0)))
          nextPayments = [
            ...existingPayments,
            {
              id: `REF-${Date.now()}`,
              amount: refundAmt,
              method: paymentMeta.method || inv.paymentMethod || 'Cash',
              reference: String(paymentMeta.reference || '').trim(),
              date: paymentMeta.date || getTodayISO(),
              type: 'refund',
              status: 'Refunded',
              note: paymentMeta.note || '',
            },
          ]
          nextPaid = round2(Math.max(0, breakdown.netPaid - refundAmt))
        } else if (paymentMeta.status === 'Failed') {
          const failAmt = round2(Math.max(0, Number(paymentMeta.amount || 0)))
          nextPayments = [
            ...existingPayments,
            {
              id: `PAY-${Date.now()}`,
              amount: failAmt,
              method: paymentMeta.method || 'UPI',
              reference: String(paymentMeta.reference || '').trim(),
              date: paymentMeta.date || getTodayISO(),
              type: 'payment',
              status: 'Failed',
              note: paymentMeta.note || 'Payment failed',
            },
          ]
        } else if (paidAmount !== undefined && status !== 'Cancelled') {
          const targetPaid = round2(Math.min(total, Math.max(0, Number(paidAmount))))
          const delta = round2(Math.max(0, targetPaid - breakdown.netPaid))
          if (delta > 0 && paymentMeta.recordPayment !== false) {
            nextPayments = [
              ...existingPayments,
              {
                id: `PAY-${Date.now()}`,
                amount: delta,
                method: paymentMeta.method || inv.paymentMethod || 'Cash',
                reference: String(paymentMeta.reference || '').trim(),
                date: paymentMeta.date || getTodayISO(),
                type: 'payment',
                status: 'Success',
              },
            ]
          }
          nextPaid = targetPaid
        }

        const nextStatus =
          status === 'Cancelled'
            ? 'Cancelled'
            : nextPaid >= total - 0.01 && total > 0
            ? 'Paid'
            : nextPaid > 0
            ? 'Partial'
            : 'Unpaid'

        const successPayments = nextPayments.filter((p) => p.type !== 'refund' && p.status !== 'Failed')
        const methodSummary =
          successPayments.length === 0
            ? ''
            : new Set(successPayments.map((p) => p.method)).size > 1
            ? 'Mixed'
            : successPayments[successPayments.length - 1].method

        return {
          ...inv,
          status: nextStatus,
          paidAmount: nextPaid,
          paymentMethod: methodSummary,
          payments: nextPayments,
        }
      })
    )
    api.patch(`/api/invoices/${encodeURIComponent(id)}/status`, { status, paidAmount, paymentMeta })
      .then((saved) => {
        if (saved?.id) setInvoices((prev) => prev.map((inv) => (inv.id === id ? saved : inv)))
      })
      .catch((err) => console.error('Failed to update invoice status:', err))
  }

  const cancelInvoice = (id) => {
    setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status: 'Cancelled' } : inv)))
    api.post(`/api/invoices/${encodeURIComponent(id)}/cancel`)
      .then((saved) => {
        if (saved?.id) setInvoices((prev) => prev.map((inv) => (inv.id === id ? saved : inv)))
      })
      .catch((err) => console.error('Failed to cancel invoice:', err))
  }

  // Staff CRUD (backend auto-syncs Doctor records)
  const addStaff = (data) => {
    const tempId = generateId('STF', staff)
    const newStaff = { ...data, id: tempId, status: data.status || 'Active', lastActive: 'Just added' }
    setStaff((prev) => [newStaff, ...prev])
    api.post('/api/staff', data)
      .then((res) => {
        if (res?.staff) {
          setStaff((prev) => prev.map((s) => (s.id === tempId ? res.staff : s)))
        }
        if (res?.linkedDoctor) {
          setDoctors((prev) => [res.linkedDoctor, ...prev.filter((d) => d.id !== res.linkedDoctor.id)])
        }
      })
      .catch((err) => console.error('Failed to add staff:', err))
    return newStaff
  }

  const updateStaff = (id, updates) => {
    setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)))
    api.put(`/api/staff/${encodeURIComponent(id)}`, updates)
      .then((res) => {
        if (res?.staff) {
          setStaff((prev) => prev.map((s) => (s.id === id ? res.staff : s)))
        }
        if (res?.updatedDoctor) {
          setDoctors((prev) => prev.map((d) => (d.id === res.updatedDoctor.id ? res.updatedDoctor : d)))
        }
      })
      .catch((err) => console.error('Failed to update staff:', err))
  }

  const deleteStaff = (id) => {
    setStaff((prev) => prev.filter((s) => s.id !== id))
    api.delete(`/api/staff/${encodeURIComponent(id)}`)
      .catch((err) => console.error('Failed to delete staff:', err))
  }

  // Notifications
  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    api.patch(`/api/notifications/${encodeURIComponent(id)}/read`)
      .catch((err) => console.error('Failed to mark notification read:', err))
  }

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    api.post('/api/notifications/read-all')
      .catch((err) => console.error('Failed to mark all notifications read:', err))
  }

  const deleteNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    api.delete(`/api/notifications/${encodeURIComponent(id)}`)
      .catch((err) => console.error('Failed to delete notification:', err))
  }

  const updateSettings = (updates) => {
    setSettings((prev) => ({ ...prev, ...updates }))
    api.put('/api/settings', updates)
      .then((saved) => {
        if (saved) setSettings({ ...initialHospitalSettings, ...saved })
      })
      .catch((err) => console.error('Failed to update settings:', err))
  }

  const resetAllDemoData = () => {
    setPatients(initialPatients)
    setDoctors(initialDoctors)
    setDepartments(initialDepartments)
    setAppointments(initialAppointments)
    setVitals(initialVitals)
    setDiagnoses(initialDiagnoses)
    setConsultations(initialConsultations)
    setPrescriptions(initialPrescriptions)
    setNursing(initialNursingData)
    setBeds(initialBeds)
    setAdmissions(initialAdmissions)
    setInvoices(initialInvoices)
    setStaff(initialStaff)
    setNotifications(initialNotifications)
    setSettings(initialHospitalSettings)
    api.post('/api/reset')
      .catch((err) => console.error('Failed to reset backend data:', err))
  }

  return (
    <ClinicalDataContext.Provider
      value={{
        loading,
        backendConnected,
        refreshFromBackend,
        patients, addPatient, updatePatient, deletePatient,
        doctors, addDoctor, updateDoctor, deleteDoctor,
        departments, addDepartment, updateDepartment, deleteDepartment,
        appointments, addAppointment, updateAppointment, deleteAppointment,
        vitals, addVital, updateVital,
        diagnoses, addDiagnosis, deleteDiagnosis,
        consultations, addConsultation, updateConsultation,
        prescriptions, addPrescription, updatePrescription, deletePrescription,
        nursing, toggleNursingTask, addNursingTask, addNursingNote, administerMedication,
        beds, admissions, admitPatient, transferPatientBed, dischargePatient,
        invoices, addInvoice, updateInvoiceStatus, cancelInvoice,
        staff, addStaff, updateStaff, deleteStaff,
        notifications, markNotificationRead, markAllNotificationsRead, deleteNotification, pushNotification,
        settings, updateSettings,
        resetAllDemoData,
      }}
    >
      {children}
    </ClinicalDataContext.Provider>
  )
}

export function useClinicalData() {
  const ctx = useContext(ClinicalDataContext)
  if (!ctx) throw new Error('useClinicalData must be used within ClinicalDataProvider')
  return ctx
}
