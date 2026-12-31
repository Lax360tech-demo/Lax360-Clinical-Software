import { Outlet } from 'react-router-dom'
import { BrandLogo } from '../common/BrandLogo'

export function AuthLayout() {
  return (
    <div
      className="min-h-screen flex transition-colors duration-200"
      style={{ backgroundColor: 'var(--surface-canvas)' }}
    >
      {/* Left branding panel — logo + title only */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[44%] bg-navy-900 text-white relative overflow-hidden flex-col items-center justify-center p-12">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(20,184,166,0.16),transparent_55%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(55,106,166,0.22),transparent_50%)] pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10 flex flex-col items-center text-center gap-5 select-none">
          <div className="w-24 h-24 rounded-2xl bg-white ring-1 ring-white/30 shadow-xl overflow-hidden flex items-center justify-center">
            <img
              src="/logo.jpg"
              alt="LAX360 Clinical Software"
              className="w-full h-full object-contain scale-[1.28]"
            />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              LAX<span className="text-teal-300">360</span>
            </h1>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-200 mt-1.5">
              Clinical Software
            </p>
          </div>
        </div>
      </div>

      {/* Right form area */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="lg:hidden mb-8">
          <BrandLogo size="lg" />
        </div>
        <div className="w-full max-w-[440px]">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
