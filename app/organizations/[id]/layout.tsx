'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useOrganization } from '@/contexts/OrganizationContext';
import { useAuth } from '@/contexts/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';

/**
 * Every organization page renders inside the shared app shell. This layout
 * only makes sure the organization in the URL is the selected one.
 */
export default function OrganizationLayout({ children }: { children: React.ReactNode }) {
  const { selectedOrg, setSelectedOrg, organizations, loading } = useOrganization();
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const urlOrgId = params?.id as string;

  useEffect(() => {
    if (!loading && urlOrgId && organizations.length > 0) {
      const orgFromUrl = organizations.find((org) => org.id === urlOrgId);
      if (orgFromUrl && (!selectedOrg || selectedOrg.id !== urlOrgId)) {
        setSelectedOrg(orgFromUrl);
      }
    }
  }, [urlOrgId, organizations, loading, selectedOrg, setSelectedOrg]);

  if (loading || authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" /> Loading organization…
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <h2 className="display text-3xl">Sign in to continue</h2>
          <p className="mt-3 text-ink-soft">This organization is only visible to its members.</p>
          <Link href="/login" className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center">Sign in</Link>
        </div>
      </div>
    );
  }

  const inUrl = organizations.find((o) => o.id === urlOrgId);
  if (!inUrl) {
    return (
      <DashboardLayout title="Organization">
        <div className="max-w-md">
          <p className="label-mono">Not available</p>
          <h2 className="display text-3xl mt-2">You are not a member of this organization</h2>
          <p className="mt-3 text-ink-soft">Ask an organizer for the join code, or go back to your organizations.</p>
          <Link href="/organizations" className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center">Back to organizations</Link>
        </div>
      </DashboardLayout>
    );
  }

  if (!selectedOrg || selectedOrg.id !== urlOrgId) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" />
        </div>
      </DashboardLayout>
    );
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
