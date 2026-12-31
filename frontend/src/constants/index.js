export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  HOSPITAL_ADMIN: 'Hospital Admin',
  DOCTOR: 'Doctor',
  NURSE: 'Nurse',
  RECEPTIONIST: 'Receptionist',
  BILLING_STAFF: 'Billing Staff',
  OTHER_STAFF: 'Other Hospital Staff',
}

export const ROLE_LIST = Object.values(ROLES)

export const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: ['all'],
  [ROLES.HOSPITAL_ADMIN]: [
    'dashboard', 'patients', 'appointments', 'consultations', 'emr', 'vitals',
    'diagnoses', 'prescriptions', 'doctors', 'nursing', 'admissions',
    'departments', 'staff', 'billing', 'reports',
    'notifications', 'settings',
  ],
  [ROLES.DOCTOR]: [
    'dashboard', 'patients', 'appointments', 'consultations', 'emr', 'vitals',
    'diagnoses', 'prescriptions', 'doctors', 'admissions',
    'notifications', 'settings',
  ],
  [ROLES.NURSE]: [
    'dashboard', 'patients', 'appointments', 'vitals', 'nursing', 'admissions',
    'prescriptions', 'notifications', 'settings',
  ],
  [ROLES.RECEPTIONIST]: [
    'dashboard', 'patients', 'appointments', 'doctors', 'departments',
    'admissions', 'billing', 'notifications', 'settings',
  ],
  [ROLES.BILLING_STAFF]: [
    'dashboard', 'patients', 'appointments', 'billing', 'reports',
    'notifications', 'settings',
  ],
  [ROLES.OTHER_STAFF]: [
    'dashboard', 'notifications', 'settings',
  ],
}

export const APPOINTMENT_STATUSES = [
  'Scheduled',
  'Checked In',
  'In Consultation',
  'Completed',
  'Cancelled',
  'No Show',
]

export const APPOINTMENT_TYPES = [
  'New Consultation',
  'Follow-Up',
  'Annual Physical',
  'Emergency Visit',
  'Procedure',
  'Diagnostic Review',
]

export const PATIENT_STATUSES = ['Active', 'Admitted', 'Discharged', 'Follow-Up', 'Inactive']

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export const ROUTES_OF_ADMINISTRATION = [
  'Oral',
  'Intravenous (IV)',
  'Intramuscular (IM)',
  'Subcutaneous (SC)',
  'Topical',
  'Inhalation',
  'Ophthalmic',
  'Otic',
  'Sublingual',
]

export const FREQUENCY_OPTIONS = [
  'Once daily (OD)',
  'Twice daily (BD)',
  'Three times daily (TID)',
  'Four times daily (QID)',
  'Every 8 hours (q8h)',
  'Every 12 hours (q12h)',
  'As needed (PRN)',
  'At bedtime (HS)',
  'Weekly',
]

export const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
    ],
  },
  {
    label: 'CLINICAL',
    items: [
      { key: 'patients', label: 'Patients', path: '/patients', icon: 'Users' },
      { key: 'appointments', label: 'Appointments', path: '/appointments', icon: 'Calendar' },
      { key: 'consultations', label: 'Consultations', path: '/consultations', icon: 'Stethoscope' },
      { key: 'emr', label: 'EMR', path: '/emr', icon: 'FileText' },
      { key: 'vitals', label: 'Vitals', path: '/vitals', icon: 'Activity' },
      { key: 'diagnoses', label: 'Diagnoses', path: '/diagnoses', icon: 'ClipboardList' },
      { key: 'prescriptions', label: 'Prescriptions', path: '/prescriptions', icon: 'Pill' },
    ],
  },
  {
    label: 'OPERATIONS',
    items: [
      { key: 'doctors', label: 'Doctors', path: '/doctors', icon: 'UserCheck' },
      { key: 'billing', label: 'Billing', path: '/billing', icon: 'Receipt' },
      { key: 'nursing', label: 'Nursing', path: '/nursing', icon: 'HeartPulse' },
      { key: 'admissions', label: 'Admissions / Beds', path: '/admissions', icon: 'BedDouble' },
      { key: 'departments', label: 'Departments', path: '/departments', icon: 'Building2' },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { key: 'staff', label: 'Staff & Roles', path: '/staff', icon: 'ShieldCheck' },
      { key: 'reports', label: 'Reports & Analytics', path: '/reports', icon: 'BarChart3' },
      { key: 'notifications', label: 'Notifications', path: '/notifications', icon: 'Bell' },
      { key: 'settings', label: 'Settings', path: '/settings', icon: 'Settings' },
    ],
  },
]
