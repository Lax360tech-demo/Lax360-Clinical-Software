// Unified GST, Invoice, Payment, Collection & Refund Calculation Engine
// Uses paise-level rounding to prevent floating-point discrepancies across Billing, Dashboard, and Reports.

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Puducherry', 'Chandigarh',
]

export const DEFAULT_GST_RATES = [0, 5, 12, 18, 28]

export function round2(value) {
  const num = Number(value || 0)
  if (!Number.isFinite(num)) return 0
  return Math.round((num + Number.EPSILON) * 100) / 100
}

/**
 * Compute full GST breakdown for a single invoice.
 * Supports:
 * - Multiple line items with individual gstRate & isExempt flags
 * - GST-exclusive and GST-inclusive pricing modes
 * - Discount applied before tax (pro-rated across line items)
 * - Intra-state (CGST + SGST) and Inter-state (IGST)
 * - Backwards-compatibility with historical invoices that only stored top-level taxRate
 */
export function calculateInvoiceBreakdown(inv = {}) {
  const items = Array.isArray(inv.items) ? inv.items : []
  const supplyType = inv.supplyType === 'inter' ? 'inter' : 'intra'
  const pricingMode = inv.pricingMode === 'inclusive' ? 'inclusive' : 'exclusive'
  const defaultTaxRate = Math.max(0, Number(inv.taxRate ?? 0))
  const discountTotal = Math.max(0, Number(inv.discount || 0))

  // Compute raw line amounts
  const rawLines = items.map((item) => {
    const qty = Math.max(0, Number(item.qty ?? 1))
    const unitPrice = Math.max(0, Number(item.unitPrice ?? 0))
    const rawAmount = round2(qty * unitPrice)
    const isExempt = Boolean(item.isExempt)
    const rate = isExempt ? 0 : Math.max(0, Number(item.gstRate !== undefined ? item.gstRate : defaultTaxRate))
    return { ...item, qty, unitPrice, rawAmount, isExempt, gstRate: rate }
  })

  const grossSubtotal = round2(rawLines.reduce((s, l) => s + l.rawAmount, 0))
  const effectiveDiscount = round2(Math.min(grossSubtotal, discountTotal))

  let taxableAmount = 0
  let exemptAmount = 0
  let totalGst = 0
  let cgst = 0
  let sgst = 0
  let igst = 0
  let remainingDiscount = effectiveDiscount

  const computedItems = rawLines.map((line, idx) => {
    // Pro-rate invoice-level discount accurately across items
    const isLast = idx === rawLines.length - 1
    const lineDiscount =
      grossSubtotal > 0
        ? isLast
          ? round2(Math.max(0, remainingDiscount))
          : round2((line.rawAmount / grossSubtotal) * effectiveDiscount)
        : 0
    remainingDiscount = round2(remainingDiscount - lineDiscount)

    const netLine = round2(Math.max(0, line.rawAmount - lineDiscount))
    let lineTaxable = netLine
    let lineGst = 0

    if (!line.isExempt && line.gstRate > 0) {
      if (pricingMode === 'inclusive') {
        // Extract GST from inclusive amount
        lineTaxable = round2(netLine / (1 + line.gstRate / 100))
        lineGst = round2(netLine - lineTaxable)
      } else {
        lineTaxable = netLine
        lineGst = round2(lineTaxable * (line.gstRate / 100))
      }
      taxableAmount = round2(taxableAmount + lineTaxable)
    } else {
      exemptAmount = round2(exemptAmount + netLine)
    }

    let lineCgst = 0
    let lineSgst = 0
    let lineIgst = 0
    if (lineGst > 0) {
      if (supplyType === 'inter') {
        lineIgst = lineGst
      } else {
        lineCgst = round2(lineGst / 2)
        lineSgst = round2(lineGst - lineCgst)
      }
    }

    totalGst = round2(totalGst + lineGst)
    cgst = round2(cgst + lineCgst)
    sgst = round2(sgst + lineSgst)
    igst = round2(igst + lineIgst)

    const lineTotal = pricingMode === 'inclusive' ? netLine : round2(lineTaxable + lineGst)

    return {
      ...line,
      discount: lineDiscount,
      taxableAmount: lineTaxable,
      gstAmount: lineGst,
      cgst: lineCgst,
      sgst: lineSgst,
      igst: lineIgst,
      total: lineTotal,
    }
  })

  const grandTotal =
    pricingMode === 'inclusive'
      ? round2(Math.max(0, grossSubtotal - effectiveDiscount))
      : round2(taxableAmount + exemptAmount + totalGst)

  const payments = Array.isArray(inv.payments) ? inv.payments : []
  let successfulPaid = 0
  let totalRefunded = 0

  if (payments.length > 0) {
    payments.forEach((p) => {
      const pStatus = String(p.status || 'Success').toLowerCase()
      const amt = Math.max(0, Number(p.amount || 0))
      if (pStatus === 'failed') return
      if (p.type === 'refund') {
        totalRefunded = round2(totalRefunded + amt)
      } else {
        successfulPaid = round2(successfulPaid + amt)
      }
    })
  } else {
    // Legacy invoices without payments array
    successfulPaid = round2(Math.max(0, Number(inv.paidAmount || 0)))
  }

  const netPaid = round2(Math.max(0, successfulPaid - totalRefunded))
  const isCancelled = inv.status === 'Cancelled'
  const balanceDue = isCancelled ? 0 : round2(Math.max(0, grandTotal - netPaid))
  const hasGst = totalGst > 0
  const effectiveGstRate =
    taxableAmount > 0 ? round2((totalGst / taxableAmount) * 100) : 0

  return {
    items: computedItems,
    subtotal: grossSubtotal,
    discount: effectiveDiscount,
    taxableAmount,
    exemptAmount,
    hasGst,
    gstRate: effectiveGstRate,
    supplyType,
    pricingMode,
    cgst,
    sgst,
    igst,
    totalGst,
    grandTotal,
    amountPaid: successfulPaid,
    refunded: totalRefunded,
    netPaid,
    balanceDue,
    isCancelled,
  }
}

/**
 * Derive normalized payment transactions with proportional GST allocation.
 * Guarantees GST is NEVER duplicated across partial/multiple installment payments.
 */
export function buildPaymentTransactions(invoices = []) {
  const txns = []

  invoices.forEach((inv) => {
    const breakdown = calculateInvoiceBreakdown(inv)
    const isCancelled = inv.status === 'Cancelled'
    const payments = Array.isArray(inv.payments) && inv.payments.length > 0
      ? inv.payments
      : Number(inv.paidAmount || 0) > 0
      ? [{
          id: `LEG-${inv.id}`,
          amount: Number(inv.paidAmount || 0),
          method: inv.paymentMethod || 'Cash',
          reference: '',
          date: inv.date,
          type: 'payment',
          status: 'Success',
        }]
      : []

    payments.forEach((p, idx) => {
      const amt = round2(Math.max(0, Number(p.amount || 0)))
      const ratio = breakdown.grandTotal > 0 ? amt / breakdown.grandTotal : 0
      const pStatus = isCancelled && p.type !== 'refund' ? 'Cancelled' : p.status || 'Success'
      const isRefund = p.type === 'refund'

      const allocTaxable = round2(breakdown.taxableAmount * ratio)
      const allocExempt = round2(breakdown.exemptAmount * ratio)
      const allocDiscount = round2(breakdown.discount * ratio)
      const allocGst = round2(breakdown.totalGst * ratio)
      const allocCgst = round2(breakdown.cgst * ratio)
      const allocSgst = round2(breakdown.sgst * ratio)
      const allocIgst = round2(breakdown.igst * ratio)

      txns.push({
        id: p.id || `PAY-${inv.id}-${idx + 1}`,
        invoiceId: inv.id,
        patientId: inv.patientId,
        patientName: inv.patientName,
        department: inv.department || '',
        doctorName: inv.doctorName || '',
        date: p.date || inv.date,
        method: p.method || 'Cash',
        reference: p.reference || '',
        type: isRefund ? 'refund' : 'payment',
        status: isRefund ? 'Refunded' : pStatus,
        hasGst: breakdown.hasGst,
        gstRate: breakdown.gstRate,
        supplyType: breakdown.supplyType,
        pricingMode: breakdown.pricingMode,
        discount: allocDiscount,
        invoiceDiscount: breakdown.discount,
        taxableAmount: allocTaxable,
        exemptAmount: allocExempt,
        cgst: allocCgst,
        sgst: allocSgst,
        igst: allocIgst,
        totalGst: allocGst,
        totalPayment: amt,
        invoiceTotal: breakdown.grandTotal,
        note: p.note || '',
      })
    })
  })

  return txns.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
}

/**
 * Compute consistent Collections & GST Summary from real invoices + actual successful payments.
 */
export function computeCollectionsSummary(invoices = [], transactions = null) {
  const txns = transactions || buildPaymentTransactions(invoices)

  let totalCollectionsWithGst = 0
  let totalTaxableCollected = 0
  let totalExemptCollected = 0
  let totalGstCollected = 0
  let totalCgstCollected = 0
  let totalSgstCollected = 0
  let totalIgstCollected = 0
  let collectionsWithGstTxns = 0
  let collectionsWithoutGstTxns = 0
  let totalRefunds = 0
  let totalGstRefunded = 0

  txns.forEach((t) => {
    if (t.status === 'Failed' || t.status === 'Cancelled') return
    if (t.type === 'refund' || t.status === 'Refunded') {
      totalRefunds = round2(totalRefunds + t.totalPayment)
      totalGstRefunded = round2(totalGstRefunded + t.totalGst)
      return
    }
    if (t.status !== 'Success') return

    totalCollectionsWithGst = round2(totalCollectionsWithGst + t.totalPayment)
    totalTaxableCollected = round2(totalTaxableCollected + t.taxableAmount)
    totalExemptCollected = round2(totalExemptCollected + t.exemptAmount)
    totalGstCollected = round2(totalGstCollected + t.totalGst)
    totalCgstCollected = round2(totalCgstCollected + t.cgst)
    totalSgstCollected = round2(totalSgstCollected + t.sgst)
    totalIgstCollected = round2(totalIgstCollected + t.igst)

    if (t.hasGst) {
      if (t.exemptAmount > 0) {
        // Mixed invoice: split taxable+GST portion from exempt portion accurately
        const gstPortion = round2(t.taxableAmount + t.totalGst)
        const exemptPortion = round2(Math.max(0, t.totalPayment - gstPortion))
        collectionsWithGstTxns = round2(collectionsWithGstTxns + gstPortion)
        collectionsWithoutGstTxns = round2(collectionsWithoutGstTxns + exemptPortion)
      } else {
        collectionsWithGstTxns = round2(collectionsWithGstTxns + t.totalPayment)
      }
    } else {
      collectionsWithoutGstTxns = round2(collectionsWithoutGstTxns + t.totalPayment)
    }
  })

  let totalInvoiced = 0
  let totalOutstanding = 0
  let totalTaxableTurnover = 0
  let totalExemptTurnover = 0
  let totalGstInvoiced = 0
  let totalInclusiveSales = 0
  let totalExclusiveSales = 0

  invoices.forEach((inv) => {
    if (inv.status === 'Cancelled') return
    const b = calculateInvoiceBreakdown(inv)
    totalInvoiced = round2(totalInvoiced + b.grandTotal)
    totalOutstanding = round2(totalOutstanding + b.balanceDue)
    totalTaxableTurnover = round2(totalTaxableTurnover + b.taxableAmount)
    totalExemptTurnover = round2(totalExemptTurnover + b.exemptAmount)
    totalGstInvoiced = round2(totalGstInvoiced + b.totalGst)
    if (b.pricingMode === 'inclusive') {
      totalInclusiveSales = round2(totalInclusiveSales + b.grandTotal)
    } else {
      totalExclusiveSales = round2(totalExclusiveSales + b.grandTotal)
    }
  })

  const netCollections = round2(Math.max(0, totalCollectionsWithGst - totalRefunds))
  const netGstCollected = round2(Math.max(0, totalGstCollected - totalGstRefunded))
  const netProfit = round2(Math.max(0, netCollections - netGstCollected))

  return {
    totalCollectionsWithGst,
    collectionsWithGstTxns,
    collectionsWithoutGstTxns,
    totalTaxableCollected,
    totalExemptCollected,
    totalGstCollected,
    totalGstRefunded,
    netGstCollected,
    totalCgstCollected,
    totalSgstCollected,
    totalIgstCollected,
    totalRefunds,
    netCollections,
    netProfit,
    totalInvoiced,
    totalOutstanding,
    totalTaxableTurnover,
    totalExemptTurnover,
    totalGstInvoiced,
    totalInclusiveSales,
    totalExclusiveSales,
  }
}
