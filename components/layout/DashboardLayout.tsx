'use client';

import { useState, useEffect, ReactNode } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { cn } from '@/lib/utils';

interface DashboardLayoutProps {
  children: ReactNode;
  userRole?: 'super_admin' | 'admin' | 'user';
  /** Optional page title shown in the top bar. */
  title?: string;
  /** Optional right-aligned actions for the top bar. */
  actions?: ReactNode;
  /** Use the full width instead of the default 7xl container. */
  wide?: boolean;
}

const COLLAPSE_KEY = 'hive.sidebar.collapsed';

/**
 * The app shell: a fixed sidebar on large screens, a slide-in drawer on
 * small ones, and a top bar that always sits exactly beside the sidebar.
 */
export default function DashboardLayout({
  children,
  userRole = 'user',
  title,
  actions,
  wide = false,
}: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {}
      return !c;
    });
  };

  // Close the drawer whenever the viewport grows past the breakpoint.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => mq.matches && setMobileOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <Sidebar
        userRole={userRole}
        isCollapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          'min-h-screen flex flex-col transition-[padding] duration-300 ease-out',
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]'
        )}
      >
        <Header title={title} actions={actions} onOpenMobile={() => setMobileOpen(true)} />
        <main
          className={cn(
            'flex-1 w-full px-4 sm:px-6 lg:px-10 py-8 lg:py-10',
            !wide && 'max-w-7xl mx-auto'
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
