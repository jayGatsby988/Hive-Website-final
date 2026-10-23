'use client';

import { ReactNode } from 'react';
import { Menu, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/contexts/OrganizationContext';

interface HeaderProps {
  title?: string;
  actions?: ReactNode;
  onOpenMobile?: () => void;
  /** Legacy prop kept for the settings page; the layout now handles offsets. */
  withSidebar?: boolean;
}

function titleFromPath(pathname: string | null): string {
  if (!pathname) return '';
  const parts = pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1] || 'dashboard';
  if (/^[0-9a-f-]{20,}$/i.test(last)) return parts[parts.length - 2]?.replace(/-/g, ' ') || 'Organization';
  return last.replace(/-/g, ' ');
}

export default function Header({ title, actions, onOpenMobile }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { selectedOrg } = useOrganization();

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  const heading = title || titleFromPath(pathname);
  const initial = (user?.name || user?.email || '?').trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-paper/85 backdrop-blur-md border-b border-line">
      <div className="h-16 px-4 sm:px-6 lg:px-10 flex items-center gap-4">
        <button
          className="lg:hidden -ml-2 w-10 h-10 rounded-full inline-flex items-center justify-center text-ink hover:bg-paper-2"
          onClick={onOpenMobile}
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="display text-xl sm:text-2xl text-ink capitalize truncate">{heading}</h1>
            {selectedOrg && (
              <Link
                href={`/organizations/${selectedOrg.id}`}
                className="hidden sm:inline label-mono truncate hover:text-ink transition-colors"
              >
                {selectedOrg.name}
              </Link>
            )}
          </div>
        </div>

        {actions && <div className="hidden sm:flex items-center gap-2">{actions}</div>}

        {user && (
          <div className="flex items-center gap-2 pl-2 sm:pl-4 sm:border-l border-line">
            <Link
              href="/settings"
              className="flex items-center gap-3 rounded-full pr-1 sm:pr-3 py-1 hover:bg-paper-2 transition-colors"
              title="Account settings"
            >
              <span className="w-8 h-8 rounded-full bg-ink text-paper inline-flex items-center justify-center text-sm font-semibold">
                {initial}
              </span>
              <span className="hidden md:block text-left leading-tight">
                <span className="block text-sm font-semibold text-ink truncate max-w-[10rem]">{user.name || 'Account'}</span>
                <span className="block text-2xs text-ink-mute capitalize">{user.role?.replace('_', ' ')}</span>
              </span>
            </Link>
            <button
              onClick={handleLogout}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-ink-mute hover:text-ink hover:bg-paper-2 transition-colors"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
      {actions && <div className="sm:hidden px-4 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">{actions}</div>}
    </header>
  );
}
