import { useMemo, useState } from 'react'
import { BarChart3, CheckCircle2, CreditCard, Download, Printer, Receipt, RotateCcw, TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader, StatCard, Tabs } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import {
  buildPaymentTransactions,
  calculateInvoiceBreakdown,
  computeCollectionsSummary,
} from '../../utils/gst'
import { exportToCsv, formatCurrency, formatDate, getTodayISO } from '../../utils'

const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'prevMonth', label: 'Previous Month' },
  { id: 'year', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' },
]

function matchesDatePreset(dateStr, preset, start, end) {
  if (preset === 'all') return true
  if (!dateStr) return false
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return false
  const now = new Date()
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const endToday = new Date(startToday.getTime() + 86400000)

  if (preset === 'today') return d >= startToday && d < endToday
  if (preset === 'yesterday') {
    const startY = new Date(startToday.getTime() - 86400000)
    return d >= startY && d < startToday
  }
  if (preset === 'week') {
    const startW = new Date(startToday)
    startW.setDate(startToday.getDate() - startToday.getDay())
    return d >= startW
  }
  if (preset === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  if (preset === 'prevMonth') {
    const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    return d.getMonth() === pm.getMonth() && d.getFullYear() === pm.getFullYear()
  }
  if (preset === 'year') return d.getFullYear() === now.getFullYear()
  if (preset === 'custom') {
    if (start && d < new Date(start)) return false
    if (end && d > new Date(`${end}T23:59:59`)) return false
    return true
  }
  return true
}

export function ReportsPage() {
  const { patients, appointments, admissions, doctors, departments, invoices, settings } = useClinicalData()
  const { currentTheme } = useTheme()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState('gst-collections')
  const [datePreset, setDatePreset] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  // Financial filters
  const [methodFilter, setMethodFilter] = useState('All')
  const [payStatusFilter, setPayStatusFilter] = useState('All')
  const [taxFilter, setTaxFilter] = useState('All')
  const [deptFilter, setDeptFilter] = useState('All')
  const [docFilter, setDocFilter] = useState('All')
  const [invoiceSearch, setInvoiceSearch] = useState('')

  const primaryColor = currentTheme.swatch.primary
  const accentColor = currentTheme.swatch.accent
  const secondaryColor = currentTheme.swatch.secondary
  const pieColors = [primaryColor, accentColor, secondaryColor, '#f59e0b', '#64748b']

  // Filtered invoices for GST Summary & Outstanding
  const filteredInvoices = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase()
    return invoices.filter((inv) => {
      if (!matchesDatePreset(inv.date, datePreset, customStart, customEnd)) return false
      if (deptFilter !== 'All' && inv.department !== deptFilter) return false
      if (docFilter !== 'All' && inv.doctorName !== docFilter) return false
      if (q && !String(inv.id || '').toLowerCase().includes(q) && !String(inv.patientName || '').toLowerCase().includes(q)) return false
      if (taxFilter !== 'All') {
        const b = calculateInvoiceBreakdown(inv)
        if (taxFilter === 'GST' && !b.hasGst) return false
        if (taxFilter === 'Exempt' && b.hasGst) return false
      }
      return true
    })
  }, [invoices, datePreset, customStart, customEnd, deptFilter, docFilter, invoiceSearch, taxFilter])

  // Filtered payment transactions for Collections & Payment Reports
  const allTransactions = useMemo(() => buildPaymentTransactions(invoices), [invoices])
  const filteredTransactions = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase()
    return allTransactions.filter((t) => {
      if (!matchesDatePreset(t.date, datePreset, customStart, customEnd)) return false
      if (methodFilter !== 'All' && t.method !== methodFilter) return false
      if (payStatusFilter !== 'All' && t.status !== payStatusFilter) return false
      if (taxFilter === 'GST' && !t.hasGst) return false
      if (taxFilter === 'Exempt' && t.hasGst) return false
      if (deptFilter !== 'All' && t.department !== deptFilter) return false
      if (docFilter !== 'All' && t.doctorName !== docFilter) return false
      if (q && !String(t.invoiceId || '').toLowerCase().includes(q) && !String(t.patientName || '').toLowerCase().includes(q) && !String(t.id || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [allTransactions, datePreset, customStart, customEnd, methodFilter, payStatusFilter, taxFilter, deptFilter, docFilter, invoiceSearch])

  const summary = useMemo(
    () => computeCollectionsSummary(filteredInvoices, filteredTransactions),
    [filteredInvoices, filteredTransactions]
  )

  // Live trend series
  const trendData = useMemo(() => {
    const map = {}
    const touch = (dateStr) => {
      const key = dateStr ? dateStr.slice(0, 10) : ''
      if (!key) return null
      if (!map[key]) map[key] = { date: key, outpatients: 0, inpatients: 0 }
      return map[key]
    }
    appointments.forEach((a) => { const b = touch(a.date); if (b) b.outpatients += 1 })
    admissions.forEach((adm) => { const b = touch(adm.admittedDate); if (b) b.inpatients += 1 })
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date)).slice(-12).map((row) => ({ ...row, label: formatDate(row.date) }))
  }, [appointments, admissions])

  const departmentPerf = useMemo(() => {
    return departments.map((dept) => ({
      name: dept.name,
      patients: patients.filter((p) => p.department === dept.name).length,
      revenue: filteredInvoices
        .filter((inv) => inv.department === dept.name && inv.status !== 'Cancelled')
        .reduce((sum, inv) => sum + calculateInvoiceBreakdown(inv).grandTotal, 0),
    }))
  }, [departments, patients, filteredInvoices])

  const aptStatusBreakdown = useMemo(
    () =>
      ['Scheduled', 'Checked In', 'In Consultation', 'Completed', 'Cancelled', 'No Show']
        .map((status) => ({ name: status, value: appointments.filter((a) => a.status === status).length }))
        .filter((x) => x.value > 0),
    [appointments]
  )

  const admissionBreakdown = useMemo(
    () =>
      [
        { name: 'Admitted', value: admissions.filter((a) => a.status === 'Admitted').length },
        { name: 'Discharged', value: admissions.filter((a) => a.status === 'Discharged').length },
      ].filter((x) => x.value > 0),
    [admissions]
  )

  const doctorPerf = useMemo(
    () =>
      doctors
        .filter((d) => d.status !== 'On Leave')
        .slice(0, 8)
        .map((d) => ({
          name: d.name.replace(/^Dr\.\s+/i, ''),
          appointments: appointments.filter((a) => a.doctorId === d.id || a.doctorName === d.name).length,
        })),
    [doctors, appointments]
  )

  const handleExportExcelCsv = () => {
    if (activeTab === 'gst-collections') {
      if (filteredTransactions.length === 0) {
        toast.warning('No payment transactions match the selected filters.')
        return
      }
      exportToCsv(
        `lax360-gst-collections-${getTodayISO()}.csv`,
        filteredTransactions.map((t) => ({
          TransactionID: t.id,
          InvoiceID: t.invoiceId,
          Patient: t.patientName,
          PatientID: t.patientId,
          Date: t.date,
          Method: t.method,
          Discount: t.discount.toFixed(2),
          TaxableAmount: t.taxableAmount.toFixed(2),
          ExemptAmount: t.exemptAmount.toFixed(2),
          GSTRate: `${t.gstRate}%`,
          CGST: t.cgst.toFixed(2),
          SGST: t.sgst.toFixed(2),
          IGST: t.igst.toFixed(2),
          TotalGST: t.totalGst.toFixed(2),
          TotalPayment: t.totalPayment.toFixed(2),
          Status: t.status,
        }))
      )
      toast.success('Exported GST & payment transactions report (Excel CSV).')
      return
    }
    if (departmentPerf.length === 0) {
      toast.warning('No department data available to export yet.')
      return
    }
    exportToCsv(
      `lax360-report-${activeTab}-${getTodayISO()}.csv`,
      departmentPerf.map((row) => ({
        Department: row.name,
        Patients: row.patients,
        RevenueINR: row.revenue.toFixed(2),
      }))
    )
    toast.success(`Exported ${activeTab} report as CSV.`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports, Collections & GST Analytics"
        subtitle={`${settings.hospitalName || 'LAX360 Clinical'} · Internal financial summaries & clinical analytics (Generated ${formatDate(getTodayISO())})`}
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            <button onClick={() => window.print()} className="btn-secondary">
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
            <button onClick={handleExportExcelCsv} className="btn-primary">
              <Download className="w-4 h-4" /> Export Excel (CSV)
            </button>
          </div>
        }
      />

      <div className="no-print card px-4 pt-1">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'gst-collections', label: 'Collections & GST Reports' },
            { id: 'overview', label: 'Clinical Overview' },
            { id: 'departments', label: 'Department & Doctor Reports' },
            { id: 'operations', label: 'Admissions Snapshot' },
          ]}
        />
      </div>

      {/* COLLECTIONS & GST REPORTS TAB */}
      {activeTab === 'gst-collections' && (
        <div className="space-y-5">
          {/* Disclaimer */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
            <strong>Note:</strong> This is an <strong>Internal Collection Summary</strong> computed strictly from actual successful payments recorded in LAX360 Clinical — it is not an official GST return or statutory filing.
          </div>

          {/* Comprehensive Filters */}
          <div className="no-print card p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {DATE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setDatePreset(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    datePreset === p.id ? 'bg-navy-900 text-white' : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              {datePreset === 'custom' && (
                <>
                  <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="input-field py-1.5 text-xs" />
                  <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="input-field py-1.5 text-xs" />
                </>
              )}
              <input type="text" value={invoiceSearch} onChange={(e) => setInvoiceSearch(e.target.value)} placeholder="Invoice # or Patient..." className="input-field py-1.5 text-xs" />
              <select value={taxFilter} onChange={(e) => setTaxFilter(e.target.value)} className="select-field py-1.5 text-xs">
                <option value="All">GST & Non-GST</option>
                <option value="GST">GST Taxable Only</option>
                <option value="Exempt">Non-GST / Exempt</option>
              </select>
              <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="select-field py-1.5 text-xs">
                <option value="All">All Payment Methods</option>
                {['Cash', 'UPI', 'Card', 'Bank Transfer', 'Insurance'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <select value={payStatusFilter} onChange={(e) => setPayStatusFilter(e.target.value)} className="select-field py-1.5 text-xs">
                <option value="All">All Statuses</option>
                <option value="Success">Success</option>
                <option value="Failed">Failed</option>
                <option value="Refunded">Refunded</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="select-field py-1.5 text-xs">
                <option value="All">All Departments</option>
                {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
              <select value={docFilter} onChange={(e) => setDocFilter(e.target.value)} className="select-field py-1.5 text-xs">
                <option value="All">All Doctors</option>
                {doctors.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>
          </div>

          {/* 7 Collection Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <StatCard title="Collections with GST" value={formatCurrency(summary.collectionsWithGstTxns)} subtitle={`Taxable ${formatCurrency(summary.totalTaxableCollected)} + GST`} icon={Receipt} accent="navy" />
            <StatCard title="Collections without GST" value={formatCurrency(summary.collectionsWithoutGstTxns)} subtitle="exempt receipts" icon={Receipt} accent="sky" />
            <StatCard title="GST Collected" value={formatCurrency(summary.totalGstCollected)} subtitle={summary.totalGstRefunded > 0 ? `Net GST: ${formatCurrency(summary.netGstCollected)}` : `Taxable: ${formatCurrency(summary.totalTaxableCollected)}`} icon={CreditCard} accent="teal" />
            <StatCard title="Total Collections" value={formatCurrency(summary.totalCollectionsWithGst)} subtitle={`Net: ${formatCurrency(summary.netCollections)}`} icon={CheckCircle2} accent="emerald" />
            <StatCard title="Net Profit" value={formatCurrency(summary.netProfit)} subtitle="excl. GST & refunds" icon={TrendingUp} accent="emerald" />
            <StatCard title="Outstanding" value={formatCurrency(summary.totalOutstanding)} subtitle="pending balance" icon={Receipt} accent="amber" />
            <StatCard title="Refunds" value={formatCurrency(summary.totalRefunds)} subtitle={summary.totalGstRefunded > 0 ? `GST adj: ${formatCurrency(summary.totalGstRefunded)}` : 'issued refunds'} icon={RotateCcw} accent="navy" />
          </div>

          {/* GST Summary Report Table */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-navy-900">GST Summary Report (Invoiced)</h3>
                {settings.gstin && <span className="text-[11px] font-mono text-slate-500">GSTIN: {settings.gstin}</span>}
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                <div className="flex justify-between py-2"><span className="text-slate-600">Total Taxable Turnover</span><strong className="tabular-nums">{formatCurrency(summary.totalTaxableTurnover)}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-600">Total Exempt / Non-Taxable Value</span><strong className="tabular-nums">{formatCurrency(summary.totalExemptTurnover)}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-600">Total GST Invoiced</span><strong className="text-teal-700 tabular-nums">{formatCurrency(summary.totalGstInvoiced)}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-600">Total GST-Inclusive Sales</span><strong className="tabular-nums">{formatCurrency(summary.totalInclusiveSales)}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-600">Total GST-Exclusive Sales</span><strong className="tabular-nums">{formatCurrency(summary.totalExclusiveSales)}</strong></div>
              </div>
            </div>

            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-navy-900">Payment Summary (Actual Receipts)</h3>
              <div className="divide-y divide-slate-100 text-xs">
                <div className="flex justify-between py-2"><span className="text-slate-600">Total Payments Received</span><strong className="tabular-nums">{formatCurrency(summary.totalCollectionsWithGst)}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-600">Taxable Value Collected (Excl. GST)</span><strong className="tabular-nums">{formatCurrency(summary.totalTaxableCollected)}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-600">CGST / SGST / IGST Collected</span><strong className="text-teal-700 tabular-nums">{formatCurrency(summary.totalCgstCollected)} / {formatCurrency(summary.totalSgstCollected)} / {formatCurrency(summary.totalIgstCollected)}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-600">Non-GST / Exempt Collected</span><strong className="tabular-nums">{formatCurrency(summary.totalExemptCollected)}</strong></div>
                <div className="flex justify-between py-2 font-bold text-navy-900"><span>Net Collections (After Refunds)</span><span className="tabular-nums">{formatCurrency(summary.netCollections)}</span></div>
              </div>
            </div>
          </div>

          {/* Payment & GST Transaction Table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-navy-900">Payment & GST Transactions ({filteredTransactions.length})</h3>
            </div>
            {filteredTransactions.length === 0 ? (
              <EmptyState icon={Receipt} title="No transactions found" description="Record payments against invoices to populate payment and GST collection reports." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="table-th">Txn ID</th>
                      <th className="table-th">Invoice #</th>
                      <th className="table-th">Patient</th>
                      <th className="table-th">Date</th>
                      <th className="table-th">Method</th>
                      <th className="table-th text-right">Discount</th>
                      <th className="table-th text-right">Taxable</th>
                      <th className="table-th text-right">Rate</th>
                      <th className="table-th text-right">CGST</th>
                      <th className="table-th text-right">SGST</th>
                      <th className="table-th text-right">IGST</th>
                      <th className="table-th text-right">Total GST</th>
                      <th className="table-th text-right">Payment</th>
                      <th className="table-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="table-td font-mono text-[11px]">{t.id}</td>
                        <td className="table-td font-mono text-[11px]">{t.invoiceId}</td>
                        <td className="table-td"><span className="font-medium text-navy-900">{t.patientName}</span><span className="block text-[10px] text-slate-400 font-mono">{t.patientId}</span></td>
                        <td className="table-td tabular-nums">{formatDate(t.date)}</td>
                        <td className="table-td">{t.method}</td>
                        <td className="table-td text-right text-emerald-700 tabular-nums">{t.discount > 0 ? `-${formatCurrency(t.discount)}` : '—'}</td>
                        <td className="table-td text-right tabular-nums">{formatCurrency(t.taxableAmount)}</td>
                        <td className="table-td text-right tabular-nums">{t.hasGst ? `${t.gstRate}%` : 'Exempt'}</td>
                        <td className="table-td text-right tabular-nums">{formatCurrency(t.cgst)}</td>
                        <td className="table-td text-right tabular-nums">{formatCurrency(t.sgst)}</td>
                        <td className="table-td text-right tabular-nums">{formatCurrency(t.igst)}</td>
                        <td className="table-td text-right font-semibold text-teal-700 tabular-nums">{formatCurrency(t.totalGst)}</td>
                        <td className="table-td text-right font-semibold text-navy-900 tabular-nums">{formatCurrency(t.totalPayment)}</td>
                        <td className="table-td"><StatusBadge status={t.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="card p-5 xl:col-span-2">
            <h3 className="text-sm font-semibold text-navy-900 mb-1">Patient Visits & Admissions</h3>
            <p className="text-xs text-slate-500 mb-4">Outpatient appointments vs inpatient admissions</p>
            <div className="h-72">
              {trendData.length === 0 ? (
                <EmptyState icon={BarChart3} title="No visit data yet" description="Book appointments or admit patients to generate live trends." />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="outpatients" name="Outpatient Visits" stroke={primaryColor} fill={primaryColor} fillOpacity={0.12} strokeWidth={2.2} />
                    <Area type="monotone" dataKey="inpatients" name="Admissions" stroke={accentColor} fill={accentColor} fillOpacity={0.16} strokeWidth={2.2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-1">Appointment Status Split</h3>
            <p className="text-xs text-slate-500 mb-4">{appointments.length} total appointments tracked</p>
            {aptStatusBreakdown.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">No appointments scheduled yet.</div>
            ) : (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={aptStatusBreakdown} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                        {aptStatusBreakdown.map((_, idx) => <Cell key={idx} fill={pieColors[idx % pieColors.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2 mt-2 justify-center">
                  {aptStatusBreakdown.map((item, idx) => (
                    <span key={item.name} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: pieColors[idx % pieColors.length] }} />
                      {item.name} ({item.value})
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'departments' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-4">Department Patient Volume</h3>
            <div className="h-72">
              {departmentPerf.length === 0 ? (
                <EmptyState icon={BarChart3} title="No departments configured" description="Add departments to visualize patient volume." />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentPerf}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="patients" name="Patients" fill={primaryColor} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-4">Doctor Appointments</h3>
            <div className="h-72">
              {doctorPerf.length === 0 ? (
                <EmptyState icon={BarChart3} title="No active doctors" description="Add doctors to track actual appointment counts." />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={doctorPerf}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="appointments" name="Appointments" fill={accentColor} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'operations' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-4">Admission Status Breakdown</h3>
            <div className="h-64">
              {admissionBreakdown.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">No admissions recorded yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={admissionBreakdown} dataKey="value" nameKey="name" outerRadius={80} label>
                      {admissionBreakdown.map((_, idx) => <Cell key={idx} fill={pieColors[idx % pieColors.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="card p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-navy-900 mb-3">Summary Snapshot</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Registered Patients</span><strong className="text-navy-900">{patients.length}</strong></div>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Active Admissions</span><strong className="text-navy-900">{admissions.filter((a) => a.status === 'Admitted').length}</strong></div>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Total Admissions</span><strong className="text-teal-700">{admissions.length}</strong></div>
                <div className="flex justify-between py-2"><span className="text-slate-500">Scheduled Appointments</span><strong className="text-navy-900">{appointments.filter((a) => a.status === 'Scheduled').length}</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
