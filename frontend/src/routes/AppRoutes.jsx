import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { ShieldAlert, ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import { AuthLayout } from '../components/layout/AuthLayout'

// Auth
import { LoginPage } from '../pages/auth/LoginPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage'

// Main
import { DashboardPage } from '../pages/dashboard/DashboardPage'

// Clinical
import { PatientsPage } from '../pages/patients/PatientsPage'
import { PatientProfilePage } from '../pages/patients/PatientProfilePage'
import { AppointmentsPage } from '../pages/appointments/AppointmentsPage'
import { ConsultationsPage } from '../pages/consultations/ConsultationsPage'
import { EMRPage } from '../pages/emr/EMRPage'
import { VitalsPage } from '../pages/vitals/VitalsPage'
import { DiagnosesPage } from '../pages/diagnoses/DiagnosesPage'
import { PrescriptionsPage } from '../pages/prescriptions/PrescriptionsPage'

// Operations
import { DoctorsPage } from '../pages/doctors/DoctorsPage'
import { NursingPage } from '../pages/nursing/NursingPage'
import { AdmissionsPage } from '../pages/admissions/AdmissionsPage'
import { DepartmentsPage } from '../pages/departments/DepartmentsPage'

// Administration
import { StaffRolesPage } from '../pages/staff/StaffRolesPage'
import { BillingPage } from '../pages/billing/BillingPage'
import { ReportsPage } from '../pages/reports/ReportsPage'
import { NotificationsPage } from '../pages/notifications/NotificationsPage'
import { SettingsPage } from '../pages/settings/SettingsPage'

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return children
}

function ModuleRoute({ moduleKey, children }) {
  const { canAccess, user } = useAuth()
  if (!canAccess(moduleKey)) {
    return (
      <div className="card p-10 text-center max-w-lg mx-auto mt-10 animate-fade-in">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-navy-900">Access Restricted</h2>
        <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
          Your current role (<strong>{user?.role}</strong>) does not have permission to access this module. Contact your Hospital Super Admin if you require access.
        </p>
        <Link to="/dashboard" className="btn-primary mt-5 inline-flex">
          <ArrowLeft className="w-4 h-4" /> Return to Dashboard
        </Link>
      </div>
    )
  }
  return children
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Auth routes */}
      <Route
        element={
          <PublicOnlyRoute>
            <AuthLayout />
          </PublicOnlyRoute>
        }
      >
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Protected application shell with route-level RBAC guards */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* Clinical */}
        <Route path="/patients" element={<ModuleRoute moduleKey="patients"><PatientsPage /></ModuleRoute>} />
        <Route path="/patients/:id" element={<ModuleRoute moduleKey="patients"><PatientProfilePage /></ModuleRoute>} />
        <Route path="/appointments" element={<ModuleRoute moduleKey="appointments"><AppointmentsPage /></ModuleRoute>} />
        <Route path="/consultations" element={<ModuleRoute moduleKey="consultations"><ConsultationsPage /></ModuleRoute>} />
        <Route path="/emr" element={<ModuleRoute moduleKey="emr"><EMRPage /></ModuleRoute>} />
        <Route path="/vitals" element={<ModuleRoute moduleKey="vitals"><VitalsPage /></ModuleRoute>} />
        <Route path="/diagnoses" element={<ModuleRoute moduleKey="diagnoses"><DiagnosesPage /></ModuleRoute>} />
        <Route path="/prescriptions" element={<ModuleRoute moduleKey="prescriptions"><PrescriptionsPage /></ModuleRoute>} />

        {/* Operations */}
        <Route path="/doctors" element={<ModuleRoute moduleKey="doctors"><DoctorsPage /></ModuleRoute>} />
        <Route path="/nursing" element={<ModuleRoute moduleKey="nursing"><NursingPage /></ModuleRoute>} />
        <Route path="/admissions" element={<ModuleRoute moduleKey="admissions"><AdmissionsPage /></ModuleRoute>} />
        <Route path="/departments" element={<ModuleRoute moduleKey="departments"><DepartmentsPage /></ModuleRoute>} />

        {/* Administration */}
        <Route path="/staff" element={<ModuleRoute moduleKey="staff"><StaffRolesPage /></ModuleRoute>} />
        <Route path="/billing" element={<ModuleRoute moduleKey="billing"><BillingPage /></ModuleRoute>} />
        <Route path="/reports" element={<ModuleRoute moduleKey="reports"><ReportsPage /></ModuleRoute>} />
        <Route path="/notifications" element={<ModuleRoute moduleKey="notifications"><NotificationsPage /></ModuleRoute>} />
        <Route path="/settings" element={<ModuleRoute moduleKey="settings"><SettingsPage /></ModuleRoute>} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
