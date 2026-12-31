import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck, Server } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function LoginPage() {
  const { loginWithCredentials } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
      remember: true,
    },
  })

  const onSubmit = async (data) => {
    try {
      const session = await loginWithCredentials({
        email: data.email.trim().toLowerCase(),
        password: data.password,
        remember: data.remember,
      })
      toast.success(`Welcome back, ${session.name} (${session.role}).`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err?.message || 'Unable to sign in. Please verify the backend server is running.')
    }
  }

  return (
    <div className="card p-7 sm:p-8 shadow-card-hover animate-fade-in">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-navy-900 tracking-tight">Sign in to LAX360 Clinical</h2>
        <p className="text-sm text-slate-500 mt-1">
          Enter the credentials issued by your Hospital Super Admin.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label-text" htmlFor="email">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="email"
              type="email"
              className={`input-field pl-9 ${errors.email ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
              placeholder="Enter email address"
              {...register('email', {
                required: 'Email address is required',
                pattern: {
                  value: /^\S+@\S+\.\S+$/,
                  message: 'Enter a valid email address',
                },
              })}
            />
          </div>
          {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-700" htmlFor="password">Password</label>
            <Link to="/forgot-password" className="text-xs font-medium text-teal-600 hover:text-teal-700">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className={`input-field pl-9 pr-10 ${errors.password ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
              placeholder="Enter password"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Minimum 6 characters required' },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
        </div>

        <label className="flex items-center gap-2 cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-slate-300 text-navy-900 focus:ring-navy-600"
            {...register('remember')}
          />
          <span className="text-xs text-slate-600">Remember this session on this device</span>
        </label>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5 mt-2">
          {isSubmitting ? 'Signing in...' : 'Sign In'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* No self-registration notice */}
      <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-navy-50/70 border border-navy-200/70 p-3">
        <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
        <p className="text-[11px] text-navy-900 leading-relaxed">
          <strong>Need an account?</strong> Self-registration is disabled. All user accounts are created and managed exclusively by your <strong>Hospital Super Admin</strong>.
        </p>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200/70 p-3">
        <Server className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-emerald-800 leading-relaxed">
          Connected to Python FastAPI backend authentication. Default Super Admin: <strong>superadmin@lax360.org</strong> / <strong>admin123</strong>.
        </p>
      </div>
    </div>
  )
}
