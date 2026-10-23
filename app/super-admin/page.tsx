'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Users, Shield, UserPlus, Building2, Pencil, Trash2, Search, UserCheck, UserMinus } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import StatCard from '@/components/dashboard/StatCard';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import HiveModal from '@/components/common/HiveModal';
import HiveInput from '@/components/common/HiveInput';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { User } from '@/lib/types';

interface AdminUser extends User {
  last_login?: string;
  is_active: boolean;
  organizations_count: number;
}

type Notice = { kind: 'ok' | 'error'; text: string } | null;

const fieldClass =
  'w-full h-11 px-4 rounded-xl bg-white text-ink text-sm border border-line-strong transition-[border-color,box-shadow] duration-200 focus:outline-none focus:border-ink focus:shadow-hive-glow';

const emptyAdminForm = { name: '', email: '', password: '', role: 'admin' as 'admin' | 'super_admin', job_title: '', phone: '' };
const emptyOrgForm = { name: '', description: '', address: '', email: '', website: '', phone: '', logo_url: '', category: '' };

function NoticeLine({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p
      role={notice.kind === 'error' ? 'alert' : 'status'}
      className={`text-sm rounded-xl px-4 py-3 border ${notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'}`}
    >
      {notice.text}
    </p>
  );
}

export default function SuperAdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageNotice, setPageNotice] = useState<Notice>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateOrgModalOpen, setIsCreateOrgModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalNotice, setModalNotice] = useState<Notice>(null);
  const [stats, setStats] = useState({ totalAdmins: 0, activeAdmins: 0, totalUsers: 0, totalOrganizations: 0 });

  const [formData, setFormData] = useState(emptyAdminForm);
  const [orgFormData, setOrgFormData] = useState(emptyOrgForm);

  const loadSuperAdminData = useCallback(async () => {
    try {
      setLoading(true);
      setPageNotice(null);

      const { data: admins, error: adminsError } = await supabase
        .from('users')
        .select('*')
        .in('role', ['admin', 'super_admin'])
        .order('created_at', { ascending: false });

      if (adminsError) throw adminsError;

      const { count: totalUsers } = await supabase.from('users').select('*', { count: 'exact', head: true });
      const { count: totalOrgs } = await supabase.from('organizations').select('*', { count: 'exact', head: true });

      setAdminUsers((admins || []) as AdminUser[]);
      setStats({
        totalAdmins: admins?.length || 0,
        activeAdmins: admins?.filter((a: any) => a.is_verified)?.length || 0,
        totalUsers: totalUsers || 0,
        totalOrganizations: totalOrgs || 0,
      });
    } catch (error: any) {
      console.error('Error loading super admin data:', error);
      setPageNotice({ kind: 'error', text: error?.message || 'Could not load administrators.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'super_admin') {
      loadSuperAdminData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadSuperAdminData]);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalNotice(null);
    if (!formData.name.trim() || !formData.email.trim() || formData.password.length < 8) {
      setModalNotice({ kind: 'error', text: 'Name, email and a password of at least 8 characters are required.' });
      return;
    }
    try {
      setSaving(true);
      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: { data: { name: formData.name, role: formData.role } },
      });

      if (error) throw error;

      if (data.user) {
        const { data: existingUser } = await supabase.from('users').select('id').eq('id', data.user.id).maybeSingle();

        if (!existingUser) {
          const { error: profileError } = await supabase.from('users').insert({
            id: data.user.id,
            email: formData.email,
            name: formData.name,
            role: formData.role,
            job_title: formData.job_title,
            phone: formData.phone,
            is_verified: true,
            admin: true,
          });

          if (profileError && profileError.code !== '23505') {
            throw profileError;
          }
        }

        await loadSuperAdminData();
        setIsCreateModalOpen(false);
        setFormData(emptyAdminForm);
        setPageNotice({ kind: 'ok', text: `${formData.name} was added as ${formData.role === 'super_admin' ? 'a super admin' : 'an admin'}.` });
      }
    } catch (error: any) {
      console.error('Error creating admin:', error);
      setModalNotice({ kind: 'error', text: error?.message || 'Could not create the administrator.' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setModalNotice(null);
    try {
      setSaving(true);
      const { error } = await supabase
        .from('users')
        .update({ name: formData.name, role: formData.role, job_title: formData.job_title, phone: formData.phone })
        .eq('id', selectedUser.id);

      if (error) throw error;

      await loadSuperAdminData();
      setIsEditModalOpen(false);
      setSelectedUser(null);
      setPageNotice({ kind: 'ok', text: `${formData.name} was updated.` });
    } catch (error: any) {
      console.error('Error updating admin:', error);
      setModalNotice({ kind: 'error', text: error?.message || 'Could not save the changes.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAdmin = async (admin: AdminUser) => {
    if (!confirm(`Delete ${admin.name}'s account? This cannot be undone.`)) return;
    try {
      setBusyId(admin.id);
      setPageNotice(null);
      const { error } = await supabase.from('users').delete().eq('id', admin.id);
      if (error) throw error;
      await loadSuperAdminData();
      setPageNotice({ kind: 'ok', text: `${admin.name} was deleted.` });
    } catch (error: any) {
      console.error('Error deleting admin:', error);
      setPageNotice({ kind: 'error', text: error?.message || 'Could not delete that administrator.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAdminStatus = async (admin: AdminUser) => {
    try {
      setBusyId(admin.id);
      setPageNotice(null);
      const { error } = await supabase.from('users').update({ is_verified: !admin.is_verified }).eq('id', admin.id);
      if (error) throw error;
      await loadSuperAdminData();
    } catch (error: any) {
      console.error('Error toggling admin status:', error);
      setPageNotice({ kind: 'error', text: error?.message || 'Could not change that administrator’s status.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setModalNotice(null);
    if (!orgFormData.name.trim()) {
      setModalNotice({ kind: 'error', text: 'The organization needs a name.' });
      return;
    }
    try {
      setSaving(true);
      const { data: organization, error: orgError } = await supabase
        .from('organizations')
        .insert({
          name: orgFormData.name,
          description: orgFormData.description,
          address: orgFormData.address,
          email: orgFormData.email,
          website: orgFormData.website,
          phone: orgFormData.phone,
          logo_url: orgFormData.logo_url || null,
          created_by: user.id,
          is_active: true,
        })
        .select()
        .single();

      if (orgError) throw orgError;

      const { error: joinError } = await supabase.from('organization_members').insert({
        organization_id: organization.id,
        user_id: user.id,
        role: 'admin',
        joined_at: new Date().toISOString(),
        is_active: true,
      });

      if (joinError) throw joinError;

      await loadSuperAdminData();
      setIsCreateOrgModalOpen(false);
      setOrgFormData(emptyOrgForm);
      setPageNotice({ kind: 'ok', text: `${orgFormData.name} was created and you were added as its admin.` });
    } catch (error: any) {
      console.error('Error creating organization:', error);
      setModalNotice({ kind: 'error', text: error?.message || 'Could not create the organization.' });
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (admin: AdminUser) => {
    setSelectedUser(admin);
    setModalNotice(null);
    setFormData({
      name: admin.name,
      email: admin.email,
      password: '',
      role: admin.role as 'admin' | 'super_admin',
      job_title: admin.job_title || '',
      phone: admin.phone || '',
    });
    setIsEditModalOpen(true);
  };

  const filteredAdmins = adminUsers.filter(
    (admin) => admin.name?.toLowerCase().includes(searchQuery.toLowerCase()) || admin.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (authLoading || loading) {
    return (
      <DashboardLayout userRole="super_admin" title="Super admin">
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" /> Loading administrators…
        </div>
      </DashboardLayout>
    );
  }

  if (user?.role !== 'super_admin') {
    return (
      <DashboardLayout userRole="admin" title="Super admin">
        <div className="max-w-md">
          <p className="label-mono">Super admin</p>
          <h2 className="display text-3xl mt-2">This area is for super admins</h2>
          <p className="mt-3 text-ink-soft">Your account does not have that role. If it should, ask another super admin to grant it.</p>
          <Link href="/dashboard" className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center">
            Back to the dashboard
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const actions = (
    <div className="flex items-center gap-2">
      <HiveButton size="sm" variant="outline" onClick={() => { setModalNotice(null); setIsCreateOrgModalOpen(true); }}>
        <Building2 className="w-4 h-4" /> New organization
      </HiveButton>
      <HiveButton size="sm" variant="secondary" onClick={() => { setModalNotice(null); setIsCreateModalOpen(true); }}>
        <UserPlus className="w-4 h-4" /> New admin
      </HiveButton>
    </div>
  );

  const roleFields = (
    <>
      <div>
        <label htmlFor="admin-role" className="label-mono block mb-2">
          Role
        </label>
        <select id="admin-role" className={fieldClass} value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'super_admin' })}>
          <option value="admin">Admin</option>
          <option value="super_admin">Super admin</option>
        </select>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <HiveInput label="Job title" placeholder="Optional" value={formData.job_title} onChange={(e) => setFormData({ ...formData, job_title: e.target.value })} />
        <HiveInput label="Phone" type="tel" placeholder="Optional" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
      </div>
    </>
  );

  return (
    <DashboardLayout userRole="super_admin" title="Super admin" actions={actions}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10">
        <p className="label-mono">HIVE · Super admin</p>
        <h2 className="display text-4xl sm:text-5xl mt-2">Administrators</h2>
        <p className="mt-3 text-ink-soft max-w-2xl">Every admin and super admin account across HIVE, and the organizations they run.</p>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Admins" value={stats.totalAdmins} icon={Shield} note="admin and super admin accounts" />
        <StatCard title="Verified" value={stats.activeAdmins} icon={UserCheck} note={`${stats.totalAdmins - stats.activeAdmins} not verified`} delay={0.05} />
        <StatCard title="Users" value={stats.totalUsers} icon={Users} note="all accounts" delay={0.1} />
        <StatCard title="Organizations" value={stats.totalOrganizations} icon={Building2} note="across HIVE" delay={0.15} />
      </div>

      {pageNotice && (
        <div className="mb-6">
          <NoticeLine notice={pageNotice} />
        </div>
      )}

      <HiveCard delay={0.2}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h3 className="display text-2xl">Admin accounts</h3>
          <div className="relative sm:w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-mute pointer-events-none" />
            <HiveInput type="search" placeholder="Search by name or email" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-11" aria-label="Search admins" />
          </div>
        </div>

        {filteredAdmins.length === 0 ? (
          <p className="py-8 text-sm text-ink-mute text-center">
            {adminUsers.length === 0 ? 'No administrators yet. Create the first one from the button above.' : 'No administrator matches that search.'}
          </p>
        ) : (
          <div className="overflow-x-auto -mx-6">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="text-left py-3 pl-6 pr-3 label-mono font-normal">Administrator</th>
                  <th className="text-left py-3 px-3 label-mono font-normal">Role</th>
                  <th className="text-left py-3 px-3 label-mono font-normal">Status</th>
                  <th className="text-left py-3 px-3 label-mono font-normal">Joined</th>
                  <th className="text-right py-3 pl-3 pr-6 label-mono font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredAdmins.map((admin) => {
                  const busy = busyId === admin.id;
                  const isSelf = admin.id === user?.id;
                  return (
                    <tr key={admin.id} className={busy ? 'opacity-60' : ''}>
                      <td className="py-3 pl-6 pr-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-full bg-paper-3 inline-flex items-center justify-center text-sm font-bold text-ink shrink-0">
                            {(admin.name || '?').charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">
                              {admin.name}
                              {isSelf && <span className="ml-2 text-2xs uppercase tracking-wider text-ink-mute">You</span>}
                            </p>
                            <p className="text-xs text-ink-mute truncate">{admin.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2.5 py-1 rounded-full text-2xs font-semibold uppercase tracking-wider ${admin.role === 'super_admin' ? 'bg-ink text-paper' : 'bg-paper-2 text-ink-soft'}`}>
                          {admin.role === 'super_admin' ? 'Super admin' : 'Admin'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1.5 font-semibold ${admin.is_verified ? 'text-emerald-700' : 'text-ink-mute'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${admin.is_verified ? 'bg-emerald-700' : 'bg-ink-mute'}`} />
                          {admin.is_verified ? 'Verified' : 'Not verified'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-ink-soft tnum whitespace-nowrap">
                        {admin.created_at ? new Date(admin.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <HiveButton variant="outline" size="sm" onClick={() => openEditModal(admin)} disabled={busy} aria-label={`Edit ${admin.name}`}>
                            <Pencil className="w-4 h-4" />
                          </HiveButton>
                          <HiveButton variant="outline" size="sm" onClick={() => handleToggleAdminStatus(admin)} disabled={busy || isSelf}>
                            {admin.is_verified ? <UserMinus className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                            {admin.is_verified ? 'Unverify' : 'Verify'}
                          </HiveButton>
                          {admin.role !== 'super_admin' && (
                            <HiveButton variant="danger" size="sm" onClick={() => handleDeleteAdmin(admin)} disabled={busy} aria-label={`Delete ${admin.name}`}>
                              <Trash2 className="w-4 h-4" />
                            </HiveButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </HiveCard>

      <HiveModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="New administrator" description="Creates the account and signs them up with the password you set." size="sm">
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          <HiveInput label="Full name" placeholder="Their name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <HiveInput label="Email" type="email" placeholder="name@example.org" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
          <HiveInput
            label="Temporary password"
            type="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            hint="At least 8 characters. They can change it in Settings."
            required
          />
          {roleFields}
          <NoticeLine notice={modalNotice} />
          <div className="flex gap-2 pt-2">
            <HiveButton type="submit" className="flex-1" loading={saving}>
              Create admin
            </HiveButton>
            <HiveButton type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} disabled={saving}>
              Cancel
            </HiveButton>
          </div>
        </form>
      </HiveModal>

      <HiveModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit administrator" size="sm">
        <form onSubmit={handleUpdateAdmin} className="space-y-4">
          <HiveInput label="Full name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <HiveInput label="Email" type="email" value={formData.email} disabled hint="Email addresses cannot be changed here." />
          {roleFields}
          <NoticeLine notice={modalNotice} />
          <div className="flex gap-2 pt-2">
            <HiveButton type="submit" className="flex-1" loading={saving}>
              Save changes
            </HiveButton>
            <HiveButton type="button" variant="outline" onClick={() => setIsEditModalOpen(false)} disabled={saving}>
              Cancel
            </HiveButton>
          </div>
        </form>
      </HiveModal>

      <HiveModal isOpen={isCreateOrgModalOpen} onClose={() => setIsCreateOrgModalOpen(false)} title="New organization" description="You become its first admin." size="md">
        <form onSubmit={handleCreateOrganization} className="space-y-4">
          <HiveInput label="Name" placeholder="Organization name" value={orgFormData.name} onChange={(e) => setOrgFormData({ ...orgFormData, name: e.target.value })} required />
          <div>
            <label htmlFor="org-description" className="label-mono block mb-2">
              Description
            </label>
            <textarea
              id="org-description"
              className="w-full px-4 py-3 rounded-xl bg-white text-ink text-sm border border-line-strong placeholder:text-ink-mute focus:outline-none focus:border-ink focus:shadow-hive-glow resize-none"
              placeholder="What the organization does"
              rows={3}
              value={orgFormData.description}
              onChange={(e) => setOrgFormData({ ...orgFormData, description: e.target.value })}
            />
          </div>
          <HiveInput label="Address" placeholder="City, or a full address" value={orgFormData.address} onChange={(e) => setOrgFormData({ ...orgFormData, address: e.target.value })} />
          <div className="grid sm:grid-cols-2 gap-4">
            <HiveInput label="Contact email" type="email" placeholder="hello@example.org" value={orgFormData.email} onChange={(e) => setOrgFormData({ ...orgFormData, email: e.target.value })} />
            <HiveInput label="Phone" type="tel" placeholder="Optional" value={orgFormData.phone} onChange={(e) => setOrgFormData({ ...orgFormData, phone: e.target.value })} />
            <HiveInput label="Website" type="url" placeholder="https://" value={orgFormData.website} onChange={(e) => setOrgFormData({ ...orgFormData, website: e.target.value })} />
            <HiveInput label="Logo URL" type="url" placeholder="https://…/logo.png" value={orgFormData.logo_url} onChange={(e) => setOrgFormData({ ...orgFormData, logo_url: e.target.value })} />
          </div>
          <div>
            <label htmlFor="org-category" className="label-mono block mb-2">
              Category
            </label>
            <select id="org-category" className={fieldClass} value={orgFormData.category} onChange={(e) => setOrgFormData({ ...orgFormData, category: e.target.value })}>
              <option value="">Pick one</option>
              <option value="environment">Environment</option>
              <option value="education">Education</option>
              <option value="health">Health</option>
              <option value="community">Community</option>
              <option value="animals">Animals</option>
              <option value="social">Social</option>
              <option value="other">Other</option>
            </select>
          </div>
          <NoticeLine notice={modalNotice} />
          <div className="flex gap-2 pt-2">
            <HiveButton type="submit" className="flex-1" loading={saving}>
              Create organization
            </HiveButton>
            <HiveButton type="button" variant="outline" onClick={() => setIsCreateOrgModalOpen(false)} disabled={saving}>
              Cancel
            </HiveButton>
          </div>
        </form>
      </HiveModal>
    </DashboardLayout>
  );
}
