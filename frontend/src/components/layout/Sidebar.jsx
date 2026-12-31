import { NavLink } from 'react-router-dom'
import * as Icons from 'lucide-react'
import { NAV_GROUPS } from '../../constants'
import { useAuth } from '../../context/AuthContext'
import { useClinicalData } from '../../context/ClinicalDataContext'
import { BrandLogo } from '../common/BrandLogo'
import { classNames } from '../../utils'

export function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { canAccess } = useAuth()
  const { notifications, settings } = useClinicalData()
  const unreadCount = notifications.filter((n) => !n.read).length

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/90">
      {/* Brand header */}
      <div
        className={classNames(
          'h-16 flex items-center border-b border-slate-100 shrink-0',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <NavLink to="/dashboard" onClick={() => setMobileOpen(false)}>
          <BrandLogo
            collapsed={collapsed && !isMobile}
            logoUrl={settings?.logoUrl}
            hospitalName={settings?.shortName || settings?.hospitalName}
          />
        </NavLink>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close navigation menu"
          >
            <Icons.X className="w-5 h-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 hover:bg-slate-100 transition-colors"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <Icons.PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobile && (
        <div className="flex justify-center py-2 border-b border-slate-100">
          <button
            onClick={() => setCollapsed(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 hover:bg-slate-100 transition-colors"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <Icons.PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canAccess(item.key))
          if (!visibleItems.length) return null
          return (
            <div key={group.label}>
              {(!collapsed || isMobile) && (
                <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = Icons[item.icon] || Icons.Circle
                  const isNotif = item.key === 'notifications'
                  return (
                    <NavLink
                      key={item.key}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        classNames(
                          'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-150',
                          collapsed && !isMobile ? 'justify-center px-2' : '',
                          isActive
                            ? 'bg-navy-900 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={classNames(
                              'w-[17px] h-[17px] shrink-0 transition-colors',
                              isActive ? 'text-teal-300' : 'text-slate-400 group-hover:text-navy-700'
                            )}
                          />
                          {(!collapsed || isMobile) && (
                            <span className="flex-1 truncate">{item.label}</span>
                          )}
                          {(!collapsed || isMobile) && isNotif && unreadCount > 0 && (
                            <span
                              className={classNames(
                                'px-1.5 py-0.5 text-[10px] font-bold rounded-full leading-none',
                                isActive ? 'bg-teal-400 text-navy-950' : 'bg-rose-500 text-white'
                              )}
                            >
                              {unreadCount}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Footer note */}
      {(!collapsed || isMobile) && (
        <div className="p-3 border-t border-slate-100 shrink-0">
          <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
              <span className="text-[11px] font-semibold text-navy-900">System Online</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 leading-snug">
              All clinical modules active.
            </p>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={classNames(
          'no-print hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 transition-all duration-200',
          collapsed ? 'w-[68px]' : 'w-[252px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-navy-950/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] h-full shadow-modal animate-fade-in">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
