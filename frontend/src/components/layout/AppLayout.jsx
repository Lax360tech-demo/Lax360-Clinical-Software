import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { classNames } from '../../utils'

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen overflow-x-clip transition-colors duration-200" style={{ backgroundColor: 'var(--surface-canvas)' }}>
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div
        className={classNames(
          'flex flex-col min-h-screen min-w-0 w-full transition-all duration-200',
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-[252px]'
        )}
      >
        <Topbar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
        <footer className="no-print px-6 py-3 border-t border-slate-200/70 bg-white/50 text-[11px] text-slate-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <span>© {new Date().getFullYear()} LAX360 Clinical · Enterprise Healthcare Software</span>
          <span>Clinical Operations & Patient Management Platform</span>
        </footer>
      </div>
    </div>
  )
}
