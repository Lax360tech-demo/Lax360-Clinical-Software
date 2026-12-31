import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { ROLES, ROLE_PERMISSIONS } from '../constants'
import { api, getAuthToken, setAuthToken } from '../api/client'

const AuthContext = createContext(null)

const SUPER_ADMIN_USER = {
  id: 'SUPER_ADMIN',
  name: 'Alex Morgan',
  email: 'superadmin@lax360.org',
  role: ROLES.SUPER_ADMIN,
  department: 'Administration',
  permissions: ['all'],
}

const DEFAULT_DEMO_USERS = [SUPER_ADMIN_USER]

export function AuthProvider({ children }) {
  const [user, setUser] = useLocalStorage('lax360_user', null)
  const [rolePermissions, setRolePermissions] = useLocalStorage('lax360_role_permissions', ROLE_PERMISSIONS)
  const [authReady, setAuthReady] = useState(false)

  // Verify existing token & sync role permissions from backend on mount
  useEffect(() => {
    let active = true
    const init = async () => {
      try {
        const token = getAuthToken()
        if (token) {
          const data = await api.get('/api/auth/me')
          if (!active) return
          if (data?.user) setUser(data.user)
          if (data?.rolePermissions) setRolePermissions(data.rolePermissions)
        } else {
          const perms = await api.get('/api/auth/role-permissions')
          if (active && perms) setRolePermissions(perms)
        }
      } catch (err) {
        if (err?.status === 401 && active) {
          setAuthToken('')
          setUser(null)
        }
      } finally {
        if (active) setAuthReady(true)
      }
    }
    init()
    return () => {
      active = false
    }
  }, [])

  const loginWithCredentials = async ({ email, password, remember }) => {
    const data = await api.post('/api/auth/login', { email, password, remember })
    if (data?.token) setAuthToken(data.token)
    if (data?.user) setUser(data.user)
    try {
      const perms = await api.get('/api/auth/role-permissions')
      if (perms) setRolePermissions(perms)
    } catch {
      // keep cached permissions if fetch fails
    }
    return data.user
  }

  const login = ({ email, role, name, remember, permissions }) => {
    const matched =
      DEFAULT_DEMO_USERS.find((u) => u.email.toLowerCase() === email?.toLowerCase()) ||
      DEFAULT_DEMO_USERS.find((u) => u.role === role) ||
      SUPER_ADMIN_USER

    const sessionUser = {
      name: name || matched.name,
      email: email || matched.email,
      role: role || matched.role,
      department: matched.department,
      permissions: Array.isArray(permissions) ? permissions : undefined,
      remember: Boolean(remember),
      loginAt: new Date().toISOString(),
    }
    setUser(sessionUser)
    return sessionUser
  }

  const logout = () => {
    setAuthToken('')
    setUser(null)
  }

  const switchUser = (account) => {
    if (!account) return
    if (account.role === ROLES.SUPER_ADMIN && account.id === 'SUPER_ADMIN') {
      setUser({
        ...SUPER_ADMIN_USER,
        loginAt: new Date().toISOString(),
      })
      return
    }
    setUser({
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      department: account.department || 'General',
      permissions: Array.isArray(account.permissions) ? account.permissions : undefined,
      loginAt: new Date().toISOString(),
    })
  }

  const switchRole = (newRole) => {
    if (!user) return
    if (newRole === ROLES.SUPER_ADMIN) {
      switchUser(SUPER_ADMIN_USER)
      return
    }
    setUser({
      ...user,
      id: undefined,
      role: newRole,
      permissions: undefined,
    })
  }

  const updateUserProfile = async (updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev))
    if (getAuthToken()) {
      try {
        const res = await api.put('/api/auth/profile', updates)
        if (res?.user) setUser(res.user)
      } catch (err) {
        console.error('Failed to persist profile update:', err)
      }
    }
  }

  const toggleRolePermission = async (role, moduleKey) => {
    if (role === ROLES.SUPER_ADMIN) return
    setRolePermissions((prev) => {
      const current = prev[role] || []
      const exists = current.includes(moduleKey)
      return {
        ...prev,
        [role]: exists ? current.filter((k) => k !== moduleKey) : [...current, moduleKey],
      }
    })
    try {
      const updated = await api.post('/api/auth/role-permissions/toggle', { role, moduleKey })
      if (updated) setRolePermissions(updated)
    } catch (err) {
      console.error('Failed to persist role permission toggle:', err)
    }
  }

  const canAccess = useMemo(
    () => (moduleKey) => {
      if (!user) return false
      if (user.role === ROLES.SUPER_ADMIN) return true
      if (Array.isArray(user.permissions)) {
        return user.permissions.includes('all') || user.permissions.includes(moduleKey)
      }
      const perms = rolePermissions[user.role] || []
      return perms.includes('all') || perms.includes(moduleKey)
    },
    [user, rolePermissions]
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAuthenticated: Boolean(user),
        login,
        loginWithCredentials,
        logout,
        switchRole,
        switchUser,
        updateUserProfile,
        rolePermissions,
        toggleRolePermission,
        canAccess,
        superAdminUser: SUPER_ADMIN_USER,
        demoUsers: DEFAULT_DEMO_USERS,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
