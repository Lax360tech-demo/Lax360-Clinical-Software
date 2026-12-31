import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm()

  const onSubmit = (data) => {
    setSubmittedEmail(data.email)
    setSent(true)
  }

  return (
    <div className="card p-7 sm:p-8 shadow-card-hover animate-fade-in">
      {sent ? (
        <div className="text-center py-3">
          <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-navy-900">Reset instructions sent</h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            If an account exists for <strong className="text-slate-700">{submittedEmail}</strong>, a password reset link has been sent. You can proceed directly to the reset screen.
          </p>
          <div className="flex flex-col gap-2.5 mt-6">
            <Link to="/reset-password" className="btn-primary w-full">
              Open Reset Password Screen
            </Link>
            <Link to="/login" className="btn-secondary w-full">
              Back to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-navy-900 tracking-tight">Forgot your password?</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your staff email address to receive password reset instructions.
            </p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label-text" htmlFor="reset-email">Staff Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-email"
                  type="email"
                  placeholder="Enter registered email address"
                  className="input-field pl-9"
                  {...register('email', {
                    required: 'Email address is required',
                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                  })}
                />
              </div>
              {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
            </div>

            <button type="submit" className="btn-primary w-full py-2.5">
              Send Reset Instructions
            </button>
          </form>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 mt-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Sign In
          </Link>
        </>
      )}
    </div>
  )
}
