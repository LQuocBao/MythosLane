'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Menu,
  Bell,
  ShieldCheck,
  KeyRound,
  LogOut,
  ChevronDown,
  MessageSquare,
  AlertTriangle,
  Sparkles,
  Megaphone,
  CheckCheck,
} from 'lucide-react';
import {
  getAdminSession,
  clearAdminSession,
  getStoredReports,
  getStoredComments,
} from '@/lib/store';
import { AdminSession } from '@/types/admin';
import { ChangePasswordModal } from './ChangePasswordModal';

export interface AdminHeaderProps {
  onMenuToggle?: () => void;
  title?: string;
  subtitle?: string;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onMenuToggle,
  title,
  subtitle,
}) => {
  const router = useRouter();
  const [session, setSession] = useState<AdminSession>({
    email: 'tuyetsuongnguyenthi458@gmail.com',
    name: 'Tuyết Sương',
    role: 'Admin',
    loggedIn: true,
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const [pendingCommentsCount, setPendingCommentsCount] = useState(0);
  const [openReportsCount, setOpenReportsCount] = useState(0);

  const loadNotificationsData = () => {
    setSession(getAdminSession());
    const reports = getStoredReports().filter((r) => r.status === 'Open');
    const comments = getStoredComments().filter((c) => c.status === 'Pending');
    setOpenReportsCount(reports.length);
    setPendingCommentsCount(comments.length);
    setUnreadCount(reports.length + comments.length);
  };

  useEffect(() => {
    loadNotificationsData();

    const handleStorageUpdate = () => {
      loadNotificationsData();
    };
    window.addEventListener('aussie_storage_updated', handleStorageUpdate);
    return () => {
      window.removeEventListener('aussie_storage_updated', handleStorageUpdate);
    };
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSignOut = () => {
    clearAdminSession();
    router.push('/admin/login');
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-haven-surface/95 backdrop-blur-md border-b border-haven-border h-16 flex items-center justify-between px-4 sm:px-8 shadow-haven-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuToggle}
            className="p-2 text-haven-text-muted hover:text-haven-primary rounded-haven-md hover:bg-haven-muted lg:hidden cursor-pointer"
            aria-label="Toggle admin sidebar"
          >
            <Menu size={20} />
          </button>

          {title ? (
            <div>
              <h1 className="text-base sm:text-lg font-bold text-haven-primary leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-haven-text-muted hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          ) : (
            <div className="text-xs font-semibold text-haven-primary flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
              <span>MYTHOS LANE CMS</span>
            </div>
          )}
        </div>

        {/* Right User Bar */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Notifications Popover (Admin only) */}
          {session.role === 'Admin' && (
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              className="w-9 h-9 flex items-center justify-center text-haven-text-muted hover:text-haven-primary rounded-haven-md hover:bg-haven-muted transition-haven relative cursor-pointer"
              aria-label="Notifications"
              title="System & editorial notifications"
            >
              <Bell size={20} className="stroke-[2]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-4.5 px-1 bg-red-600 text-white font-extrabold text-[10px] rounded-full ring-2 ring-white flex items-center justify-center shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-haven-surface border border-haven-border rounded-haven-xl shadow-haven-lg p-3 space-y-3 z-50 animate-scaleUp">
                <div className="flex items-center justify-between pb-2 border-b border-haven-border">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-haven-primary">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] bg-haven-accent/20 text-haven-primary font-bold px-1.5 py-0.5 rounded-full">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setUnreadCount(0)}
                      className="text-[11px] text-haven-accent hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck size={13} />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                {/* Notification Items List */}
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                  {openReportsCount > 0 && (
                    <Link
                      href="/admin/reports"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-haven-lg bg-red-50/50 hover:bg-red-50 border border-red-200/60 transition-haven group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-haven-md bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h6 className="text-xs font-bold text-haven-primary group-hover:text-red-700 transition-haven">
                            Reader Flag Reports
                          </h6>
                          <span className="text-[10px] text-red-600 font-semibold shrink-0 ml-2">
                            Needs action
                          </span>
                        </div>
                        <p className="text-[11px] text-haven-text-muted mt-0.5">
                          {openReportsCount} user report(s) flagged copyright or offensive content.
                        </p>
                      </div>
                    </Link>
                  )}

                  {pendingCommentsCount > 0 && (
                    <Link
                      href="/admin/comments"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-haven-lg bg-amber-50/50 hover:bg-amber-50 border border-amber-200/60 transition-haven group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-haven-md bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <MessageSquare size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h6 className="text-xs font-bold text-haven-primary group-hover:text-amber-800 transition-haven">
                            Pending Reader Comments
                          </h6>
                          <span className="text-[10px] text-amber-700 font-semibold shrink-0 ml-2">
                            Pending review
                          </span>
                        </div>
                        <p className="text-[11px] text-haven-text-muted mt-0.5">
                          {pendingCommentsCount} reader comment(s) waiting for editorial approval.
                        </p>
                      </div>
                    </Link>
                  )}

                  <Link
                    href="/admin/ads"
                    onClick={() => setNotifOpen(false)}
                    className="flex items-start gap-3 p-2.5 rounded-haven-lg hover:bg-haven-muted/80 transition-haven group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-haven-md bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Megaphone size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h6 className="text-xs font-bold text-haven-primary group-hover:text-haven-accent transition-haven">
                          AdSense Monetization
                        </h6>
                        <span className="text-[10px] text-emerald-600 font-bold shrink-0 ml-2">
                          Active
                        </span>
                      </div>
                      <p className="text-[11px] text-haven-text-muted mt-0.5">
                        4 ad slots are running across homepage and reading view.
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/admin/settings"
                    onClick={() => setNotifOpen(false)}
                    className="flex items-start gap-3 p-2.5 rounded-haven-lg hover:bg-haven-muted/80 transition-haven group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-haven-md bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h6 className="text-xs font-bold text-haven-primary group-hover:text-haven-accent transition-haven">
                          Database & CMS Sync
                        </h6>
                        <span className="text-[10px] text-haven-text-muted shrink-0 ml-2">
                          Synced
                        </span>
                      </div>
                      <p className="text-[11px] text-haven-text-muted mt-0.5">
                        SQLite database and local storage caching are synchronized.
                      </p>
                    </div>
                  </Link>
                </div>

                {/* Footer Quick Links */}
                <div className="pt-2 border-t border-haven-border/60 flex items-center justify-between text-[11px]">
                  <Link
                    href="/admin/comments"
                    onClick={() => setNotifOpen(false)}
                    className="text-haven-primary hover:text-haven-accent font-semibold transition"
                  >
                    Manage Comments →
                  </Link>
                  <Link
                    href="/admin/reports"
                    onClick={() => setNotifOpen(false)}
                    className="text-haven-primary hover:text-haven-accent font-semibold transition"
                  >
                    Manage Reports →
                  </Link>
                </div>
              </div>
            )}
          </div>
          )}

          <div className="h-6 w-[1px] bg-haven-border hidden sm:block" />

          {/* User Profile Area & Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2.5 p-1.5 rounded-haven-lg hover:bg-haven-muted transition-haven cursor-pointer text-left group"
            >
              <div className="relative w-8 h-8 rounded-full overflow-hidden bg-haven-primary text-white flex items-center justify-center font-bold text-xs border border-haven-border shrink-0">
                <Image
                  src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=120&auto=format&fit=crop"
                  alt={session.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-xs font-bold text-haven-primary leading-none group-hover:text-haven-accent transition-haven">
                  {session.name}
                </span>
                <span className="text-[10px] text-haven-text-muted flex items-center gap-1 mt-0.5">
                  <ShieldCheck
                    size={11}
                    className={
                      session.role === 'Admin'
                        ? 'text-haven-accent'
                        : 'text-blue-500'
                    }
                  />
                  <span>
                    {session.role === 'Admin'
                      ? 'Super Administrator'
                      : 'Staff Editor'}
                  </span>
                </span>
              </div>
              <ChevronDown
                size={14}
                className={`text-haven-text-muted transition-transform duration-200 hidden sm:block ${dropdownOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {/* Dropdown Menu */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-haven-surface border border-haven-border rounded-haven-xl shadow-haven-lg p-2 space-y-2 z-50 animate-scaleUp">
                {/* User Info Header */}
                <div className="p-3 bg-haven-muted/70 rounded-haven-lg border border-haven-border/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-haven-primary">
                      {session.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${session.role === 'Admin'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                        }`}
                    >
                      {session.role}
                    </span>
                  </div>
                  <p className="text-[11px] text-haven-text-muted mt-0.5 truncate">
                    {session.email}
                  </p>
                  <p className="text-[10px] text-haven-text-muted/80 mt-1 italic">
                    {session.role === 'Admin'
                      ? '• Full admin privileges & staff creation'
                      : '• Content management only (under Admin supervision)'}
                  </p>
                </div>

                <div className="h-[1px] bg-haven-border my-1" />

                {/* Actions */}
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      setPasswordModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-haven-primary hover:bg-haven-muted rounded-haven-md transition-haven cursor-pointer"
                  >
                    <KeyRound size={15} className="text-haven-accent" />
                    <span>Change Account Password</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-haven-md transition-haven cursor-pointer"
                  >
                    <LogOut size={15} />
                    <span>Sign Out of CMS</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        userEmail={session.email}
      />
    </>
  );
};
