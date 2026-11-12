import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Smartphone, 
  Key, 
  Eye, 
  EyeOff, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  UserCheck,
  Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { User } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMandatoryGate?: boolean;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, isMandatoryGate = false }) => {
  const { login, quickLoginLocalhost, isLocalhost, currentUser, users, isRealAdmin } = useAuth();
  const [identifier, setIdentifier] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [localUsers, setLocalUsers] = useState<User[]>([]);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setSuccessMessage(null);
      setPassword('');

      if (isLocalhost) {
        if (users.length > 0) {
          setLocalUsers(users.filter((u) => u.isActive !== false));
        } else {
          axios.get('/api/users')
            .then((res) => {
              const list: User[] = Array.isArray(res.data)
                ? res.data
                : (Array.isArray(res.data?.users) ? res.data.users : []);
              setLocalUsers(list.filter((u) => u.isActive !== false));
            })
            .catch(() => {});
        }
      }
    }
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen, isLocalhost, users]);

  if (!isOpen) return null;

  const handleLocalhostInstantLogin = async (userId?: string) => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const res = await quickLoginLocalhost(userId);
      if (res.success && res.user) {
        setSuccessMessage(`Localhost Instant Entry as ${res.user.name} (${res.user.role})!`);
        if (!isMandatoryGate) {
          closeTimerRef.current = window.setTimeout(() => {
            setSuccessMessage(null);
            onClose();
          }, 300);
        }
      } else {
        setErrorMessage(res.error || 'Could not sign in automatically.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Server connection error during localhost sign-in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setErrorMessage('Please enter your Mobile Number or Official Email.');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter your password.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const res = await login(identifier.trim(), password.trim());
      if (res.success && res.user) {
        setSuccessMessage(`Authenticated successfully as ${res.user.name} (${res.user.role})!`);
        setPassword('');
        if (!isMandatoryGate) {
          closeTimerRef.current = window.setTimeout(() => {
            setSuccessMessage(null);
            onClose();
          }, 500);
        }
      } else {
        setErrorMessage(res.error || 'Authentication failed. Please verify your Mobile Number and Password.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Server connection error during login.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickSelect = (userPhone: string) => {
    setIdentifier(userPhone);
    setPassword('');
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative space-y-5 text-xs text-slate-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 font-black text-sm">
              AG
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Aguatech FlowERP Login
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  STAFF PORTAL
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Sign in with your 10-digit Mobile Number (Login ID) and Password
              </p>
            </div>
          </div>
          {!isMandatoryGate && (
            <button 
              type="button"
              onClick={onClose} 
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              title="Close Login Dialog"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Current Active Account Notice */}
        {currentUser && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <span className="text-[11px] text-slate-400">Currently active session:</span>
                <div className="font-bold text-white text-xs">
                  {currentUser.name} <span className="text-slate-400 font-normal">({currentUser.role})</span>
                </div>
              </div>
            </div>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/50 border border-cyan-800/40 px-2 py-0.5 rounded">
              {currentUser.phone || currentUser.email}
            </span>
          </div>
        )}

        {/* Error / Success Feedback */}
        {errorMessage && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 flex items-start gap-2.5 text-rose-300">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-[11px] font-medium leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 flex items-start gap-2.5 text-emerald-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[11px] font-bold leading-relaxed">{successMessage}</div>
          </div>
        )}

        {/* Localhost Checking Mode — Instant Passwordless Entry */}
        {isLocalhost && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Localhost Checking Mode — No ID &amp; Password Required</span>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleLocalhostInstantLogin()}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shrink-0"
              >
                Enter as Admin
              </button>
            </div>
            {localUsers.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1 pt-1">
                {localUsers.map((u) => (
                  <button
                    type="button"
                    key={u.id}
                    disabled={isSubmitting}
                    onClick={() => handleLocalhostInstantLogin(u.id)}
                    className="text-left p-2 rounded-lg border border-emerald-500/25 bg-slate-950/70 hover:bg-emerald-500/20 text-slate-200 transition flex items-center justify-between"
                  >
                    <span className="font-semibold truncate text-[11px] pr-1">{u.name}</span>
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-slate-800 text-emerald-300 shrink-0">
                      {u.role}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-slate-300 font-semibold mb-1 text-xs">
              Login ID (Mobile Number or Official Email) *
            </label>
            <div className="relative">
              <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoFocus={isMandatoryGate}
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter registered 10-digit mobile or official email"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono text-xs"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Use your registered Aguatech Mobile Number (e.g. 9004052655) or @aguatech.in email.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-semibold text-xs">
                Password *
              </label>
              <span className="text-[10px] text-slate-500">
                Contact Admin if password reset needed
              </span>
            </div>
            <div className="relative">
              <Key className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-10 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Admin-Only Quick Login ID Helper when manually switching via Login Modal */}
          {!isMandatoryGate && isRealAdmin && users.length > 0 && (
            <div className="pt-2 border-t border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Admin Quick Staff Credential Lookup:
              </span>
              <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                {users.slice(0, 8).map((u) => (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => handleQuickSelect(u.phone || u.email)}
                    className={`text-left p-2 rounded-xl border transition flex items-center justify-between ${
                      identifier === u.phone || identifier === u.email
                        ? 'bg-blue-600/20 border-blue-500/50 text-white'
                        : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <div className="truncate pr-1">
                      <div className="font-bold truncate text-[11px]">{u.name}</div>
                      <div className="text-[10px] text-cyan-400 font-mono truncate">{u.phone || u.email}</div>
                    </div>
                    <span className="text-[9px] font-bold uppercase px-1 py-0.2 rounded bg-slate-800 text-slate-300 shrink-0">
                      {u.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            {!isMandatoryGate && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`${isMandatoryGate ? 'w-full justify-center' : ''} px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white rounded-xl font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/30`}
            >
              <ShieldCheck className="w-4 h-4" />
              {isSubmitting ? 'Verifying Credentials...' : 'Sign In to Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

