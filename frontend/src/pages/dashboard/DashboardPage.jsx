import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  BedDouble,
  Building2,
  Calendar,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Pill,
  Plus,
  Printer,
  Receipt,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../../context/AuthContext'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { Avatar, EmptyState, PageHeader, StatCard } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { exportToCsv, formatCurrency, formatDate, getTodayISO } from '../../utils'
import { calculateInvoiceBreakdown, computeCollectionsSummary } from '../../utils/gst'

const DATE_FILTERS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'year', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' },
]

const ALL_QUICK_LINKS = [
  { id: 'register-patient', module: 'patients', label: 'Patient Directory', path: '/patients', icon: Users, desc: 'View & edit patients' },
  { id: 'book-appointment', module: 'appointments', label: 'Book Appointment', path: '/appointments', icon: Calendar, desc: 'Schedule clinic visits' },
  { id: 'patient-records', module: 'emr', label: 'Patient Records', path: '/emr', icon: FileText, desc: 'Electronic medical records' },
  { id: 'billing', module: 'billing', label: 'Billing', path: '/billing', icon: Receipt, desc: 'Invoices & payments' },
  { id: 'prescriptions', module: 'prescriptions', label: 'Prescriptions', path: '/prescriptions', icon: Pill, desc: 'Issue & print Rx' },
  { id: 'consultations', module: 'consultations', label: 'Consultations', path: '/consultations', icon: Stethoscope, desc: 'Clinical encounters' },
  { id: 'vitals', module: 'vitals', label: 'Record Vitals', path: '/vitals', icon: Activity, desc: 'Patient vital signs' },
  { id: 'doctors', module: 'doctors', label: 'Doctor Management', path: '/doctors', icon: UserCheck, desc: 'Physicians & schedules' },
  { id: 'staff', module: 'staff', label: 'Staff Management', path: '/staff', icon: ShieldCheck, desc: 'Roles & user accounts' },
  { id: 'departments', module: 'departments', label: 'Departments', path: '/departments', icon: Building2, desc: 'Wards & bed setup' },
  { id: 'admissions', module: 'admissions', label: 'Admissions / Beds', path: '/admissions', icon: BedDouble, desc: 'Inpatient bed tracking' },
  { id: 'reports', module: 'reports', label: 'Reports', path: '/reports', icon: BarChart3, desc: 'Full clinical analytics' },
  { id: 'settings', module: 'settings', label: 'Settings', path: '/settings', icon: Settings, desc: 'Hospital & theme setup' },
]

const DEFAULT_PINNED_LINKS = [
  'register-patient',
  'book-appointment',
  'patient-records',
  'billing',
  'prescriptions',
  'doctors',
  'staff',
  'reports',
  'settings',
]

function isDateInRange(dateStr, filterId, customStart, customEnd) {
  if (!dateStr) return filterId === 'year'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return true
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  if (filterId === 'today') {
    return d >= startOfToday && d < new Date(startOfToday.getTime() + 86400000)
  }
  if (filterId === 'week') {
    const startOfWeek = new Date(startOfToday)
    startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay())
    return d >= startOfWeek
  }
  if (filterId === 'month') {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }
  if (filterId === 'year') {
    return d.getFullYear() === now.getFullYear()
  }
  if (filterId === 'custom') {
    if (customStart && d < new Date(customStart)) return false
    if (customEnd && d > new Date(`${customEnd}T23:59:59`)) return false
    return true
  }
  return true
}

function getInvoiceTotal(inv) {
  return calculateInvoiceBreakdown(inv).grandTotal
}

export function DashboardPage() {
  const { user, canAccess } = useAuth()
  const { currentTheme } = useTheme()
  const toast = useToast()
  const {
    patients,
    appointments,
    consultations,
    admissions,
    doctors,
    departments,
    invoices,
    prescriptions,
    notifications,
  } = useClinicalData()

  const [dateFilter, setDateFilter] = useState('year')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [pinnedLinks, setPinnedLinks] = useLocalStorage('lax360_quick_links', DEFAULT_PINNED_LINKS)
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [viewReport, setViewReport] = useState(null)

  const primaryColor = currentTheme.swatch.primary
  const secondaryColor = currentTheme.swatch.secondary
  const accentColor = currentTheme.swatch.accent
  const piePalette = [primaryColor, accentColor, secondaryColor, '#f59e0b', '#64748b', '#0ea5e9']

  // Filtered datasets based on selected date range
  const filteredPatients = useMemo(
    () => patients.filter((p) => isDateInRange(p.registeredDate, dateFilter, customStart, customEnd)),
    [patients, dateFilter, customStart, customEnd]
  )
  const filteredAppointments = useMemo(
    () => appointments.filter((a) => isDateInRange(a.date, dateFilter, customStart, customEnd)),
    [appointments, dateFilter, customStart, customEnd]
  )
  const filteredInvoices = useMemo(
    () => invoices.filter((inv) => isDateInRange(inv.date, dateFilter, customStart, customEnd)),
    [invoices, dateFilter, customStart, customEnd]
  )
  const filteredConsultations = useMemo(
    () => consultations.filter((c) => isDateInRange(c.date, dateFilter, customStart, customEnd)),
    [consultations, dateFilter, customStart, customEnd]
  )
  const filteredPrescriptions = useMemo(
    () => prescriptions.filter((r) => isDateInRange(r.date, dateFilter, customStart, customEnd)),
    [prescriptions, dateFilter, customStart, customEnd]
  )

  const today = getTodayISO()
  const todaysAppointments = appointments.filter((a) => a.date === today)
  const latestAppointmentStatusByPatient = useMemo(() => {
    const map = {}
    appointments.forEach((apt) => {
      if (apt.patientId && !map[apt.patientId] && apt.status) {
        map[apt.patientId] = apt.status
      }
    })
    return map
  }, [appointments])
  const activeAdmissions = admissions.filter((a) => a.status === 'Admitted').length
  const activeDoctors = useMemo(() => doctors.filter((d) => d.status !== 'On Leave'), [doctors])
  const availableDoctors = activeDoctors.filter((d) => d.status === 'Available').length
  const finSummary = useMemo(() => computeCollectionsSummary(filteredInvoices), [filteredInvoices])
  const totalCollected = finSummary.netCollections
  const totalOutstanding = finSummary.totalOutstanding

  // Chart 1: Patient Registration & Visit Trends (grouped by date or month)
  const registrationTrendData = useMemo(() => {
    const map = {}
    const pushBucket = (dateStr, key) => {
      const label = dateStr ? dateStr.slice(0, 10) : today
      if (!map[label]) map[label] = { label, registrations: 0, appointments: 0, revenue: 0 }
      map[label][key] += 1
    }
    filteredPatients.forEach((p) => pushBucket(p.registeredDate, 'registrations'))
    filteredAppointments.forEach((a) => pushBucket(a.date, 'appointments'))
    filteredInvoices.forEach((inv) => {
      const label = inv.date ? inv.date.slice(0, 10) : today
      if (!map[label]) map[label] = { label, registrations: 0, appointments: 0, revenue: 0 }
      map[label].revenue += getInvoiceTotal(inv)
    })
    return Object.values(map)
      .sort((a, b) => a.label.localeCompare(b.label))
      .slice(-12)
      .map((row) => ({ ...row, displayDate: formatDate(row.label) }))
  }, [filteredPatients, filteredAppointments, filteredInvoices, today])

  // Chart 2: Appointment Statistics by Status
  const appointmentStatusData = useMemo(() => {
    const statuses = ['Scheduled', 'Checked In', 'In Consultation', 'Completed', 'Cancelled', 'No Show']
    return statuses
      .map((status) => ({
        name: status,
        value: filteredAppointments.filter((a) => a.status === status).length,
      }))
      .filter((x) => x.value > 0)
  }, [filteredAppointments])

  // Chart 3: Department-wise Patient Distribution (Pie)
  const departmentDistribution = useMemo(() => {
    const counts = {}
    departments.forEach((d) => {
      counts[d.name] = 0
    })
    filteredPatients.forEach((p) => {
      const dept = p.department || 'Unassigned'
      counts[dept] = (counts[dept] || 0) + 1
    })
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [departments, filteredPatients])

  // Chart 4: Doctor-wise Patient Statistics (Bar)
  const doctorStatsData = useMemo(() => {
    return activeDoctors
      .map((d) => ({
        name: d.name.replace(/^Dr\.\s+/i, ''),
        patients: filteredPatients.filter((p) => p.assignedDoctor === d.name).length,
        appointments: filteredAppointments.filter((a) => a.doctorId === d.id || a.doctorName === d.name).length,
      }))
      .slice(0, 8)
  }, [activeDoctors, filteredPatients, filteredAppointments])

  // Chart 5: Billing & Payment Analytics
  const paymentModeData = useMemo(() => {
    const modes = {}
    filteredInvoices.forEach((inv) => {
      const payments = Array.isArray(inv.payments) ? inv.payments : []
      if (payments.length > 0) {
        payments.forEach((pay) => {
          const m = pay.method || 'Cash'
          modes[m] = (modes[m] || 0) + Number(pay.amount || 0)
        })
      } else if (inv.paidAmount > 0) {
        const m = inv.paymentMethod || 'Cash'
        modes[m] = (modes[m] || 0) + Number(inv.paidAmount || 0)
      }
    })
    return Object.entries(modes).map(([name, value]) => ({ name, value }))
  }, [filteredInvoices])

  const billingSummaryData = useMemo(() => [
    { name: 'Collected', amount: totalCollected },
    { name: 'Pending', amount: totalOutstanding },
  ], [totalCollected, totalOutstanding])

  // Quick Links filtered strictly by module access
  const accessibleQuickLinks = useMemo(
    () => ALL_QUICK_LINKS.filter((l) => canAccess(l.module)),
    [canAccess]
  )
  const visibleQuickLinks = useMemo(
    () => accessibleQuickLinks.filter((l) => pinnedLinks.includes(l.id)),
    [accessibleQuickLinks, pinnedLinks]
  )

  const toggleQuickLink = (id) => {
    setPinnedLinks((prev) => (prev.includes(id) ? prev.filter((k) => k !== id) : [...prev, id]))
  }

  // Dashboard Reports Cards
  const reportItems = useMemo(
    () => [
      {
        id: 'patient-reports',
        title: 'Patient Reports',
        icon: Users,
        count: `${filteredPatients.length} records`,
        description: 'Registered patients, demographics, blood groups, and assigned physicians.',
        module: 'patients',
        rows: filteredPatients.map((p) => ({
          ID: p.id, Name: p.name, Gender: p.gender, BloodGroup: p.bloodGroup,
          Phone: `${p.countryCode || '+91'} ${p.phone || ''}`.trim(),
          Department: p.department, Doctor: p.assignedDoctor, Status: p.status,
        })),
      },
      {
        id: 'appointment-reports',
        title: 'Appointment Reports',
        icon: Calendar,
        count: `${filteredAppointments.length} visits`,
        description: 'Scheduled, checked-in, completed, and cancelled clinic visits.',
        module: 'appointments',
        rows: filteredAppointments.map((a) => ({
          ID: a.id, Patient: a.patientName, Doctor: a.doctorName,
          Department: a.department, Date: a.date, Time: a.time, Type: a.type, Status: a.status,
        })),
      },
      {
        id: 'billing-reports',
        title: 'Billing Reports',
        icon: Receipt,
        count: `${filteredInvoices.length} invoices`,
        description: 'Invoice summaries, payment modes, collected amounts, and pending dues.',
        module: 'billing',
        rows: filteredInvoices.map((inv) => {
          const b = calculateInvoiceBreakdown(inv)
          return {
            InvoiceID: inv.id,
            Patient: inv.patientName,
            Department: inv.department,
            Date: inv.date,
            Subtotal: b.subtotal.toFixed(2),
            Discount: b.discount.toFixed(2),
            GST: b.hasGst ? `${b.gstRate}% (₹${b.totalGst.toFixed(2)})` : 'Exempt (₹0.00)',
            Total: b.grandTotal.toFixed(2),
            Paid: b.netPaid.toFixed(2),
            Mode: inv.paymentMethod || '—',
            Status: inv.status,
          }
        }),
      },
      {
        id: 'revenue-reports',
        title: 'Revenue Reports',
        icon: TrendingUp,
        count: formatCurrency(totalCollected),
        description: 'Period revenue collection vs billed totals and outstanding balance.',
        module: 'billing',
        rows: filteredInvoices.map((inv) => ({
          Date: inv.date, Invoice: inv.id, Department: inv.department,
          Billed: getInvoiceTotal(inv), Collected: Number(inv.paidAmount || 0),
          Outstanding: Math.max(0, getInvoiceTotal(inv) - Number(inv.paidAmount || 0)),
        })),
      },
      {
        id: 'doctor-reports',
        title: 'Doctor Reports',
        icon: UserCheck,
        count: `${activeDoctors.length} physicians`,
        description: 'Doctor workload, assigned patients, appointments, and availability.',
        module: 'doctors',
        rows: activeDoctors.map((d) => ({
          ID: d.id, Name: d.name, Specialty: d.specialization, Department: d.department,
          Patients: filteredPatients.filter((p) => p.assignedDoctor === d.name).length,
          Appointments: filteredAppointments.filter((a) => a.doctorId === d.id || a.doctorName === d.name).length,
          Status: d.status,
        })),
      },
      {
        id: 'prescription-reports',
        title: 'Prescription Reports',
        icon: Pill,
        count: `${filteredPrescriptions.length} Rx`,
        description: 'Prescriptions issued, prescribing physicians, and medication item counts.',
        module: 'prescriptions',
        rows: filteredPrescriptions.map((r) => ({
          RxID: r.id, Patient: r.patientName, Doctor: r.doctorName,
          Date: r.date, Items: (r.medications || r.items || []).length, Status: r.status,
        })),
      },
      {
        id: 'department-reports',
        title: 'Department Reports',
        icon: Building2,
        count: `${departments.length} depts`,
        description: 'Department capacity, rooms, beds, active doctors, and patient volume.',
        module: 'departments',
        rows: departments.map((d) => ({
          ID: d.id, Department: d.name, Code: d.code,
          Rooms: d.rooms, Beds: d.beds, ActiveDoctors: d.activeDoctors,
          Patients: filteredPatients.filter((p) => p.department === d.name).length,
        })),
      },
    ],
    [filteredPatients, filteredAppointments, filteredInvoices, totalCollected, activeDoctors, filteredPrescriptions, departments]
  )

  const handleDownloadReport = (report) => {
    if (!report.rows.length) {
      toast.warning(`No records available in ${report.title} for the selected date range.`)
      return
    }
    exportToCsv(`lax360-${report.id}-${today}.csv`, report.rows)
    toast.success(`Downloaded ${report.title} as CSV.`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clinical Overview"
        subtitle={`Welcome back, ${user?.name || 'Administrator'} · Viewing ${user?.role || 'Super Admin'} workspace`}
        actions={
          <>
            {canAccess('patients') && (
              <Link to="/patients" className="btn-secondary">
                <Users className="w-4 h-4" />
                Patient Directory
              </Link>
            )}
            {canAccess('appointments') && (
              <Link to="/appointments" className="btn-primary">
                <Calendar className="w-4 h-4" />
                New Appointment
              </Link>
            )}
          </>
        }
      />

      {/* Date Filter Bar */}
      <div className="card p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {DATE_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setDateFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                dateFilter === f.id
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-navy-900 border border-slate-200/70'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {dateFilter === 'custom' ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="input-field py-1.5 px-2.5 w-auto text-xs"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="input-field py-1.5 px-2.5 w-auto text-xs"
            />
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Showing <strong className="text-navy-900">{filteredPatients.length}</strong> patients ·{' '}
            <strong className="text-navy-900">{filteredAppointments.length}</strong> appointments ·{' '}
            <strong className="text-teal-700">{formatCurrency(totalCollected)}</strong> collected
          </p>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Patients"
          value={filteredPatients.length}
          trend={`${patients.length} all`}
          subtitle="in selected range"
          icon={Users}
          accent="navy"
        />
        <StatCard
          title="Appointments"
          value={filteredAppointments.length}
          trend={`${todaysAppointments.length} today`}
          subtitle="clinic visits"
          icon={Calendar}
          accent="sky"
        />
        <StatCard
          title="Consultations"
          value={filteredConsultations.length}
          trend="Live"
          subtitle="EMR encounters"
          icon={Stethoscope}
          accent="teal"
        />
        <StatCard
          title="Revenue Collected"
          value={formatCurrency(totalCollected)}
          trend={`${formatCurrency(totalOutstanding)} due`}
          subtitle="billing receipts"
          icon={CreditCard}
          accent="emerald"
        />
        <StatCard
          title="Inpatients"
          value={activeAdmissions}
          trend={`${admissions.length} total`}
          subtitle="active admissions"
          icon={BedDouble}
          accent="amber"
        />
        <StatCard
          title="Available Doctors"
          value={`${availableDoctors}/${activeDoctors.length}`}
          trend="On duty"
          subtitle="across depts"
          icon={UserCheck}
          accent="navy"
        />
      </div>

      {/* Customizable Quick Links */}
      {accessibleQuickLinks.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Links
            </span>
            <button
              onClick={() => setCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Customize Links
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2.5">
            {visibleQuickLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link
                  key={link.id}
                  to={link.path}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-teal-300 hover:shadow-sm px-3 py-2.5 transition-all group"
                >
                  <div className="w-8 h-8 rounded-lg bg-navy-50 text-navy-800 group-hover:bg-teal-50 group-hover:text-teal-700 flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-navy-900 truncate">{link.label}</p>
                    <p className="text-[10px] text-slate-400 truncate">{link.desc}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {/* Charts Row 1: Registration & Visit Trends (Area) + Appointment Statistics (Pie) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">Patient Registration & Visit Trends</h3>
              <p className="text-xs text-slate-500 mt-0.5">Daily registrations vs scheduled appointments</p>
            </div>
            <Link to="/reports" className="text-xs font-medium text-teal-600 hover:text-teal-700 flex items-center gap-0.5">
              Full Analytics <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {registrationTrendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center">
              <EmptyState icon={TrendingUp} title="No trend data yet" description="Register patients or schedule appointments to populate live trends." />
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={registrationTrendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={primaryColor} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={primaryColor} stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="aptGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={accentColor} stopOpacity={0.24} />
                      <stop offset="95%" stopColor={accentColor} stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="displayDate" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="registrations" name="Registrations" stroke={primaryColor} strokeWidth={2.2} fill="url(#regGrad)" />
                  <Area type="monotone" dataKey="appointments" name="Appointments" stroke={accentColor} strokeWidth={2.2} fill="url(#aptGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-navy-900">Appointment Statistics</h3>
            <p className="text-xs text-slate-500 mt-0.5">Breakdown by current status</p>
          </div>
          {appointmentStatusData.length === 0 ? (
            <div className="h-64 flex items-center justify-center">
              <EmptyState icon={Calendar} title="No appointments" description="Schedule visits to view status analytics." />
            </div>
          ) : (
            <>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={appointmentStatusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={3}>
                      {appointmentStatusData.map((_, idx) => (
                        <Cell key={idx} fill={piePalette[idx % piePalette.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 mt-2 justify-center">
                {appointmentStatusData.map((item, idx) => (
                  <span key={item.name} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: piePalette[idx % piePalette.length] }} />
                    {item.name} ({item.value})
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Charts Row 2: Revenue Analytics (Line) + Department Distribution (Pie) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">Revenue Analytics</h3>
              <p className="text-xs text-slate-500 mt-0.5">Billed invoice amounts across selected period (INR ₹)</p>
            </div>
            <Link to="/billing" className="text-xs font-medium text-teal-600 hover:text-teal-700 flex items-center gap-0.5">
              Billing <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {registrationTrendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center">
              <EmptyState icon={Receipt} title="No revenue data yet" description="Generate invoices in Billing to visualize revenue analytics." />
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={registrationTrendData} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="displayDate" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke={accentColor} strokeWidth={2.5} dot={{ r: 4, fill: accentColor }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-navy-900">Department Distribution</h3>
            <p className="text-xs text-slate-500 mt-0.5">Patients across specialties</p>
          </div>
          {departmentDistribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center">
              <EmptyState icon={Building2} title="No department data" description="Assign patients to departments to see distribution." />
            </div>
          ) : (
            <>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={departmentDistribution} dataKey="value" nameKey="name" outerRadius={78} paddingAngle={2}>
                      {departmentDistribution.map((_, idx) => (
                        <Cell key={idx} fill={piePalette[idx % piePalette.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 mt-2 justify-center">
                {departmentDistribution.map((item, idx) => (
                  <span key={item.name} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: piePalette[idx % piePalette.length] }} />
                    {item.name} ({item.value})
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Charts Row 3: Doctor-wise Patient Stats (Bar) + Billing & Payment Analytics (Bar) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">Doctor-wise Patient Statistics</h3>
              <p className="text-xs text-slate-500 mt-0.5">Assigned patients & appointments per physician</p>
            </div>
            <Link to="/doctors" className="text-xs font-medium text-teal-600 hover:text-teal-700">Doctors</Link>
          </div>
          {doctorStatsData.length === 0 ? (
            <div className="h-60 flex items-center justify-center">
              <EmptyState icon={UserCheck} title="No doctors added" description="Add physicians to track doctor-wise statistics." />
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={doctorStatsData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="patients" name="Patients" fill={primaryColor} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="appointments" name="Appointments" fill={accentColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-navy-900">Billing & Payment Analytics</h3>
            <p className="text-xs text-slate-500 mt-0.5">Collected vs pending balances & payment modes</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={billingSummaryData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Bar dataKey="amount" name="Amount" radius={[6, 6, 0, 0]}>
                    <Cell fill={accentColor} />
                    <Cell fill="#f59e0b" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">By Payment Mode</p>
              {paymentModeData.length === 0 ? (
                <p className="text-xs text-slate-400">No payments recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {paymentModeData.map((pm, idx) => (
                    <div key={pm.name} className="flex items-center justify-between text-xs rounded-lg bg-slate-50 border border-slate-100 px-3 py-2">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: piePalette[idx % piePalette.length] }} />
                        {pm.name}
                      </span>
                      <strong className="text-navy-900 tabular-nums">{formatCurrency(pm.value)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Reports Section */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-navy-900">Clinical Reports Center</h3>
            <p className="text-xs text-slate-500 mt-0.5">View, download CSV, or print summary reports across hospital modules</p>
          </div>
          {canAccess('reports') && (
            <Link to="/reports" className="text-xs font-medium text-teal-600 hover:text-teal-700 flex items-center gap-0.5">
              Reports Page <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5">
          {reportItems.map((report) => {
            const Icon = report.icon
            return (
              <div key={report.id} className="rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:shadow-sm p-4 flex flex-col justify-between gap-3 transition-all">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-100">
                      {report.count}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-navy-900 mt-3">{report.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-snug">{report.description}</p>
                </div>
                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/70">
                  <button
                    onClick={() => setViewReport(report)}
                    className="btn-secondary text-[11px] py-1 px-2.5 flex-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  <button
                    onClick={() => handleDownloadReport(report)}
                    className="btn-ghost text-[11px] py-1 px-2 border border-slate-200 bg-white"
                    title="Download CSV"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setViewReport(report)
                      setTimeout(() => window.print(), 250)
                    }}
                    className="btn-ghost text-[11px] py-1 px-2 border border-slate-200 bg-white"
                    title="Print Report"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Recent Activity & Tables Row */}
      <div className="grid grid-cols-1 2xl:grid-cols-3 gap-5">
        <div className="card overflow-hidden min-w-0">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">Upcoming Appointments</h3>
              <p className="text-xs text-slate-500 mt-0.5">Scheduled visits</p>
            </div>
            <Link to="/appointments" className="text-xs font-medium text-teal-600 hover:text-teal-700">View All</Link>
          </div>
          {appointments.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">No appointments scheduled yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th">Patient</th>
                    <th className="table-th">Date</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.slice(0, 5).map((apt) => (
                    <tr key={apt.id} className="hover:bg-slate-50/70">
                      <td className="table-td">
                        <Link to={`/patients/${apt.patientId}`} className="font-medium text-navy-900 hover:text-teal-700">
                          {apt.patientName}
                        </Link>
                        <p className="text-[10px] text-slate-400">{apt.doctorName}</p>
                      </td>
                      <td className="table-td text-xs tabular-nums">{formatDate(apt.date)}</td>
                      <td className="table-td"><StatusBadge status={apt.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card overflow-hidden min-w-0">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">Recent Registrations</h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest patients</p>
            </div>
            <Link to="/patients" className="text-xs font-medium text-teal-600 hover:text-teal-700">Directory</Link>
          </div>
          {patients.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">No patients registered yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th">Patient</th>
                    <th className="table-th">Dept</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.slice(0, 5).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="table-td">
                        <Link to={`/patients/${p.id}`} className="flex items-center gap-2 group">
                          <Avatar name={p.name} size="sm" />
                          <div>
                            <p className="font-medium text-navy-900 group-hover:text-teal-700">{p.name}</p>
                            <p className="text-[10px] text-slate-400">{p.id}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="table-td text-xs">{p.department}</td>
                      <td className="table-td">
                        <StatusBadge status={latestAppointmentStatusByPatient[p.id] || p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-navy-900">Recent Clinical Activity</h3>
            <Link to="/notifications" className="text-xs font-medium text-teal-600 hover:text-teal-700">All Alerts</Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-400 my-auto text-center py-6">No recent activity alerts.</p>
          ) : (
            <div className="space-y-3 flex-1">
              {notifications.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-start gap-3 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      item.severity === 'danger' ? 'bg-rose-500'
                        : item.severity === 'warning' ? 'bg-amber-500'
                        : item.severity === 'success' ? 'bg-emerald-500'
                        : 'bg-sky-500'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Customize Quick Links Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Quick Links"
        subtitle="Select which accessible modules appear on your dashboard"
        size="md"
        footer={<button onClick={() => setCustomizeOpen(false)} className="btn-primary">Done</button>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {accessibleQuickLinks.map((link) => {
            const checked = pinnedLinks.includes(link.id)
            const Icon = link.icon
            return (
              <label
                key={link.id}
                className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                  checked ? 'border-teal-300 bg-teal-50/50' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon className="w-4 h-4 text-navy-700 shrink-0" />
                  <span className="font-medium text-navy-900 truncate">{link.label}</span>
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleQuickLink(link.id)}
                  className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
              </label>
            )
          })}
        </div>
      </Modal>

      {/* View / Print Report Modal */}
      <Modal
        open={Boolean(viewReport)}
        onClose={() => setViewReport(null)}
        title={viewReport?.title || 'Report Preview'}
        subtitle={viewReport ? `${viewReport.count} · Generated ${formatDate(today)}` : ''}
        size="xl"
        printable
        footer={
          <>
            <button onClick={() => setViewReport(null)} className="btn-secondary">Close</button>
            <button onClick={() => viewReport && handleDownloadReport(viewReport)} className="btn-secondary">
              <Download className="w-4 h-4" /> Download CSV
            </button>
            <button onClick={() => window.print()} className="btn-primary">
              <Printer className="w-4 h-4" /> Print Report
            </button>
          </>
        }
      >
        {viewReport && (
          <div className="print-area space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-navy-900">{viewReport.title}</h3>
              <p className="text-xs text-slate-500">{viewReport.description}</p>
            </div>
            {viewReport.rows.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No records available for the selected date range.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {Object.keys(viewReport.rows[0]).map((col) => (
                        <th key={col} className="px-3 py-2 text-left font-semibold text-slate-600 whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewReport.rows.map((row, idx) => (
                      <tr key={idx}>
                        {Object.values(row).map((val, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-slate-700 whitespace-nowrap">{String(val ?? '—')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
