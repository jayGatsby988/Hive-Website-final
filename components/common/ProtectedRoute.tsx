'use client'

import React from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'
import { hasPermission, Permission } from '@/lib/permissions'
import { motion } from 'framer-motion'
import Link from 'next/link'

interface ProtectedRouteProps {
  children: React.ReactNode
  permission?: Permission
  requireAdmin?: boolean
  requireSuperAdmin?: boolean
  fallback?: React.ReactNode
  organizationId?: string
}

export function ProtectedRoute({ 
  children, 
  permission, 
  requireAdmin = false,
  requireSuperAdmin = false,
  fallback = <AccessDenied />,
  organizationId
}: ProtectedRouteProps) {
  const { user, loading: authLoading } = useAuth()
  const { userRole, userPermissions, loading: orgLoading } = useOrganization()

  // Avoid flicker/false negatives while auth/org is still loading
  if (authLoading || orgLoading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center gap-3 text-sm text-ink-mute">
        <span className="spinner" /> Checking your access…
      </div>
    )
  }

  // Check super admin requirement
  if (requireSuperAdmin && user?.role !== 'super_admin') {
    return <>{fallback}</>
  }

  // Check admin requirement (includes moderators)
  if (requireAdmin && user?.role !== 'super_admin' && userRole !== 'admin' && userRole !== 'moderator') {
    return <>{fallback}</>
  }

  // Check specific permission
  if (permission && !hasPermission(user, permission, organizationId, userRole || undefined)) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

function AccessDenied() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
      className="min-h-[50vh] flex items-center"
    >
      <div className="max-w-md">
        <p className="label-mono">Not available</p>
        <h2 className="display text-3xl sm:text-4xl mt-2">You do not have access to this page</h2>
        <p className="mt-3 text-ink-soft">
          It is limited to administrators of this organization. If you think that is a mistake, ask an organizer to update your role.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => window.history.back()}
            className="h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold hover:bg-ink-soft transition-colors"
          >
            Go back
          </button>
          <Link
            href="/dashboard"
            className="h-11 px-5 rounded-full border border-line-strong text-sm font-semibold inline-flex items-center hover:border-ink transition-colors"
          >
            Your dashboard
          </Link>
        </div>
      </div>
    </motion.div>
  )
}

// Higher-order component for protecting routes
export function withPermission<P extends object>(
  Component: React.ComponentType<P>,
  permission?: Permission,
  requireAdmin = false,
  requireSuperAdmin = false
) {
  return function ProtectedComponent(props: P) {
    return (
      <ProtectedRoute 
        permission={permission}
        requireAdmin={requireAdmin}
        requireSuperAdmin={requireSuperAdmin}
      >
        <Component {...props} />
      </ProtectedRoute>
    )
  }
}

// Hook for checking permissions
export function usePermissions() {
  const { user } = useAuth()
  const { userRole, userPermissions } = useOrganization()

  const hasPermissionCheck = (permission: Permission, orgId?: string) => {
    return hasPermission(user, permission, orgId, userRole || undefined)
  }

  const isAdmin = userRole === 'admin' || user?.role === 'super_admin'
  const isSuperAdmin = user?.role === 'super_admin'

  return {
    hasPermission: hasPermissionCheck,
    userPermissions,
    isAdmin,
    isSuperAdmin,
    userRole
  }
}