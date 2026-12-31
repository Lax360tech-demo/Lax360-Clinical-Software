// 15 Predefined Enterprise Healthcare Color Themes
// All shades are stored as space-separated RGB channels ("R G B") so Tailwind opacity modifiers work seamlessly.

function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function rgbStr(hex) {
  const [r, g, b] = hexToRgb(hex)
  return `${r} ${g} ${b}`
}

function buildScale(map) {
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, rgbStr(v)]))
}

export const DEFAULT_THEME_ID = 'ocean-blue'

export const COLOR_THEMES = [
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    description: 'Deep clinical navy paired with crisp medical teal',
    isDefault: true,
    swatch: { primary: '#0f2544', secondary: '#204270', accent: '#0d9488', light: '#f0f4f9' },
    canvas: '#f4f6f9',
    primary: buildScale({
      50: '#f0f4f9', 100: '#dce5f2', 200: '#bcd0e7', 300: '#8fb1d6', 400: '#5b8ac0',
      500: '#376aa6', 600: '#27528a', 700: '#204270', 800: '#1c385e', 900: '#0f2544', 950: '#09182e',
    }),
    accent: buildScale({
      50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf',
      500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a',
    }),
  },
  {
    id: 'royal-blue',
    name: 'Royal Blue',
    description: 'Authoritative royal blue with bright sky accents',
    swatch: { primary: '#1e3a8a', secondary: '#1d4ed8', accent: '#0284c7', light: '#eff6ff' },
    canvas: '#f3f6fb',
    primary: buildScale({
      50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa',
      500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8', 800: '#1e40af', 900: '#1e3a8a', 950: '#172554',
    }),
    accent: buildScale({
      50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8',
      500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1', 800: '#075985', 900: '#0c4a6e',
    }),
  },
  {
    id: 'medical-teal',
    name: 'Medical Teal',
    description: 'Calm hospital teal balanced with deep cyan',
    swatch: { primary: '#134e4a', secondary: '#0f766e', accent: '#0284c7', light: '#f0fdfa' },
    canvas: '#f2f7f7',
    primary: buildScale({
      50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf',
      500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a', 950: '#042f2e',
    }),
    accent: buildScale({
      50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8',
      500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1', 800: '#075985', 900: '#0c4a6e',
    }),
  },
  {
    id: 'emerald-green',
    name: 'Emerald Green',
    description: 'Fresh clinical emerald promoting wellness and clarity',
    swatch: { primary: '#064e3b', secondary: '#047857', accent: '#0d9488', light: '#ecfdf5' },
    canvas: '#f3f7f5',
    primary: buildScale({
      50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7', 400: '#34d399',
      500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b', 950: '#022c22',
    }),
    accent: buildScale({
      50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf',
      500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a',
    }),
  },
  {
    id: 'forest-green',
    name: 'Forest Green',
    description: 'Grounded deep forest palette for calm clinical focus',
    swatch: { primary: '#14532d', secondary: '#15803d', accent: '#059669', light: '#f0fdf4' },
    canvas: '#f4f7f4',
    primary: buildScale({
      50: '#f0fdf4', 100: '#dcfce7', 200: '#bbf7d0', 300: '#86efac', 400: '#4ade80',
      500: '#22c55e', 600: '#16a34a', 700: '#15803d', 800: '#166534', 900: '#14532d', 950: '#052e16',
    }),
    accent: buildScale({
      50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7', 400: '#34d399',
      500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b',
    }),
  },
  {
    id: 'purple',
    name: 'Purple',
    description: 'Modern royal purple with soft violet highlights',
    swatch: { primary: '#581c87', secondary: '#7e22ce', accent: '#7c3aed', light: '#faf5ff' },
    canvas: '#f6f4f9',
    primary: buildScale({
      50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
      500: '#a855f7', 600: '#9333ea', 700: '#7e22ce', 800: '#6b21a8', 900: '#581c87', 950: '#3b0764',
    }),
    accent: buildScale({
      50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd', 400: '#a78bfa',
      500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#4c1d95',
    }),
  },
  {
    id: 'lavender',
    name: 'Lavender',
    description: 'Gentle violet-lavender tones with crisp contrast',
    swatch: { primary: '#4c1d95', secondary: '#6d28d9', accent: '#9333ea', light: '#f5f3ff' },
    canvas: '#f5f4fa',
    primary: buildScale({
      50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd', 400: '#a78bfa',
      500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#4c1d95', 950: '#2e1065',
    }),
    accent: buildScale({
      50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
      500: '#a855f7', 600: '#9333ea', 700: '#7e22ce', 800: '#6b21a8', 900: '#581c87',
    }),
  },
  {
    id: 'indigo',
    name: 'Indigo',
    description: 'Precision indigo engineered for modern SaaS clinics',
    swatch: { primary: '#312e81', secondary: '#4338ca', accent: '#0d9488', light: '#eef2ff' },
    canvas: '#f4f5fa',
    primary: buildScale({
      50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc', 400: '#818cf8',
      500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 800: '#3730a3', 900: '#312e81', 950: '#1e1b4b',
    }),
    accent: buildScale({
      50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf',
      500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a',
    }),
  },
  {
    id: 'sky-blue',
    name: 'Sky Blue',
    description: 'Airy sky blue tones evoking clarity and trust',
    swatch: { primary: '#0c4a6e', secondary: '#0369a1', accent: '#0284c7', light: '#f0f9ff' },
    canvas: '#f3f7fa',
    primary: buildScale({
      50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8',
      500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1', 800: '#075985', 900: '#0c4a6e', 950: '#082f49',
    }),
    accent: buildScale({
      50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf',
      500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a',
    }),
  },
  {
    id: 'cyan',
    name: 'Cyan',
    description: 'Crisp diagnostic cyan with dark slate-cyan anchors',
    swatch: { primary: '#164e63', secondary: '#0e7490', accent: '#0891b2', light: '#ecfeff' },
    canvas: '#f2f7f9',
    primary: buildScale({
      50: '#ecfeff', 100: '#cffafe', 200: '#a5f3fc', 300: '#67e8f9', 400: '#22d3ee',
      500: '#06b6d4', 600: '#0891b2', 700: '#0e7490', 800: '#155e75', 900: '#164e63', 950: '#083344',
    }),
    accent: buildScale({
      50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf',
      500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a',
    }),
  },
  {
    id: 'rose',
    name: 'Rose',
    description: 'Warm clinical rose ideal for maternity and care units',
    swatch: { primary: '#881337', secondary: '#be123c', accent: '#e11d48', light: '#fff1f2' },
    canvas: '#f9f5f6',
    primary: buildScale({
      50: '#fff1f2', 100: '#ffe4e6', 200: '#fecdd3', 300: '#fda4af', 400: '#fb7185',
      500: '#f43f5e', 600: '#e11d48', 700: '#be123c', 800: '#9f1239', 900: '#881337', 950: '#4c0519',
    }),
    accent: buildScale({
      50: '#fdf2f8', 100: '#fce7f3', 200: '#fbcfe8', 300: '#f9a8d4', 400: '#f472b6',
      500: '#ec4899', 600: '#db2777', 700: '#be185d', 800: '#9d174d', 900: '#831843',
    }),
  },
  {
    id: 'burgundy',
    name: 'Burgundy',
    description: 'Executive burgundy with refined warm highlights',
    swatch: { primary: '#63172b', secondary: '#831d37', accent: '#a21caf', light: '#fdf2f4' },
    canvas: '#f8f4f5',
    primary: buildScale({
      50: '#fdf2f4', 100: '#fae5ea', 200: '#f3cad5', 300: '#e69db2', 400: '#d16887',
      500: '#b63e64', 600: '#9b274d', 700: '#831d37', 800: '#721931', 900: '#63172b', 950: '#3a0917',
    }),
    accent: buildScale({
      50: '#fff1f2', 100: '#ffe4e6', 200: '#fecdd3', 300: '#fda4af', 400: '#fb7185',
      500: '#f43f5e', 600: '#be123c', 700: '#9f1239', 800: '#881337', 900: '#6c122a',
    }),
  },
  {
    id: 'amber',
    name: 'Amber',
    description: 'Rich amber-brown tones with warm golden accents',
    swatch: { primary: '#78350f', secondary: '#b45309', accent: '#d97706', light: '#fffbeb' },
    canvas: '#f9f7f3',
    primary: buildScale({
      50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d', 400: '#fbbf24',
      500: '#f59e0b', 600: '#d97706', 700: '#b45309', 800: '#92400e', 900: '#78350f', 950: '#451a03',
    }),
    accent: buildScale({
      50: '#fff7ed', 100: '#ffedd5', 200: '#fed7aa', 300: '#fdba74', 400: '#fb923c',
      500: '#f97316', 600: '#ea580c', 700: '#c2410c', 800: '#9a3412', 900: '#7c2d12',
    }),
  },
  {
    id: 'slate',
    name: 'Slate',
    description: 'Neutral architectural slate with clinical blue accents',
    swatch: { primary: '#0f172a', secondary: '#334155', accent: '#0284c7', light: '#f8fafc' },
    canvas: '#f4f6f8',
    primary: buildScale({
      50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8',
      500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a', 950: '#020617',
    }),
    accent: buildScale({
      50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8',
      500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1', 800: '#075985', 900: '#0c4a6e',
    }),
  },
  {
    id: 'graphite',
    name: 'Graphite',
    description: 'Sleek monochrome graphite with subtle emerald accent',
    swatch: { primary: '#18181b', secondary: '#3f3f46', accent: '#059669', light: '#fafafa' },
    canvas: '#f4f4f5',
    primary: buildScale({
      50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8', 400: '#a1a1aa',
      500: '#71717a', 600: '#52525b', 700: '#3f3f46', 800: '#27272a', 900: '#18181b', 950: '#09090b',
    }),
    accent: buildScale({
      50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7', 400: '#34d399',
      500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b',
    }),
  },
]

export function getThemeById(themeId) {
  return COLOR_THEMES.find((t) => t.id === themeId) || COLOR_THEMES[0]
}

export function applyThemeToDocument(themeId) {
  if (typeof document === 'undefined') return
  const theme = getThemeById(themeId)
  const root = document.documentElement

  root.setAttribute('data-theme', theme.id)
  root.style.setProperty('--surface-canvas', theme.canvas)
  root.style.setProperty('--brand-navy', theme.swatch.primary)
  root.style.setProperty('--brand-navy-light', theme.swatch.secondary)
  root.style.setProperty('--brand-teal', theme.swatch.accent)

  Object.entries(theme.primary).forEach(([shade, value]) => {
    root.style.setProperty(`--theme-primary-${shade}`, value)
  })
  Object.entries(theme.accent).forEach(([shade, value]) => {
    root.style.setProperty(`--theme-accent-${shade}`, value)
  })
}
