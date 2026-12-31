export function BrandLogo({ collapsed = false, light = false, size = 'md', logoUrl, hospitalName }) {
  const boxSize = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'
  const src = logoUrl || '/logo.jpg'
  const isCustom = Boolean(logoUrl)

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${boxSize} rounded-lg flex items-center justify-center shrink-0 overflow-hidden bg-white ${
          light
            ? 'ring-1 ring-white/30 shadow-sm'
            : 'border border-slate-200/80 shadow-sm'
        }`}
      >
        <img
          src={src}
          alt={hospitalName || 'LAX360 Clinical Logo'}
          className={`w-full h-full object-contain ${isCustom ? 'p-0.5' : 'scale-[1.28]'}`}
        />
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none min-w-0">
          {hospitalName && hospitalName !== 'LAX360 Clinical' ? (
            <>
              <span className={`font-bold tracking-tight truncate max-w-[160px] ${size === 'lg' ? 'text-lg' : 'text-[14px]'} ${light ? 'text-white' : 'text-navy-900'}`}>
                {hospitalName}
              </span>
              <span
                className={`text-[10px] font-semibold uppercase tracking-[0.12em] mt-0.5 ${
                  light ? 'text-slate-300' : 'text-teal-600'
                }`}
              >
                LAX360 Clinical
              </span>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1">
                <span className={`font-bold tracking-tight ${size === 'lg' ? 'text-xl' : 'text-[15px]'} ${light ? 'text-white' : 'text-navy-900'}`}>
                  LAX<span className={light ? 'text-teal-300' : 'text-teal-600'}>360</span>
                </span>
              </div>
              <span
                className={`text-[10px] font-semibold uppercase tracking-[0.14em] mt-0.5 ${
                  light ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                Clinical
              </span>
            </>
          )}
        </div>
      )}
    </div>
  )
}
