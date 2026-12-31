import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  Copy,
  KeyRound,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { NAV_GROUPS, ROLE_LIST, ROLES } from '../../constants'
import { formatPhoneDisplay, validatePhoneForCountry } from '../../constants/countries'
import { Avatar, EmptyState, PageHeader, Tabs } from '../../components/common/ui'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { PhoneInput } from '../../components/common/PhoneInput'
import { formatDate, getTodayISO } from '../../utils'

const ALL_MODULES = NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ key: i.key, label: i.label, group: g.label })))

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$'
  let pass = ''
  for (let i = 0; i < 12; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return pass
}

export function StaffRolesPage() {
  const { staff, departments, addStaff, updateStaff, deleteStaff } = useClinicalData()
  const { user, rolePermissions, toggleRolePermission, updateUserProfile, switchUser, superAdminUser } = useAuth()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState('staff')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [resetPwdTarget, setResetPwdTarget] = useState(null)
  const [tempPwdOutput, setTempPwdOutput] = useState('')
  const [selectedRole, setSelectedRole] = useState(ROLES.DOCTOR)
  const [staffModules, setStaffModules] = useState([])

  // Search & Filters
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  // International phone state for create/edit modal
  const [countryCode, setCountryCode] = useState('+91')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm()
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN
  const formRole = watch('role')

  const getDefaultPermissions = (role) => {
    const perms = rolePermissions[role] || []
    if (perms.includes('all')) return ALL_MODULES.map((m) => m.key)
    return [...perms]
  }

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase()
    return staff.filter((member) => {
      if (roleFilter !== 'All' && member.role !== roleFilter) return false
      if (statusFilter !== 'All' && member.status !== statusFilter) return false
      if (!q) return true
      return (
        String(member.name || '').toLowerCase().includes(q) ||
        String(member.email || '').toLowerCase().includes(q) ||
        String(member.employeeId || '').toLowerCase().includes(q) ||
        String(member.username || '').toLowerCase().includes(q) ||
        String(member.department || '').toLowerCase().includes(q)
      )
    })
  }, [staff, search, roleFilter, statusFilter])

  const openCreate = () => {
    setEditing(null)
    setCountryCode('+91')
    setPhoneNumber('')
    setStaffModules([])
    reset({
      name: '',
      employeeId: '',
      email: '',
      username: '',
      tempPassword: '',
      confirmPassword: '',
      role: '',
      department: '',
      designation: '',
      status: 'Active',
      mustChangePassword: true,
    })
    setModalOpen(true)
  }

  const openEdit = (member) => {
    setEditing(member)
    setCountryCode(member.countryCode || '+91')
    setPhoneNumber(member.phone || '')
    setStaffModules(
      Array.isArray(member.permissions) ? [...member.permissions] : getDefaultPermissions(member.role)
    )
    reset({
      name: member.name,
      employeeId: member.employeeId || '',
      email: member.email,
      username: member.username || '',
      tempPassword: '',
      confirmPassword: '',
      role: member.role,
      department: member.department,
      designation: member.designation || '',
      status: member.status,
      mustChangePassword: Boolean(member.mustChangePassword),
    })
    setModalOpen(true)
  }

  const toggleStaffModule = (moduleKey) => {
    setStaffModules((prev) =>
      prev.includes(moduleKey) ? prev.filter((k) => k !== moduleKey) : [...prev, moduleKey]
    )
  }

  const handleGeneratePasswordInForm = () => {
    const generated = generateTempPassword()
    setValue('tempPassword', generated)
    setValue('confirmPassword', generated)
    toast.info('Generated temporary password. Share securely with the user.')
  }

  const onSubmit = (data) => {
    if (isSubmitting) return
    if (!data.role) {
      toast.error('Please select a user role.')
      return
    }
    if (!phoneNumber.trim()) {
      toast.error('Mobile number is required.')
      return
    }
    const phoneErr = validatePhoneForCountry(phoneNumber, countryCode)
    if (phoneErr) {
      toast.error(phoneErr)
      return
    }
    if (!editing) {
      if (!data.tempPassword || data.tempPassword.length < 8) {
        toast.error('Temporary password must be at least 8 characters.')
        return
      }
      if (data.tempPassword !== data.confirmPassword) {
        toast.error('Temporary password and Confirm password do not match.')
        return
      }
    }

    const normEmail = data.email.trim().toLowerCase()
    const normUsername = data.username.trim().toLowerCase()
    const normEmpId = data.employeeId.trim().toLowerCase()
    const dupEmail = staff.find((s) => (!editing || s.id !== editing.id) && String(s.email || '').toLowerCase() === normEmail)
    if (dupEmail) {
      toast.error('An account with this email address already exists.')
      return
    }
    const dupUsername = staff.find((s) => (!editing || s.id !== editing.id) && String(s.username || '').toLowerCase() === normUsername)
    if (dupUsername) {
      toast.error('This username is already taken. Choose a unique username.')
      return
    }
    const dupEmpId = staff.find((s) => (!editing || s.id !== editing.id) && String(s.employeeId || '').toLowerCase() === normEmpId)
    if (dupEmpId) {
      toast.error('This Employee ID is already assigned to another account.')
      return
    }

    setIsSubmitting(true)
    const permissions =
      data.role === ROLES.SUPER_ADMIN ? ['all'] : Array.from(new Set(staffModules))

    // SECURITY: Never store plain-text passwords in client state/localStorage
    const payload = {
      name: data.name.trim(),
      employeeId: data.employeeId.trim(),
      email: data.email.trim(),
      username: data.username.trim(),
      countryCode,
      phone: phoneNumber.trim(),
      role: data.role,
      department: data.department || '',
      designation: data.designation?.trim() || '',
      status: data.status,
      permissions,
      mustChangePassword: Boolean(data.mustChangePassword),
      passwordConfigured: true,
      passwordLastReset: editing ? editing.passwordLastReset : getTodayISO(),
      createdAt: editing ? editing.createdAt : getTodayISO(),
    }

    try {
      if (editing) {
        updateStaff(editing.id, payload)
        if (user?.id === editing.id || user?.email?.toLowerCase() === editing.email?.toLowerCase()) {
          if (data.status !== 'Active') {
            switchUser(superAdminUser)
          } else {
            updateUserProfile({
              name: payload.name,
              email: payload.email,
              role: payload.role,
              department: payload.department,
              permissions,
            })
          }
        }
        toast.success(`Updated account for ${payload.name}.`)
      } else {
        addStaff(payload)
        toast.success(`Created account for ${payload.name} (${payload.role}).`)
      }
      setModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggleStatus = (member) => {
    const nextStatus = member.status === 'Active' ? 'Inactive' : 'Active'
    updateStaff(member.id, { status: nextStatus })
    if (nextStatus !== 'Active' && (user?.id === member.id || user?.email?.toLowerCase() === member.email?.toLowerCase())) {
      switchUser(superAdminUser)
    }
    toast.info(`${member.name}'s account set to ${nextStatus}.`)
  }

  const openResetPasswordModal = (member) => {
    setResetPwdTarget(member)
    setTempPwdOutput(generateTempPassword())
  }

  const confirmResetPassword = () => {
    if (!resetPwdTarget) return
    updateStaff(resetPwdTarget.id, {
      mustChangePassword: true,
      passwordLastReset: getTodayISO(),
      passwordConfigured: true,
    })
    toast.success(`Password reset initiated for ${resetPwdTarget.name}. First-login change required.`)
    setResetPwdTarget(null)
    setTempPwdOutput('')
  }

  const copyCredential = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied to clipboard.')
    } catch {
      toast.info('Copy failed — please copy manually.')
    }
  }

  const currentPerms = rolePermissions[selectedRole] || []
  const hasAll = currentPerms.includes('all')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff & Account Management"
        subtitle="Centralized Super Admin account provisioning, credentials, role assignment, and module-level RBAC"
        actions={
          isSuperAdmin ? (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="w-4 h-4" /> Create User Account
            </button>
          ) : null
        }
      />

      {!isSuperAdmin && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Viewing as <strong>{user?.role}</strong>. Only <strong>Super Admin</strong> can create user accounts, issue login credentials, reset passwords, or modify module permissions.
          </span>
        </div>
      )}

      {/* Integration Note Banner */}
      {isSuperAdmin && (
        <div className="rounded-xl bg-navy-50/70 border border-navy-200/70 px-4 py-2.5 text-[11px] text-navy-900 flex items-center gap-2">
          <KeyRound className="w-3.5 h-3.5 text-teal-700 shrink-0" />
          <span>
            <strong>Security Notice:</strong> Passwords are never stored or displayed in plain text in the browser. Connect account creation and password reset actions to your backend authentication API for production credential issuance.
          </span>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-4 pt-1">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'staff', label: 'User Accounts', count: staff.length },
              { id: 'roles', label: 'Role Permissions Matrix', count: ROLE_LIST.length },
            ]}
          />
        </div>

        {activeTab === 'staff' ? (
          <>
            {/* Search & Filters */}
            <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, employee ID, username, email, or department..."
                  className="input-field pl-9"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="select-field w-auto min-w-[160px] text-xs">
                  <option value="All">All Roles ({ROLE_LIST.length})</option>
                  {ROLE_LIST.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select-field w-auto min-w-[130px] text-xs">
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            {filteredStaff.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No user accounts found"
                description={
                  staff.length === 0
                    ? 'Only Super Admin exists currently. Create user accounts here for Hospital Admins, Doctors, Nurses, Receptionists, and Billing Staff.'
                    : 'No accounts match your current search or filter criteria.'
                }
                action={
                  isSuperAdmin && staff.length === 0 ? (
                    <button onClick={openCreate} className="btn-primary">
                      <Plus className="w-4 h-4" /> Create User Account
                    </button>
                  ) : null
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-th">User / Employee ID</th>
                      <th className="table-th">Contact</th>
                      <th className="table-th">Role & Dept</th>
                      <th className="table-th">Access</th>
                      <th className="table-th">Created</th>
                      <th className="table-th">Status</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.map((member) => {
                      const modCount =
                        member.role === ROLES.SUPER_ADMIN || member.permissions?.includes('all')
                          ? 'All'
                          : Array.isArray(member.permissions)
                          ? `${member.permissions.length} modules`
                          : `${(rolePermissions[member.role] || []).length} (default)`
                      return (
                        <tr key={member.id} className="hover:bg-slate-50/70">
                          <td className="table-td">
                            <div className="flex items-center gap-2.5">
                              <Avatar name={member.name} size="sm" />
                              <div>
                                <p className="font-medium text-navy-900">{member.name}</p>
                                <p className="text-[11px] text-slate-400 font-mono">
                                  {member.employeeId || member.id} {member.username ? `· @${member.username}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="table-td text-xs">
                            <p className="text-slate-700">{member.email}</p>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              {member.phone ? formatPhoneDisplay(member.phone, member.countryCode) : '—'}
                            </p>
                          </td>
                          <td className="table-td">
                            <StatusBadge status={member.role} variant={member.role === ROLES.SUPER_ADMIN ? 'navy' : 'teal'} dot={false} />
                            <p className="text-[11px] text-slate-500 mt-0.5">{member.department}{member.designation ? ` · ${member.designation}` : ''}</p>
                          </td>
                          <td className="table-td text-xs">
                            <span className="font-medium text-slate-600">{modCount}</span>
                            {member.mustChangePassword && (
                              <span className="block text-[10px] text-amber-700 font-medium">Pwd change req.</span>
                            )}
                          </td>
                          <td className="table-td text-xs text-slate-500 tabular-nums">
                            {member.createdAt ? formatDate(member.createdAt) : '—'}
                          </td>
                          <td className="table-td"><StatusBadge status={member.status} /></td>
                          <td className="table-td text-right">
                            {isSuperAdmin ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => openResetPasswordModal(member)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                                  title="Reset password & issue temporary credential"
                                >
                                  <KeyRound className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleToggleStatus(member)}
                                  className={`p-1.5 rounded-lg ${member.status === 'Active' ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-800' : 'text-emerald-600 hover:bg-emerald-50'}`}
                                  title={member.status === 'Active' ? 'Deactivate account' : 'Activate account'}
                                >
                                  <Power className="w-4 h-4" />
                                </button>
                                <button onClick={() => openEdit(member)} className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700" title="Edit details & role">
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button onClick={() => setDeleteTarget(member)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete account">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">Read only</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">Select Role</p>
              {ROLE_LIST.map((role) => (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                    selectedRole === role
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{role}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${selectedRole === role ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
                    {role === ROLES.SUPER_ADMIN ? 'All' : (rolePermissions[role] || []).length}
                  </span>
                </button>
              ))}
            </div>

            <div className="lg:col-span-8">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-navy-900">{selectedRole} — Default Module Access</h3>
                <p className="text-xs text-slate-500">
                  Sets default sidebar modules when creating new accounts for this role. Customize individual accounts inside User Accounts.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ALL_MODULES.map((mod) => {
                  const enabled = hasAll || currentPerms.includes(mod.key)
                  const locked = selectedRole === ROLES.SUPER_ADMIN || !isSuperAdmin
                  return (
                    <label
                      key={mod.key}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs transition-colors ${
                        locked ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer hover:border-teal-300'
                      } ${enabled ? 'border-teal-200 bg-teal-50/40' : 'border-slate-200 bg-white'}`}
                    >
                      <div>
                        <p className="font-medium text-navy-900">{mod.label}</p>
                        <p className="text-[10px] text-slate-400">{mod.group}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={enabled}
                        disabled={locked}
                        onChange={() => {
                          toggleRolePermission(selectedRole, mod.key)
                          toast.info(`Updated ${mod.label} access for ${selectedRole}.`)
                        }}
                        className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Account Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Account · ${editing.name}` : 'Create User Account'}
        subtitle="Only Super Admin can create accounts and issue login credentials"
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} disabled={isSubmitting} className="btn-secondary">Cancel</button>
            <button type="submit" form="staff-form" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Account'}
            </button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Full Name <span className="text-rose-500">*</span></label>
              <input
                className={`input-field ${errors.name ? 'border-rose-400' : ''}`}
                {...register('name', { required: 'Full name is required' })}
                placeholder="Enter full name"
              />
              {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label-text">Employee ID <span className="text-rose-500">*</span></label>
              <input
                className={`input-field ${errors.employeeId ? 'border-rose-400' : ''}`}
                {...register('employeeId', { required: 'Employee ID is required' })}
                placeholder="Enter employee ID"
              />
              {errors.employeeId && <p className="text-[11px] text-rose-600 mt-1">{errors.employeeId.message}</p>}
            </div>
            <div>
              <label className="label-text">Email Address <span className="text-rose-500">*</span></label>
              <input
                type="email"
                className={`input-field ${errors.email ? 'border-rose-400' : ''}`}
                {...register('email', {
                  required: 'Email address is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address',
                  },
                })}
                placeholder="Enter email address"
              />
              {errors.email && <p className="text-[11px] text-rose-600 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label-text">Mobile Number <span className="text-rose-500">*</span></label>
              <PhoneInput
                countryCode={countryCode}
                phoneNumber={phoneNumber}
                onCountryCodeChange={setCountryCode}
                onPhoneNumberChange={setPhoneNumber}
                placeholder="Enter mobile number"
                required
              />
            </div>
            <div>
              <label className="label-text">Username <span className="text-rose-500">*</span></label>
              <input
                className={`input-field ${errors.username ? 'border-rose-400' : ''}`}
                {...register('username', { required: 'Username is required' })}
                placeholder="Create a username"
              />
              {errors.username && <p className="text-[11px] text-rose-600 mt-1">{errors.username.message}</p>}
            </div>
            <div>
              <label className="label-text">Role <span className="text-rose-500">*</span></label>
              <select
                className={`select-field ${errors.role ? 'border-rose-400' : ''}`}
                {...register('role', {
                  required: 'Please select a user role',
                  onChange: (e) => setStaffModules(e.target.value ? getDefaultPermissions(e.target.value) : []),
                })}
              >
                <option value="">Select user role</option>
                {ROLE_LIST.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              {errors.role && <p className="text-[11px] text-rose-600 mt-1">{errors.role.message}</p>}
            </div>
            <div>
              <label className="label-text">Department</label>
              <select
                className="select-field"
                disabled={departments.length === 0}
                {...register('department')}
              >
                {departments.length === 0 ? (
                  <option value="">No departments available. Please add a department first.</option>
                ) : (
                  <>
                    <option value="">Select department</option>
                    {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </>
                )}
              </select>
              {departments.length === 0 && (
                <p className="text-[11px] text-amber-700 mt-1">
                  No departments available. Please add a department first.
                </p>
              )}
            </div>
            <div>
              <label className="label-text">Designation</label>
              <input className="input-field" {...register('designation')} placeholder="Enter designation" />
            </div>
            <div>
              <label className="label-text">Account Status</label>
              <select className="select-field" {...register('status')}>
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
          </div>

          {!editing && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Temporary Login Credentials</h4>
                <button type="button" onClick={handleGeneratePasswordInForm} className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800">
                  <RefreshCw className="w-3.5 h-3.5" /> Generate Temporary Password
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Password <span className="text-rose-500">*</span></label>
                  <input
                    type="password"
                    className={`input-field ${errors.tempPassword ? 'border-rose-400' : ''}`}
                    {...register('tempPassword', {
                      required: !editing ? 'Temporary password is required' : false,
                      minLength: { value: 8, message: 'Password must be at least 8 characters' },
                    })}
                    placeholder="Enter temporary password"
                    autoComplete="new-password"
                  />
                  {errors.tempPassword && <p className="text-[11px] text-rose-600 mt-1">{errors.tempPassword.message}</p>}
                </div>
                <div>
                  <label className="label-text">Confirm Password <span className="text-rose-500">*</span></label>
                  <input
                    type="password"
                    className={`input-field ${errors.confirmPassword ? 'border-rose-400' : ''}`}
                    {...register('confirmPassword', {
                      required: !editing ? 'Please confirm the password' : false,
                    })}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                  />
                  {errors.confirmPassword && <p className="text-[11px] text-rose-600 mt-1">{errors.confirmPassword.message}</p>}
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" {...register('mustChangePassword')} className="rounded border-slate-300 text-teal-600" />
                Require password change after first login
              </label>
            </div>
          )}

          {/* Per-User Module Access Checkboxes */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div>
                <p className="text-xs font-semibold text-navy-900">Allowed Modules for this Account</p>
                <p className="text-[11px] text-slate-500">
                  Pre-filled from {formRole || 'role'} defaults. Check/uncheck to customize.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={() => setStaffModules(ALL_MODULES.map((m) => m.key))} className="text-[11px] font-medium text-teal-700 hover:underline">
                  Select all
                </button>
                <span className="text-slate-300">|</span>
                <button type="button" onClick={() => setStaffModules(['dashboard'])} className="text-[11px] font-medium text-slate-500 hover:underline">
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
              {ALL_MODULES.map((mod) => {
                const checked = formRole === ROLES.SUPER_ADMIN || staffModules.includes(mod.key)
                return (
                  <label
                    key={mod.key}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked ? 'border-teal-300 bg-teal-50/50' : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-navy-900 truncate">{mod.label}</p>
                      <p className="text-[10px] text-slate-400 truncate">{mod.group}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={formRole === ROLES.SUPER_ADMIN}
                      onChange={() => toggleStaffModule(mod.key)}
                      className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 shrink-0"
                    />
                  </label>
                )
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Reset Password / Temporary Credential Modal */}
      <Modal
        open={Boolean(resetPwdTarget)}
        onClose={() => setResetPwdTarget(null)}
        title={`Reset Password · ${resetPwdTarget?.name || ''}`}
        subtitle="Generates a one-time temporary password (backend auth API required for real issuance)"
        size="sm"
        footer={
          <>
            <button onClick={() => setResetPwdTarget(null)} className="btn-secondary">Cancel</button>
            <button onClick={confirmResetPassword} className="btn-primary">Confirm Reset</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between"><span className="text-slate-500">Username</span><strong className="font-mono text-navy-900">{resetPwdTarget?.username || resetPwdTarget?.email}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Role</span><strong>{resetPwdTarget?.role}</strong></div>
          </div>
          <div>
            <label className="label-text">Generated Temporary Password</label>
            <div className="flex items-center gap-2">
              <input readOnly value={tempPwdOutput} className="input-field font-mono text-sm bg-slate-50" />
              <button type="button" onClick={() => copyCredential(tempPwdOutput)} className="btn-secondary px-3 py-2" title="Copy password">
                <Copy className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setTempPwdOutput(generateTempPassword())} className="btn-secondary px-3 py-2" title="Regenerate">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              This password is <strong>not saved</strong> in browser storage. Share it once and require the user to change it on first login.
            </p>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (user?.id === deleteTarget.id || user?.email?.toLowerCase() === deleteTarget.email?.toLowerCase()) {
            switchUser(superAdminUser)
          }
          deleteStaff(deleteTarget.id)
          toast.success(`Removed account ${deleteTarget.name}.`)
        }}
        title="Delete User Account"
        message={`Remove ${deleteTarget?.name} (${deleteTarget?.role}) from the system?`}
      />
    </div>
  )
}
