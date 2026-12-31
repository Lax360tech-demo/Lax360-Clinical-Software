import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff, Lock, ArrowLeft } from 'lucide-react'
import { useToast } from '../../context/ToastContext'

export function ResetPasswordPage() {
  const [showPass, setShowPass] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm()

  const passwordVal = watch('password')

  const onSubmit = () => {
    toast.success('Password updated successfully. You may now sign in.')
    navigate('/login')
  }

  return (
    <div className="card p-7 sm:p-8 shadow-card-hover animate-fade-in">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-navy-900 tracking-tight">Set a new password</h2>
        <p className="text-sm text-slate-500 mt-1">
          Choose a strong password for your LAX360 Clinical account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label-text" htmlFor="new-password">New Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="new-password"
              type={showPass ? 'text' : 'password'}
              className="input-field pl-9 pr-10"
              placeholder="Minimum 8 characters"
              {...register('password', {
                required: 'New password is required',
                minLength: { value: 8, message: 'Must be at least 8 characters' },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
        </div>

        <div>
          <label className="label-text" htmlFor="confirm-password">Confirm Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="confirm-password"
              type={showPass ? 'text' : 'password'}
              className="input-field pl-9"
              placeholder="Re-enter password"
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (val) => val === passwordVal || 'Passwords do not match',
              })}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-xs text-rose-600 mt-1">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" className="btn-primary w-full py-2.5">
          Update Password
        </button>
      </form>

      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 mt-5"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Sign In
      </Link>
    </div>
  )
}
