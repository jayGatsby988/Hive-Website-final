'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { usePathname, useRouter } from 'next/navigation'
import { useOrganization } from '@/contexts/OrganizationContext'
import { usePermissions } from '@/components/common/ProtectedRoute'
import { Plus } from 'lucide-react'

interface FloatingCreateEventButtonProps {
  className?: string
}

/**
 * Quick "new event" action for organization admins. Hidden on the marketing,
 * auth and event-creation pages where it would only get in the way.
 */
export default function FloatingCreateEventButton({ className = '' }: FloatingCreateEventButtonProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { selectedOrg, canCreateEvents } = useOrganization()
  const { isAdmin } = usePermissions()

  const hiddenOn = ['/', '/login', '/signup', '/forgot-password', '/terms', '/privacy']
  if (!pathname || hiddenOn.includes(pathname) || pathname.endsWith('/events/create')) return null
  if (!isAdmin || !canCreateEvents || !selectedOrg) return null

  return (
    <motion.button
      onClick={() => router.push(`/organizations/${selectedOrg.id}/events/create`)}
      className={`fixed bottom-5 right-5 z-40 h-12 pl-4 pr-5 rounded-full bg-ink text-paper shadow-hive-lift inline-flex items-center gap-2 text-sm font-semibold hover:bg-ink-soft transition-colors ${className}`}
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1], delay: 0.3 }}
      aria-label="Create a new event"
    >
      <Plus className="w-4 h-4" />
      New event
    </motion.button>
  )
}
