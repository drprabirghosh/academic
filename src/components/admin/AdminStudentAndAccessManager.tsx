import React, { useEffect, useState } from 'react';
import { Check, Download, Plus, Search, Shield, Trash2, X } from 'lucide-react';
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { AccessVisibility, RegistrationPolicy, StudentInvitation, StudentProfile } from '../../types';
import { makeId } from '../../utils/helpers';

interface AdminStudentAndAccessManagerProps {
  students: StudentProfile[];
  onRefreshStudents: () => Promise<void>;
  initialSubTab?: 'students' | 'access';
}

export const AdminStudentAndAccessManager: React.FC<AdminStudentAndAccessManagerProps> = ({
  students,
  onRefreshStudents,
  initialSubTab = 'students',
}) => {
  const { groups, subjects, documents, pages, announcements, settings, refreshPublicData } = useApp();
  const [subTab, setSubTab] = useState<'students' | 'access'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCode, setNewGroupCode] = useState('');
  const [invitations, setInvitations] = useState<StudentInvitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');

  useEffect(() => {
    const loadInvites = async () => {
      try {
        const snap = await getDocs(collection(db, 'invitations'));
        setInvitations(snap.docs.map((d) => d.data() as StudentInvitation));
      } catch {
        // ignore if empty
      }
    };
    void loadInvites();
  }, []);

  const updateStudentStatus = async (uid: string, status: StudentProfile['status']) => {
    try {
      await updateDoc(doc(db, 'studentProfiles', uid), { status, updatedAt: serverTimestamp() });
      await updateDoc(doc(db, 'users', uid), {
        status: status === 'rejected' ? 'disabled' : status,
        updatedAt: serverTimestamp(),
      }).catch(() => null);
      await onRefreshStudents();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `studentProfiles/${uid}`);
    }
  };

  const toggleStudentGroup = async (st: StudentProfile, groupId: string) => {
    const curr = st.groupIds || [];
    const next = curr.includes(groupId) ? curr.filter((g) => g !== groupId) : [...curr, groupId];
    try {
      await updateDoc(doc(db, 'studentProfiles', st.uid), {
        groupIds: next,
        updatedAt: serverTimestamp(),
      });
      await onRefreshStudents();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `studentProfiles/${st.uid}`);
    }
  };

  const deleteStudent = async (uid: string) => {
    if (!window.confirm('Remove this student profile permanently?')) return;
    try {
      await deleteDoc(doc(db, 'studentProfiles', uid));
      await deleteDoc(doc(db, 'users', uid)).catch(() => null);
      await onRefreshStudents();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `studentProfiles/${uid}`);
    }
  };

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !newGroupCode.trim()) return;
    const id = makeId('grp');
    try {
      await setDoc(doc(db, 'studentGroups', id), {
        id,
        name: newGroupName.trim(),
        code: newGroupCode.trim().toUpperCase(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewGroupName('');
      setNewGroupCode('');
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `studentGroups/${id}`);
    }
  };

  const createInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = `PG-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    try {
      await setDoc(doc(db, 'invitations', code), {
        id: code,
        code,
        email: inviteEmail.trim(),
        used: false,
        createdAt: serverTimestamp(),
      });
      setInvitations((prev) => [{ id: code, code, email: inviteEmail.trim(), used: false }, ...prev]);
      setInviteEmail('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `invitations/${code}`);
    }
  };

  const updateRegPolicy = async (policy: RegistrationPolicy) => {
    try {
      await setDoc(doc(db, 'websiteSettings', 'global'), {
        ...settings,
        registrationPolicy: policy,
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'websiteSettings/global');
    }
  };

  const exportCsv = () => {
    const header = ['Full Name', 'Email', 'Roll Number', 'Program', 'Semester', 'Status'];
    const rows = students.map((s) => [
      s.fullName,
      s.email,
      s.rollNumber || '',
      s.program || '',
      s.semester || '',
      s.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students_export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateResourceAccess = async (
    colName: 'subjects' | 'documents' | 'pages' | 'announcements',
    item: { id: string; [key: string]: unknown },
    visibility: AccessVisibility
  ) => {
    try {
      await setDoc(doc(db, colName, item.id), {
        ...item,
        visibility,
        createdAt: item.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${colName}/${item.id}`);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.rollNumber || '').toLowerCase().includes(q);
    const matchS = statusFilter === 'all' || s.status === statusFilter;
    return matchQ && matchS;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Students, Groups &amp; Access Control</h1>
          <p className="text-xs text-slate-500">Approve registrations, manage cohorts, and govern resource visibility.</p>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSubTab('students')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              subTab === 'students' ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-slate-500'
            }`}
          >
            Students &amp; Groups
          </button>
          <button
            type="button"
            onClick={() => setSubTab('access')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              subTab === 'access' ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-slate-500'
            }`}
          >
            Access Control Matrix
          </button>
        </div>
      </div>

      {subTab === 'students' ? (
        <div className="space-y-6">
          {/* Registration Policy & CSV Export */}
          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold block">Student Registration Policy</label>
              <select
                value={settings.registrationPolicy}
                onChange={(e) => void updateRegPolicy(e.target.value as RegistrationPolicy)}
                className="px-3 py-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              >
                <option value="open">Independent Open Registration (Auto-Approve)</option>
                <option value="approval_required">Registration Requires Admin Approval</option>
                <option value="invitation_only">Invitation Code Required</option>
              </select>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded border border-slate-300 dark:border-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export Students CSV
            </button>
          </div>

          {/* Search & Student Table */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students by name, email, or roll number..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="disabled">Disabled</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Course / Roll</th>
                  <th className="px-4 py-3 font-medium">Groups</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                      No registered students match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st) => (
                    <tr key={st.uid}>
                      <td className="px-4 py-3">
                        <div className="font-medium">{st.fullName}</div>
                        <div className="text-xs text-slate-500">{st.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        <div>{st.program} · {st.semester}</div>
                        <div className="font-mono-tabular text-slate-500">{st.rollNumber || '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5 text-xs">
                          {groups.map((g) => (
                            <label key={g.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={st.groupIds?.includes(g.id) ?? false}
                                onChange={() => void toggleStudentGroup(st, g.id)}
                              />
                              {g.code}
                            </label>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono-tabular">{st.status}</td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap text-xs">
                        {st.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => void updateStudentStatus(st.uid, 'approved')}
                            className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                        )}
                        {st.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => void updateStudentStatus(st.uid, 'rejected')}
                            className="inline-flex items-center gap-1 text-amber-700"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        )}
                        {st.status === 'approved' && (
                          <button
                            type="button"
                            onClick={() => void updateStudentStatus(st.uid, 'disabled')}
                            className="text-slate-600 hover:underline"
                          >
                            Disable
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void deleteStudent(st.uid)}
                          className="text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Student Groups & Invitations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-display text-base font-semibold">Student Cohorts / Groups</h3>
              <form onSubmit={createGroup} className="flex gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Group Name"
                  className="flex-1 px-3 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
                <input
                  type="text"
                  value={newGroupCode}
                  onChange={(e) => setNewGroupCode(e.target.value)}
                  placeholder="Code"
                  className="w-28 px-3 py-1.5 text-xs font-mono-tabular rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
                <button type="submit" className="px-3 py-1.5 text-xs rounded bg-[var(--color-primary)] text-white dark:text-slate-950">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {groups.map((g) => (
                  <div key={g.id} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-medium">{g.name}</span>{' '}
                      <span className="font-mono-tabular text-slate-500">({g.code})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-display text-base font-semibold">Registration Invitation Codes</h3>
              <form onSubmit={createInvitation} className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Optional student email"
                  className="flex-1 px-3 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
                <button type="submit" className="px-3 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-white dark:text-slate-950">
                  Generate Code
                </button>
              </form>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-48 overflow-y-auto">
                {invitations.map((inv) => (
                  <div key={inv.id} className="py-2 flex items-center justify-between font-mono-tabular">
                    <span>{inv.code} {inv.email ? `· ${inv.email}` : ''}</span>
                    <span className={inv.used ? 'text-slate-400' : 'text-emerald-600'}>
                      {inv.used ? 'Used' : 'Active'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Unified Access Control Matrix */
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Shield className="w-4 h-4 text-[var(--color-accent)]" />
            Changes made here immediately update Firestore records and are enforced by Firestore Security Rules.
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Resource</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Access Policy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {subjects.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-medium">{s.title} ({s.code})</td>
                  <td className="px-4 py-2.5 text-slate-500">Subject</td>
                  <td className="px-4 py-2.5">
                    <select
                      value={s.visibility}
                      onChange={(e) => void updateResourceAccess('subjects', s as unknown as { id: string }, e.target.value as AccessVisibility)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      <option value="public">Public</option>
                      <option value="login_required">Login Required</option>
                      <option value="group_restricted">Group Restricted</option>
                      <option value="admin_only">Admin Only</option>
                    </select>
                  </td>
                </tr>
              ))}
              {documents.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-2.5 font-medium">{d.title}</td>
                  <td className="px-4 py-2.5 text-slate-500">Document</td>
                  <td className="px-4 py-2.5">
                    <select
                      value={d.visibility}
                      onChange={(e) => void updateResourceAccess('documents', d as unknown as { id: string }, e.target.value as AccessVisibility)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      <option value="public">Public</option>
                      <option value="login_required">Login Required</option>
                      <option value="group_restricted">Group Restricted</option>
                      <option value="admin_only">Admin Only</option>
                    </select>
                  </td>
                </tr>
              ))}
              {pages.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-medium">{p.title}</td>
                  <td className="px-4 py-2.5 text-slate-500">CMS Page</td>
                  <td className="px-4 py-2.5">
                    <select
                      value={p.visibility}
                      onChange={(e) => void updateResourceAccess('pages', p as unknown as { id: string }, e.target.value as AccessVisibility)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      <option value="public">Public</option>
                      <option value="login_required">Login Required</option>
                      <option value="group_restricted">Group Restricted</option>
                      <option value="admin_only">Admin Only</option>
                    </select>
                  </td>
                </tr>
              ))}
              {announcements.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 font-medium">{a.title}</td>
                  <td className="px-4 py-2.5 text-slate-500">Announcement</td>
                  <td className="px-4 py-2.5">
                    <select
                      value={a.visibility}
                      onChange={(e) => void updateResourceAccess('announcements', a as unknown as { id: string }, e.target.value as AccessVisibility)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      <option value="public">Public</option>
                      <option value="login_required">Login Required</option>
                      <option value="group_restricted">Group Restricted</option>
                      <option value="admin_only">Admin Only</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
