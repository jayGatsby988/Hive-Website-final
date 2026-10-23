'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  Calendar,
  Building2,
  Settings,
  LogOut,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Shield,
  Users,
  BarChart3,
  Clock,
  X,
  Check,
  Plus,
  FileText,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useOrganization } from '@/contexts/OrganizationContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/components/common/ProtectedRoute';

interface SidebarProps {
  userRole?: 'super_admin' | 'admin' | 'user';
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function HiveMark({ className }: { className?: string }) {
  return <span className={cn('hex inline-block bg-honey', className)} aria-hidden />;
}

export default function Sidebar({
  isCollapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuth();
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const { selectedOrg, setSelectedOrg, organizations, isAdmin, canViewAnalytics } = useOrganization();
  const { isSuperAdmin } = usePermissions();

  const dashboardHref = isSuperAdmin ? '/super-admin' : isAdmin ? '/dashboard/admin' : '/dashboard/user';

  const primary = [
    { icon: LayoutGrid, label: 'Dashboard', href: dashboardHref, match: ['/dashboard', '/super-admin'] },
    { icon: Calendar, label: 'Calendar', href: '/calendar' },
    { icon: Building2, label: 'Organizations', href: '/organizations', exact: true },
    { icon: Clock, label: 'My hours', href: '/volunteer-hours' },
  ];

  const orgItems = selectedOrg
    ? [
        { icon: Building2, label: 'Overview', href: `/organizations/${selectedOrg.id}`, exact: true },
        { icon: Calendar, label: 'Events', href: `/organizations/${selectedOrg.id}/events` },
        { icon: BarChart3, label: 'Stats', href: `/organizations/${selectedOrg.id}/stats` },
        ...(!isAdmin ? [{ icon: Shield, label: 'My roles', href: `/organizations/${selectedOrg.id}/my-roles` }] : []),
        ...(isAdmin && canViewAnalytics
          ? [{ icon: BarChart3, label: 'Analytics', href: `/organizations/${selectedOrg.id}/analytics` }]
          : []),
        { icon: Users, label: 'Members', href: `/organizations/${selectedOrg.id}/members` },
        ...(isAdmin
          ? [
              { icon: FileText, label: 'Audit log', href: `/audit-log?org=${selectedOrg.id}`, match: ['/audit-log'] },
              { icon: Settings, label: 'Org settings', href: `/organizations/${selectedOrg.id}/settings` },
            ]
          : []),
      ]
    : [];

  const bottom = [
    ...(isSuperAdmin ? [{ icon: Shield, label: 'Admin management', href: '/super-admin' }] : []),
    { icon: Settings, label: 'Settings', href: '/settings', exact: true },
  ];

  const isActive = (item: { href: string; exact?: boolean; match?: string[] }) => {
    if (!pathname) return false;
    if (item.match) return item.match.some((m) => pathname === m || pathname.startsWith(m + '/'));
    if (item.exact) return pathname === item.href || pathname === item.href + '/';
    return pathname === item.href || pathname.startsWith(item.href + '/');
  };

  const handleOrgSelect = (org: typeof selectedOrg) => {
    if (!org) return;
    setSelectedOrg(org);
    setOrgMenuOpen(false);
    onCloseMobile?.();
    router.push(`/organizations/${org.id}`);
  };

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  const NavLink = ({ item }: { item: { icon: any; label: string; href: string; exact?: boolean; match?: string[] } }) => {
    const active = isActive(item);
    const Icon = item.icon;
    return (
      <Link
        href={item.href}
        onClick={onCloseMobile}
        title={isCollapsed ? item.label : undefined}
        className={cn(
          'group relative flex items-center gap-3 h-10 rounded-xl text-sm font-medium transition-colors',
          isCollapsed ? 'justify-center px-0' : 'px-3',
          active ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink hover:bg-paper-3/60'
        )}
      >
        <Icon className={cn('w-[18px] h-[18px] shrink-0', active ? 'text-honey' : 'text-ink-mute group-hover:text-ink')} />
        {!isCollapsed && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const content = (
    <div className="h-full flex flex-col">
      {/* Brand */}
      <div className={cn('h-16 flex items-center border-b border-line', isCollapsed ? 'justify-center px-0' : 'px-5 justify-between')}>
        <Link href="/" className="flex items-center gap-2.5" onClick={onCloseMobile}>
          <HiveMark className="w-6 h-6" />
          {!isCollapsed && <span className="display text-xl tracking-tight">HIVE</span>}
        </Link>
        {onCloseMobile && (
          <button className="lg:hidden w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-paper-3/60" onClick={onCloseMobile} aria-label="Close navigation">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Organization switcher */}
      <div className={cn('py-3 border-b border-line', isCollapsed ? 'px-2' : 'px-3')}>
        <button
          className={cn(
            'w-full flex items-center gap-3 rounded-xl border border-line bg-white hover:border-ink/30 transition-colors text-left',
            isCollapsed ? 'justify-center p-2' : 'p-2.5'
          )}
          onClick={() => (isCollapsed ? onToggleCollapse?.() : setOrgMenuOpen((o) => !o))}
          aria-expanded={orgMenuOpen}
          title={selectedOrg?.name || 'Select organization'}
        >
          <span className="w-8 h-8 rounded-lg bg-honey text-ink inline-flex items-center justify-center text-sm font-bold shrink-0">
            {selectedOrg?.name?.charAt(0).toUpperCase() || '+'}
          </span>
          {!isCollapsed && (
            <>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold truncate">{selectedOrg?.name || 'Select organization'}</span>
                <span className="block text-2xs text-ink-mute capitalize">
                  {selectedOrg ? selectedOrg.userRole || selectedOrg.role || 'member' : `${organizations.length} available`}
                </span>
              </span>
              <ChevronDown className={cn('w-4 h-4 text-ink-mute transition-transform', orgMenuOpen && 'rotate-180')} />
            </>
          )}
        </button>

        <AnimatePresence initial={false}>
          {orgMenuOpen && !isCollapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-2 space-y-0.5 max-h-56 overflow-y-auto scrollbar-thin">
                {organizations.length === 0 && (
                  <p className="px-2 py-2 text-xs text-ink-mute">You have not joined an organization yet.</p>
                )}
                {organizations.map((org) => {
                  const selected = selectedOrg?.id === org.id;
                  return (
                    <button
                      key={org.id}
                      onClick={() => handleOrgSelect(org)}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left text-sm transition-colors',
                        selected ? 'bg-paper-3/70 text-ink' : 'text-ink-soft hover:bg-paper-3/50 hover:text-ink'
                      )}
                    >
                      <span className="w-6 h-6 rounded-md bg-paper-3 inline-flex items-center justify-center text-2xs font-bold">
                        {org.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="flex-1 truncate">{org.name}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-honey-ink" />}
                    </button>
                  );
                })}
                <Link
                  href="/organizations"
                  onClick={onCloseMobile}
                  className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm text-ink-soft hover:bg-paper-3/50 hover:text-ink"
                >
                  <span className="w-6 h-6 rounded-md border border-dashed border-line-strong inline-flex items-center justify-center">
                    <Plus className="w-3 h-3" />
                  </span>
                  Join or create
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className={cn('flex-1 overflow-y-auto scrollbar-thin py-4 space-y-6', isCollapsed ? 'px-2' : 'px-3')}>
        <div className="space-y-1">
          {!isCollapsed && <p className="label-mono px-3 mb-2">Workspace</p>}
          {primary.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </div>
        {orgItems.length > 0 && (
          <div className="space-y-1">
            {!isCollapsed && <p className="label-mono px-3 mb-2 truncate">{selectedOrg?.name}</p>}
            {orgItems.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </div>
        )}
        <div className="space-y-1">
          {!isCollapsed && <p className="label-mono px-3 mb-2">Account</p>}
          {bottom.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </div>
      </nav>

      {/* Footer actions */}
      <div className={cn('border-t border-line py-3 space-y-1', isCollapsed ? 'px-2' : 'px-3')}>
        <button
          onClick={handleLogout}
          className={cn(
            'w-full flex items-center gap-3 h-10 rounded-xl text-sm font-medium text-ink-soft hover:text-red-700 hover:bg-red-50 transition-colors',
            isCollapsed ? 'justify-center' : 'px-3'
          )}
          title="Sign out"
        >
          <LogOut className="w-[18px] h-[18px]" />
          {!isCollapsed && 'Sign out'}
        </button>
        <button
          onClick={onToggleCollapse}
          className={cn(
            'hidden lg:flex w-full items-center gap-3 h-10 rounded-xl text-sm font-medium text-ink-mute hover:text-ink hover:bg-paper-3/60 transition-colors',
            isCollapsed ? 'justify-center' : 'px-3'
          )}
          title={isCollapsed ? 'Expand' : 'Collapse'}
        >
          {isCollapsed ? <ChevronsRight className="w-[18px] h-[18px]" /> : <ChevronsLeft className="w-[18px] h-[18px]" />}
          {!isCollapsed && 'Collapse'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside
        className={cn(
          'hidden lg:block fixed left-0 top-0 h-screen z-40 bg-paper-2 border-r border-line transition-[width] duration-300 ease-out',
          isCollapsed ? 'w-[72px]' : 'w-[264px]'
        )}
      >
        {content}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 z-40 bg-ink/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
            />
            <motion.aside
              className="lg:hidden fixed left-0 top-0 h-screen w-[284px] max-w-[85vw] z-50 bg-paper-2 border-r border-line shadow-hive-lift"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
