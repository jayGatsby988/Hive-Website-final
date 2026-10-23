'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';
import OrganizationCard from '@/components/organizations/OrganizationCard';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { organizationService, userService } from '@/lib/services';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/contexts/OrganizationContext';
import { Organization } from '@/lib/types';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

function roleLabel(role?: string) {
  if (role === 'admin') return 'Admin';
  if (role === 'moderator') return 'Moderator';
  return 'Member';
}

export default function OrganizationsPage() {
  const { user } = useAuth();
  const { refreshOrganizations } = useOrganization();
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [myOrganizations, setMyOrganizations] = useState<Organization[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadMyOrganizations = useCallback(async () => {
    if (!user) {
      setLoadingOrgs(false);
      return;
    }
    try {
      setLoadingOrgs(true);
      setLoadError(null);
      const orgs = await userService.getUserOrganizations(user.id);
      setMyOrganizations(orgs);
    } catch (error: any) {
      console.error('Error loading organizations:', error);
      setLoadError(error?.message || 'Could not load your organizations.');
    } finally {
      setLoadingOrgs(false);
    }
  }, [user]);

  useEffect(() => {
    loadMyOrganizations();
  }, [loadMyOrganizations]);

  const handleJoinWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (!user) {
      setNotice({ kind: 'error', text: 'Sign in before entering a join code.' });
      return;
    }
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      setNotice({ kind: 'error', text: 'Enter the join code your organizer gave you.' });
      return;
    }

    try {
      setJoining(true);

      const { data: org, error: orgError } = await supabase
        .from('organizations')
        .select('*')
        .eq('join_code', code)
        .eq('is_active', true)
        .maybeSingle();

      if (orgError || !org) {
        setNotice({ kind: 'error', text: 'That code does not match an active organization. Check it and try again.' });
        return;
      }

      const { data: existingMember } = await supabase
        .from('organization_members')
        .select('id')
        .eq('organization_id', org.id)
        .eq('user_id', user.id)
        .eq('is_active', true)
        .maybeSingle();

      if (existingMember) {
        setNotice({ kind: 'error', text: `You are already a member of ${org.name}.` });
        return;
      }

      await organizationService.joinOrganization(org.id, user.id, 'member');
      await refreshOrganizations();
      await loadMyOrganizations();

      setJoinCode('');
      setNotice({ kind: 'ok', text: `You joined ${org.name}. It now appears in your sidebar and on your dashboard.` });
    } catch (err: any) {
      console.error('Error joining organization:', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not join the organization. Please try again.' });
    } finally {
      setJoining(false);
    }
  };

  const actions = (
    <Link
      href="/organizations/create"
      className="h-9 px-4 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink-soft"
    >
      <Plus className="w-4 h-4" /> Create
    </Link>
  );

  return (
    <DashboardLayout title="Organizations" actions={actions}>
      <ProtectedRoute>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10">
          <p className="label-mono">Organizations</p>
          <h2 className="display text-4xl sm:text-5xl mt-2">Your organizations</h2>
          <p className="mt-3 text-ink-soft max-w-xl">
            {myOrganizations.length > 0
              ? `You belong to ${myOrganizations.length} organization${myOrganizations.length === 1 ? '' : 's'}. Open one to see its events, members and your hours.`
              : 'Join one with the code from your organizer, or create your own and share its code with members.'}
          </p>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="surface p-6 sm:p-8 shadow-hive-card mb-10"
          aria-labelledby="join-heading"
        >
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="label-mono">Join with a code</p>
              <h3 id="join-heading" className="display text-2xl mt-2">
                Have a join code?
              </h3>
              <p className="text-sm text-ink-soft mt-2">
                Codes are six letters and numbers. Ask your organization administrator if you do not have one.
              </p>
            </div>
            <form onSubmit={handleJoinWithCode} className="lg:col-span-7 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
                <HiveInput
                  label="Join code"
                  placeholder="ABC123"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="font-mono tracking-[0.3em] uppercase text-base"
                  maxLength={10}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  required
                />
                <HiveButton type="submit" loading={joining} className="sm:w-auto w-full">
                  <KeyRound className="w-4 h-4" /> Join
                </HiveButton>
              </div>
              {notice && (
                <p
                  role={notice.kind === 'error' ? 'alert' : 'status'}
                  className={`text-sm rounded-xl px-4 py-3 border ${
                    notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {notice.text}
                </p>
              )}
            </form>
          </div>
        </motion.section>

        {loadingOrgs ? (
          <div className="flex items-center justify-center min-h-[30vh] text-sm text-ink-mute gap-3">
            <span className="spinner" /> Loading your organizations…
          </div>
        ) : loadError ? (
          <p role="alert" className="text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
            {loadError}
          </p>
        ) : myOrganizations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {myOrganizations.map((org, index) => (
              <OrganizationCard
                key={org.id}
                name={org.name}
                description={org.description}
                location={org.address}
                badge={roleLabel((org as any).userRole)}
                logo={org.logo_url}
                delay={index * 0.05}
                isJoined
                onViewDetails={() => router.push(`/organizations/${org.id}`)}
              />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="surface p-8 sm:p-10 shadow-hive-card bg-ink text-paper border-ink"
          >
            <p className="label-mono !text-paper/50">Nothing here yet</p>
            <h3 className="display text-3xl mt-2">Start your own organization</h3>
            <p className="text-paper/70 text-sm mt-3 max-w-lg">
              Creating one makes you its administrator and gives you a join code. Share the code and your members show up
              in your sidebar, with their events on everyone&apos;s calendar.
            </p>
            <Link
              href="/organizations/create"
              className="mt-6 h-11 px-5 rounded-full bg-honey text-ink text-sm font-semibold inline-flex items-center gap-2 hover:bg-honey-deep"
            >
              <Plus className="w-4 h-4" /> Create an organization
            </Link>
          </motion.div>
        )}
      </ProtectedRoute>
    </DashboardLayout>
  );
}
