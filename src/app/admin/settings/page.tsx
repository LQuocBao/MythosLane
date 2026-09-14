"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getStoredSettings, saveSettings, getAdminSession } from "@/lib/store";
import { SiteSettings } from "@/types/admin";
import {
  Save,
  CheckCircle2,
  Globe,
  BookOpen,
  Sliders,
  Server,
  KeyRound,
  ShieldCheck,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import clsx from "clsx";
import { showToast } from "@/components/ui/Toast";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings | null>(() => {
    if (typeof window !== 'undefined') {
      return getStoredSettings();
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState<
    "general" | "reading" | "seo" | "system" | "security"
  >("general");
  const [saved, setSaved] = useState(false);

  // Security password change states
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  useEffect(() => {
    setSettings(getStoredSettings());
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (settings) {
      saveSettings(settings);
      setSaved(true);
      showToast({
        type: "success",
        title: "Settings Saved",
        message: "System settings and configuration saved successfully.",
      });
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);

    if (!currentPwd) {
      setPwdError("Please enter your current password.");
      showToast({
        type: "warning",
        title: "Validation Error",
        message: "Please enter your current password.",
      });
      return;
    }

    if (newPwd.length < 6) {
      setPwdError("New password must be at least 6 characters long.");
      showToast({
        type: "warning",
        title: "Validation Error",
        message: "New password must be at least 6 characters long.",
      });
      return;
    }

    if (newPwd !== confirmPwd) {
      setPwdError("New password and confirmation password do not match.");
      showToast({
        type: "warning",
        title: "Validation Error",
        message: "New password and confirmation password do not match.",
      });
      return;
    }

    setPwdLoading(true);
    try {
      const session = getAdminSession();
      const email = (session && session.email) ? session.email : "tuyetsuongnguyenthi458@gmail.com";
      const res = await fetch("/api/users/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          currentPassword: currentPwd,
          newPassword: newPwd,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update password.");
      }

      setPwdSuccess(true);
      showToast({
        type: "success",
        title: "Password Updated",
        message: "CMS administrator password updated successfully.",
      });
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
      setTimeout(() => setPwdSuccess(false), 3000);
    } catch (err: any) {
      const msg = err.message || "Error updating password.";
      setPwdError(msg);
      showToast({
        type: "error",
        title: "Update Failed",
        message: msg,
      });
    } finally {
      setPwdLoading(false);
    }
  };

  if (!settings) {
    return (
      <AdminLayout title="System Settings" subtitle="Loading configuration...">
        <div className="p-8 text-center text-xs text-haven-text-muted">
          Loading settings...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="System Configuration & Security"
      subtitle="Manage website identity, reading preferences, account security, and infrastructure."
    >
      <form onSubmit={handleSave} className="space-y-8 max-w-4xl pb-16">
        {/* Top Actions */}
        <div className="flex items-center justify-between">
          <div>
            {saved && (
              <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1 animate-fadeIn">
                <CheckCircle2 size={16} />
                <span>System settings saved successfully!</span>
              </span>
            )}
          </div>
          {activeTab !== "security" && (
            <Button type="submit" size="sm" className="shadow-haven-sm">
              <Save size={15} />
              <span>Save Settings</span>
            </Button>
          )}
        </div>

        {/* Settings Tab Navigation */}
        <div className="flex items-center gap-1.5 border-b border-haven-border pb-2 overflow-x-auto">
          {[
            { id: "general", label: "General & Branding", icon: Globe },
            { id: "reading", label: "Reading Experience", icon: BookOpen },
            { id: "security", label: "Security & Password", icon: KeyRound },
            { id: "seo", label: "SEO & Indexing", icon: Sliders },
            { id: "system", label: "Infrastructure & Cache", icon: Server },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={clsx(
                  "flex items-center gap-2 px-3.5 py-2 rounded-haven-md text-xs font-semibold whitespace-nowrap transition-haven cursor-pointer",
                  active
                    ? "bg-haven-primary text-white shadow-haven-sm"
                    : "bg-haven-surface border border-haven-border text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted"
                )}
              >
                <Icon size={14} className={active ? "text-haven-accent" : ""} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: General */}
        {activeTab === "general" && (
          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-6 space-y-4 shadow-haven-sm animate-fadeIn">
            <h3 className="text-sm font-bold uppercase tracking-wider text-haven-primary border-b border-haven-border/60 pb-3">
              Site Brand & Identity
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Site Name"
                value={settings.siteName}
                onChange={(e) =>
                  setSettings({ ...settings, siteName: e.target.value })
                }
              />
              <Input
                label="Tagline"
                value={settings.tagline}
                onChange={(e) =>
                  setSettings({ ...settings, tagline: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-haven-primary mb-1.5">
                Site Meta Description
              </label>
              <textarea
                rows={3}
                value={settings.description}
                onChange={(e) =>
                  setSettings({ ...settings, description: e.target.value })
                }
                className="w-full bg-haven-muted border border-haven-border rounded-haven-md p-3 text-xs text-haven-text focus:outline-none focus:border-haven-primary"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Primary Canonical URL"
                value={settings.siteUrl}
                onChange={(e) =>
                  setSettings({ ...settings, siteUrl: e.target.value })
                }
              />
              <Input
                label="Editorial Contact Email"
                value={settings.contactEmail}
                onChange={(e) =>
                  setSettings({ ...settings, contactEmail: e.target.value })
                }
              />
            </div>
          </div>
        )}

        {/* Tab 2: Reading */}
        {activeTab === "reading" && (
          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-6 space-y-4 shadow-haven-sm animate-fadeIn">
            <h3 className="text-sm font-bold uppercase tracking-wider text-haven-primary border-b border-haven-border/60 pb-3">
              Default Reading Experience
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-haven-primary mb-1.5">
                  Default Typography
                </label>
                <select
                  value={settings.defaultReadingFont}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultReadingFont: e.target.value as "Serif" | "Sans",
                    })
                  }
                  className="w-full bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary"
                >
                  <option value="Serif">Serif (Literary Book)</option>
                  <option value="Sans">Sans-Serif (Modern Minimalist)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-haven-primary mb-1.5">
                  Default Text Size
                </label>
                <select
                  value={settings.defaultFontSize}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultFontSize: e.target.value as "SM" | "MD" | "LG",
                    })
                  }
                  className="w-full bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary"
                >
                  <option value="SM">Small (15px)</option>
                  <option value="MD">Medium (17px)</option>
                  <option value="LG">Large (19px)</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-haven-border/60 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableComments}
                  onChange={(e) =>
                    setSettings({ ...settings, enableComments: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-haven-text font-medium">
                  Enable public reader comments on story chapters
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableReports}
                  onChange={(e) =>
                    setSettings({ ...settings, enableReports: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-haven-text font-medium">
                  Enable report modal for reader copyright & content flags
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Tab: Security & Password */}
        {activeTab === "security" && (
          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-6 space-y-6 shadow-haven-sm animate-fadeIn">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-haven-primary border-b border-haven-border/60 pb-3 flex items-center gap-2">
                <KeyRound size={16} className="text-haven-accent" />
                <span>Account Security & CMS Password Change</span>
              </h3>
              <p className="text-xs text-haven-text-muted mt-2">
                Update password for the active CMS account. Passwords must be at least 6 characters long.
              </p>
            </div>

            {pwdSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-haven-md flex items-center gap-2.5 text-xs text-emerald-800 font-semibold animate-fadeIn">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <span>Your password was successfully updated in the database!</span>
              </div>
            )}

            {pwdError && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-haven-md flex items-center gap-2.5 text-xs text-red-800 font-medium animate-fadeIn">
                <AlertCircle size={18} className="text-red-600 shrink-0" />
                <span>{pwdError}</span>
              </div>
            )}

            <div className="max-w-lg space-y-4 pt-1">
              <div>
                <Input
                  label="Current Password"
                  type={showCurrentPwd ? "text" : "password"}
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  placeholder="Enter current password..."
                  icon={<Lock size={15} />}
                  rightIcon={
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                      className="text-haven-text-muted hover:text-haven-primary p-1 focus:outline-none transition-haven cursor-pointer"
                      title={showCurrentPwd ? "Hide password" : "Show password"}
                    >
                      {showCurrentPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
              </div>

              <div>
                <Input
                  label="New Password (Minimum 6 characters)"
                  type={showNewPwd ? "text" : "password"}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="Enter new password..."
                  icon={<KeyRound size={15} />}
                  rightIcon={
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowNewPwd(!showNewPwd)}
                      className="text-haven-text-muted hover:text-haven-primary p-1 focus:outline-none transition-haven cursor-pointer"
                      title={showNewPwd ? "Hide password" : "Show password"}
                    >
                      {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
              </div>

              <div>
                <Input
                  label="Confirm New Password"
                  type={showConfirmPwd ? "text" : "password"}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="Re-enter new password..."
                  icon={<ShieldCheck size={15} />}
                  rightIcon={
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                      className="text-haven-text-muted hover:text-haven-primary p-1 focus:outline-none transition-haven cursor-pointer"
                      title={showConfirmPwd ? "Hide password" : "Show password"}
                    >
                      {showConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  onClick={handlePasswordChange}
                  disabled={pwdLoading}
                  size="sm"
                  className="shadow-haven-sm"
                >
                  <KeyRound size={15} />
                  <span>{pwdLoading ? "Updating..." : "Update Password"}</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: SEO */}
        {activeTab === "seo" && (
          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-6 space-y-4 shadow-haven-sm animate-fadeIn">
            <h3 className="text-sm font-bold uppercase tracking-wider text-haven-primary border-b border-haven-border/60 pb-3">
              Search Engine Optimization & Google Analytics (GA4)
            </h3>

            <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-haven-md space-y-2">
              <label className="block text-xs font-bold text-haven-primary">
                Google Analytics 4 (GA4) Measurement ID (Optional 3rd-Party Tool)
              </label>
              <Input
                placeholder="e.g. G-X1Y2Z3A4B5"
                value={settings.gaMeasurementId || ""}
                onChange={(e) =>
                  setSettings({ ...settings, gaMeasurementId: e.target.value })
                }
              />
              <p className="text-[11px] text-haven-text-muted">
                Enter your official Google Analytics 4 ID to automatically track website traffic, real-time visitors, and user demographics directly in Google Analytics.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-haven-muted rounded-haven-md border border-haven-border">
                <span className="font-bold text-haven-primary block mb-1">
                  Sitemap Status: Active
                </span>
                <span className="text-haven-text-muted">
                  Auto-generated at <code className="text-blue-600">/sitemap.xml</code> with canonical URLs.
                </span>
              </div>
              <div className="p-3 bg-haven-muted rounded-haven-md border border-haven-border">
                <span className="font-bold text-haven-primary block mb-1">
                  RSS Feed 2.0: Active
                </span>
                <span className="text-haven-text-muted">
                  Syndicated feed available at <code className="text-blue-600">/feed.xml</code>.
                </span>
              </div>
              <div className="p-3 bg-haven-muted rounded-haven-md border border-haven-border">
                <span className="font-bold text-haven-primary block mb-1">
                  Robots Directive: Active
                </span>
                <span className="text-haven-text-muted">
                  Configured at <code className="text-blue-600">/robots.txt</code> allowing crawlers and pointing to sitemap.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: System */}
        {activeTab === "system" && (
          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-6 space-y-4 shadow-haven-sm animate-fadeIn">
            <h3 className="text-sm font-bold uppercase tracking-wider text-haven-primary border-b border-haven-border/60 pb-3">
              System Environment & Cache
            </h3>
            <div className="space-y-3 text-xs text-haven-text">
              <div className="flex items-center justify-between p-3 bg-haven-muted rounded-haven-md">
                <div>
                  <span className="font-bold block">Next.js App Engine</span>
                  <span className="text-haven-text-muted text-[11px]">Turbopack & Static Generation</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                  Online
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-haven-muted rounded-haven-md">
                <div>
                  <span className="font-bold block">Reset Local Storage & Cache</span>
                  <span className="text-haven-text-muted text-[11px]">Clear browser data and restore clean factory defaults</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Reset all local storage data to factory defaults?")) {
                      localStorage.clear();
                      window.location.reload();
                    }
                  }}
                  className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Reset Data
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </AdminLayout>
  );
}
