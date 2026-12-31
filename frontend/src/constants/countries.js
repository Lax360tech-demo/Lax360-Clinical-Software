// International countries list for phone number selector
// Default country: India (+91)
export const DEFAULT_COUNTRY_CODE = 'IN'

export const COUNTRIES = [
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', minLen: 10, maxLen: 10, example: '9876543210' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', minLen: 10, maxLen: 10, example: '5551234567' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', minLen: 10, maxLen: 11, example: '7911123456' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', minLen: 9, maxLen: 9, example: '501234567' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', minLen: 8, maxLen: 8, example: '81234567' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', minLen: 9, maxLen: 9, example: '412345678' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', minLen: 10, maxLen: 10, example: '4165550199' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', minLen: 9, maxLen: 9, example: '512345678' },
  { code: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦', minLen: 8, maxLen: 8, example: '55123456' },
  { code: 'KW', name: 'Kuwait', dialCode: '+965', flag: '🇰🇼', minLen: 8, maxLen: 8, example: '51234567' },
  { code: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲', minLen: 8, maxLen: 8, example: '91234567' },
  { code: 'BH', name: 'Bahrain', dialCode: '+973', flag: '🇧🇭', minLen: 8, maxLen: 8, example: '36123456' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', minLen: 10, maxLen: 10, example: '1712345678' },
  { code: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', minLen: 9, maxLen: 9, example: '712345678' },
  { code: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', minLen: 10, maxLen: 10, example: '9841234567' },
  { code: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', minLen: 10, maxLen: 10, example: '3001234567' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', minLen: 9, maxLen: 10, example: '123456789' },
  { code: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', minLen: 9, maxLen: 12, example: '81234567890' },
  { code: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', minLen: 10, maxLen: 10, example: '9171234567' },
  { code: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', minLen: 9, maxLen: 9, example: '812345678' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', minLen: 10, maxLen: 10, example: '9012345678' },
  { code: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', minLen: 9, maxLen: 10, example: '1012345678' },
  { code: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳', minLen: 11, maxLen: 11, example: '13812345678' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', minLen: 10, maxLen: 11, example: '15123456789' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', minLen: 9, maxLen: 9, example: '612345678' },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', minLen: 9, maxLen: 10, example: '3123456789' },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', minLen: 9, maxLen: 9, example: '612345678' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', minLen: 9, maxLen: 9, example: '612345678' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', minLen: 9, maxLen: 9, example: '781234567' },
  { code: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', minLen: 9, maxLen: 9, example: '701234567' },
  { code: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', minLen: 9, maxLen: 9, example: '851234567' },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', minLen: 8, maxLen: 10, example: '211234567' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', minLen: 9, maxLen: 9, example: '821234567' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', minLen: 10, maxLen: 10, example: '8021234567' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', minLen: 9, maxLen: 9, example: '712345678' },
  { code: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', minLen: 10, maxLen: 10, example: '1001234567' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', minLen: 10, maxLen: 11, example: '11912345678' },
  { code: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', minLen: 10, maxLen: 10, example: '5512345678' },
  { code: 'RU', name: 'Russia', dialCode: '+7', flag: '🇷🇺', minLen: 10, maxLen: 10, example: '9123456789' },
  { code: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', minLen: 10, maxLen: 10, example: '5012345678' },
]

export function getCountryByCode(code) {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0]
}

export function getCountryByDialCode(dialCode) {
  if (!dialCode) return COUNTRIES[0]
  const normalized = String(dialCode).startsWith('+') ? String(dialCode) : `+${dialCode}`
  return COUNTRIES.find((c) => c.dialCode === normalized) || COUNTRIES[0]
}

export function parsePhoneNumber(fullPhone = '', fallbackDialCode = '+91') {
  const raw = String(fullPhone || '').trim()
  if (!raw) return { countryCode: getCountryByDialCode(fallbackDialCode).dialCode, phoneNumber: '' }
  if (raw.startsWith('+')) {
    // Match longest dial code first
    const sorted = [...COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length)
    for (const c of sorted) {
      if (raw.startsWith(c.dialCode)) {
        const rest = raw.slice(c.dialCode.length).replace(/[^\d]/g, '')
        return { countryCode: c.dialCode, phoneNumber: rest }
      }
    }
  }
  return { countryCode: fallbackDialCode, phoneNumber: raw.replace(/[^\d]/g, '') }
}

export function formatPhoneDisplay(phoneNumber, countryCode = '+91') {
  const num = String(phoneNumber || '').trim()
  if (!num) return '—'
  if (num.startsWith('+')) return num
  const code = String(countryCode || '+91').trim()
  return `${code.startsWith('+') ? code : `+${code}`} ${num}`
}

export function validatePhoneForCountry(phoneNumber, dialCode = '+91') {
  const digits = String(phoneNumber || '').replace(/\D/g, '')
  if (!digits) return null // handled by required check if needed
  const country = getCountryByDialCode(dialCode)
  if (digits.length < country.minLen || digits.length > country.maxLen) {
    if (country.minLen === country.maxLen) {
      return `Enter a valid ${country.minLen}-digit ${country.name} phone number.`
    }
    return `Enter a valid ${country.minLen}-${country.maxLen} digit ${country.name} phone number.`
  }
  return null
}
