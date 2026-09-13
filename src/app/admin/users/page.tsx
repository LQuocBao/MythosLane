"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { AdminUser, AdminSession } from "@/types/admin";
import {
  getStoredUsers,
  updateUserStatus,
  updateUserRole,
  saveUser,
  getAdminSession,
} from "@/lib/store";
import {
  Search,
  UserX,
  UserCheck,
  ShieldCheck,
  UserPlus,
  ShieldAlert,
  Lock,
  Mail,
  User,
  X,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
} from "lucide-react";
import { ChangePasswordModal } from "@/components/admin/ChangePasswordModal";
import { showToast } from "@/components/ui/Toast";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [session, setSession] = useState<AdminSession>({
    email: "tuyetsuongnguyenthi458@gmail.com",
    name: "Tuyết Sương",
    role: "Admin",
    loggedIn: true,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);

  // Create User Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);
  const [newRole, setNewRole] = useState<AdminUser["role"]>("Editor");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState(false);

  // Change Password Modal State
  const [passwordTargetEmail, setPasswordTargetEmail] = useState<string | null>(null);

  // Load data & session
  const loadUsers = async () => {
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const json = await res.json();
        if (json.users && Array.isArray(json.users) && json.users.length > 0) {
          setUsers(json.users);
          return;
        }
      }
    } catch {
      // fallback to store
    }
    setUsers(getStoredUsers());
  };

  useEffect(() => {
    setSession(getAdminSession());
    loadUsers();

    const handleStorageUpdate = () => {
      setSession(getAdminSession());
      loadUsers();
    };

    window.addEventListener("aussie_storage_updated", handleStorageUpdate);
    return () => {
      window.removeEventListener("aussie_storage_updated", handleStorageUpdate);
    };
  }, []);

  const isAdmin = session.role === "Admin";

  const filteredUsers = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (statusFilter && u.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleStatus = async (user: AdminUser) => {
    if (!isAdmin) return;

    const nextStatus: AdminUser["status"] =
      user.status === "Active" ? "Suspended" : "Active";

    // 1. Update in local store
    updateUserStatus(user.id, nextStatus);

    // 2. Persist to SQLite DB
    try {
      await fetch("/api/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": session.role,
        },
        body: JSON.stringify({
          id: user.id,
          status: nextStatus,
          requesterRole: session.role,
        }),
      });

      showToast({
        type: nextStatus === "Active" ? "success" : "warning",
        title: nextStatus === "Active" ? "Account Reactivated" : "Account Suspended",
        message: `Account access for "${user.name}" is now ${nextStatus.toLowerCase()}.`,
      });
    } catch (e: any) {
      console.warn("Failed to persist user status to DB", e);
      showToast({
        type: "error",
        title: "Status Update Error",
        message: "Failed to sync status change to database.",
      });
    }

    setUsers(
      users.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
    );
    setStatusTarget(null);
  };

  const handleRoleChange = async (user: AdminUser, newRole: AdminUser["role"]) => {
    if (!isAdmin) {
      showToast({
        type: "error",
        title: "Permission Denied",
        message: "Only Administrators have permission to modify staff roles.",
      });
      return;
    }

    if (user.email === session.email) {
      showToast({
        type: "warning",
        title: "Action Restricted",
        message: "You cannot alter your own administrative role.",
      });
      return;
    }

    // 1. Update in local store
    updateUserRole(user.id, newRole);

    // 2. Update reactive state immediately
    setUsers(
      users.map((u) => (u.id === user.id ? { ...u, role: newRole } : u))
    );

    // 3. Persist to SQLite DB via PATCH /api/users
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": session.role,
        },
        body: JSON.stringify({
          id: user.id,
          role: newRole,
          requesterRole: session.role,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update role in database");
      }

      showToast({
        type: "success",
        title: "Role Updated",
        message: `Role for "${user.name}" changed to "${newRole}" successfully.`,
      });
    } catch (err: any) {
      showToast({
        type: "error",
        title: "Role Update Failed",
        message: err.message || "Failed to update role in database.",
      });
      loadUsers();
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!isAdmin) {
      setCreateError("Only Administrators (Admin) have permission to create new staff accounts.");
      return;
    }

    if (!newName.trim() || !newEmail.trim()) {
      setCreateError("Please enter full name and email address.");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setCreateError("Password must be at least 6 characters long.");
      return;
    }

    setCreateLoading(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": session.role,
        },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim().toLowerCase(),
          password: newPassword,
          role: newRole,
          requesterRole: session.role,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create user account.");
      }

      // Sync local store
      saveUser({
        id: data.user?.id,
        name: newName.trim(),
        email: newEmail.trim().toLowerCase(),
        role: newRole,
        status: "Active",
      });

      setCreateSuccess(true);
      showToast({
        type: "success",
        title: "Staff Account Created",
        message: `Account for ${newName.trim()} (${newRole}) created successfully.`,
      });

      setTimeout(() => {
        setIsCreateOpen(false);
        setCreateSuccess(false);
        setNewName("");
        setNewEmail("");
        setNewPassword("");
        setShowNewUserPassword(false);
        setNewRole("Editor");
        loadUsers();
      }, 1500);
    } catch (err: any) {
      setCreateError(err.message || "An error occurred while creating staff account.");
      showToast({
        type: "error",
        title: "Creation Error",
        message: err.message || "Failed to create staff account.",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const columns: Column<AdminUser>[] = [
    {
      key: "name",
      header: "Staff / Identity",
      render: (user) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-haven-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-haven-sm">
            {user.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-xs sm:text-sm text-haven-primary truncate flex items-center gap-1.5">
              <span>{user.name}</span>
              {user.email === session.email && (
                <span className="text-[9px] bg-haven-accent/20 text-haven-primary px-1.5 py-0.2 rounded font-semibold">
                  You
                </span>
              )}
            </h4>
            <p className="text-[11px] text-haven-text-muted truncate">
              {user.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "System Role",
      render: (user) => {
        const isCurrentUser = user.email === session.email;
        if (!isAdmin || isCurrentUser) {
          return (
            <span className="font-semibold text-xs text-haven-primary flex items-center gap-1.5">
              {user.role === "Admin" ? (
                <ShieldCheck size={15} className="text-haven-accent" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
              )}
              <span>{user.role}</span>
              {isCurrentUser && (
                <span className="text-[10px] text-haven-text-muted italic ml-1">
                  (You)
                </span>
              )}
            </span>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <select
              value={user.role === "Admin" ? "Admin" : "Editor"}
              onChange={(e) =>
                handleRoleChange(user, e.target.value as AdminUser["role"])
              }
              className="bg-haven-muted/90 hover:bg-haven-muted border border-haven-border hover:border-haven-accent text-haven-primary font-semibold text-xs rounded-haven-md px-2.5 py-1 transition cursor-pointer focus:outline-none focus:ring-1 focus:ring-haven-accent"
              title={`Change role for ${user.name}`}
            >
              <option value="Admin">Admin</option>
              <option value="Editor">Editor</option>
            </select>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (user) => (
        <Badge
          variant={user.status === "Active" ? "success" : "error"}
          size="sm"
        >
          {user.status === "Active" ? "Active" : "Suspended"}
        </Badge>
      ),
    },
    {
      key: "lastActive",
      header: "Last Active",
      hideOnMobile: true,
      render: (user) => (
        <span className="text-haven-text-muted text-[11px]">
          {user.lastActive}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Staff & Administrative Roles"
      subtitle="Manage editorial team members, moderators, and CMS access privileges."
    >
      <div className="space-y-6">
        {/* RBAC Notice Banner for Non-Admin */}
        {!isAdmin && (
          <div className="p-4 bg-amber-50/90 border border-amber-200/80 rounded-haven-xl shadow-haven-sm flex items-start gap-3.5 animate-fadeIn">
            <div className="p-2 rounded-haven-md bg-amber-100 text-amber-800 shrink-0 mt-0.5">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                Read-Only Staff Directory
              </h4>
              <p className="text-xs text-amber-800/90 mt-0.5 leading-relaxed">
                You are currently signed in as an <strong>Editor</strong>. Only system Administrators (Admin) can add new staff accounts, modify roles, change passwords, or alter account access privileges.
              </p>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-haven-surface p-4 rounded-haven-lg border border-haven-border shadow-haven-sm">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-full sm:max-w-xs">
              <Input
                placeholder="Search staff by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search size={15} />}
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary cursor-pointer"
            >
              <option value="">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Editor">Editor</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          {isAdmin && (
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="shadow-haven-sm shrink-0 cursor-pointer"
            >
              <UserPlus size={15} />
              <span>Add Staff Account</span>
            </Button>
          )}
        </div>

        {/* Data Table */}
        <DataTable
          columns={columns}
          data={filteredUsers}
          keyExtractor={(u) => u.id}
          actions={
            isAdmin
              ? (user) => (
                  <div className="flex items-center justify-end gap-1">
                    {/* Change password shortcut for user */}
                    <button
                      onClick={() => setPasswordTargetEmail(user.email)}
                      className="p-1.5 rounded-haven-sm text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted transition-haven cursor-pointer"
                      title={`Change password for ${user.name}`}
                    >
                      <KeyRound size={15} />
                    </button>

                    {/* Status toggle (Suspend / Reactivate) */}
                    <button
                      onClick={() => setStatusTarget(user)}
                      className={`p-1.5 rounded-haven-sm transition-haven cursor-pointer ${
                        user.status === "Active"
                          ? "text-red-500 hover:text-red-700 hover:bg-red-50"
                          : "text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                      }`}
                      title={
                        user.status === "Active"
                          ? "Suspend staff account"
                          : "Reactivate staff account"
                      }
                    >
                      {user.status === "Active" ? (
                        <UserX size={15} />
                      ) : (
                        <UserCheck size={15} />
                      )}
                    </button>
                  </div>
                )
              : undefined
          }
        />

        {/* Status Confirmation Modal */}
        <ConfirmModal
          isOpen={!!statusTarget}
          onClose={() => setStatusTarget(null)}
          onConfirm={() => statusTarget && toggleStatus(statusTarget)}
          title={
            statusTarget?.status === "Active"
              ? "Suspend Staff Account"
              : "Reactivate Staff Account"
          }
          message={`Are you sure you want to ${
            statusTarget?.status === "Active" ? "suspend access for" : "reactivate access for"
          } "${statusTarget?.name}" (${statusTarget?.email})?`}
          confirmLabel={
            statusTarget?.status === "Active" ? "Suspend Account" : "Reactivate Account"
          }
          isDestructive={statusTarget?.status === "Active"}
        />

        {/* Change Password Modal */}
        <ChangePasswordModal
          isOpen={!!passwordTargetEmail}
          onClose={() => setPasswordTargetEmail(null)}
          userEmail={passwordTargetEmail || undefined}
        />

        {/* Create Staff Account Modal (Only Admin can open & submit) */}
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-haven-primary-dark/60 backdrop-blur-xs animate-fadeIn">
            <div className="bg-haven-surface border border-haven-border rounded-haven-xl max-w-md w-full p-6 shadow-haven-lg space-y-5 animate-scaleUp relative">
              {/* Modal Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-haven-lg bg-haven-primary text-white flex items-center justify-center font-bold">
                    <UserPlus size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-haven-primary">
                      Create New Staff Account
                    </h3>
                    <p className="text-xs text-haven-text-muted">
                      Administrator privilege required
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="text-haven-text-muted hover:text-haven-primary p-1 rounded-haven-md hover:bg-haven-muted transition-haven cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Success */}
              {createSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-haven-md flex items-center gap-2.5 text-xs text-emerald-800 font-semibold animate-fadeIn">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <span>New staff account created and saved to database!</span>
                </div>
              )}

              {/* Error */}
              {createError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-haven-md flex items-center gap-2.5 text-xs text-red-800 font-medium animate-fadeIn">
                  <AlertCircle size={18} className="text-red-600 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <Input
                    label="Staff Full Name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Sarah Jenkins"
                    icon={<User size={15} />}
                  />
                </div>

                <div>
                  <Input
                    label="Email Address"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="e.g. editor@mythoslane.com"
                    icon={<Mail size={15} />}
                  />
                </div>

                <div>
                  <Input
                    label="Initial Password (Minimum 6 characters)"
                    type={showNewUserPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter initial password..."
                    icon={<Lock size={15} />}
                    rightIcon={
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowNewUserPassword(!showNewUserPassword)}
                        className="text-haven-text-muted hover:text-haven-primary p-1 focus:outline-none transition-haven cursor-pointer"
                        title={showNewUserPassword ? "Hide password" : "Show password"}
                      >
                        {showNewUserPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    }
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-haven-primary mb-1.5">
                    Assign System Role
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value as AdminUser["role"])
                    }
                    className="w-full bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary cursor-pointer"
                  >
                    <option value="Editor">
                      Editor (Staff Member - Full content & moderation access)
                    </option>
                    <option value="Admin">
                      Admin (Super Administrator - Full access & staff creation)
                    </option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-haven-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCreateOpen(false)}
                    disabled={createLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={createLoading}
                    className="shadow-haven-sm"
                  >
                    {createLoading ? "Creating..." : "Create Staff Account"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
