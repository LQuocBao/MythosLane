'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Lock, Mail, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { setAdminSession } from '@/lib/store';
import { AdminSession } from '@/types/admin';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === '1') {
        setSessionExpired(true);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.user) {
        setAdminSession(
          {
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
            role: data.user.role as AdminSession['role'],
            loggedIn: true,
          },
          keepSignedIn
        );
        router.push(data.user.role === 'Admin' ? '/admin/dashboard' : '/admin/stories');
        return;
      } else {
        throw new Error(data.error || 'Invalid email address or password.');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email address or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-haven-primary-dark flex items-center justify-center p-4 sm:p-6 select-none">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2.5 bg-[#171b26] px-4 py-2 rounded-haven-lg shadow-haven-md border border-white/10">
            <div className="w-8 h-8 rounded-lg bg-[#221f1d] text-[#e2b755] border border-[#e2b755]/30 flex items-center justify-center font-extrabold text-xs tracking-wider uppercase shadow-xs">
              ML
            </div>
            <span className="font-bold text-sm tracking-tight text-white">
              MYTHOS LANE CMS
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Editorial & CMS Portal
          </h1>
          <p className="text-xs text-haven-border/70 max-w-xs mx-auto">
            Sign in with your administrative credentials to manage content and team members.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-haven-surface text-haven-text border border-haven-border rounded-haven-xl p-6 sm:p-7 shadow-haven-lg space-y-5">
          {sessionExpired && !error && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-haven-md flex items-center gap-2 text-xs text-amber-800 font-medium animate-fadeIn">
              <AlertCircle size={16} className="text-amber-600 shrink-0" />
              <span>Your 4-hour session has expired. Please sign in again.</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-haven-md flex items-center gap-2 text-xs text-red-800 font-medium animate-fadeIn">
              <AlertCircle size={16} className="text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Staff Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@mythoslane.com"
              icon={<Mail size={15} />}
            />

            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              icon={<Lock size={15} />}
              rightIcon={
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-haven-text-muted hover:text-haven-primary p-1 focus:outline-none transition-haven cursor-pointer"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-haven-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="w-3.5 h-3.5 accent-haven-accent rounded cursor-pointer"
                />
                <span>Keep me signed in (4 hours)</span>
              </label>
              <span className="text-haven-accent hover:underline cursor-pointer">
                Forgot password?
              </span>
            </div>

            <Button
              type="submit"
              size="md"
              disabled={loading}
              className="w-full shadow-haven-sm py-2.5 text-xs font-bold cursor-pointer"
            >
              <span>{loading ? 'Authenticating...' : 'Enter Admin Console'}</span>
              <ArrowRight size={15} />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
