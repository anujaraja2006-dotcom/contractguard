import React, { useState } from 'react';
import {
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Lock,
  Mail,
  User as UserIcon,
  Sparkles,
  ArrowLeft,
  KeyRound,
  FileText,
  Clock,
  Bell,
  X,
} from 'lucide-react';
import { UserProfile } from '../types';

interface AuthViewProps {
  onLoginSuccess: (user: UserProfile, isNewAccount?: boolean) => void;
  onNavigateHome: () => void;
  initialMode?: 'login' | 'signup';
}

export const AuthView: React.FC<AuthViewProps> = ({
  onLoginSuccess,
  onNavigateHome,
  initialMode = 'login',
}) => {
  const [tab, setTab] = useState<'login' | 'signup'>(initialMode);

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sign Up Form State
  const [signupFullName, setSignupFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);

  // Password Strength Calculation
  const calculatePasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;
    return score; // 0 to 4
  };

  const passwordStrengthScore = calculatePasswordStrength(signupPassword);
  const getStrengthLabel = (score: number) => {
    if (score <= 1) return { label: 'Weak', color: 'bg-rose-500', text: 'text-rose-600' };
    if (score === 2 || score === 3)
      return { label: 'Medium', color: 'bg-amber-500', text: 'text-amber-600' };
    return { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600' };
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Handle Login Submit
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail.trim()) {
      setLoginError('Please enter your email address.');
      return;
    }
    if (!validateEmail(loginEmail.trim())) {
      setLoginError('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setLoginError('Please enter your password.');
      return;
    }
    if (loginPassword.length < 6) {
      setLoginError('Password must contain at least 6 characters.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      // Look up existing registered users in localStorage
      let registeredUsers: UserProfile[] = [];
      try {
        const stored = localStorage.getItem('contractly_registered_users');
        if (stored) registeredUsers = JSON.parse(stored);
      } catch {
        // ignore
      }

      const existingUser = registeredUsers.find(
        (u) => u.email.toLowerCase() === loginEmail.trim().toLowerCase()
      );

      const authenticatedUser: UserProfile = existingUser || {
        id: `usr-${Date.now()}`,
        name: loginEmail.includes('anuj')
          ? 'Anuj Raja'
          : loginEmail.split('@')[0].replace(/[._]/g, ' '),
        email: loginEmail.trim(),
        role: 'Admin',
        companyId: 'comp-1',
        departmentId: 'dept-1',
        preferredLanguage: 'en',
        dateFormat: 'DD/MM/YYYY',
        currency: 'INR',
      };

      // Store auth session
      try {
        localStorage.setItem('contractly_session_user', JSON.stringify(authenticatedUser));
        localStorage.setItem('contractly_session_token', `jwt-sim-${Date.now()}`);
        if (rememberMe) {
          localStorage.setItem('contractly_remembered_email', loginEmail.trim());
        } else {
          localStorage.removeItem('contractly_remembered_email');
        }
      } catch {
        // ignore
      }

      setIsSubmitting(false);
      onLoginSuccess(authenticatedUser, false);
    }, 600);
  };

  // Handle Sign Up Submit
  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);

    if (!signupFullName.trim()) {
      setSignupError('Please enter your full name.');
      return;
    }
    if (!signupEmail.trim()) {
      setSignupError('Please enter your email address.');
      return;
    }
    if (!validateEmail(signupEmail.trim())) {
      setSignupError('Please enter a valid email address.');
      return;
    }
    if (signupPassword.length < 8) {
      setSignupError('Password must contain at least 8 characters.');
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setSignupError('Passwords do not match. Please verify.');
      return;
    }
    if (!agreeTerms) {
      setSignupError('You must agree to the Terms & Privacy Policy to create an account.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const newUser: UserProfile = {
        id: `usr-${Date.now()}`,
        name: signupFullName.trim(),
        email: signupEmail.trim(),
        role: 'Admin',
        companyId: 'comp-1',
        departmentId: 'dept-1',
        preferredLanguage: 'en',
        dateFormat: 'DD/MM/YYYY',
        currency: 'INR',
      };

      // Persist in registered users list and session
      try {
        let registeredUsers: UserProfile[] = [];
        const stored = localStorage.getItem('contractly_registered_users');
        if (stored) registeredUsers = JSON.parse(stored);
        registeredUsers.push(newUser);
        localStorage.setItem('contractly_registered_users', JSON.stringify(registeredUsers));

        localStorage.setItem('contractly_session_user', JSON.stringify(newUser));
        localStorage.setItem('contractly_session_token', `jwt-sim-${Date.now()}`);
      } catch {
        // ignore
      }

      setIsSubmitting(false);
      onLoginSuccess(newUser, true);
    }, 700);
  };

  // Demo Login Quick Fill
  const handleDemoFill = (roleName: 'Admin' | 'Manager' | 'Employee') => {
    const email =
      roleName === 'Admin'
        ? 'anujaraja2006@gmail.com'
        : roleName === 'Manager'
        ? 'manager@contractly.in'
        : 'employee@contractly.in';
    setLoginEmail(email);
    setLoginPassword('Contractly@2026');
    setLoginError(null);
  };

  return (
    <div className="min-h-[calc(100vh-80px)] w-full flex flex-col justify-center py-10 sm:py-16 px-4 sm:px-6 lg:px-8 text-[#0F172A]">
      {/* Top back navigation button */}
      <div className="max-w-6xl w-full mx-auto mb-6 flex items-center justify-between">
        <button
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#0B1528] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-700 font-semibold bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-[#C84B31]" />
          <span>256-Bit Encrypted Authentication</span>
        </div>
      </div>

      {/* Main Two-Column Container */}
      <div className="max-w-6xl w-full mx-auto bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* Left Side — Deep Executive Navy Brand Panel */}
        <div className="lg:col-span-6 relative p-8 sm:p-10 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1528] via-[#101E38] to-[#16243D] text-white">
          {/* Subtle Ambient Glows & Dot Grid */}
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
            <div className="absolute inset-0 bg-[radial-gradient(#ffffff14_1px,transparent_1px)] [background-size:24px_24px] opacity-60"></div>
            <div className="absolute -top-24 -left-16 w-80 h-80 rounded-full bg-blue-500/20 blur-3xl"></div>
            <div className="absolute bottom-0 -right-20 w-80 h-80 rounded-full bg-[#C84B31]/20 blur-3xl"></div>
          </div>

          {/* Top Brand Tag */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold uppercase tracking-widest text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-[#E8836B]" />
              <span>Contract Guard Protected</span>
            </div>
            <div className="text-[11px] font-mono text-slate-400">AES-256 GCM</div>
          </div>

          {/* Centerpiece: Document Preview Card */}
          <div className="relative z-10 my-8 py-4 flex items-center justify-center">
            <div className="relative w-full max-w-sm">
              {/* Layered Backdrop */}
              <div className="absolute -inset-2 bg-white/5 rounded-2xl border border-white/10 transform rotate-2 scale-95 pointer-events-none"></div>

              {/* Primary Document Card */}
              <div className="relative bg-slate-900/90 backdrop-blur-xl rounded-2xl border border-white/15 p-5 shadow-2xl text-left">
                {/* Document Top Bar */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C84B31] to-[#E8836B] flex items-center justify-center text-white shadow-xs">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white tracking-wide">
                        Enterprise Master Agreement
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        REF: CG-2026-SECURE
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 rounded-lg">
                    Active
                  </span>
                </div>

                {/* Center Clause Shield Block */}
                <div className="my-4 p-3.5 rounded-xl bg-slate-800/80 border border-white/10 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 p-[1.5px] shadow-md shrink-0">
                    <div className="w-full h-full rounded-[10px] bg-[#0B1528] flex items-center justify-center text-sky-300">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>256-Bit Clause Shield</span>
                      <Sparkles className="w-3 h-3 text-[#E8836B]" />
                    </div>
                    <p className="text-[10px] text-slate-300 mt-0.5 leading-snug">
                      Proactive renewal governance &amp; tamper-proof escalation engine.
                    </p>
                  </div>
                </div>

                {/* Document Metadata Mini Grid */}
                <div className="grid grid-cols-2 gap-2 text-left pt-1 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">
                      Renewal Lock
                    </span>
                    <span className="font-semibold text-white truncate block mt-0.5">
                      60 Days Notice
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">
                      Audit Status
                    </span>
                    <span className="font-semibold text-emerald-300 truncate block mt-0.5">
                      100% Compliant
                    </span>
                  </div>
                </div>
              </div>

              {/* FLOATING NOTIFICATION CARD 1 */}
              <div className="absolute -top-5 -right-3 sm:-right-6 bg-white text-slate-900 p-2.5 rounded-xl shadow-xl border border-slate-200 max-w-[195px] text-left">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-rose-600">Renewal in 7 Days</div>
                    <div className="text-[9px] text-slate-500 truncate">L1 Notification Sent</div>
                  </div>
                </div>
              </div>

              {/* FLOATING NOTIFICATION CARD 2 */}
              <div className="absolute -bottom-5 -left-3 sm:-left-6 bg-white text-slate-900 p-2.5 rounded-xl shadow-xl border border-slate-200 max-w-[195px] text-left">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Bell className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-900">
                      Renewal Reminder Sent
                    </div>
                    <div className="text-[9px] text-slate-500 truncate">Escalation Active</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Editorial Statement & Trust Badges */}
          <div className="relative z-10 space-y-4 max-w-md pt-2">
            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-widest text-[#E8836B] font-bold">
                CONTRACT GUARD SECURITY
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                “Never miss a contract renewal.”
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-normal">
                Multi-tier alerts, automated escalation matrices, and 23 Indian languages safeguard
                every agreement.
              </p>
            </div>

            {/* Trust markers */}
            <div className="pt-3 border-t border-white/15 grid grid-cols-2 gap-2 text-[11px] text-slate-200">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Zero Missed Deadlines</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Multi-Tier Escalations</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side — Crisp White Authentication Card */}
        <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center bg-white">
          {/* Logo & Brand Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#0B1528] flex items-center justify-center text-white shadow-sm">
                <ShieldCheck className="w-5 h-5 text-[#E8836B]" />
              </div>
              <div>
                <span className="font-serif text-2xl font-bold tracking-tight text-[#0F172A]">
                  CONTRACTLY
                </span>
                <span className="ml-2 text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold border border-slate-200">
                  Portal
                </span>
              </div>
            </div>

            {/* Main Heading & Supporting Text */}
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              Welcome to Contractly
            </h1>
            <p className="text-slate-600 text-sm sm:text-base mt-2 leading-relaxed">
              Manage your contracts, deadlines, and renewals — all in one place.
            </p>
          </div>

          {/* Tab Switcher: LOGIN | SIGN UP */}
          <div className="flex border-b border-slate-200 mb-7">
            <button
              onClick={() => {
                setTab('login');
                setSignupError(null);
              }}
              className={`pb-3 px-4 text-sm font-bold tracking-wider uppercase transition-all cursor-pointer relative ${
                tab === 'login'
                  ? 'text-[#0B1528] border-b-2 border-[#C84B31]'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              LOGIN
            </button>
            <button
              onClick={() => {
                setTab('signup');
                setLoginError(null);
              }}
              className={`pb-3 px-4 text-sm font-bold tracking-wider uppercase transition-all cursor-pointer relative ${
                tab === 'signup'
                  ? 'text-[#0B1528] border-b-2 border-[#C84B31]'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              SIGN UP
            </button>
          </div>

          {/* ===================== LOGIN FORM ===================== */}
          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              {loginError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              {resetMessage && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-start justify-between gap-2.5 animate-in fade-in">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{resetMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetMessage(null)}
                    className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Email Field */}
              <div className="animate-fade-in-up [animation-delay:80ms]">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B1528] focus:ring-2 focus:ring-[#0B1528]/15 text-slate-900 text-sm sm:text-base outline-none transition-all duration-200 placeholder:text-slate-400"
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="animate-fade-in-up [animation-delay:160ms]">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B1528] focus:ring-2 focus:ring-[#0B1528]/15 text-slate-900 text-sm sm:text-base outline-none transition-all duration-200 placeholder:text-slate-400"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4.5 h-4.5" />
                    ) : (
                      <Eye className="w-4.5 h-4.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Controls: Remember me + Forgot password */}
              <div className="flex items-center justify-between text-xs sm:text-sm pt-1 animate-fade-in-up [animation-delay:240ms]">
                <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0B1528] border-slate-300"
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setResetMessage('Password reset link has been dispatched to your email address.')
                  }
                  className="font-semibold text-[#C84B31] hover:text-[#b03e26] underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              {/* Primary Button */}
              <div className="animate-fade-in-up [animation-delay:300ms]">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#0B1528] hover:bg-[#16243D] text-white text-sm sm:text-base font-bold uppercase tracking-wider transition-all duration-200 transform hover:-translate-y-0.5 active:scale-95 shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <span>AUTHENTICATING...</span>
                  ) : (
                    <>
                      <span>LOGIN</span>
                      <ArrowRight className="w-4.5 h-4.5" />
                    </>
                  )}
                </button>
              </div>

              {/* Switch to Sign Up */}
              <div className="text-center text-xs sm:text-sm text-slate-600 pt-2 animate-fade-in-up [animation-delay:360ms]">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className="font-bold text-[#C84B31] hover:text-[#b03e26] hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </div>

              {/* 1-Click Fast Demo Credentials */}
              <div className="mt-6 pt-5 border-t border-slate-200 animate-fade-in-up [animation-delay:420ms]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#C84B31]" />
                  <span>1-Click Test Credentials</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleDemoFill('Admin')}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer"
                  >
                    Demo Admin (Anuj Raja)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoFill('Manager')}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer"
                  >
                    Dept Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoFill('Employee')}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer"
                  >
                    Responsible Staff
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* ===================== SIGN UP FORM ===================== */}
          {tab === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              {signupError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{signupError}</span>
                </div>
              )}

              {/* Full Name */}
              <div className="animate-fade-in-up [animation-delay:80ms]">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <UserIcon className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type="text"
                    value={signupFullName}
                    onChange={(e) => setSignupFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B1528] focus:ring-2 focus:ring-[#0B1528]/15 text-slate-900 text-sm outline-none transition-all duration-200 placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="animate-fade-in-up [animation-delay:140ms]">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B1528] focus:ring-2 focus:ring-[#0B1528]/15 text-slate-900 text-sm outline-none transition-all duration-200 placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="animate-fade-in-up [animation-delay:200ms]">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type={showSignupPassword ? 'text' : 'password'}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Create a password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B1528] focus:ring-2 focus:ring-[#0B1528]/15 text-slate-900 text-sm outline-none transition-all duration-200 placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword(!showSignupPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showSignupPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {signupPassword.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Strength:</span>
                      <span
                        className={`font-bold ${getStrengthLabel(passwordStrengthScore).text}`}
                      >
                        {getStrengthLabel(passwordStrengthScore).label}
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden flex gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-full flex-1 transition-all duration-300 ${
                            step <= passwordStrengthScore
                              ? getStrengthLabel(passwordStrengthScore).color
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Password must contain at least 8 characters with numbers and symbols.
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="animate-fade-in-up [animation-delay:260ms]">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type={showSignupConfirmPassword ? 'text' : 'password'}
                    value={signupConfirmPassword}
                    onChange={(e) => setSignupConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B1528] focus:ring-2 focus:ring-[#0B1528]/15 text-slate-900 text-sm outline-none transition-all duration-200 placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupConfirmPassword(!showSignupConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showSignupConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {signupConfirmPassword.length > 0 && (
                  <div className="mt-1 text-[11px]">
                    {signupPassword === signupConfirmPassword ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Passwords match
                      </span>
                    ) : (
                      <span className="text-rose-600 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Passwords do not match
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Checkbox: Terms & Privacy Policy */}
              <div className="pt-1 animate-fade-in-up [animation-delay:320ms]">
                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0B1528] border-slate-300 mt-0.5"
                  />
                  <span>
                    I agree to the{' '}
                    <span className="font-semibold text-slate-900 underline">Terms of Service</span>{' '}
                    and{' '}
                    <span className="font-semibold text-slate-900 underline">Privacy Policy</span>.
                  </span>
                </label>
              </div>

              {/* Primary Button */}
              <div className="animate-fade-in-up [animation-delay:380ms]">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#C84B31] hover:bg-[#b03e26] text-white text-sm sm:text-base font-bold uppercase tracking-wider transition-all duration-200 transform hover:-translate-y-0.5 active:scale-95 shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
                >
                  {isSubmitting ? (
                    <span>PROVISIONING ACCOUNT...</span>
                  ) : (
                    <>
                      <span>CREATE ACCOUNT</span>
                      <ArrowRight className="w-4.5 h-4.5" />
                    </>
                  )}
                </button>
              </div>

              {/* Switch to Login */}
              <div className="text-center text-xs sm:text-sm text-slate-600 pt-1 animate-fade-in-up [animation-delay:440ms]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="font-bold text-[#C84B31] hover:text-[#b03e26] hover:underline cursor-pointer"
                >
                  Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
