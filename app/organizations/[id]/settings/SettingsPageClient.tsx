'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Save, Copy, Check, Plus, Trash2, ArrowUpRight } from 'lucide-react';
import { useOrganization } from '@/contexts/OrganizationContext';
import { organizationService, roleService } from '@/lib/services';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

interface OrgRole {
  id: string;
  role_name: string;
  is_public: boolean;
  options: string[];
}

function NoticeLine({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p
      role={notice.kind === 'error' ? 'alert' : 'status'}
      className={`text-sm rounded-xl px-4 py-3 border ${
        notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'
      }`}
    >
      {notice.text}
    </p>
  );
}

export default function SettingsPageClient() {
  const { selectedOrg, isAdmin, canManageMembers, refreshOrganizations } = useOrganization();
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({ name: '', description: '', website: '', address: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState<Notice>(null);

  const [roles, setRoles] = useState<OrgRole[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesNotice, setRolesNotice] = useState<Notice>(null);
  const [newRole, setNewRole] = useState('');
  const [newRolePublic, setNewRolePublic] = useState(true);
  const [addingRole, setAddingRole] = useState(false);
  const [deletingRole, setDeletingRole] = useState<string | null>(null);

  useEffect(() => {
    if (selectedOrg) {
      setForm({
        name: selectedOrg.name || '',
        description: selectedOrg.description || '',
        website: selectedOrg.website || '',
        address: selectedOrg.address || '',
        email: selectedOrg.email || '',
        phone: selectedOrg.phone || '',
      });
    }
  }, [selectedOrg]);

  const loadRoles = useCallback(async () => {
    if (!selectedOrg) return;
    try {
      setRolesLoading(true);
      setRoles((await roleService.getOrganizationRoles(selectedOrg.id)) as OrgRole[]);
    } catch (error: any) {
      console.error('Failed to load roles:', error);
      setRolesNotice({ kind: 'error', text: error?.message || 'Roles could not be loaded.' });
    } finally {
      setRolesLoading(false);
    }
  }, [selectedOrg]);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const copyJoinCode = async () => {
    if (!selectedOrg?.join_code) return;
    try {
      await navigator.clipboard.writeText(selectedOrg.join_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable in insecure contexts; the code stays visible to copy by hand.
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg || !isAdmin) return;
    setProfileNotice(null);
    if (!form.name.trim()) {
      setProfileNotice({ kind: 'error', text: 'The organization needs a name.' });
      return;
    }
    try {
      setSaving(true);
      await organizationService.update(selectedOrg.id, {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        website: form.website.trim() || undefined,
        address: form.address.trim() || undefined,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
      });
      await refreshOrganizations();
      setProfileNotice({ kind: 'ok', text: 'Settings saved.' });
    } catch (error: any) {
      console.error('Failed to save organization:', error);
      setProfileNotice({ kind: 'error', text: error?.message || 'Could not save the settings.' });
    } finally {
      setSaving(false);
    }
  };

  const addRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg || !isAdmin) return;
    const name = newRole.trim();
    setRolesNotice(null);
    if (!name) return;
    try {
      setAddingRole(true);
      await roleService.createOrganizationRole(selectedOrg.id, name, newRolePublic, []);
      setNewRole('');
      setNewRolePublic(true);
      await loadRoles();
      setRolesNotice({ kind: 'ok', text: `“${name}” added. Members can pick it from their roles page.` });
    } catch (error: any) {
      console.error('Failed to create role:', error);
      setRolesNotice({ kind: 'error', text: error?.message || 'Could not create that role.' });
    } finally {
      setAddingRole(false);
    }
  };

  const deleteRole = async (roleName: string) => {
    if (!selectedOrg || !isAdmin) return;
    if (!confirm(`Delete the “${roleName}” role? It will be removed from every member who has it.`)) return;
    setRolesNotice(null);
    try {
      setDeletingRole(roleName);
      await roleService.deleteOrganizationRole(selectedOrg.id, roleName);
      await loadRoles();
      setRolesNotice({ kind: 'ok', text: `“${roleName}” deleted.` });
    } catch (error: any) {
      console.error('Failed to delete role:', error);
      setRolesNotice({ kind: 'error', text: error?.message || 'Could not delete that role.' });
    } finally {
      setDeletingRole(null);
    }
  };

  if (!selectedOrg) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Loading organization…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <p className="label-mono">{selectedOrg.name} · Settings</p>
        <h2 className="display text-3xl sm:text-4xl mt-2">Settings</h2>
        <p className="mt-2 text-ink-soft">
          {isAdmin ? 'The join code, the public details, and the roles members can pick.' : 'The join code and details of this organization. Only organizers can change them.'}
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-6">
          <HiveCard>
            <p className="label-mono">Join code</p>
            {selectedOrg.join_code ? (
              <>
                <p className="display text-4xl sm:text-5xl mt-3 tracking-[0.12em] tnum break-all">{selectedOrg.join_code}</p>
                <p className="mt-3 text-sm text-ink-soft">Members enter this code on the Organizations page to join {selectedOrg.name}.</p>
                <HiveButton variant="outline" size="sm" className="mt-5" onClick={copyJoinCode}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy code'}
                </HiveButton>
              </>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">This organization has no join code yet. One is generated when the organization is created.</p>
            )}
          </HiveCard>

          <HiveCard delay={0.05}>
            <p className="label-mono">Shortcuts</p>
            <ul className="mt-3 divide-y divide-line">
              {[
                { label: 'Members', note: canManageMembers ? 'Access and removal' : 'Who has joined', href: `/organizations/${selectedOrg.id}/members` },
                { label: 'My roles', note: 'What members see', href: `/organizations/${selectedOrg.id}/my-roles` },
                { label: 'Audit log', note: 'Who changed what', href: `/audit-log?org=${selectedOrg.id}` },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="group flex items-center gap-3 py-3">
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{item.label}</span>
                      <span className="block text-xs text-ink-mute">{item.note}</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-ink-mute group-hover:text-ink transition-colors" />
                  </Link>
                </li>
              ))}
            </ul>
          </HiveCard>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <HiveCard delay={0.1}>
            <form onSubmit={saveProfile} className="space-y-5">
              <div>
                <h3 className="display text-2xl">Details</h3>
                <p className="text-sm text-ink-mute mt-1">What members see when they look up the organization.</p>
              </div>
              <HiveInput label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required disabled={!isAdmin} />
              <div>
                <label htmlFor="org-description" className="label-mono block mb-2">
                  Description
                </label>
                <textarea
                  id="org-description"
                  rows={3}
                  disabled={!isAdmin}
                  className="w-full px-4 py-3 rounded-xl bg-white text-ink text-sm border border-line-strong placeholder:text-ink-mute focus:outline-none focus:border-ink focus:shadow-hive-glow resize-none disabled:opacity-60 disabled:bg-paper-2"
                  placeholder="A sentence about what the organization does"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <HiveInput label="Website" type="url" placeholder="https://" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} disabled={!isAdmin} />
                <HiveInput label="Address" placeholder="City, or a full address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} disabled={!isAdmin} />
                <HiveInput label="Contact email" type="email" placeholder="hello@example.org" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!isAdmin} />
                <HiveInput label="Phone" type="tel" placeholder="Optional" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} disabled={!isAdmin} />
              </div>
              <NoticeLine notice={profileNotice} />
              {isAdmin && (
                <div className="flex justify-end">
                  <HiveButton type="submit" variant="secondary" loading={saving}>
                    <Save className="w-4 h-4" /> Save details
                  </HiveButton>
                </div>
              )}
            </form>
          </HiveCard>

          <HiveCard delay={0.15}>
            <div className="space-y-5">
              <div>
                <h3 className="display text-2xl">Roles</h3>
                <p className="text-sm text-ink-mute mt-1">
                  Roles describe how members take part, such as “Driver” or “Photographer”. Events can be limited to certain roles, and members pick their own on the{' '}
                  <Link href={`/organizations/${selectedOrg.id}/my-roles`} className="text-ink border-b border-ink/30 hover:border-ink">
                    My roles
                  </Link>{' '}
                  page.
                </p>
              </div>

              {rolesLoading ? (
                <div className="flex items-center gap-3 text-sm text-ink-mute py-4">
                  <span className="spinner" /> Loading roles…
                </div>
              ) : roles.length === 0 ? (
                <p className="text-sm text-ink-soft py-2">No roles yet. {isAdmin ? 'Add the first one below.' : 'Organizers have not added any.'}</p>
              ) : (
                <ul className="divide-y divide-line">
                  {roles.map((role) => (
                    <li key={role.id} className="flex items-center gap-3 py-3">
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold capitalize truncate">{role.role_name}</span>
                        <span className="block text-xs text-ink-mute">
                          {role.is_public ? 'Members can pick it themselves' : 'Assigned by organizers only'}
                          {role.options && role.options.length > 0 ? ` · ${role.options.join(', ')}` : ''}
                        </span>
                      </span>
                      {isAdmin && (
                        <HiveButton variant="danger" size="sm" onClick={() => deleteRole(role.role_name)} loading={deletingRole === role.role_name} aria-label={`Delete ${role.role_name}`}>
                          <Trash2 className="w-4 h-4" />
                        </HiveButton>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {isAdmin && (
                <form onSubmit={addRole} className="pt-4 border-t border-line space-y-4">
                  <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
                    <HiveInput label="New role" placeholder="e.g. Driver" value={newRole} onChange={(e) => setNewRole(e.target.value)} maxLength={40} />
                    <HiveButton type="submit" variant="secondary" loading={addingRole} disabled={!newRole.trim()}>
                      <Plus className="w-4 h-4" /> Add role
                    </HiveButton>
                  </div>
                  <label className="inline-flex items-center gap-3 text-sm cursor-pointer">
                    <input type="checkbox" checked={newRolePublic} onChange={(e) => setNewRolePublic(e.target.checked)} className="w-4 h-4 rounded accent-ink" />
                    Members can pick this role themselves
                  </label>
                </form>
              )}
              <NoticeLine notice={rolesNotice} />
            </div>
          </HiveCard>
        </div>
      </div>
    </div>
  );
}
