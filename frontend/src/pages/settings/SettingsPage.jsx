import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  Check,
  ImagePlus,
  MapPin,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { ROLES } from '../../constants'
import { validatePhoneForCountry } from '../../constants/countries'
import { DEFAULT_GST_RATES, INDIAN_STATES } from '../../utils/gst'
import { PageHeader, Tabs } from '../../components/common/ui'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { BrandLogo } from '../../components/common/BrandLogo'
import { PhoneInput } from '../../components/common/PhoneInput'

const HOSPITAL_TYPES = [
  'Multi-Specialty Hospital',
  'Super-Specialty Hospital',
  'General Hospital',
  'Specialty Clinic',
  'Diagnostic Center',
  'Nursing Home',
  'Dental & Eye Clinic',
  'Maternity & Childcare Center',
]

const ACCEPTED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml']

export function SettingsPage() {
  const { settings, updateSettings, resetAllDemoData } = useClinicalData()
  const { user, updateUserProfile } = useAuth()
  const { themeId, themes, defaultThemeId, setTheme, resetTheme } = useTheme()
  const toast = useToast()

  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN
  const logoInputRef = useRef(null)

  const [activeTab, setActiveTab] = useState('hospital')
  const [resetOpen, setResetOpen] = useState(false)
  const [logoPreview, setLogoPreview] = useState(settings.logoUrl || '')
  const [primaryCC, setPrimaryCC] = useState(settings.primaryCountryCode || '+91')
  const [primaryPhone, setPrimaryPhone] = useState(settings.primaryPhone || '')
  const [altCC, setAltCC] = useState(settings.altCountryCode || '+91')
  const [altPhone, setAltPhone] = useState(settings.altPhone || '')
  const [gstForm, setGstForm] = useState({
    gstEnabled: settings.gstEnabled !== false,
    gstin: settings.gstin || '',
    gstState: settings.gstState || 'Tamil Nadu',
    gstRegistrationType: settings.gstRegistrationType || 'Regular',
    defaultTaxMode: settings.defaultTaxMode || 'exclusive',
    defaultGstRate: Number(settings.defaultGstRate ?? 0),
    availableGstRates: Array.isArray(settings.availableGstRates) ? settings.availableGstRates : DEFAULT_GST_RATES,
    defaultServiceTaxClass: settings.defaultServiceTaxClass || 'Exempt',
  })

  const toggleGstRate = (rate) => {
    setGstForm((prev) => {
      const exists = prev.availableGstRates.includes(rate)
      if (exists && prev.availableGstRates.length === 1) return prev
      const next = exists
        ? prev.availableGstRates.filter((r) => r !== rate)
        : [...prev.availableGstRates, rate].sort((a, b) => a - b)
      return { ...prev, availableGstRates: next }
    })
  }

  const handleSaveGst = (e) => {
    e.preventDefault()
    if (!isSuperAdmin) {
      toast.error('Only Super Admin can modify GST settings.')
      return
    }
    const cleanGstin = gstForm.gstin.trim().toUpperCase()
    if (cleanGstin && !/^[0-9A-Z]{15}$/.test(cleanGstin)) {
      toast.error('Hospital GSTIN must be a valid 15-character alphanumeric identifier.')
      return
    }
    updateSettings({ ...gstForm, gstin: cleanGstin })
    toast.success('GST settings saved. Applies only to newly created invoices.')
  }

  const hospForm = useForm({ defaultValues: settings })
  const profileForm = useForm({
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      department: user?.department || '',
    },
  })

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      toast.error('Please upload a PNG, JPG, JPEG, or SVG image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo file must be smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      setLogoPreview(dataUrl)
      updateSettings({ logoUrl: dataUrl })
      toast.success('Hospital logo uploaded and applied across the app.')
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveLogo = () => {
    setLogoPreview('')
    updateSettings({ logoUrl: '' })
    if (logoInputRef.current) logoInputRef.current.value = ''
    toast.info('Hospital logo removed. Reverted to default LAX360 emblem.')
  }

  const onSaveHospital = (data) => {
    if (!isSuperAdmin) {
      toast.error('Only Super Admin can update hospital profile details.')
      return
    }
    const pErr = validatePhoneForCountry(primaryPhone, primaryCC)
    if (pErr) {
      toast.error(`Primary contact: ${pErr}`)
      return
    }
    const aErr = validatePhoneForCountry(altPhone, altCC)
    if (aErr) {
      toast.error(`Alternative contact: ${aErr}`)
      return
    }
    updateSettings({
      ...data,
      logoUrl: logoPreview,
      primaryCountryCode: primaryCC,
      primaryPhone,
      altCountryCode: altCC,
      altPhone,
    })
    toast.success('Hospital profile saved and updated across the application.')
  }

  const onSaveProfile = (data) => {
    updateUserProfile(data)
    toast.success('Profile preferences updated.')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Settings"
        subtitle="Hospital profile management, logo branding, 15 global color themes, and preferences"
        actions={
          isSuperAdmin ? (
            <button onClick={() => setResetOpen(true)} className="btn-secondary text-rose-600 border-rose-200 hover:bg-rose-50">
              <RotateCcw className="w-4 h-4" /> Reset App Data
            </button>
          ) : null
        }
      />

      <div className="card overflow-hidden">
        <div className="px-4 pt-1">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'hospital', label: 'Hospital Profile & Branding' },
              { id: 'gst', label: 'GST Settings' },
              { id: 'themes', label: 'Color Themes', count: themes.length },
              { id: 'notifications', label: 'Notification Preferences' },
              { id: 'profile', label: 'My Profile' },
            ]}
          />
        </div>

        <div className="p-6">
          {/* HOSPITAL PROFILE TAB */}
          {activeTab === 'hospital' && (
            <form onSubmit={hospForm.handleSubmit(onSaveHospital)} className="space-y-6 max-w-4xl">
              {!isSuperAdmin && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Read-only mode. Only <strong>Super Admin</strong> is authorized to modify hospital profile details and logo.
                  </span>
                </div>
              )}

              {/* Logo Management Card */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-sm">
                    <BrandLogo
                      size="lg"
                      logoUrl={logoPreview}
                      hospitalName={hospForm.watch('hospitalName')}
                    />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Hospital Logo</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      PNG, JPG, JPEG, or SVG (max 2 MB). Shown in sidebar, invoices, and reports.
                    </p>
                  </div>
                </div>

                {isSuperAdmin && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="btn-secondary text-xs py-2"
                    >
                      <ImagePlus className="w-4 h-4" />
                      {logoPreview ? 'Change Logo' : 'Upload Logo'}
                    </button>
                    {logoPreview && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="btn-ghost text-xs py-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" /> Remove
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Hospital Details */}
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Hospital Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="label-text">Hospital / Facility Name *</label>
                    <input
                      className="input-field"
                      disabled={!isSuperAdmin}
                      {...hospForm.register('hospitalName', { required: 'Hospital name is required' })}
                      placeholder="e.g. City Care Multi-Specialty Hospital"
                    />
                  </div>
                  <div>
                    <label className="label-text">Short Brand Name</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('shortName')} placeholder="e.g. City Care" />
                  </div>
                  <div>
                    <label className="label-text">Hospital Registration Number</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('registrationNumber')} placeholder="e.g. REG/IN/2025/00412" />
                  </div>
                  <div>
                    <label className="label-text">Hospital Type</label>
                    <select className="select-field" disabled={!isSuperAdmin} {...hospForm.register('hospitalType')}>
                      {HOSPITAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Hospital Email</label>
                    <input type="email" className="input-field" disabled={!isSuperAdmin} {...hospForm.register('email')} placeholder="contact@hospital.org" />
                  </div>
                  <div>
                    <label className="label-text">Primary Contact Number</label>
                    <PhoneInput
                      countryCode={primaryCC}
                      phoneNumber={primaryPhone}
                      onCountryCodeChange={setPrimaryCC}
                      onPhoneNumberChange={setPrimaryPhone}
                      disabled={!isSuperAdmin}
                    />
                  </div>
                  <div>
                    <label className="label-text">Alternative Contact Number</label>
                    <PhoneInput
                      countryCode={altCC}
                      phoneNumber={altPhone}
                      onCountryCodeChange={setAltCC}
                      onPhoneNumberChange={setAltPhone}
                      disabled={!isSuperAdmin}
                    />
                  </div>
                  <div>
                    <label className="label-text">Website</label>
                    <input type="url" className="input-field" disabled={!isSuperAdmin} {...hospForm.register('website')} placeholder="https://www.hospital.org" />
                  </div>
                  <div>
                    <label className="label-text">Facility Code</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('facilityCode')} placeholder="e.g. LAX-01" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">Tagline</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('tagline')} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">Hospital Description</label>
                    <textarea
                      rows={3}
                      className="input-field"
                      disabled={!isSuperAdmin}
                      {...hospForm.register('description')}
                      placeholder="Brief overview of clinical services, accreditations, and specialties..."
                    />
                  </div>
                </div>
              </div>

              {/* Address & Location */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Address & Location
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="label-text">Address Line 1</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('addressLine1')} placeholder="Street address, building name" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">Address Line 2</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('addressLine2')} placeholder="Landmark, area, locality" />
                  </div>
                  <div>
                    <label className="label-text">City</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('city')} placeholder="e.g. Mumbai" />
                  </div>
                  <div>
                    <label className="label-text">State</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('state')} placeholder="e.g. Maharashtra" />
                  </div>
                  <div>
                    <label className="label-text">Country</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('country')} placeholder="India" />
                  </div>
                  <div>
                    <label className="label-text">PIN Code</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('pinCode')} placeholder="e.g. 400001" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">Google Maps Location / Coordinates</label>
                    <input className="input-field" disabled={!isSuperAdmin} {...hospForm.register('mapLocation')} placeholder="e.g. https://maps.google.com/... or 19.0760, 72.8777" />
                  </div>
                </div>
              </div>

              {/* Regional Preferences */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div>
                  <label className="label-text">Timezone</label>
                  <select className="select-field" disabled={!isSuperAdmin} {...hospForm.register('timezone')}>
                    <option>UTC+05:30 (IST)</option>
                    <option>UTC-05:00 (Eastern Time)</option>
                    <option>UTC+00:00 (GMT)</option>
                    <option>UTC-08:00 (Pacific Time)</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Display Currency</label>
                  <select className="select-field" disabled={!isSuperAdmin} {...hospForm.register('currency')}>
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              {isSuperAdmin && (
                <div className="pt-2">
                  <button type="submit" className="btn-primary">
                    <Save className="w-4 h-4" /> Save Hospital Profile
                  </button>
                </div>
              )}
            </form>
          )}

          {/* GST SETTINGS TAB */}
          {activeTab === 'gst' && (
            <form onSubmit={handleSaveGst} className="space-y-6 max-w-3xl">
              {!isSuperAdmin && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Read-only mode. Only <strong>Super Admin</strong> is authorized to modify GST settings.</span>
                </div>
              )}

              <div className="rounded-xl bg-navy-50/70 border border-navy-200/70 px-4 py-3 text-xs text-navy-900">
                <strong>Historical Data Protection:</strong> Changes to GST settings apply only to newly created invoices. Previously issued invoices strictly preserve their original tax calculations and amounts.
              </div>

              <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50">
                <div>
                  <p className="text-sm font-semibold text-navy-900">Enable GST Billing</p>
                  <p className="text-xs text-slate-500 mt-0.5">Show GST rates, CGST/SGST/IGST splits, and GSTIN options during bill generation.</p>
                </div>
                <input
                  type="checkbox"
                  disabled={!isSuperAdmin}
                  checked={gstForm.gstEnabled}
                  onChange={(e) => setGstForm((g) => ({ ...g, gstEnabled: e.target.checked }))}
                  className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Hospital GSTIN (15 characters)</label>
                  <input
                    className="input-field uppercase font-mono"
                    maxLength={15}
                    disabled={!isSuperAdmin}
                    value={gstForm.gstin}
                    onChange={(e) => setGstForm((g) => ({ ...g, gstin: e.target.value.toUpperCase() }))}
                    placeholder="Enter 15-character GSTIN"
                  />
                </div>
                <div>
                  <label className="label-text">Hospital State</label>
                  <select
                    className="select-field"
                    disabled={!isSuperAdmin}
                    value={gstForm.gstState}
                    onChange={(e) => setGstForm((g) => ({ ...g, gstState: e.target.value }))}
                  >
                    {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-text">Registration Type</label>
                  <select
                    className="select-field"
                    disabled={!isSuperAdmin}
                    value={gstForm.gstRegistrationType}
                    onChange={(e) => setGstForm((g) => ({ ...g, gstRegistrationType: e.target.value }))}
                  >
                    <option value="Regular">Regular</option>
                    <option value="Composition">Composition</option>
                    <option value="Unregistered / Exempt">Unregistered / Exempt</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Default Tax Calculation Mode</label>
                  <select
                    className="select-field"
                    disabled={!isSuperAdmin}
                    value={gstForm.defaultTaxMode}
                    onChange={(e) => setGstForm((g) => ({ ...g, defaultTaxMode: e.target.value }))}
                  >
                    <option value="exclusive">GST-Exclusive (Add GST on top)</option>
                    <option value="inclusive">GST-Inclusive (Included in price)</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Default Service Tax Classification</label>
                  <select
                    className="select-field"
                    disabled={!isSuperAdmin}
                    value={gstForm.defaultServiceTaxClass}
                    onChange={(e) => setGstForm((g) => ({ ...g, defaultServiceTaxClass: e.target.value }))}
                  >
                    <option value="Exempt">GST-Exempt (Default for core clinical care)</option>
                    <option value="Taxable">Taxable</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Default GST Rate (%)</label>
                  <select
                    className="select-field"
                    disabled={!isSuperAdmin}
                    value={gstForm.defaultGstRate}
                    onChange={(e) => setGstForm((g) => ({ ...g, defaultGstRate: Number(e.target.value) }))}
                  >
                    {gstForm.availableGstRates.map((r) => (
                      <option key={r} value={r}>{r === 0 ? '0% (Exempt)' : `${r}%`}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label-text">Available GST Rate Slabs</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {DEFAULT_GST_RATES.map((rate) => {
                    const active = gstForm.availableGstRates.includes(rate)
                    return (
                      <button
                        key={rate}
                        type="button"
                        disabled={!isSuperAdmin}
                        onClick={() => toggleGstRate(rate)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                        }`}
                      >
                        {rate === 0 ? '0% (Exempt)' : `${rate}%`}
                      </button>
                    )
                  })}
                </div>
              </div>

              {isSuperAdmin && (
                <button type="submit" className="btn-primary">
                  <Save className="w-4 h-4" /> Save GST Settings
                </button>
              )}
            </form>
          )}

          {/* 15 COLOR THEMES TAB */}
          {activeTab === 'themes' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-2">
                    <Palette className="w-4 h-4 text-teal-600" />
                    Application Color Themes ({themes.length})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select any theme to update primary colors, navigation, buttons, highlights, and charts globally across LAX360 Clinical.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetTheme()
                    toast.success('Reset theme to default (Ocean Blue).')
                  }}
                  disabled={themeId === defaultThemeId}
                  className="btn-secondary text-xs disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset to Default
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
                {themes.map((t) => {
                  const selected = themeId === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id)
                        toast.success(`Applied "${t.name}" theme globally.`)
                      }}
                      className={`group text-left rounded-xl border-2 p-3.5 transition-all bg-white hover:shadow-md ${
                        selected
                          ? 'border-navy-900 shadow-sm ring-2 ring-navy-600/15'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Mini UI Preview Bar */}
                      <div
                        className="rounded-lg overflow-hidden border border-slate-200/70 mb-3"
                        style={{ backgroundColor: t.canvas }}
                      >
                        <div className="h-5 flex items-center justify-between px-2" style={{ backgroundColor: t.swatch.primary }}>
                          <span className="w-8 h-1.5 rounded-full bg-white/80" />
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.swatch.accent }} />
                        </div>
                        <div className="p-2 flex items-center gap-1.5">
                          <span className="h-5 w-10 rounded" style={{ backgroundColor: t.swatch.primary }} />
                          <span className="h-5 w-10 rounded" style={{ backgroundColor: t.swatch.accent }} />
                          <span className="h-5 flex-1 rounded" style={{ backgroundColor: t.swatch.secondary, opacity: 0.25 }} />
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-900 truncate flex items-center gap-1.5">
                            {t.name}
                            {t.isDefault && (
                              <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                                Default
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2 leading-snug">{t.description}</p>
                        </div>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-navy-900 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      {/* Color Swatch Dots */}
                      <div className="flex items-center gap-1.5 mt-3">
                        <span className="w-4 h-4 rounded-full border border-white shadow-sm" style={{ backgroundColor: t.swatch.primary }} title="Primary" />
                        <span className="w-4 h-4 rounded-full border border-white shadow-sm" style={{ backgroundColor: t.swatch.secondary }} title="Secondary" />
                        <span className="w-4 h-4 rounded-full border border-white shadow-sm" style={{ backgroundColor: t.swatch.accent }} title="Accent" />
                        <span className="w-4 h-4 rounded-full border border-slate-200 shadow-sm" style={{ backgroundColor: t.swatch.light }} title="Surface" />
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* NOTIFICATION PREFERENCES TAB */}
          {activeTab === 'notifications' && (
            <div className="space-y-3 max-w-2xl">
              {[
                { key: 'enableAppointmentReminders', label: 'Appointment Reminders', desc: 'Alert reception and physicians when patients check in.' },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50">
                  <div>
                    <p className="text-sm font-medium text-navy-900">{item.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={(e) => {
                      updateSettings({ [item.key]: e.target.checked })
                      toast.info('Preference saved.')
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                </label>
              ))}
            </div>
          )}

          {/* MY PROFILE TAB */}
          {activeTab === 'profile' && (
            <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4 max-w-lg">
              <div>
                <label className="label-text">Display Name</label>
                <input className="input-field" {...profileForm.register('name', { required: true })} />
              </div>
              <div>
                <label className="label-text">Email Address</label>
                <input type="email" className="input-field" {...profileForm.register('email', { required: true })} />
              </div>
              <div>
                <label className="label-text">Department</label>
                <input className="input-field" {...profileForm.register('department')} />
              </div>
              <div>
                <label className="label-text">Current Role</label>
                <input className="input-field" value={user?.role || ''} disabled />
              </div>
              <button type="submit" className="btn-primary">
                <Save className="w-4 h-4" /> Update Profile
              </button>
            </form>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetAllDemoData()
          setLogoPreview('')
          toast.success('All clinical data has been reset.')
        }}
        title="Reset All Data"
        message="This will clear and reset all patients, appointments, vitals, prescriptions, invoices, and settings to their initial state."
        confirmLabel="Reset Data"
      />
    </div>
  )
}
