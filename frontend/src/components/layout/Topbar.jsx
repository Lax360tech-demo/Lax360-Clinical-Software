import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  User,
  Users,
  Calendar,
  UserCheck,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { useToast } from '../../context/ToastContext'
import { NAV_GROUPS } from '../../constants'
import { Avatar } from '../common/ui'

export function Topbar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth()
  const { patients, doctors, appointments, notifications, markNotificationRead } = useClinicalData()
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const searchRef = useRef(null)
  const profileRef = useRef(null)
  const notifRef = useRef(null)

  const unreadNotifications = notifications.filter((n) => !n.read)

  // Determine current route metadata for breadcrumb
  const allNavItems = NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })))
  const currentNav = allNavItems.find((item) => location.pathname.startsWith(item.path))
  const isDetailPage = location.pathname.split('/').filter(Boolean).length > 1

  // Close popovers on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Global quick search results
  const q = searchQuery.trim().toLowerCase()
  const matchedPatients = q ? patients.filter((p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)).slice(0, 3) : []
  const matchedDoctors = q ? doctors.filter((d) => d.status !== 'On Leave' && (d.name.toLowerCase().includes(q) || d.department.toLowerCase().includes(q))).slice(0, 3) : []
  const matchedAppointments = q ? appointments.filter((a) => a.patientName.toLowerCase().includes(q) || a.id.toLowerCase().includes(q)).slice(0, 2) : []
  const hasResults = matchedPatients.length + matchedDoctors.length + matchedAppointments.length > 0

  const handleLogout = () => {
    logout()
    toast.info('Signed out of LAX360 Clinical.')
    navigate('/login')
  }

  return (
    <header className="no-print sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: mobile menu + breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 truncate">
          <Link to="/dashboard" className="hover:text-navy-900 font-medium transition-colors">
            LAX360 Clinical
          </Link>
          {currentNav && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="text-slate-400">{currentNav.group}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <Link
                to={currentNav.path}
                className={isDetailPage ? 'hover:text-navy-900' : 'text-navy-900 font-semibold'}
              >
                {currentNav.label}
              </Link>
            </>
          )}
          {isDetailPage && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="text-navy-900 font-semibold">Profile Details</span>
            </>
          )}
        </div>
      </div>

      {/* Right: global search + role badge + notifications + profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Global search */}
        <div ref={searchRef} className="relative hidden md:block w-64 xl:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setSearchOpen(true)
            }}
            placeholder="Search patients, doctors, appointments..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/10 transition-all"
          />
          {searchOpen && q && (
            <div className="absolute right-0 mt-2 w-96 rounded-xl border border-slate-200 bg-white shadow-dropdown overflow-hidden z-50 animate-fade-in">
              {!hasResults ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  No matches found for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {matchedPatients.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Patients</p>
                      {matchedPatients.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            navigate(`/patients/${p.id}`)
                            setSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left hover:bg-slate-50"
                        >
                          <Users className="w-4 h-4 text-teal-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">{p.name}</p>
                            <p className="text-xs text-slate-500">{p.id} · {p.department}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {matchedDoctors.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Doctors</p>
                      {matchedDoctors.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => {
                            navigate('/doctors')
                            setSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left hover:bg-slate-50"
                        >
                          <UserCheck className="w-4 h-4 text-navy-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">{d.name}</p>
                            <p className="text-xs text-slate-500">{d.department} · {d.specialization}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {matchedAppointments.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Appointments</p>
                      {matchedAppointments.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => {
                            navigate('/appointments')
                            setSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left hover:bg-slate-50"
                        >
                          <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">{a.patientName}</p>
                            <p className="text-xs text-slate-500">{a.id} · {a.date} at {a.time}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications bell */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-navy-900 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadNotifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-dropdown overflow-hidden z-50 animate-fade-in">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="text-sm font-semibold text-navy-900">Notifications</span>
                <Link
                  to="/notifications"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-medium text-teal-600 hover:text-teal-700"
                >
                  View all
                </Link>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.slice(0, 5).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id)
                      setNotifOpen(false)
                      navigate('/notifications')
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${!n.read ? 'bg-navy-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                      <span className="text-[10px] text-slate-400 shrink-0">{n.time}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-slate-200 hidden sm:block" />

        {/* Profile & role switcher */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setProfileOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-lg p-1 pr-2 hover:bg-slate-100 transition-colors"
          >
            <Avatar name={user?.name} size="sm" />
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-navy-900">{user?.name || 'Admin User'}</p>
              <p className="text-[10px] font-medium text-teal-700">{user?.role || 'Super Admin'}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white shadow-dropdown overflow-hidden z-50 animate-fade-in">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60">
                <p className="text-sm font-semibold text-navy-900">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-navy-100 text-navy-800">
                  <Shield className="w-3 h-3" /> {user?.role}
                </span>
              </div>

              <div className="p-1.5">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Profile Preferences
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  Hospital Settings
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 mt-0.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
