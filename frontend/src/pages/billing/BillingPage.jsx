import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  Ban,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Sliders,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { EmptyState, PageHeader, StatCard } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { BrandLogo } from '../../components/common/BrandLogo'
import { formatPhoneDisplay } from '../../constants/countries'
import {
  DEFAULT_GST_RATES,
  calculateInvoiceBreakdown,
  computeCollectionsSummary,
  round2,
} from '../../utils/gst'
import { formatCurrency, formatDate, getTodayISO } from '../../utils'

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Insurance']

const PAPER_FORMATS = [
  { id: 'A4', label: 'A4', desc: '210 × 297 mm', isThermal: false },
  { id: 'A5', label: 'A5', desc: '148 × 210 mm', isThermal: false },
  { id: 'thermal58', label: 'Thermal 58mm', desc: '58 mm receipt', isThermal: true },
  { id: 'thermal80', label: 'Thermal 80mm', desc: '80 mm receipt', isThermal: true },
  { id: 'Letter', label: 'Letter', desc: '215.9 × 279.4 mm', isThermal: false },
  { id: 'custom', label: 'Custom Size', desc: 'User defined (mm)', isThermal: false },
]

function getPaymentMethodDisplay(inv) {
  if (inv.paymentMethod) return inv.paymentMethod
  const payments = Array.isArray(inv.payments) ? inv.payments : []
  const ok = payments.filter((p) => p.type !== 'refund' && p.status !== 'Failed')
  if (ok.length === 0) return '—'
  const unique = [...new Set(ok.map((p) => p.method).filter(Boolean))]
  return unique.length > 1 ? 'Mixed' : unique[0] || '—'
}

export function BillingPage() {
  const { invoices, patients, doctors, departments, settings, addInvoice, updateInvoiceStatus, cancelInvoice } = useClinicalData()
  const toast = useToast()

  const availableRates = Array.isArray(settings.availableGstRates) && settings.availableGstRates.length > 0
    ? settings.availableGstRates
    : DEFAULT_GST_RATES
  const gstEnabled = settings.gstEnabled !== false

  const [createOpen, setCreateOpen] = useState(false)
  const [previewInvId, setPreviewInvId] = useState(null)
  const [payTarget, setPayTarget] = useState(null)
  const [refundTarget, setRefundTarget] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)

  const [statusFilter, setStatusFilter] = useState('All')
  const [methodFilter, setMethodFilter] = useState('All')
  const [gstFilter, setGstFilter] = useState('All')
  const [search, setSearch] = useState('')

  // Print size configuration state
  const [paperSize, setPaperSize] = useState('A4')
  const [customWidthMm, setCustomWidthMm] = useState(180)
  const [customHeightMm, setCustomHeightMm] = useState(240)
  const [showLogo, setShowLogo] = useState(true)

  // Multi-item invoice creation state
  const [draft, setDraft] = useState({
    patientId: '',
    department: '',
    doctorName: '',
    dueDate: getTodayISO(),
    supplyType: 'intra',
    pricingMode: settings.defaultTaxMode || 'exclusive',
    discount: 0,
    status: 'Unpaid',
    paidAmount: 0,
    paymentMethod: 'UPI',
    paymentRef: '',
    items: [],
  })

  const payForm = useForm()
  const refundForm = useForm()

  const activeDoctors = useMemo(() => doctors.filter((d) => d.status !== 'On Leave'), [doctors])

  // Unified collections summary calculated from actual successful payments
  const summary = useMemo(() => computeCollectionsSummary(invoices), [invoices])

  // Live GST calculation for invoice creation draft
  const liveBreakdown = useMemo(() => calculateInvoiceBreakdown(draft), [draft])

  const previewInv = useMemo(
    () => invoices.find((inv) => inv.id === previewInvId) || null,
    [invoices, previewInvId]
  )
  const previewBreakdown = useMemo(
    () => (previewInv ? calculateInvoiceBreakdown(previewInv) : null),
    [previewInv]
  )
  const previewPatient = useMemo(
    () => (previewInv ? patients.find((p) => p.id === previewInv.patientId) : null),
    [previewInv, patients]
  )

  const activeFormat = useMemo(
    () => PAPER_FORMATS.find((f) => f.id === paperSize) || PAPER_FORMATS[0],
    [paperSize]
  )

  // Dynamic @page stylesheet for real browser print paper-size control
  useEffect(() => {
    if (!previewInv) return
    const styleId = 'lax360-dynamic-print-page'
    let styleEl = document.getElementById(styleId)
    if (!styleEl) {
      styleEl = document.createElement('style')
      styleEl.id = styleId
      document.head.appendChild(styleEl)
    }

    let pageSizeCss = 'A4 portrait'
    let marginCss = '12mm'
    if (paperSize === 'A5') {
      pageSizeCss = 'A5 portrait'
      marginCss = '8mm'
    } else if (paperSize === 'Letter') {
      pageSizeCss = 'letter portrait'
      marginCss = '12mm'
    } else if (paperSize === 'thermal58') {
      pageSizeCss = '58mm auto'
      marginCss = '2mm'
    } else if (paperSize === 'thermal80') {
      pageSizeCss = '80mm auto'
      marginCss = '3mm'
    } else if (paperSize === 'custom') {
      const w = Math.max(40, Math.min(400, Number(customWidthMm) || 180))
      const h = Math.max(60, Math.min(600, Number(customHeightMm) || 240))
      pageSizeCss = `${w}mm ${h}mm`
      marginCss = '6mm'
    }
    styleEl.textContent = `@media print { @page { size: ${pageSizeCss}; margin: ${marginCss}; } }`

    return () => {
      const el = document.getElementById(styleId)
      if (el) el.remove()
    }
  }, [previewInv, paperSize, customWidthMm, customHeightMm])

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter((inv) => {
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false
      if (methodFilter !== 'All') {
        const display = getPaymentMethodDisplay(inv)
        const hasMethod = (inv.payments || []).some((p) => p.method === methodFilter && p.status !== 'Failed')
        if (display !== methodFilter && !hasMethod) return false
      }
      if (gstFilter !== 'All') {
        const b = calculateInvoiceBreakdown(inv)
        if (gstFilter === 'GST' && !b.hasGst) return false
        if (gstFilter === 'Exempt' && b.hasGst) return false
      }
      if (q) {
        const match =
          String(inv.id || '').toLowerCase().includes(q) ||
          String(inv.patientName || '').toLowerCase().includes(q) ||
          String(inv.patientId || '').toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })
  }, [invoices, statusFilter, methodFilter, gstFilter, search])

  const openCreateModal = () => {
    const isExemptDefault = !gstEnabled || settings.defaultServiceTaxClass === 'Exempt'
    setDraft({
      patientId: patients[0]?.id || '',
      department: departments[0]?.name || '',
      doctorName: activeDoctors[0]?.name || '',
      dueDate: getTodayISO(),
      supplyType: 'intra',
      pricingMode: settings.defaultTaxMode || 'exclusive',
      discount: 0,
      status: 'Unpaid',
      paidAmount: 0,
      paymentMethod: 'UPI',
      paymentRef: '',
      items: [
        {
          description: '',
          qty: 1,
          unitPrice: 500,
          isExempt: isExemptDefault,
          gstRate: isExemptDefault ? 0 : Number(settings.defaultGstRate || 18),
        },
      ],
    })
    setCreateOpen(true)
  }

  const updateDraftItem = (idx, field, value) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => {
        if (i !== idx) return item
        if (field === 'isExempt') {
          return { ...item, isExempt: value, gstRate: value ? 0 : Number(item.gstRate || 18) }
        }
        return { ...item, [field]: value }
      }),
    }))
  }

  const addDraftItem = () => {
    const isExemptDefault = !gstEnabled || settings.defaultServiceTaxClass === 'Exempt'
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          description: '',
          qty: 1,
          unitPrice: 0,
          isExempt: isExemptDefault,
          gstRate: isExemptDefault ? 0 : Number(settings.defaultGstRate || 18),
        },
      ],
    }))
  }

  const removeDraftItem = (idx) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== idx) : prev.items,
    }))
  }

  const onCreateSubmit = (e) => {
    e.preventDefault()
    if (!draft.patientId) {
      toast.error('Please select a patient.')
      return
    }
    const validItems = draft.items.filter((i) => i.description.trim() && Number(i.unitPrice) > 0 && Number(i.qty) >= 1)
    if (validItems.length === 0) {
      toast.error('Add at least one line item with description, quantity, and unit price > 0.')
      return
    }
    const discount = Number(draft.discount || 0)
    if (discount < 0) {
      toast.error('Discount cannot be negative.')
      return
    }
    if (discount > liveBreakdown.subtotal) {
      toast.error(`Discount cannot exceed subtotal (${formatCurrency(liveBreakdown.subtotal)}).`)
      return
    }

    let paidAmount = 0
    if (draft.status === 'Paid') {
      paidAmount = liveBreakdown.grandTotal
    } else if (draft.status === 'Partial') {
      paidAmount = round2(Number(draft.paidAmount || 0))
      if (paidAmount <= 0 || paidAmount > liveBreakdown.grandTotal) {
        toast.error(`Enter a valid partial payment between ₹1 and ${formatCurrency(liveBreakdown.grandTotal)}.`)
        return
      }
    }

    const newInv = addInvoice({
      patientId: draft.patientId,
      department: draft.department,
      doctorName: draft.doctorName,
      dueDate: draft.dueDate,
      supplyType: draft.supplyType,
      pricingMode: draft.pricingMode,
      discount,
      gstin: settings.gstin || '',
      hospitalState: settings.gstState || '',
      status: draft.status,
      paidAmount,
      paymentMethod: paidAmount > 0 ? draft.paymentMethod : '',
      paymentRef: paidAmount > 0 ? draft.paymentRef : '',
      items: validItems.map((i) => ({
        description: i.description.trim(),
        qty: Number(i.qty),
        unitPrice: Number(i.unitPrice),
        isExempt: Boolean(i.isExempt),
        gstRate: i.isExempt ? 0 : Number(i.gstRate || 0),
      })),
    })
    toast.success(`Invoice ${newInv.id} generated.`)
    setCreateOpen(false)
    setPreviewInvId(newInv.id)
  }

  const openPaymentModal = (inv) => {
    const b = calculateInvoiceBreakdown(inv)
    setPayTarget(inv)
    payForm.reset({
      amount: b.balanceDue,
      method: 'UPI',
      reference: '',
      date: getTodayISO(),
      status: 'Success',
      note: '',
    })
  }

  const onRecordPayment = (data) => {
    if (!payTarget) return
    const b = calculateInvoiceBreakdown(payTarget)
    const amt = round2(Number(data.amount || 0))
    if (amt <= 0) {
      toast.error('Payment amount must be greater than 0.')
      return
    }
    if (data.status === 'Success' && amt > b.balanceDue + 0.01) {
      toast.error(`Payment cannot exceed balance due (${formatCurrency(b.balanceDue)}).`)
      return
    }

    if (data.status === 'Failed') {
      updateInvoiceStatus(payTarget.id, payTarget.status, b.netPaid, {
        amount: amt,
        method: data.method,
        reference: data.reference,
        date: data.date,
        status: 'Failed',
        note: data.note || 'Transaction failed',
      })
      toast.warning(`Recorded FAILED transaction attempt of ${formatCurrency(amt)}. Excluded from collections.`)
    } else {
      const nextPaid = round2(Math.min(b.grandTotal, b.netPaid + amt))
      const nextStatus = nextPaid >= b.grandTotal - 0.01 ? 'Paid' : 'Partial'
      updateInvoiceStatus(payTarget.id, nextStatus, nextPaid, {
        method: data.method,
        reference: data.reference,
        date: data.date,
        recordPayment: true,
      })
      toast.success(`Recorded ${formatCurrency(amt)} via ${data.method} for ${payTarget.id}.`)
    }
    setPayTarget(null)
  }

  const openRefundModal = (inv) => {
    const b = calculateInvoiceBreakdown(inv)
    setRefundTarget(inv)
    refundForm.reset({
      amount: b.netPaid,
      method: 'Bank Transfer',
      reference: '',
      date: getTodayISO(),
      note: '',
    })
  }

  const onRecordRefund = (data) => {
    if (!refundTarget) return
    const b = calculateInvoiceBreakdown(refundTarget)
    const amt = round2(Number(data.amount || 0))
    if (amt <= 0 || amt > b.netPaid + 0.01) {
      toast.error(`Refund must be between ₹1 and net paid amount (${formatCurrency(b.netPaid)}).`)
      return
    }
    updateInvoiceStatus(refundTarget.id, refundTarget.status, undefined, {
      type: 'refund',
      amount: amt,
      method: data.method,
      reference: data.reference,
      date: data.date,
      note: data.note || 'Patient refund',
    })
    toast.success(`Refund of ${formatCurrency(amt)} recorded for ${refundTarget.id}.`)
    setRefundTarget(null)
  }

  const hospitalAddress = [
    settings.addressLine1,
    settings.addressLine2,
    settings.city,
    settings.state,
    settings.pinCode,
  ].filter(Boolean).join(', ')
  const hospitalPhone = settings.primaryPhone ? formatPhoneDisplay(settings.primaryPhone, settings.primaryCountryCode) : ''

  const previewClass = activeFormat.isThermal
    ? paperSize === 'thermal58'
      ? 'print-thermal-58 max-w-[260px] mx-auto p-3 text-[11px] font-mono'
      : 'print-thermal-80 max-w-[330px] mx-auto p-4 text-xs font-mono'
    : paperSize === 'A5'
    ? 'print-a5 max-w-[580px] mx-auto p-5 text-xs'
    : 'max-w-[760px] mx-auto p-6 text-sm'

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing & GST Invoices"
        subtitle="GST-aware invoicing (CGST/SGST/IGST & Exempt), partial/multiple payments, refunds, and multi-format printing"
        actions={
          <button onClick={openCreateModal} className="btn-primary">
            <Plus className="w-4 h-4" /> Create Invoice
          </button>
        }
      />

      {/* 7 Financial Summary Cards (Based strictly on actual successful payments) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard title="Collections with GST" value={formatCurrency(summary.collectionsWithGstTxns)} subtitle={`Taxable ${formatCurrency(summary.totalTaxableCollected)} + GST`} icon={Receipt} accent="navy" />
        <StatCard title="Collections without GST" value={formatCurrency(summary.collectionsWithoutGstTxns)} subtitle="exempt / non-GST" icon={Receipt} accent="sky" />
        <StatCard
          title="GST Collected"
          value={formatCurrency(summary.totalGstCollected)}
          subtitle={
            summary.totalIgstCollected > 0
              ? `CGST ${formatCurrency(summary.totalCgstCollected)} · SGST ${formatCurrency(summary.totalSgstCollected)} · IGST ${formatCurrency(summary.totalIgstCollected)}`
              : `CGST ${formatCurrency(summary.totalCgstCollected)} · SGST ${formatCurrency(summary.totalSgstCollected)}`
          }
          icon={CreditCard}
          accent="teal"
        />
        <StatCard title="Total Collections" value={formatCurrency(summary.totalCollectionsWithGst)} subtitle={`Net: ${formatCurrency(summary.netCollections)}`} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Net Profit" value={formatCurrency(summary.netProfit)} subtitle="excl. GST & refunds" icon={TrendingUp} accent="emerald" />
        <StatCard title="Outstanding" value={formatCurrency(summary.totalOutstanding)} subtitle="pending balance" icon={Receipt} accent="amber" />
        <StatCard
          title="Refunds"
          value={formatCurrency(summary.totalRefunds)}
          subtitle={summary.totalGstRefunded > 0 ? `GST adj: ${formatCurrency(summary.totalGstRefunded)}` : 'issued refunds'}
          icon={RotateCcw}
          accent="navy"
        />
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by invoice #, patient name, or Patient ID..."
          className="input-field lg:max-w-xs py-1.5 text-xs"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select value={gstFilter} onChange={(e) => setGstFilter(e.target.value)} className="select-field w-auto py-1.5 text-xs">
            <option value="All">All Tax Types</option>
            <option value="GST">GST Taxable</option>
            <option value="Exempt">Non-GST / Exempt</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select-field w-auto py-1.5 text-xs">
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="select-field w-auto py-1.5 text-xs">
            <option value="All">All Modes</option>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      {/* Invoice Table */}
      <div className="card overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No invoices found"
            description={invoices.length === 0 ? 'Create your first GST-aware or exempt invoice to begin tracking collections.' : 'No invoices match the selected filters.'}
            action={invoices.length === 0 ? <button onClick={openCreateModal} className="btn-primary"><Plus className="w-4 h-4" /> Create Invoice</button> : null}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th">Invoice ID</th>
                  <th className="table-th">Patient</th>
                  <th className="table-th">Taxable</th>
                  <th className="table-th">GST</th>
                  <th className="table-th text-right">Grand Total</th>
                  <th className="table-th text-right">Net Paid</th>
                  <th className="table-th text-right">Balance</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((inv) => {
                  const b = calculateInvoiceBreakdown(inv)
                  return (
                    <tr key={inv.id} className={`hover:bg-slate-50/70 ${inv.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                      <td className="table-td font-mono text-xs">{inv.id}<span className="block text-[10px] text-slate-400 font-sans">{formatDate(inv.date)}</span></td>
                      <td className="table-td">
                        <p className="font-medium text-navy-900">{inv.patientName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{inv.patientId}{inv.department ? ` · ${inv.department}` : ''}</p>
                      </td>
                      <td className="table-td text-xs tabular-nums">{formatCurrency(b.taxableAmount + b.exemptAmount)}</td>
                      <td className="table-td text-xs tabular-nums">
                        {b.hasGst ? (
                          <div>
                            <span className="font-semibold text-teal-700">{formatCurrency(b.totalGst)}</span>
                            <span className="block text-[10px] text-slate-400">{b.supplyType === 'inter' ? 'IGST' : 'CGST+SGST'}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">Exempt</span>
                        )}
                      </td>
                      <td className="table-td text-right font-semibold text-navy-900 tabular-nums">{formatCurrency(b.grandTotal)}</td>
                      <td className="table-td text-right text-xs text-emerald-700 tabular-nums">
                        {formatCurrency(b.netPaid)}
                        {b.refunded > 0 && <span className="block text-[10px] text-amber-700">Ref: {formatCurrency(b.refunded)}</span>}
                      </td>
                      <td className="table-td text-right text-xs tabular-nums">{formatCurrency(b.balanceDue)}</td>
                      <td className="table-td"><StatusBadge status={inv.status} /></td>
                      <td className="table-td text-right">
                        <div className="inline-flex items-center gap-1">
                          {inv.status !== 'Cancelled' && b.balanceDue > 0 && (
                            <button onClick={() => openPaymentModal(inv)} className="btn-teal text-xs py-1 px-2">Pay</button>
                          )}
                          {inv.status !== 'Cancelled' && b.netPaid > 0 && (
                            <button onClick={() => openRefundModal(inv)} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700" title="Issue Refund">
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button onClick={() => setPreviewInvId(inv.id)} className="btn-secondary text-xs py-1 px-2" title="Preview & Print">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {inv.status !== 'Cancelled' && (
                            <button onClick={() => setCancelTarget(inv)} className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Cancel Invoice">
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Multi-Item GST Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create GST-Aware Invoice"
        subtitle="Configure taxable or exempt line items, intra/inter-state supply, and exclusive/inclusive pricing."
        size="xl"
        footer={
          <>
            <button onClick={() => setCreateOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="gst-inv-form" disabled={patients.length === 0} className="btn-primary disabled:opacity-50">
              Generate Invoice
            </button>
          </>
        }
      >
        <form id="gst-inv-form" onSubmit={onCreateSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Patient *</label>
              <select className="select-field" value={draft.patientId} onChange={(e) => setDraft((d) => ({ ...d, patientId: e.target.value }))}>
                {patients.length === 0 ? <option value="">No patients registered</option> : patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Department</label>
              <select className="select-field" disabled={departments.length === 0} value={draft.department} onChange={(e) => setDraft((d) => ({ ...d, department: e.target.value }))}>
                {departments.length === 0 ? <option value="">No departments available</option> : (
                  <>
                    <option value="">Select department</option>
                    {departments.map((dep) => <option key={dep.id} value={dep.name}>{dep.name}</option>)}
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="label-text">Doctor</label>
              <select className="select-field" value={draft.doctorName} onChange={(e) => setDraft((d) => ({ ...d, doctorName: e.target.value }))}>
                <option value="">Unassigned</option>
                {activeDoctors.map((doc) => <option key={doc.id} value={doc.name}>{doc.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Due Date</label>
              <input type="date" className="input-field" value={draft.dueDate} onChange={(e) => setDraft((d) => ({ ...d, dueDate: e.target.value }))} />
            </div>
            {gstEnabled && (
              <>
                <div>
                  <label className="label-text">Supply Type</label>
                  <select className="select-field" value={draft.supplyType} onChange={(e) => setDraft((d) => ({ ...d, supplyType: e.target.value }))}>
                    <option value="intra">Intra-State (CGST + SGST)</option>
                    <option value="inter">Inter-State (IGST)</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Pricing Mode</label>
                  <select className="select-field" value={draft.pricingMode} onChange={(e) => setDraft((d) => ({ ...d, pricingMode: e.target.value }))}>
                    <option value="exclusive">GST-Exclusive (Tax added)</option>
                    <option value="inclusive">GST-Inclusive (Tax included)</option>
                  </select>
                </div>
              </>
            )}
          </div>

          {/* Line Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Invoice Line Items</h4>
              <button type="button" onClick={addDraftItem} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800">
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            <div className="space-y-2">
              {draft.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
                  <div className="col-span-12 sm:col-span-4">
                    <label className="label-text text-[10px]">Description *</label>
                    <input className="input-field py-1.5 text-xs" placeholder="Enter service / item" value={item.description} onChange={(e) => updateDraftItem(idx, 'description', e.target.value)} />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <label className="label-text text-[10px]">Qty</label>
                    <input type="number" min="1" className="input-field py-1.5 text-xs" value={item.qty} onChange={(e) => updateDraftItem(idx, 'qty', e.target.value)} />
                  </div>
                  <div className="col-span-5 sm:col-span-2">
                    <label className="label-text text-[10px]">Unit Price (₹)</label>
                    <input type="number" min="0" step="0.01" className="input-field py-1.5 text-xs" value={item.unitPrice} onChange={(e) => updateDraftItem(idx, 'unitPrice', e.target.value)} />
                  </div>
                  {gstEnabled && (
                    <div className="col-span-4 sm:col-span-3 flex items-center gap-2">
                      <div className="flex-1">
                        <label className="label-text text-[10px]">GST %</label>
                        <select
                          className="select-field py-1.5 text-xs"
                          disabled={item.isExempt}
                          value={item.isExempt ? 0 : item.gstRate}
                          onChange={(e) => updateDraftItem(idx, 'gstRate', Number(e.target.value))}
                        >
                          {availableRates.map((r) => <option key={r} value={r}>{r === 0 ? '0%' : `${r}%`}</option>)}
                        </select>
                      </div>
                      <label className="flex flex-col items-center text-[9px] text-slate-500 pt-3 cursor-pointer shrink-0">
                        <input type="checkbox" checked={item.isExempt} onChange={(e) => updateDraftItem(idx, 'isExempt', e.target.checked)} className="rounded border-slate-300 text-teal-600" />
                        Exempt
                      </label>
                    </div>
                  )}
                  <div className="col-span-12 sm:col-span-1 flex justify-end">
                    <button type="button" onClick={() => removeDraftItem(idx)} disabled={draft.items.length === 1} className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Discount + Live Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-3">
              <div>
                <label className="label-text">Discount (INR ₹, applied before tax)</label>
                <input type="number" min="0" step="0.01" className="input-field" value={draft.discount} onChange={(e) => setDraft((d) => ({ ...d, discount: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Initial Payment Status</label>
                  <select className="select-field" value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}>
                    <option value="Unpaid">Unpaid</option>
                    <option value="Partial">Partial</option>
                    <option value="Paid">Paid in Full</option>
                  </select>
                </div>
                {draft.status !== 'Unpaid' && (
                  <div>
                    <label className="label-text">Payment Mode</label>
                    <select className="select-field" value={draft.paymentMethod} onChange={(e) => setDraft((d) => ({ ...d, paymentMethod: e.target.value }))}>
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                )}
              </div>
              {draft.status === 'Partial' && (
                <div>
                  <label className="label-text">Amount Paid Now (₹)</label>
                  <input type="number" min="1" step="0.01" className="input-field" value={draft.paidAmount} onChange={(e) => setDraft((d) => ({ ...d, paidAmount: e.target.value }))} />
                </div>
              )}
              {draft.status !== 'Unpaid' && (
                <div>
                  <label className="label-text">Reference / Transaction ID</label>
                  <input className="input-field" value={draft.paymentRef} onChange={(e) => setDraft((d) => ({ ...d, paymentRef: e.target.value }))} placeholder="Enter reference ID (optional)" />
                </div>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">Live Tax & Payable Breakdown</p>
              <div className="flex justify-between"><span>Subtotal</span><strong className="tabular-nums">{formatCurrency(liveBreakdown.subtotal)}</strong></div>
              <div className="flex justify-between text-emerald-700"><span>Discount</span><span className="tabular-nums">-{formatCurrency(liveBreakdown.discount)}</span></div>
              <div className="flex justify-between"><span>Taxable Amount</span><span className="tabular-nums">{formatCurrency(liveBreakdown.taxableAmount)}</span></div>
              {liveBreakdown.exemptAmount > 0 && <div className="flex justify-between text-slate-500"><span>Exempt / Non-GST</span><span className="tabular-nums">{formatCurrency(liveBreakdown.exemptAmount)}</span></div>}
              {liveBreakdown.hasGst && (
                <>
                  {liveBreakdown.supplyType === 'inter' ? (
                    <div className="flex justify-between text-teal-700"><span>IGST ({liveBreakdown.gstRate}%)</span><span className="tabular-nums">{formatCurrency(liveBreakdown.igst)}</span></div>
                  ) : (
                    <>
                      <div className="flex justify-between text-teal-700"><span>CGST</span><span className="tabular-nums">{formatCurrency(liveBreakdown.cgst)}</span></div>
                      <div className="flex justify-between text-teal-700"><span>SGST</span><span className="tabular-nums">{formatCurrency(liveBreakdown.sgst)}</span></div>
                    </>
                  )}
                  <div className="flex justify-between font-semibold text-teal-800"><span>Total GST</span><span className="tabular-nums">{formatCurrency(liveBreakdown.totalGst)}</span></div>
                </>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-navy-900">
                <span>Final Payable Amount</span>
                <span className="tabular-nums">{formatCurrency(liveBreakdown.grandTotal)}</span>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Record Payment (Success or Failed) Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Record Payment · ${payTarget?.id || ''}`}
        size="sm"
        footer={
          <>
            <button onClick={() => setPayTarget(null)} className="btn-secondary">Cancel</button>
            <button type="submit" form="pay-form" className="btn-teal">Save Transaction</button>
          </>
        }
      >
        {payTarget && (() => {
          const b = calculateInvoiceBreakdown(payTarget)
          return (
            <form id="pay-form" onSubmit={payForm.handleSubmit(onRecordPayment)} className="space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <div className="flex justify-between"><span>Invoice Total</span><strong className="tabular-nums">{formatCurrency(b.grandTotal)}</strong></div>
                {b.hasGst && <div className="flex justify-between text-teal-700"><span>GST Invoiced</span><span className="tabular-nums">{formatCurrency(b.totalGst)}</span></div>}
                <div className="flex justify-between"><span>Net Paid</span><span className="text-emerald-700 tabular-nums">{formatCurrency(b.netPaid)}</span></div>
                <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-navy-900"><span>Balance Due</span><span className="tabular-nums">{formatCurrency(b.balanceDue)}</span></div>
              </div>
              <div>
                <label className="label-text">Transaction Status</label>
                <select className="select-field" {...payForm.register('status')}>
                  <option value="Success">Successful Payment</option>
                  <option value="Failed">Failed Payment Attempt</option>
                </select>
              </div>
              <div>
                <label className="label-text">Amount (₹) *</label>
                <input type="number" min="1" step="0.01" className="input-field" {...payForm.register('amount', { required: true })} />
              </div>
              <div>
                <label className="label-text">Payment Mode</label>
                <select className="select-field" {...payForm.register('method')}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text">Payment Date</label>
                <input type="date" className="input-field" {...payForm.register('date')} />
              </div>
              <div>
                <label className="label-text">Reference ID</label>
                <input className="input-field" {...payForm.register('reference')} placeholder="Enter transaction reference" />
              </div>
            </form>
          )
        })()}
      </Modal>

      {/* Refund Modal */}
      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`Issue Refund · ${refundTarget?.id || ''}`}
        size="sm"
        footer={
          <>
            <button onClick={() => setRefundTarget(null)} className="btn-secondary">Cancel</button>
            <button type="submit" form="refund-form" className="btn-danger">Confirm Refund</button>
          </>
        }
      >
        {refundTarget && (() => {
          const b = calculateInvoiceBreakdown(refundTarget)
          return (
            <form id="refund-form" onSubmit={refundForm.handleSubmit(onRecordRefund)} className="space-y-4">
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                Maximum refundable amount: <strong>{formatCurrency(b.netPaid)}</strong>
              </div>
              <div>
                <label className="label-text">Refund Amount (₹) *</label>
                <input type="number" min="1" step="0.01" className="input-field" {...refundForm.register('amount', { required: true })} />
              </div>
              <div>
                <label className="label-text">Refund Mode</label>
                <select className="select-field" {...refundForm.register('method')}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text">Refund Date</label>
                <input type="date" className="input-field" {...refundForm.register('date')} />
              </div>
              <div>
                <label className="label-text">Reason / Reference</label>
                <input className="input-field" {...refundForm.register('note')} placeholder="Enter refund reason" />
              </div>
            </form>
          )
        })()}
      </Modal>

      {/* GST Invoice Print Preview Modal */}
      <Modal
        open={Boolean(previewInv && previewBreakdown)}
        onClose={() => setPreviewInvId(null)}
        title={`Invoice Print Preview · ${previewInv?.id || ''}`}
        subtitle={`Paper Format: ${activeFormat.label}`}
        size="xl"
        printable
        footer={
          <>
            <button onClick={() => setPreviewInvId(null)} className="btn-secondary">Close</button>
            <button onClick={() => { toast.info('Choose "Save as PDF" in the print dialog.'); setTimeout(() => window.print(), 150) }} className="btn-secondary">
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button onClick={() => window.print()} className="btn-primary">
              <Printer className="w-4 h-4" /> Print ({activeFormat.label})
            </button>
          </>
        }
      >
        {previewInv && previewBreakdown && (
          <div className="space-y-4">
            <div className="no-print rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-navy-900">
                <Sliders className="w-4 h-4 text-teal-600" /> Print Settings & Paper Format
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {PAPER_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setPaperSize(fmt.id)}
                    className={`rounded-lg border px-2.5 py-2 text-left transition-all ${
                      paperSize === fmt.id ? 'border-navy-900 bg-navy-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                    }`}
                  >
                    <p className="text-xs font-semibold">{fmt.label}</p>
                    <p className={`text-[10px] ${paperSize === fmt.id ? 'text-slate-200' : 'text-slate-400'}`}>{fmt.desc}</p>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {paperSize === 'custom' && (
                  <div className="flex items-center gap-2">
                    <label>W (mm):</label>
                    <input type="number" min="40" max="400" value={customWidthMm} onChange={(e) => setCustomWidthMm(e.target.value)} className="input-field py-1 px-2 w-20 text-xs" />
                    <label>H (mm):</label>
                    <input type="number" min="60" max="600" value={customHeightMm} onChange={(e) => setCustomHeightMm(e.target.value)} className="input-field py-1 px-2 w-20 text-xs" />
                  </div>
                )}
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} className="rounded border-slate-300 text-teal-600" />
                  Show Hospital Logo
                </label>
              </div>
            </div>

            <div className="rounded-xl bg-slate-100/80 border border-slate-200 p-4 overflow-x-auto">
              <div className={`print-area bg-white border border-slate-200 shadow-sm rounded-lg ${previewClass}`}>
                {/* Header */}
                <div className={`flex ${activeFormat.isThermal ? 'flex-col text-center border-b border-dashed border-slate-400 pb-2' : 'items-start justify-between border-b-2 border-navy-900 pb-4'} gap-2`}>
                  <div className="space-y-0.5">
                    {showLogo && !activeFormat.isThermal && (
                      <BrandLogo logoUrl={settings.logoUrl} hospitalName={settings.hospitalName} size={paperSize === 'A5' ? 'sm' : 'md'} />
                    )}
                    {(activeFormat.isThermal || !showLogo) && <p className="font-bold uppercase text-navy-900">{settings.hospitalName}</p>}
                    {hospitalAddress && <p className="text-[10px] text-slate-500">{hospitalAddress}</p>}
                    {hospitalPhone && <p className="text-[10px] text-slate-500">Tel: {hospitalPhone}</p>}
                    {(previewInv.gstin || settings.gstin) && previewBreakdown.hasGst && (
                      <p className="text-[10px] font-mono font-semibold text-navy-900">GSTIN: {previewInv.gstin || settings.gstin}</p>
                    )}
                  </div>
                  <div className={`${activeFormat.isThermal ? 'text-center pt-1' : 'text-right'} text-xs shrink-0`}>
                    <p className="text-[10px] font-semibold uppercase text-teal-700">
                      {previewBreakdown.hasGst ? 'Tax Invoice' : 'Bill of Supply'}
                    </p>
                    <p className="font-mono font-bold text-navy-900">{previewInv.id}</p>
                    <p className="text-[10px] text-slate-500">Date: {formatDate(previewInv.date)}</p>
                  </div>
                </div>

                {/* Patient Info */}
                <div className={`flex justify-between items-start gap-2 my-3 ${activeFormat.isThermal ? 'text-[10px] border-b border-dashed border-slate-400 pb-2' : 'bg-slate-50 p-3 rounded-lg text-xs'}`}>
                  <div>
                    <p className="font-semibold text-navy-900">{previewInv.patientName}</p>
                    <p className="text-[10px] font-mono text-slate-500">{previewInv.patientId}</p>
                    {previewPatient?.phone && <p className="text-[10px] text-slate-500">{formatPhoneDisplay(previewPatient.phone, previewPatient.countryCode)}</p>}
                  </div>
                  <div className="text-right">
                    <StatusBadge status={previewInv.status} />
                  </div>
                </div>

                {/* Line Items */}
                <table className="w-full text-[11px] border-b border-slate-200 mb-3">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 text-left">Item</th>
                      <th className="py-1.5 text-center">Qty</th>
                      {!activeFormat.isThermal && <th className="py-1.5 text-right">Rate</th>}
                      {previewBreakdown.hasGst && !activeFormat.isThermal && <th className="py-1.5 text-right">GST</th>}
                      <th className="py-1.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewBreakdown.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-2 break-words">{item.description}{item.isExempt && previewBreakdown.hasGst ? ' (Exempt)' : ''}</td>
                        <td className="py-1.5 text-center">{item.qty}</td>
                        {!activeFormat.isThermal && <td className="py-1.5 text-right tabular-nums">{formatCurrency(item.unitPrice)}</td>}
                        {previewBreakdown.hasGst && !activeFormat.isThermal && <td className="py-1.5 text-right tabular-nums">{item.isExempt ? '—' : `${item.gstRate}%`}</td>}
                        <td className="py-1.5 text-right font-medium tabular-nums">{formatCurrency(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals & GST Breakdown */}
                <div className="flex justify-end">
                  <div className={`${activeFormat.isThermal ? 'w-full text-[10px]' : 'w-64 text-xs'} space-y-1`}>
                    <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatCurrency(previewBreakdown.subtotal)}</span></div>
                    {previewBreakdown.discount > 0 && (
                      <div className="flex justify-between text-emerald-700"><span>Discount</span><span className="tabular-nums">-{formatCurrency(previewBreakdown.discount)}</span></div>
                    )}
                    {previewBreakdown.hasGst && (
                      <>
                        <div className="flex justify-between"><span>Taxable Amount</span><span className="tabular-nums">{formatCurrency(previewBreakdown.taxableAmount)}</span></div>
                        {previewBreakdown.supplyType === 'inter' ? (
                          <div className="flex justify-between"><span>IGST</span><span className="tabular-nums">{formatCurrency(previewBreakdown.igst)}</span></div>
                        ) : (
                          <>
                            <div className="flex justify-between"><span>CGST</span><span className="tabular-nums">{formatCurrency(previewBreakdown.cgst)}</span></div>
                            <div className="flex justify-between"><span>SGST</span><span className="tabular-nums">{formatCurrency(previewBreakdown.sgst)}</span></div>
                          </>
                        )}
                        <div className="flex justify-between font-semibold"><span>Total GST</span><span className="tabular-nums">{formatCurrency(previewBreakdown.totalGst)}</span></div>
                      </>
                    )}
                    <div className="flex justify-between pt-1 border-t border-slate-300 font-bold text-navy-900">
                      <span>Grand Total</span>
                      <span className="tabular-nums">{formatCurrency(previewBreakdown.grandTotal)}</span>
                    </div>
                    <div className="flex justify-between"><span>Amount Paid</span><span className="text-emerald-700 tabular-nums">{formatCurrency(previewBreakdown.netPaid)}</span></div>
                    {previewBreakdown.refunded > 0 && (
                      <div className="flex justify-between text-amber-700"><span>Refunded</span><span className="tabular-nums">{formatCurrency(previewBreakdown.refunded)}</span></div>
                    )}
                    <div className="flex justify-between pt-1 border-t border-slate-200 font-bold">
                      <span>Balance Due</span>
                      <span className="tabular-nums">{formatCurrency(previewBreakdown.balanceDue)}</span>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 text-center mt-4 pt-2 border-t border-slate-100">
                  Thank you for choosing {settings.hospitalName}.
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          cancelInvoice(cancelTarget.id)
          toast.info(`Invoice ${cancelTarget.id} cancelled and excluded from active collections.`)
        }}
        title="Cancel Invoice"
        message={`Cancel invoice ${cancelTarget?.id}? Cancelled invoices are excluded from collections and outstanding totals.`}
        confirmLabel="Cancel Invoice"
      />
    </div>
  )
}
