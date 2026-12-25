import React, { useState } from 'react';
import { Plus, Pencil, Trash2, School } from 'lucide-react';
import {
  PageHeader,
  EmptyState,
  Modal,
  InlineBanner,
  FieldError,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './ui';
import { createOrUpdateClass, deleteClass } from '../lib/academyService';
import type { SchoolClass, Student } from '../types/academy';

export function ClassesSection({
  classes,
  students,
  onRefresh,
}: {
  classes: SchoolClass[];
  students: Student[];
  onRefresh: () => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 1');
  const [section, setSection] = useState('A');
  const [room, setRoom] = useState('Room 101');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [teacherName, setTeacherName] = useState('');

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setName('Grade 4 - A');
    setGradeLevel('Grade 4');
    setSection('A');
    setRoom('Room 201');
    setAcademicYear('2026-2027');
    setTeacherName('');
    setModalOpen(true);
  };

  const openEdit = (c: SchoolClass) => {
    setEditing(c);
    setFormError(null);
    setName(c.name);
    setGradeLevel(c.gradeLevel);
    setSection(c.section);
    setRoom(c.room);
    setAcademicYear(c.academicYear);
    setTeacherName(c.teacherName ?? '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await createOrUpdateClass({
        id: editing?.id,
        name,
        gradeLevel,
        section,
        room,
        academicYear,
        teacherName,
      });
      await onRefresh();
      setModalOpen(false);
      setBanner({
        kind: 'success',
        message: editing ? `Updated ${name}.` : `Created class ${name}.`,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save class.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: SchoolClass) => {
    const enrolled = students.filter((s) => s.classId === c.id).length;
    if (enrolled > 0) {
      setBanner({
        kind: 'error',
        message: `Cannot delete ${c.name} while ${enrolled} student${enrolled === 1 ? ' is' : 's are'} assigned to it.`,
      });
      return;
    }
    if (!window.confirm(`Delete class ${c.name}?`)) return;
    try {
      await deleteClass(c.id);
      await onRefresh();
      setBanner({ kind: 'success', message: `Deleted ${c.name}.` });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes"
        subtitle="Manage grade levels, classroom assignments, and homeroom teachers."
        action={
          <button type="button" onClick={openCreate} className={primaryBtnClass}>
            <Plus className="h-4 w-4" />
            Add Class
          </button>
        }
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      {classes.length === 0 ? (
        <EmptyState
          icon={<School className="h-5 w-5" />}
          title="No classes configured yet"
          description="Create your first class section to organize student enrollment, attendance, and homework."
          action={
            <button type="button" onClick={openCreate} className={primaryBtnClass}>
              <Plus className="h-4 w-4" />
              Create First Class
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => {
            const count = students.filter((s) => s.classId === c.id).length;
            return (
              <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{c.name}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {c.room} · {c.academicYear}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        aria-label={`Edit ${c.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(c)}
                        aria-label={`Delete ${c.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-slate-700">
                    <span className="text-slate-500">Homeroom: </span>
                    <span className="font-medium">{c.teacherName || 'Unassigned'}</span>
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{c.gradeLevel} · Section {c.section}</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    {count} student{count === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Class Section' : 'Create Class Section'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="cls-name" className={labelClass}>Class Display Name</label>
            <input
              id="cls-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Grade 4 - A"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="cls-grade" className={labelClass}>Grade Level</label>
              <input
                id="cls-grade"
                type="text"
                required
                maxLength={30}
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cls-section" className={labelClass}>Section</label>
              <input
                id="cls-section"
                type="text"
                required
                maxLength={20}
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="cls-room" className={labelClass}>Room</label>
              <input
                id="cls-room"
                type="text"
                required
                maxLength={40}
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cls-year" className={labelClass}>Academic Year</label>
              <input
                id="cls-year"
                type="text"
                required
                maxLength={20}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="cls-teacher" className={labelClass}>Homeroom Teacher Name</label>
            <input
              id="cls-teacher"
              type="text"
              maxLength={120}
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="e.g. Ms. Elena Carter"
              className={inputClass}
            />
          </div>
          <FieldError message={formError} />
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Class'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
