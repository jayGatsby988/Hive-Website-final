'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Save, KeyRound, LogOut, Building2, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/contexts/OrganizationContext';
import { supabase } from '@/lib/supabase';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

function NoticeLine({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p
      role="status"
      className={`text-sm rounded-xl px-4 py-3 border ${
        notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'
      }`}
    >
      {notice.text}
    </p>
  );
}

export default function SettingsPage() {
  const { user, loading, updateProfile, signOut } = useAuth();
  const { organizations } = useOrganization();
  const router = useRouter();
  const params = useSearchParams();
  const isReset = params.get('reset') === '1';

  const [profile, setProfile] = useState({ name: '', phone: '', job_title: '', bio: '' });
  const [profileNotice, setProfileNotice] = useState<Notice>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordNotice, setPasswordNotice] = useState<Notice>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        phone: user.phone || '',
        job_title: user.job_title || '',
        bio: user.bio || '',
      });
    }
  }, [user]);

  useEffect(() => {
    if (!loading && !user && !isReset) router.replace('/login');
  }, [loading, user, isReset, router]);

  useEffect(() => {
    if (isReset) document.getElementById('password')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isReset]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    setSavingProfile(true);
    const { error } = await updateProfile({
      name: profile.name.trim(),
      phone: profile.phone.trim() || undefined,
      job_title: profile.job_title.trim() || undefined,
      bio: profile.bio.trim() || undefined,
    } as any);
    setSavingProfile(false);
    setProfileNotice(error ? { kind: 'error', text: (error as any).message || 'Could not save your profile.' } : { kind: 'ok', text: 'Profile saved.' });
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordNotice(null);
    if (password.length < 8) return setPasswordNotice({ kind: 'error', text: 'Use at least 8 characters.' });
    if (password !== confirm) return setPasswordNotice({ kind: 'error', text: 'The two passwords do not match.' });
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSavingPassword(false);
    if (error) return setPasswordNotice({ kind: 'error', text: error.message });
    setPassword('');
    setConfirm('');
    setPasswordNotice({ kind: 'ok', text: 'Password updated. You are signed in with it now.' });
    if (isReset) router.replace('/settings');
  };

  const signOutEverywhere = async () => {
    await supabase.auth.signOut({ scope: 'global' } as any).catch(() => signOut());
    router.push('/login');
  };

  if (loading) {
    return (
      <DashboardLayout title="Settings">
        <div className="flex items-center justify-center min-h-[40vh]">
          <span className="spinner" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Settings">
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4">
          <p className="label-mono">Account</p>
          <h2 className="display text-3xl mt-2">{user?.name || 'Your account'}</h2>
          <p className="mt-2 text-sm text-ink-mute break-all">{user?.email}</p>
          <p className="mt-1 label-mono capitalize">{user?.role?.replace('_', ' ')}</p>

          <div className="mt-8">
            <p className="label-mono mb-3">Organizations</p>
            <ul className="space-y-2">
              {organizations.length === 0 && <li className="text-sm text-ink-mute">You have not joined one yet.</li>}
              {organizations.map((o) => (
                <li key={o.id}>
                  <Link href={`/organizations/${o.id}`} className="group flex items-center gap-3 text-sm">
                    <span className="w-7 h-7 rounded-md bg-paper-3 inline-flex items-center justify-center text-2xs font-bold">{o.name.charAt(0)}</span>
                    <span className="flex-1 truncate">{o.name}</span>
                    <span className="text-2xs text-ink-mute capitalize">{o.userRole}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-ink-mute group-hover:text-ink" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/organizations" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold border-b border-ink/30 hover:border-ink pb-0.5">
              <Building2 className="w-4 h-4" /> Join or create an organization
            </Link>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <HiveCard>
            <form onSubmit={saveProfile} className="space-y-5">
              <div>
                <h3 className="display text-2xl">Profile</h3>
                <p className="text-sm text-ink-mute mt-1">What organizers and members see.</p>
              </div>
              <HiveInput label="Full name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
              <div className="grid sm:grid-cols-2 gap-4">
                <HiveInput label="Phone" type="tel" placeholder="Optional" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                <HiveInput label="Title or grade" placeholder="e.g. Junior, Treasurer" value={profile.job_title} onChange={(e) => setProfile({ ...profile, job_title: e.target.value })} />
              </div>
              <div>
                <label htmlFor="bio" className="label-mono block mb-2">Bio</label>
                <textarea
                  id="bio"
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl bg-white text-ink text-sm border border-line-strong placeholder:text-ink-mute focus:outline-none focus:border-ink focus:shadow-hive-glow resize-none"
                  placeholder="A line about you"
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                />
              </div>
              <HiveInput label="Email" value={user?.email || ''} disabled hint="Email changes are handled by your organization administrator for now." />
              <NoticeLine notice={profileNotice} />
              <div className="flex justify-end">
                <HiveButton type="submit" variant="secondary" loading={savingProfile}>
                  <Save className="w-4 h-4" /> Save profile
                </HiveButton>
              </div>
            </form>
          </HiveCard>

          <HiveCard delay={0.05}>
            <form id="password" onSubmit={savePassword} className="space-y-5 scroll-mt-28">
              <div>
                <h3 className="display text-2xl">{isReset ? 'Choose a new password' : 'Password'}</h3>
                <p className="text-sm text-ink-mute mt-1">
                  {isReset ? 'You followed a reset link. Pick a new password below.' : 'At least 8 characters. You stay signed in on this device.'}
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <HiveInput label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <HiveInput label="Confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
              <NoticeLine notice={passwordNotice} />
              <div className="flex justify-end">
                <HiveButton type="submit" variant="secondary" loading={savingPassword}>
                  <KeyRound className="w-4 h-4" /> Update password
                </HiveButton>
              </div>
            </form>
          </HiveCard>

          <HiveCard delay={0.1}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="display text-2xl">Sessions</h3>
                <p className="text-sm text-ink-mute mt-1">Sign out of HIVE on every device, including this one.</p>
              </div>
              <HiveButton variant="danger" onClick={signOutEverywhere}>
                <LogOut className="w-4 h-4" /> Sign out everywhere
              </HiveButton>
            </div>
          </HiveCard>
        </div>
      </div>
    </DashboardLayout>
  );
}
