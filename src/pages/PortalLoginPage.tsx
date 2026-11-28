import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import firebaseConfig from '../../firebase-applet-config.json';

export const PortalLoginPage: React.FC<{ initialTab?: 'student' | 'register' | 'admin' }> = ({
  initialTab = 'student',
}) => {
  const { user, isAdmin, settings, signInWithGoogle, signInEmail, registerStudentEmail, resetPassword } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'student' | 'register' | 'reset' | 'admin'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('Electronics & Communication Engineering');
  const [program, setProgram] = useState('B.Tech ECE');
  const [semester, setSemester] = useState('Semester VI');
  const [invitationCode, setInvitationCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user && isAdmin) {
      navigate('/admin', { replace: true });
    } else if (user && user.emailVerified && mode !== 'admin') {
      navigate('/portal', { replace: true });
    }
  }, [user, isAdmin, mode, navigate]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg.includes('unauthorized-domain')) {
        const host = window.location.hostname;
        setError(
          `This domain ("${host}") is not authorized for Google Sign-In. In Firebase Console, open project "${firebaseConfig.projectId}" → Authentication → Settings → Authorized domains, click "Add domain", and enter "${host}" (without https:// or path).`
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signInEmail(email.trim(), password);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Console → Authentication → Sign-in method. Please use Google Sign-In or enable Email/Password in Firebase Console.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await registerStudentEmail({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        rollNumber: rollNumber.trim(),
        department: department.trim(),
        program: program.trim(),
        semester: semester.trim(),
        invitationCode: invitationCode.trim(),
      });
      setNotice(
        'Registration initiated! A verification link has been sent to your email. Please verify your email address, then sign in.'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password registration requires enabling the Email/Password provider in Firebase Console → Authentication → Sign-in method. You can register immediately using Google Sign-In.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await resetPassword(email.trim());
      setNotice('Password reset instructions have been sent to your email.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setBusy(false);
    }
  };

  const policyLabel =
    settings.registrationPolicy === 'open'
      ? 'Open Registration (Instant Approval)'
      : settings.registrationPolicy === 'invitation_only'
        ? 'Invitation-Only Registration'
        : 'Admin-Approved Registration';

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-lg mx-auto bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-accent)]">
            {settings.siteName} · Academic Access
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            {mode === 'admin'
              ? 'Faculty Admin Sign In'
              : mode === 'register'
                ? 'Student Registration'
                : mode === 'reset'
                  ? 'Reset Password'
                  : 'Student Portal Sign In'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Policy: {policyLabel}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('student');
              setError(null);
              setNotice(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              mode === 'student' || mode === 'reset'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Student Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setNotice(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError(null);
              setNotice(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              mode === 'admin'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Admin Login
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-3.5 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {mode === 'admin' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <ShieldCheck className="w-4 h-4 text-[var(--color-accent)]" />
                Verified Faculty Administrator Authentication
              </div>
              <p>
                Administrator privileges are enforced server-side via Firebase Authentication and Firestore Security Rules. No default passwords exist. Sign in using your authorized faculty Google account.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-2.5 px-4 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50"
            >
              {busy ? 'Authenticating...' : 'Sign in with Authorized Google Account'}
            </button>
          </div>
        ) : mode === 'reset' ? (
          <form onSubmit={handleReset} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="block text-xs font-medium">
                Account Email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950"
            >
              {busy ? 'Sending...' : 'Send Password Reset Link'}
            </button>
            <button
              type="button"
              onClick={() => setMode('student')}
              className="w-full text-xs text-slate-500 hover:underline"
            >
              Back to Sign In
            </button>
          </form>
        ) : mode === 'register' ? (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-2.5 px-4 text-sm font-medium rounded-[var(--radius-button)] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Register Instantly with Google
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              <span className="px-3 text-xs text-slate-400">or register with email</span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            </div>

            <form onSubmit={handleRegister} className="space-y-3">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="Roll / Student ID"
                  className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
                <input
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  placeholder="Semester (e.g. Semester VI)"
                  className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  placeholder="Program (e.g. B.Tech ECE)"
                  className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Department"
                  className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              {settings.registrationPolicy === 'invitation_only' && (
                <input
                  type="text"
                  required
                  value={invitationCode}
                  onChange={(e) => setInvitationCode(e.target.value)}
                  placeholder="Invitation Code *"
                  className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address *"
                className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars) *"
                className="w-full px-3.5 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950"
              >
                <UserPlus className="w-4 h-4" />
                {busy ? 'Creating Account...' : 'Create Student Account'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-2.5 px-4 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50"
            >
              {busy ? 'Signing in...' : 'Sign in with Google'}
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              <span className="px-3 text-xs text-slate-400">or with email &amp; password</span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            </div>

            <form onSubmit={handleEmailSignIn} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Student Email"
                aria-label="Student Email"
                className="w-full px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                aria-label="Password"
                className="w-full px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setMode('reset')}
                  className="text-[var(--color-accent)] hover:underline inline-flex items-center gap-1"
                >
                  <KeyRound className="w-3 h-3" /> Forgot password?
                </button>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-medium rounded-[var(--radius-button)] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
