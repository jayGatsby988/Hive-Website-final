'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check } from 'lucide-react';
import { roleService } from '@/lib/services';
import { useAuth } from '@/contexts/AuthContext';
import HiveCard from '@/components/common/HiveCard';

interface Role {
  id: string;
  organization_id: string;
  role_name: string;
  is_public: boolean;
  options: string[];
}

interface UserRole {
  id: string;
  user_id: string;
  organization_id: string;
  role_name: string;
  assigned_at: string;
}

interface RoleSelectorProps {
  organizationId: string;
  userId?: string; // If provided, show for a specific user (admin view)
  onRolesUpdated?: () => void;
}

export default function RoleSelector({ organizationId, userId: propUserId, onRolesUpdated }: RoleSelectorProps) {
  const { user } = useAuth();
  const targetUserId = propUserId || user?.id;
  const forSelf = !propUserId || propUserId === user?.id;

  const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!targetUserId) return;
    try {
      setLoading(true);
      setError(null);
      const roles = await roleService.getOrganizationRoles(organizationId);
      setAvailableRoles(roles.filter((r: Role) => r.is_public));
      const userRoleData = await roleService.getUserRoles(targetUserId, organizationId);
      setUserRoles(userRoleData);
    } catch (err: any) {
      console.error('Failed to load roles:', err);
      setError(err?.message || 'Roles could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [organizationId, targetUserId]);

  useEffect(() => {
    if (targetUserId && organizationId) {
      loadData();
    }
  }, [targetUserId, organizationId, loadData]);

  const hasRole = (roleName: string) => userRoles.some((r) => r.role_name === roleName);

  const handleToggleRole = async (roleName: string) => {
    if (!targetUserId || updating) return;
    const had = hasRole(roleName);
    try {
      setUpdating(roleName);
      setError(null);
      if (had) {
        await roleService.removeRole(targetUserId, organizationId, roleName);
      } else {
        await roleService.assignRole(targetUserId, organizationId, roleName, user?.id);
      }
      await loadData();
      onRolesUpdated?.();
    } catch (err: any) {
      console.error('Failed to toggle role:', err);
      setError(err?.message || `Could not ${had ? 'remove' : 'add'} the “${roleName}” role.`);
    } finally {
      setUpdating(null);
    }
  };

  if (loading) {
    return (
      <HiveCard>
        <div className="flex items-center justify-center gap-3 py-8 text-sm text-ink-mute">
          <span className="spinner" /> Loading roles…
        </div>
      </HiveCard>
    );
  }

  if (availableRoles.length === 0) {
    return (
      <HiveCard>
        <h3 className="display text-2xl">No roles to pick yet</h3>
        <p className="mt-2 text-sm text-ink-soft">
          Organizers have not created any roles for this organization. Once they add some in the organization settings, you can pick yours here.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </HiveCard>
    );
  }

  // Roles the user holds that are no longer public still count, so list them too.
  const extraRoles = userRoles.filter((ur) => !availableRoles.some((r) => r.role_name === ur.role_name));

  return (
    <HiveCard>
      <div className="mb-5">
        <h3 className="display text-2xl">{forSelf ? 'Your roles' : 'Roles'}</h3>
        <p className="mt-1 text-sm text-ink-mute">
          {forSelf ? 'Pick the roles that describe how you take part. Tap one to add or remove it.' : 'Tap a role to assign or remove it for this member.'}
        </p>
      </div>

      <ul className="divide-y divide-line -my-1" role="list">
        {availableRoles.map((role) => {
          const isSelected = hasRole(role.role_name);
          const isUpdating = updating === role.role_name;
          return (
            <li key={role.id}>
              <button
                type="button"
                onClick={() => handleToggleRole(role.role_name)}
                disabled={!!updating}
                aria-pressed={isSelected}
                className="w-full flex items-center gap-4 py-3.5 text-left disabled:cursor-wait group"
              >
                <span
                  className={`w-6 h-6 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors ${
                    isSelected ? 'bg-honey border-honey text-ink' : 'border-line-strong group-hover:border-ink'
                  }`}
                >
                  {isUpdating ? <span className="spinner !w-3.5 !h-3.5" aria-hidden /> : isSelected ? <Check className="w-3.5 h-3.5" /> : null}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold capitalize">{role.role_name}</span>
                  {role.options && role.options.length > 0 && <span className="block text-xs text-ink-mute truncate">{role.options.join(', ')}</span>}
                </span>
                <span className={`text-2xs uppercase tracking-wider ${isSelected ? 'text-ink' : 'text-ink-mute group-hover:text-ink'}`}>
                  {isSelected ? 'Selected' : 'Add'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {error && (
        <p role="alert" className="mt-4 text-sm rounded-xl px-4 py-3 bg-red-50 border border-red-200 text-red-800">
          {error}
        </p>
      )}

      {userRoles.length > 0 && (
        <div className="mt-6 pt-5 border-t border-line">
          <p className="label-mono mb-3">{forSelf ? 'You are' : 'Assigned'}</p>
          <div className="flex flex-wrap gap-2">
            {userRoles.map((ur) => (
              <span
                key={ur.id}
                className={`px-3 py-1 rounded-full text-sm capitalize ${
                  extraRoles.some((e) => e.id === ur.id) ? 'border border-line text-ink-mute' : 'bg-paper-2 text-ink-soft'
                }`}
              >
                {ur.role_name}
              </span>
            ))}
          </div>
          {extraRoles.length > 0 && <p className="mt-2 text-xs text-ink-mute">Outlined roles were assigned by an organizer and cannot be changed here.</p>}
        </div>
      )}
    </HiveCard>
  );
}
