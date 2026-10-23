'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Building2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/layout/DashboardLayout'
import HiveButton from '@/components/common/HiveButton'
import HiveInput from '@/components/common/HiveInput'
import { ProtectedRoute } from '@/components/common/ProtectedRoute'
import { organizationService } from '@/lib/services'
import { useAuth } from '@/contexts/AuthContext'

const textareaClass =
  'w-full px-4 py-3 rounded-xl bg-white text-ink text-sm border border-line-strong placeholder:text-ink-mute focus:outline-none focus:border-ink focus:shadow-hive-glow resize-none'

export default function CreateOrganizationPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    address: '',
    email: '',
    website: '',
    phone: '',
    logo_url: '',
    is_active: true,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const generateJoinCode = () => {
    // Generate a random 6-character alphanumeric code
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 6; i++) {
      code += characters.charAt(Math.floor(Math.random() * characters.length))
    }
    return code
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    setLoading(true)

    try {
      if (!user) {
        setError('Sign in before creating an organization.')
        return
      }

      const joinCode = generateJoinCode()

      const organization = await organizationService.create({
        name: formData.name.trim(),
        description: formData.description.trim(),
        address: formData.address.trim(),
        email: formData.email.trim(),
        website: formData.website.trim(),
        phone: formData.phone.trim(),
        logo_url: formData.logo_url.trim() || undefined,
        is_active: formData.is_active,
        created_by: user.id,
        join_code: joinCode,
      })

      // Join the organization as admin
      await organizationService.joinOrganization(organization.id, user.id, 'admin')

      setSuccess(true)

      // Redirect after a short delay to show the confirmation
      setTimeout(() => {
        router.push(`/organizations/${organization.id}`)
      }, 2000)
    } catch (err: any) {
      setError(err?.message || 'Could not create the organization. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const actions = (
    <Link
      href="/organizations"
      className="h-9 px-4 rounded-full border border-line-strong text-sm font-semibold inline-flex items-center gap-2 hover:border-ink"
    >
      <ArrowLeft className="w-4 h-4" /> Organizations
    </Link>
  )

  return (
    <DashboardLayout title="Create organization" actions={actions}>
      <ProtectedRoute>
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-4"
          >
            <p className="label-mono">New organization</p>
            <h2 className="display text-4xl mt-2">Set up your organization</h2>
            <p className="mt-3 text-ink-soft">
              You become its administrator and get a six-character join code to share with members.
            </p>

            <dl className="mt-8 space-y-4 text-sm">
              {[
                { t: 'A join code', d: 'Members enter it on their Organizations page to join.' },
                { t: 'Events and hours', d: 'Create events, take attendance and approve volunteer hours.' },
                { t: 'Roles and settings', d: 'Promote moderators and edit these details any time.' },
              ].map((item) => (
                <div key={item.t} className="flex gap-3">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-honey shrink-0" aria-hidden />
                  <div>
                    <dt className="font-semibold text-ink">{item.t}</dt>
                    <dd className="text-ink-soft">{item.d}</dd>
                  </div>
                </div>
              ))}
            </dl>

            {user?.name && (
              <p className="mt-8 label-mono">Creating as {user.name}</p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="lg:col-span-8"
          >
            <form onSubmit={handleSubmit} className="surface p-6 sm:p-8 shadow-hive-card space-y-6">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-paper-2 inline-flex items-center justify-center text-ink-soft">
                  <Building2 className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="display text-2xl">Details</h3>
                  <p className="text-sm text-ink-mute">Only the name and description are required.</p>
                </div>
              </div>

              <HiveInput
                label="Organization name"
                placeholder="e.g. Riverside Food Bank"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />

              <div>
                <label htmlFor="description" className="label-mono block mb-2">
                  Description
                </label>
                <textarea
                  id="description"
                  className={textareaClass}
                  placeholder="What the organization does and who it serves"
                  rows={4}
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  required
                />
              </div>

              <HiveInput
                label="Address"
                placeholder="Optional"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <HiveInput
                  label="Contact email"
                  type="email"
                  placeholder="Optional"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                />
                <HiveInput
                  label="Phone"
                  type="tel"
                  placeholder="Optional"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <HiveInput
                  label="Website"
                  type="url"
                  placeholder="https://"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                />
                <HiveInput
                  label="Logo URL"
                  type="url"
                  placeholder="https://"
                  hint="A square image works best."
                  value={formData.logo_url}
                  onChange={(e) => handleInputChange('logo_url', e.target.value)}
                />
              </div>

              {success && (
                <p role="status" className="text-sm rounded-xl px-4 py-3 border bg-honey-soft border-honey/40 text-ink">
                  Organization created. Taking you to its page…
                </p>
              )}

              {error && (
                <p role="alert" className="text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                <HiveButton type="button" variant="outline" onClick={() => router.push('/organizations')}>
                  Cancel
                </HiveButton>
                <HiveButton type="submit" variant="secondary" loading={loading} disabled={success}>
                  {success ? 'Created' : 'Create organization'}
                </HiveButton>
              </div>
            </form>
          </motion.div>
        </div>
      </ProtectedRoute>
    </DashboardLayout>
  )
}
