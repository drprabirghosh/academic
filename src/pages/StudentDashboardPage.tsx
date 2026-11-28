import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Clock, KeyRound, LogOut, Megaphone, Save } from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { updatePassword } from 'firebase/auth';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DocumentCard } from '../components/DocumentCard';

export const StudentDashboardPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    studentProfile,
    subjects,
    documents,
    announcements,
    groups,
    recentDocIds,
    settings,
    canAccessResource,
    logout,
  } = useApp();

  const maxWidth = settings.layout?.maxWidth || '1240px';

  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [program, setProgram] = useState('');
  const [semester, setSemester] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  useEffect(() => {
    if (studentProfile) {
      setFullName(studentProfile.fullName || '');
      setRollNumber(studentProfile.rollNumber || '');
      setDepartment(studentProfile.department || '');
      setProgram(studentProfile.program || '');
      setSemester(studentProfile.semester || '');
    }
  }, [studentProfile]);

  if (!authReady) {
    return (
      <div className="mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Verifying student session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await updateDoc(doc(db, 'studentProfiles', user.uid), {
        fullName: fullName.trim().slice(0, 120),
        rollNumber: rollNumber.trim().slice(0, 40),
        department: department.trim().slice(0, 120),
        program: program.trim().slice(0, 80),
        semester: semester.trim().slice(0, 40),
        updatedAt: serverTimestamp(),
      });
      setProfileMsg('Profile updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `studentProfiles/${user.uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || newPassword.length < 6) return;
    setPwMsg(null);
    try {
      await updatePassword(user, newPassword);
      setNewPassword('');
      setPwMsg('Password updated successfully.');
    } catch (err: unknown) {
      setPwMsg(
        err instanceof Error
          ? err.message
          : 'Please sign out and sign back in recently before changing your password.'
      );
    }
  };

  const availableSubjects = subjects.filter(
    (s) => s.status === 'published' && canAccessResource(s.visibility, s.allowedGroupIds)
  );
  const authorizedDocs = documents.filter((d) => canAccessResource(d.visibility, d.allowedGroupIds));
  const recentAccessedDocs = recentDocIds
    .map((id) => authorizedDocs.find((d) => d.id === id))
    .filter(Boolean);
  const studentAnnouncements = announcements.filter(
    (a) => a.status === 'published' && canAccessResource(a.visibility, a.allowedGroupIds)
  );
  const studentGroups = groups.filter((g) => studentProfile?.groupIds?.includes(g.id));

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10" style={{ maxWidth }}>
      {/* Welcome Banner */}
      <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-mono-tabular uppercase tracking-wider text-[var(--color-accent)]">
            Student Academic Portal
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            Welcome, {studentProfile?.fullName || user.displayName || user.email}
          </h1>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium">
              Status:{' '}
              <span
                className={
                  studentProfile?.status === 'approved'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }
              >
                {studentProfile?.status || 'pending'}
              </span>
            </span>
            {studentGroups.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>Groups: {studentGroups.map((g) => g.code).join(', ')}</span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Sign Out
        </button>
      </div>

      {/* Pending Approval Alert */}
      {studentProfile?.status !== 'approved' && (
        <div className="p-5 rounded-[var(--radius-card)] border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 text-sm text-amber-900 dark:text-amber-200 space-y-1">
          <div className="font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Account Approval Status: {studentProfile?.status || 'Pending'}
          </div>
          <p className="text-xs leading-relaxed">
            Your registration has been recorded. Once Dr. Prabir Ghosh approves your student account in the Admin Dashboard, protected lecture notes and course groups will unlock here automatically.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Courses & Notes */}
        <div className="lg:col-span-8 space-y-8">
          {/* Announcements */}
          {studentAnnouncements.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[var(--color-accent)]" />
                Announcements
              </h2>
              <div className="space-y-3">
                {studentAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <div className="text-xs font-mono-tabular text-slate-500">
                      {ann.publishedDate} {ann.subjectName ? `· ${ann.subjectName}` : ''}
                    </div>
                    <div className="font-semibold text-sm">{ann.title}</div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{ann.content}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Available Subjects */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--color-accent)]" />
                Authorized Subjects ({availableSubjects.length})
              </h2>
              <Link to="/teaching" className="text-xs font-medium text-[var(--color-accent)] hover:underline">
                View Directory
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableSubjects.map((sub) => (
                <Link
                  key={sub.id}
                  to={`/subjects/${sub.slug}`}
                  className="p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 hover:border-slate-300 space-y-2"
                >
                  <div className="text-xs font-mono-tabular text-slate-500">
                    {sub.code} · {sub.semester}
                  </div>
                  <div className="font-display text-lg font-semibold">{sub.title}</div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent)]">
                    Open Materials <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Recently Accessed */}
          {recentAccessedDocs.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold">Recently Accessed Resources</h2>
              <div className="grid grid-cols-1 gap-4">
                {recentAccessedDocs.map((docItem) =>
                  docItem ? <DocumentCard key={docItem.id} documentItem={docItem} /> : null
                )}
              </div>
            </section>
          )}

          {/* Authorized Notes */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">
                Available Lecture Notes &amp; Downloads ({authorizedDocs.length})
              </h2>
              <Link to="/repository" className="text-xs font-medium text-[var(--color-accent)] hover:underline">
                Search Repository
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4">
              {authorizedDocs.slice(0, 6).map((docItem) => (
                <DocumentCard key={docItem.id} documentItem={docItem} />
              ))}
            </div>
          </section>
        </div>

        {/* Right: Profile & Security */}
        <div className="lg:col-span-4 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold">Student Profile</h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Roll / Registration Number</label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Program</label>
                  <input
                    type="text"
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Semester</label>
                  <input
                    type="text"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                </div>
              </div>
            </div>
            {profileMsg && (
              <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> {profileMsg}
              </div>
            )}
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950"
            >
              <Save className="w-3.5 h-3.5" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          {user.providerData.some((p) => p.providerId === 'password') && (
            <form
              onSubmit={handleChangePassword}
              className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 space-y-3"
            >
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <KeyRound className="w-4 h-4" /> Change Password
              </h2>
              <input
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              {pwMsg && <p className="text-xs text-slate-600 dark:text-slate-300">{pwMsg}</p>}
              <button
                type="submit"
                className="w-full py-2 text-xs font-medium rounded-[var(--radius-button)] border border-slate-300 dark:border-slate-700"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
