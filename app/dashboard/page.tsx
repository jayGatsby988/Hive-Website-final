'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'

/** Sends each person to the dashboard that matches their role. */
export default function DashboardPage() {
  const { user, loading } = useAuth()
  const { isAdmin, loading: orgLoading } = useOrganization()
  const router = useRouter()

  useEffect(() => {
    if (loading || orgLoading) return
    if (!user) return router.replace('/login')
    if (user.role === 'super_admin') return router.replace('/super-admin')
    router.replace(isAdmin ? '/dashboard/admin' : '/dashboard/user')
  }, [user, loading, orgLoading, isAdmin, router])

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-ink-mute">
        <span className="spinner" /> Opening your dashboard…
      </div>
    </div>
  )
}
