'use client';

import React, { useState, useEffect } from 'react';
import { Target, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function PasswordLock({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);

  useEffect(() => {
    const auth = sessionStorage.getItem('tryhard_auth');
    if (auth === 'true') setIsAuthenticated(true);

    const lock = localStorage.getItem('tryhard_lock_until');
    if (lock) setLockedUntil(parseInt(lock, 10));
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockedUntil && Date.now() < lockedUntil) {
      setError('Too many attempts. Try again later.');
      return;
    }

    const correctPassword = '0616';

    if (passwordInput === correctPassword) {
      sessionStorage.setItem('tryhard_auth', 'true');
      setIsAuthenticated(true);
      setError('');
      setAttempts(0);
      localStorage.removeItem('tryhard_lock_until');
    } else {
      const next = attempts + 1;
      setAttempts(next);
      setError('Incorrect password.');
      setPasswordInput('');

      if (next >= 5) {
        const until = Date.now() + 5 * 60 * 1000;
        setLockedUntil(until);
        localStorage.setItem('tryhard_lock_until', until.toString());
        setError('Too many attempts. Locked for 5 minutes.');
      }
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8F9FD] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200/80 rounded-3xl p-8 shadow-xl space-y-6 text-center">
          <div className="w-14 h-14 bg-[#ec3044] rounded-2xl mx-auto flex items-center justify-center text-white shadow-lg shadow-[#ec3044]/30">
            <Target className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">TryhardTrades Journal</h1>
            <p className="text-sm text-slate-400 mt-1">Protected Workspace</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-11 py-3.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ec3044] focus:border-transparent"
                autoFocus
                required
                disabled={!!(lockedUntil && Date.now() < lockedUntil)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && (
              <p className="text-sm font-medium text-rose-500 flex items-center justify-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> {error}
              </p>
            )}
            <button
              type="submit"
              disabled={!!(lockedUntil && Date.now() < lockedUntil)}
              className="w-full py-3.5 bg-[#ec3044] hover:bg-[#d4283b] disabled:bg-slate-300 text-white font-bold rounded-xl text-sm shadow-md transition"
            >
              Unlock Journal
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
