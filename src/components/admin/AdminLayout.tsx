'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { getAdminSession, clearAdminSession } from '@/lib/store';
import { ToastContainer } from '@/components/ui/Toast';

export interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

const EDITOR_ALLOWED_PREFIXES = [
  '/admin/stories',
  '/admin/series',
  '/admin/categories',
];

function isRouteAllowedForRole(pathname: string, role: string): boolean {
  if (role === 'Admin') return true;
  return EDITOR_ALLOWED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  children,
  title,
  subtitle,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Synchronously initialize auth state on client side to avoid screen flashing during page navigation
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window !== 'undefined') {
      const session = getAdminSession();
      return Boolean(session && session.loggedIn);
    }
    return false;
  });

  const [loading, setLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      const session = getAdminSession();
      return !session || !session.loggedIn;
    }
    return true;
  });

  useEffect(() => {
    if (pathname === '/admin/login') return;

    const checkSession = () => {
      const session = getAdminSession();
      if (!session || !session.loggedIn) {
        clearAdminSession();
        setIsAuthenticated(false);
        router.push('/admin/login?expired=1');
        return null;
      }
      if (!isRouteAllowedForRole(pathname, session.role)) {
        setIsAuthenticated(false);
        router.replace('/admin/stories');
        return null;
      }
      setIsAuthenticated(true);
      return session;
    };

    const currentSession = checkSession();
    setLoading(false);

    if (!currentSession?.expiresAt) return;

    // Auto-logout immediately when the 4-hour session expires (even if tab stays open idle)
    const remainingMs = Math.max(0, currentSession.expiresAt - Date.now());
    const timeoutId = window.setTimeout(() => {
      clearAdminSession();
      setIsAuthenticated(false);
      router.push('/admin/login?expired=1');
    }, remainingMs);

    // Also re-check every 30s in case laptop slept and clock jumped forward
    const intervalId = window.setInterval(() => {
      checkSession();
    }, 30_000);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [pathname, router]);

  if (loading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-haven-primary-dark flex items-center justify-center text-white text-xs font-bold tracking-wide">
        Authenticating CMS Session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-haven-bg text-haven-text flex relative">
      {/* Top-left Alert / Toast Notifications */}
      <ToastContainer />

      {/* Shared Admin Sidebar */}
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Backdrop for mobile drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <AdminHeader
          title={title}
          subtitle={subtitle}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
