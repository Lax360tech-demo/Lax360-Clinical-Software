export function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatCurrency(amount) {
  const num = Number(amount || 0)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(num)
}

export function generateId(prefix, existingList = [], key = 'id') {
  const maxNum = existingList.reduce((acc, item) => {
    const val = String(item?.[key] || '')
    const match = val.match(/(\d+)$/)
    const n = match ? parseInt(match[1], 10) : 0
    return n > acc ? n : acc
  }, 1000)
  return `${prefix}-${maxNum + 1}`
}

export function calculateBMI(heightCm, weightKg) {
  const h = Number(heightCm) / 100
  const w = Number(weightKg)
  if (!h || !w || h <= 0) return null
  return Number((w / (h * h)).toFixed(1))
}

export function getBmiCategory(bmi) {
  if (bmi == null) return '—'
  if (bmi < 18.5) return 'Underweight'
  if (bmi < 25) return 'Normal'
  if (bmi < 30) return 'Overweight'
  return 'Obese'
}

export function calculateAge(dob) {
  if (!dob) return '—'
  const birth = new Date(dob)
  if (Number.isNaN(birth.getTime())) return '—'
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age
}

export function getInitials(name = '') {
  return name
    .replace(/^Dr\.\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('')
}

export function getStatusVariant(status = '') {
  const s = status.toLowerCase()
  if (['active', 'completed', 'paid', 'available', 'normal', 'verified', 'ready'].includes(s)) {
    return 'success'
  }
  if (['scheduled', 'checked in', 'admitted', 'processing', 'follow-up', 'partial'].includes(s)) {
    return 'info'
  }
  if (['in consultation', 'pending', 'requested', 'busy', 'overdue', 'urgent', 'on leave', 'refunded'].includes(s)) {
    return 'warning'
  }
  if (['cancelled', 'no show', 'critical', 'expired', 'unpaid', 'inactive', 'abnormal', 'failed'].includes(s)) {
    return 'danger'
  }
  return 'neutral'
}

export function exportToCsv(filename, rows) {
  if (!rows || !rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? '').replace(/"/g, '""')
          return `"${val}"`
        })
        .join(',')
    ),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function hasModuleAccess(role, rolePermissions, moduleKey) {
  const perms = rolePermissions[role] || []
  return perms.includes('all') || perms.includes(moduleKey)
}

export function getTodayISO() {
  return new Date().toISOString().split('T')[0]
}

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ')
}
