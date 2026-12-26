'use client';

import React, { useState, useEffect } from 'react';
import { Target, Lock, User, Fingerprint, ShieldCheck, AlertCircle } from 'lucide-react';

interface AuthGateProps {
  children: React.ReactNode;
}

const APP_USERNAME = process.env.NEXT_PUBLIC_APP_USERNAME || 'admin';
const APP_PASSWORD = process.env.NEXT_PUBLIC_APP_PASSWORD || 'tryhard2026';

// Helper to convert ArrayBuffer <-> Base64URL for localStorage
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const padded = base64.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export default function AuthGate({ children }: AuthGateProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [passkeySupported, setPasskeySupported] = useState(false);
  const [hasSavedPasskey, setHasSavedPasskey] = useState(false);
  const [showEnrollPrompt, setShowEnrollPrompt] = useState(false);
  const [isAuthenticatingBio, setIsAuthenticatingBio] = useState(false);

  useEffect(() => {
    const auth = sessionStorage.getItem('tryhard_auth');
    if (auth === 'true') {
      setIsAuthenticated(true);
    }

    const supported =
      typeof window !== 'undefined' &&
      window.PublicKeyCredential !== undefined &&
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function';

    if (supported) {
      window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then((available) => {
          setPasskeySupported(available);
          const storedCredId = localStorage.getItem('tryhard_passkey_id');
          setHasSavedPasskey(Boolean(storedCredId));
        })
        .catch(() => setPasskeySupported(false));
    }

    setIsChecking(false);
  }, []);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username.trim() === APP_USERNAME && password === APP_PASSWORD) {
      sessionStorage.setItem('tryhard_auth', 'true');

      // Offer to enroll Mac Touch ID if supported and not yet registered
      if (passkeySupported && !localStorage.getItem('tryhard_passkey_id')) {
        setShowEnrollPrompt(true);
      } else {
        setIsAuthenticated(true);
      }
    } else {
      setError('Invalid username or password.');
    }
  };

  const handleEnrollTouchID = async () => {
    setError('');
    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      const userId = new TextEncoder().encode(APP_USERNAME);

      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: 'TryhardTrades',
            id: window.location.hostname,
          },
          user: {
            id: userId,
            name: APP_USERNAME,
            displayName: APP_USERNAME,
          },
          pubKeyCredParams: [
            { alg: -7, type: 'public-key' },   // ES256 (Apple Touch ID)
            { alg: -257, type: 'public-key' }, // RS256 fallback
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 60000,
        },
      })) as PublicKeyCredential | null;

      if (credential) {
        localStorage.setItem('tryhard_passkey_id', bufferToBase64(credential.rawId));
        setHasSavedPasskey(true);
      }
    } catch (err: any) {
      console.warn('Touch ID enrollment cancelled or failed:', err);
    } finally {
      setShowEnrollPrompt(false);
      setIsAuthenticated(true);
    }
  };

  const handleTouchIDLogin = async () => {
    setError('');
    setIsAuthenticatingBio(true);

    try {
      const storedId = localStorage.getItem('tryhard_passkey_id');
      if (!storedId) {
        setError('No Touch ID passkey found on this device. Sign in with password first.');
        setIsAuthenticatingBio(false);
        return;
      }

      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [
            {
              id: base64ToBuffer(storedId),
              type: 'public-key',
              transports: ['internal'],
            },
          ],
          userVerification: 'required',
          timeout: 60000,
        },
      });

      if (assertion) {
        sessionStorage.setItem('tryhard_auth', 'true');
        setIsAuthenticated(true);
      }
    } catch (err: any) {
      setError('Touch ID verification failed or was cancelled.');
    } finally {
      setIsAuthenticatingBio(false);
    }
  };

  if (isChecking) return null;

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen w-full bg-[#0d1a30] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-6">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 bg-[#ec3044] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#ec3044]/30">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">TryhardTrades</h1>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Protected Trading Journal
            </p>
          </div>
        </div>

        {/* Enroll Touch ID Prompt (Shown right after first password login) */}
        {showEnrollPrompt ? (
          <div className="space-y-4 text-center">
            <div className="w-14 h-14 mx-auto bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center text-emerald-600">
              <Fingerprint className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-black text-slate-900">Enable Mac Touch ID?</h2>
              <p className="text-xs text-slate-500">
                Use your fingerprint to unlock TryhardTrades instantly on this device.
              </p>
            </div>
            <div className="space-y-2">
              <button
                onClick={handleEnrollTouchID}
                className="w-full py-2.5 bg-[#ec3044] hover:bg-[#d4283b] text-white font-bold rounded-xl text-xs shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Fingerprint className="w-4 h-4" /> Enable Touch ID
              </button>
              <button
                onClick={() => {
                  setShowEnrollPrompt(false);
                  setIsAuthenticated(true);
                }}
                className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Skip for now
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Quick Touch ID Button (if already enrolled on this Mac) */}
            {passkeySupported && hasSavedPasskey && (
              <>
                <button
                  type="button"
                  onClick={handleTouchIDLogin}
                  disabled={isAuthenticatingBio}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Fingerprint className="w-4 h-4 text-[#ec3044]" />
                  {isAuthenticatingBio ? 'Waiting for Touch ID...' : 'Unlock with Touch ID'}
                </button>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="flex-shrink mx-3 text-[10px] font-bold text-slate-400 uppercase">
                    Or use credentials
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>
              </>
            )}

            {/* Error Banner */}
            {error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs font-bold text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Username + Password Form */}
            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] font-black text-slate-600 uppercase tracking-wider mb-1">
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
                    autoComplete="username"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ec3044]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-600 uppercase tracking-wider mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ec3044]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#ec3044] hover:bg-[#d4283b] text-white font-bold rounded-xl text-xs shadow-sm transition cursor-pointer mt-1 flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" /> Sign In
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
