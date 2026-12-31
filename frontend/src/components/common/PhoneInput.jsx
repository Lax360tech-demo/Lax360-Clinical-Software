import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { COUNTRIES, getCountryByDialCode, validatePhoneForCountry } from '../../constants/countries'

/**
 * Reusable International Phone Number Input
 * - Default country: India (+91)
 * - Displays flag + calling code selector with searchable dropdown
 * - Keeps countryCode and phoneNumber properly separated internally
 * - Validates phone length based on selected country
 */
export function PhoneInput({
  countryCode = '+91',
  phoneNumber = '',
  onCountryCodeChange,
  onPhoneNumberChange,
  required = false,
  disabled = false,
  error,
  placeholder,
  id,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [touched, setTouched] = useState(false)
  const wrapperRef = useRef(null)
  const searchInputRef = useRef(null)

  const selectedCountry = useMemo(() => getCountryByDialCode(countryCode), [countryCode])

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return COUNTRIES
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    )
  }, [search])

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    if (open && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [open])

  const liveValidationError =
    touched && phoneNumber ? validatePhoneForCountry(phoneNumber, selectedCountry.dialCode) : null
  const displayError = error || liveValidationError

  const handleNumberChange = (e) => {
    const digits = e.target.value.replace(/[^\d\s-]/g, '')
    onPhoneNumberChange?.(digits)
  }

  const handleSelectCountry = (country) => {
    onCountryCodeChange?.(country.dialCode)
    setOpen(false)
    setSearch('')
  }

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div
        className={`flex items-stretch rounded-lg border bg-white transition-colors ${
          disabled
            ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed'
            : displayError
            ? 'border-rose-400 focus-within:border-rose-500 focus-within:ring-2 focus-within:ring-rose-500/15'
            : 'border-slate-200 focus-within:border-navy-600 focus-within:ring-2 focus-within:ring-navy-600/10'
        }`}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 px-2.5 py-2 border-r border-slate-200 bg-slate-50/70 hover:bg-slate-100 rounded-l-lg text-xs font-medium text-slate-700 shrink-0 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          aria-label={`Select country code. Current: ${selectedCountry.name} ${selectedCountry.dialCode}`}
        >
          <span className="text-base leading-none" aria-hidden="true">{selectedCountry.flag}</span>
          <span className="tabular-nums font-semibold text-navy-900">{selectedCountry.dialCode}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        <input
          id={id}
          type="tel"
          inputMode="tel"
          disabled={disabled}
          required={required}
          value={phoneNumber}
          onChange={handleNumberChange}
          onBlur={() => setTouched(true)}
          placeholder={placeholder || selectedCountry.example}
          className="w-full min-w-0 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-transparent rounded-r-lg focus:outline-none disabled:text-slate-500"
        />
      </div>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-72 max-w-[90vw] rounded-xl border border-slate-200 bg-white shadow-dropdown z-[120] overflow-hidden animate-fade-in">
          <div className="p-2 border-b border-slate-100 bg-slate-50/60">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code (+91)..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-navy-600 focus:outline-none"
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {filteredCountries.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-slate-400">No countries found</p>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = c.code === selectedCountry.code
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleSelectCountry(c)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                      isSelected ? 'bg-teal-50 text-teal-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-base leading-none shrink-0">{c.flag}</span>
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="tabular-nums text-slate-500 font-mono shrink-0">{c.dialCode}</span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}

      {displayError && (
        <p className="text-[11px] text-rose-600 mt-1">{displayError}</p>
      )}
    </div>
  )
}
