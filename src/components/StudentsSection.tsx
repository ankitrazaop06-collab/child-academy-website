import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Download, Users } from 'lucide-react';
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
import { createOrUpdateStudent, deleteStudent } from '../lib/academyService';
import { formatDisplayDate, isValidDate, toCsvCell } from '../lib/validation';
import type { SchoolClass, Student, UserRole } from '../types/academy';

export function StudentsSection({
  role,
  classes,
  students,
  onRefresh,
}: {
  role: UserRole;
  classes: SchoolClass[];
  students: Student[];
  onRefresh: () => Promise<void>;
}) {
  const canManage = role === 'admin';
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [rollNo, setRollNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [classId, setClassId] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2017-01-15');
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [parentUid, setParentUid] = useState('');
  const [studentUid, setStudentUid] = useState('');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });
  }, [students, search, classFilter]);

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setRollNo(`CA-${Math.floor(100 + Math.random() * 900)}`);
    setFullName('');
    setClassId(classes[0]?.id ?? '');
    setDateOfBirth('2017-05-10');
    setGuardianName('');
    setGuardianEmail('');
    setGuardianPhone('');
    setParentUid('');
    setStudentUid('');
    setAddress('');
    setStatus('active');
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setFormError(null);
    setRollNo(s.rollNo);
    setFullName(s.fullName);
    setClassId(s.classId);
    setDateOfBirth(s.dateOfBirth);
    setGuardianName(s.guardianName);
    setGuardianEmail(s.guardianEmail ?? '');
    setGuardianPhone(s.guardianPhone ?? '');
    setParentUid(s.parentUid ?? '');
    setStudentUid(s.studentUid ?? '');
    setAddress(s.address ?? '');
    setStatus(s.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const chosenClass = classes.find((c) => c.id === classId);
    if (!chosenClass) {
      setFormError('Please select a class first (create a class in the Classes tab if none exist).');
      return;
    }
    if (!isValidDate(dateOfBirth)) {
      setFormError('Enter a valid date of birth (YYYY-MM-DD).');
      return;
    }
    setSaving(true);
    try {
      await createOrUpdateStudent({
        id: editing?.id,
        rollNo,
        fullName,
        classId: chosenClass.id,
        className: chosenClass.name,
        dateOfBirth,
        guardianName,
        guardianEmail,
        guardianPhone,
        parentUid,
        studentUid,
        address,
        status,
      });
      await onRefresh();
      setModalOpen(false);
      setBanner({
        kind: 'success',
        message: editing ? `Updated ${fullName}.` : `Enrolled ${fullName} in ${chosenClass.name}.`,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save student.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: Student) => {
    if (!window.confirm(`Remove ${s.fullName} (${s.rollNo}) from the student directory?`)) return;
    try {
      await deleteStudent(s.id);
      await onRefresh();
      setBanner({ kind: 'success', message: `Removed ${s.fullName}.` });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  const handleExportCsv = () => {
    const header = ['Roll No', 'Full Name', 'Class', 'Date of Birth', 'Guardian', 'Phone', 'Email', 'Status'];
    const rows = filtered.map((s) =>
      [s.rollNo, s.fullName, s.className, s.dateOfBirth, s.guardianName, s.guardianPhone ?? '', s.guardianEmail ?? '', s.status]
        .map(toCsvCell)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'child-academy-students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        subtitle={`${students.length} enrolled student${students.length === 1 ? '' : 's'} across ${classes.length} class${classes.length === 1 ? '' : 'es'}`}
        action={
          <>
            {students.length > 0 && (
              <button type="button" onClick={handleExportCsv} className={secondaryBtnClass}>
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            )}
            {canManage && (
              <button type="button" onClick={openCreate} className={primaryBtnClass}>
                <Plus className="h-4 w-4" />
                Add Student
              </button>
            )}
          </>
        }
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, roll number, or guardian..."
            className={`${inputClass} pl-10`}
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          aria-label="Filter by class"
          className={`${inputClass} sm:w-52`}
        >
          <option value="all">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No students found"
          description={
            students.length === 0
              ? 'Add your first student to start recording attendance, homework, fees, and exam results.'
              : 'No student records match your current search or class filter.'
          }
          action={
            canManage && students.length === 0 ? (
              <button type="button" onClick={openCreate} className={primaryBtnClass}>
                <Plus className="h-4 w-4" />
                Enroll First Student
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Roll No</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Guardian</th>
                  <th className="px-4 py-3">Born</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-5 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {s.rollNo}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {s.fullName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{s.className}</td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{s.guardianName}</p>
                      {(s.guardianPhone || s.guardianEmail) && (
                        <p className="text-xs text-slate-500">
                          {[s.guardianPhone, s.guardianEmail].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDisplayDate(s.dateOfBirth)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold capitalize whitespace-nowrap">
                      <span className={s.status === 'active' ? 'text-emerald-700' : 'text-slate-500'}>
                        {s.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            aria-label={`Edit ${s.fullName}`}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(s)}
                            aria-label={`Delete ${s.fullName}`}
                            className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Student Record' : 'Enroll New Student'}
        subtitle="Guardian and account UID links control Parent and Student dashboard access."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stu-roll" className={labelClass}>Roll Number</label>
              <input
                id="stu-roll"
                type="text"
                required
                maxLength={32}
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="stu-dob" className={labelClass}>Date of Birth</label>
              <input
                id="stu-dob"
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stu-name" className={labelClass}>Full Name</label>
              <input
                id="stu-name"
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="stu-class" className={labelClass}>Class Section</label>
              <select
                id="stu-class"
                required
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className={inputClass}
              >
                <option value="">Select class...</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stu-guardian" className={labelClass}>Guardian Name</label>
              <input
                id="stu-guardian"
                type="text"
                required
                maxLength={120}
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="stu-phone" className={labelClass}>Guardian Phone</label>
              <input
                id="stu-phone"
                type="tel"
                maxLength={30}
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stu-email" className={labelClass}>Guardian Email</label>
              <input
                id="stu-email"
                type="email"
                maxLength={200}
                value={guardianEmail}
                onChange={(e) => setGuardianEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="stu-status" className={labelClass}>Enrollment Status</label>
              <select
                id="stu-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                className={inputClass}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="stu-address" className={labelClass}>Address</label>
            <input
              id="stu-address"
              type="text"
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="stu-parent-uid" className={labelClass}>Linked Parent UID (Optional)</label>
              <input
                id="stu-parent-uid"
                type="text"
                maxLength={128}
                value={parentUid}
                onChange={(e) => setParentUid(e.target.value)}
                placeholder="Paste Firebase UID"
                className={`${inputClass} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="stu-uid" className={labelClass}>Linked Student UID (Optional)</label>
              <input
                id="stu-uid"
                type="text"
                maxLength={128}
                value={studentUid}
                onChange={(e) => setStudentUid(e.target.value)}
                placeholder="Paste Firebase UID"
                className={`${inputClass} font-mono text-xs`}
              />
            </div>
          </div>

          <FieldError message={formError} />

          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
