import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Save, Trash2 } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { AccessVisibility, Subject, SubjectSection, SubjectUnit } from '../../types';
import { makeId, slugify } from '../../utils/helpers';

export const AdminSubjectManager: React.FC = () => {
  const { subjects, groups, refreshPublicData } = useApp();
  const [editing, setEditing] = useState<Subject | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditing({
      id: makeId('sub'),
      title: '',
      slug: '',
      code: '',
      category: 'Core ECE',
      description: '',
      program: 'B.Tech ECE',
      semester: 'Semester V',
      academicYear: '2026–27',
      syllabus: '',
      iconName: 'BookOpen',
      visibility: 'public',
      allowedGroupIds: [],
      featured: false,
      order: subjects.length + 1,
      status: 'published',
      units: [],
      sections: [],
    });
  };

  const handleSave = async (subj: Subject) => {
    if (!subj.title.trim() || !subj.code.trim()) return;
    setSaving(true);
    const payload: Subject = {
      ...subj,
      slug: subj.slug.trim() || slugify(subj.title) || subj.id,
    };
    try {
      await setDoc(doc(db, 'subjects', payload.id), {
        ...payload,
        createdAt: subj.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      setEditing(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `subjects/${payload.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (subj: Subject) => {
    if (!window.confirm(`Delete subject "${subj.title}"?`)) return;
    try {
      await deleteDoc(doc(db, 'subjects', subj.id));
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `subjects/${subj.id}`);
    }
  };

  const handleDuplicate = async (subj: Subject) => {
    const newId = makeId('sub');
    await handleSave({
      ...subj,
      id: newId,
      title: `${subj.title} (Copy)`,
      slug: `${subj.slug}-copy-${Date.now().toString().slice(-4)}`,
      status: 'draft',
      createdAt: undefined,
    });
  };

  const addUnit = () => {
    if (!editing) return;
    const units = editing.units || [];
    const nextUnit: SubjectUnit = {
      id: makeId('unit'),
      unitNumber: units.length + 1,
      title: `Unit ${units.length + 1}`,
      description: '',
      topics: [],
    };
    setEditing({ ...editing, units: [...units, nextUnit] });
  };

  const moveUnit = (idx: number, dir: -1 | 1) => {
    if (!editing?.units) return;
    const arr = [...editing.units];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setEditing({ ...editing, units: arr.map((u, i) => ({ ...u, unitNumber: i + 1 })) });
  };

  const addSection = () => {
    if (!editing) return;
    const secs = editing.sections || [];
    const nextSec: SubjectSection = {
      id: makeId('sec'),
      title: 'Additional Course Section',
      type: 'custom',
      content: '',
      visible: true,
      order: secs.length + 1,
      items: [],
    };
    setEditing({ ...editing, sections: [...secs, nextSec] });
  };

  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-xl font-semibold">
            {editing.title || 'New Engineering Subject'}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(editing)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Subject'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={editing.title}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: e.target.value,
                    slug: editing.slug || slugify(e.target.value),
                  })
                }
                placeholder="Subject Name *"
                className="px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
              <input
                type="text"
                value={editing.code}
                onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                placeholder="Subject Code (e.g. EC-501) *"
                className="px-3 py-2 text-sm font-mono-tabular rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={editing.program || ''}
                onChange={(e) => setEditing({ ...editing, program: e.target.value })}
                placeholder="Program (B.Tech ECE)"
                className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
              <input
                type="text"
                value={editing.semester || ''}
                onChange={(e) => setEditing({ ...editing, semester: e.target.value })}
                placeholder="Semester"
                className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
              <input
                type="text"
                value={editing.academicYear || ''}
                onChange={(e) => setEditing({ ...editing, academicYear: e.target.value })}
                placeholder="Academic Year"
                className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
            </div>

            <textarea
              rows={3}
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Subject overview description..."
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
            />

            <textarea
              rows={5}
              value={editing.syllabus || ''}
              onChange={(e) => setEditing({ ...editing, syllabus: e.target.value })}
              placeholder="Detailed syllabus modules..."
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
            />

            {/* Units & Topics */}
            <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Units &amp; Topics</h3>
                <button
                  type="button"
                  onClick={addUnit}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Unit
                </button>
              </div>
              {(editing.units || []).map((unit, idx) => (
                <div key={unit.id} className="p-3 rounded border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular text-[var(--color-accent)]">Unit {unit.unitNumber}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveUnit(idx, -1)} className="p-1"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => moveUnit(idx, 1)} className="p-1"><ArrowDown className="w-3.5 h-3.5" /></button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({ ...editing, units: editing.units?.filter((u) => u.id !== unit.id) })
                        }
                        className="p-1 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={unit.title}
                    onChange={(e) => {
                      const next = [...(editing.units || [])];
                      next[idx] = { ...unit, title: e.target.value };
                      setEditing({ ...editing, units: next });
                    }}
                    placeholder="Unit Title"
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                  <input
                    type="text"
                    value={unit.topics.map((t) => t.title).join('; ')}
                    onChange={(e) => {
                      const next = [...(editing.units || [])];
                      next[idx] = {
                        ...unit,
                        topics: e.target.value
                          .split(';')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((title, tIdx) => ({ id: `${unit.id}_t${tIdx}`, title })),
                      };
                      setEditing({ ...editing, units: next });
                    }}
                    placeholder="Topics separated by semicolons (;)"
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="font-semibold text-sm">Visibility &amp; Metadata</div>
              <div>
                <label className="block mb-1 font-medium">Slug</label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] font-mono-tabular"
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Access Level</label>
                <select
                  value={editing.visibility}
                  onChange={(e) => setEditing({ ...editing, visibility: e.target.value as AccessVisibility })}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                >
                  <option value="public">Public</option>
                  <option value="login_required">Login Required (Approved Students)</option>
                  <option value="group_restricted">Group Restricted</option>
                  <option value="admin_only">Admin Only</option>
                </select>
              </div>
              {editing.visibility === 'group_restricted' && (
                <div className="space-y-1">
                  <div className="font-medium">Allowed Student Groups</div>
                  {groups.map((g) => (
                    <label key={g.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editing.allowedGroupIds?.includes(g.id) ?? false}
                        onChange={(e) => {
                          const curr = editing.allowedGroupIds || [];
                          setEditing({
                            ...editing,
                            allowedGroupIds: e.target.checked
                              ? [...curr, g.id]
                              : curr.filter((id) => id !== g.id),
                          });
                        }}
                      />
                      {g.name} ({g.code})
                    </label>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                />
                Feature on Homepage
              </label>
            </div>

            {/* Custom Sections */}
            <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">Custom Subject Sections</span>
                <button type="button" onClick={addSection} className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800">
                  + Add Section
                </button>
              </div>
              {(editing.sections || []).map((sec, sIdx) => (
                <div key={sec.id} className="p-3 rounded border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => {
                        const next = [...(editing.sections || [])];
                        next[sIdx] = { ...sec, title: e.target.value };
                        setEditing({ ...editing, sections: next });
                      }}
                      className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] font-medium"
                    />
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={sec.visible}
                        onChange={(e) => {
                          const next = [...(editing.sections || [])];
                          next[sIdx] = { ...sec, visible: e.target.checked };
                          setEditing({ ...editing, sections: next });
                        }}
                      />
                      Show
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({ ...editing, sections: editing.sections?.filter((s) => s.id !== sec.id) })
                      }
                      className="text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={sec.content}
                    onChange={(e) => {
                      const next = [...(editing.sections || [])];
                      next[sIdx] = { ...sec, content: e.target.value };
                      setEditing({ ...editing, sections: next });
                    }}
                    placeholder="Section text or notes..."
                    className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Subject Management</h1>
          <p className="text-xs text-slate-500">Create, edit, duplicate, and organize engineering subjects without touching code.</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
        >
          <Plus className="w-4 h-4" /> Add Subject
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {subjects.map((sub) => (
          <div
            key={sub.id}
            className="p-5 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-mono-tabular text-slate-500">
                {sub.code} · {sub.semester} · {sub.visibility} · {sub.status}
              </div>
              <h3 className="font-display text-lg font-semibold">{sub.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{sub.description}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-500 tabular-nums">{(sub.units || []).length} units</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(sub)}
                  className="font-medium text-[var(--color-accent)] hover:underline"
                >
                  Edit
                </button>
                <button type="button" onClick={() => void handleDuplicate(sub)} className="text-slate-500 hover:underline">
                  <Copy className="w-3.5 h-3.5 inline" />
                </button>
                <button type="button" onClick={() => void handleDelete(sub)} className="text-red-600 hover:underline">
                  <Trash2 className="w-3.5 h-3.5 inline" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
