import React, { useMemo, useState } from 'react';
import { Plus, Award, Pencil, Trash2, Printer, Eye, EyeOff } from 'lucide-react';
import {
  PageHeader,
  EmptyState,
  Modal,
  InlineBanner,
  FieldError,
  GradeLabel,
  MetricBlock,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './ui';
import { deleteResult, saveExamResult, toggleResultPublished } from '../lib/academyService';
import { computeGrade } from '../lib/validation';
import type { ExamResult, Student, UserRole } from '../types/academy';

export function ResultsSection({
  role,
  userName,
  students,
  results,
  onRefresh,
}: {
  role: UserRole;
  userName: string;
  students: Student[];
  results: ExamResult[];
  onRefresh: () => Promise<void>;
}) {
  const canManage = role === 'admin' || role === 'teacher';
  const [termFilter, setTermFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExamResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [studentId, setStudentId] = useState('');
  const [examName, setExamName] = useState('Mid-Term Assessment');
  const [term, setTerm] = useState('Term 2 2026');
  const [subject, setSubject] = useState('Mathematics');
  const [marksObtained, setMarksObtained] = useState('85');
  const [maxMarks, setMaxMarks] = useState('100');
  const [remarks, setRemarks] = useState('');
  const [published, setPublished] = useState(true);

  const terms = useMemo(() => Array.from(new Set(results.map((r) => r.term))), [results]);

  const filtered = useMemo(() => {
    if (termFilter === 'all') return results;
    return results.filter((r) => r.term === termFilter);
  }, [results, termFilter]);

  const avgPct = useMemo(() => {
    if (filtered.length === 0) return 0;
    const sum = filtered.reduce((acc, r) => acc + (r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0), 0);
    return Math.round(sum / filtered.length);
  }, [filtered]);

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setStudentId(students[0]?.id ?? '');
    setExamName('Mid-Term Assessment');
    setTerm('Term 2 2026');
    setSubject('Mathematics');
    setMarksObtained('85');
    setMaxMarks('100');
    setRemarks('');
    setPublished(true);
    setModalOpen(true);
  };

  const openEdit = (r: ExamResult) => {
    setEditing(r);
    setFormError(null);
    setStudentId(r.studentId);
    setExamName(r.examName);
    setTerm(r.term);
    setSubject(r.subject);
    setMarksObtained(String(r.marksObtained));
    setMaxMarks(String(r.maxMarks));
    setRemarks(r.remarks ?? '');
    setPublished(r.published);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const stu = students.find((s) => s.id === studentId);
    if (!stu && !editing) {
      setFormError('Please select a student.');
      return;
    }
    const max = Number(maxMarks);
    const obt = Number(marksObtained);
    if (!Number.isFinite(max) || max <= 0) {
      setFormError('Maximum marks must be positive.');
      return;
    }
    if (!Number.isFinite(obt) || obt < 0 || obt > max) {
      setFormError(`Marks obtained must be between 0 and ${max}.`);
      return;
    }
    setSaving(true);
    try {
      await saveExamResult({
        id: editing?.id,
        student: stu ?? {
          id: editing!.studentId,
          rollNo: editing!.rollNo,
          fullName: editing!.studentName,
          classId: editing!.classId,
          className: editing!.className,
          dateOfBirth: '2016-01-01',
          guardianName: 'Guardian',
          parentUid: editing!.parentUid,
          studentUid: editing!.studentUid,
          status: 'active',
          createdAt: null,
          updatedAt: null,
        },
        examName,
        term,
        subject,
        marksObtained: obt,
        maxMarks: max,
        remarks,
        published,
        teacherName: userName,
      });
      await onRefresh();
      setModalOpen(false);
      setBanner({
        kind: 'success',
        message: editing ? 'Updated exam result.' : `Saved ${subject} result (${computeGrade(obt, max)}).`,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save result.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (r: ExamResult) => {
    try {
      await toggleResultPublished(r.id, !r.published);
      await onRefresh();
      setBanner({
        kind: 'success',
        message: !r.published
          ? `Published ${r.subject} result for ${r.studentName}.`
          : `Moved ${r.subject} result back to draft.`,
      });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handleDelete = async (r: ExamResult) => {
    if (!window.confirm(`Delete ${r.subject} result for ${r.studentName}?`)) return;
    try {
      await deleteResult(r.id);
      await onRefresh();
      setBanner({ kind: 'success', message: 'Result removed.' });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  const previewGrade = computeGrade(Number(marksObtained) || 0, Number(maxMarks) || 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results & Report Cards"
        subtitle={
          canManage
            ? 'Enter exam scores, review automatic grades, and publish report cards to families.'
            : 'Published exam marks, grades, and teacher feedback.'
        }
        action={
          <>
            {filtered.length > 0 && (
              <button type="button" onClick={() => window.print()} className={secondaryBtnClass}>
                <Printer className="h-4 w-4" />
                Print Report
              </button>
            )}
            {canManage && (
              <button type="button" onClick={openCreate} className={primaryBtnClass}>
                <Plus className="h-4 w-4" />
                Add Result
              </button>
            )}
          </>
        }
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="grid sm:grid-cols-3 gap-4">
        <MetricBlock label="Results Shown" value={filtered.length} />
        <MetricBlock label="Average Percentage" value={filtered.length > 0 ? `${avgPct}%` : '—'} />
        <MetricBlock
          label="Overall Grade"
          value={filtered.length > 0 ? computeGrade(avgPct, 100) : '—'}
        />
      </div>

      {terms.length > 1 && (
        <select
          value={termFilter}
          onChange={(e) => setTermFilter(e.target.value)}
          aria-label="Filter by term"
          className={`${inputClass} sm:w-52`}
        >
          <option value="all">All Terms</option>
          {terms.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="No results available"
          description={
            canManage
              ? 'Record subject exam scores to generate automatic grades and report cards.'
              : 'Published exam results will appear here once released by your teacher.'
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">Exam & Term</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3 text-center">Grade</th>
                  <th className="px-4 py-3">Remarks</th>
                  {canManage && <th className="px-4 py-3">Visibility</th>}
                  {canManage && <th className="px-5 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{r.studentName}</p>
                      <p className="text-xs text-slate-500">{r.className} · {r.rollNo}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="text-slate-800">{r.examName}</p>
                      <p className="text-xs text-slate-500">{r.term}</p>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">{r.subject}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {r.marksObtained}/{r.maxMarks}
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      <GradeLabel grade={r.grade} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 max-w-[200px] truncate">
                      {r.remarks || '—'}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublish(r)}
                          className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                            r.published ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {r.published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          {r.published ? 'Published' : 'Draft'}
                        </button>
                      </td>
                    )}
                    {canManage && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(r)}
                            aria-label={`Edit ${r.subject} result`}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(r)}
                            aria-label={`Delete ${r.subject} result`}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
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
        title={editing ? 'Edit Exam Result' : 'Add Exam Result'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div>
              <label htmlFor="res-student" className={labelClass}>Student</label>
              <select
                id="res-student"
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className={inputClass}
              >
                <option value="">Select student...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} · {s.className}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-exam" className={labelClass}>Exam Name</label>
              <input
                id="res-exam"
                type="text"
                required
                maxLength={80}
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="res-term" className={labelClass}>Term</label>
              <input
                id="res-term"
                type="text"
                required
                maxLength={40}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="res-subject" className={labelClass}>Subject</label>
              <input
                id="res-subject"
                type="text"
                required
                maxLength={60}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="res-obt" className={labelClass}>Marks</label>
              <input
                id="res-obt"
                type="number"
                required
                min={0}
                value={marksObtained}
                onChange={(e) => setMarksObtained(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="res-max" className={labelClass}>Out Of</label>
              <input
                id="res-max"
                type="number"
                required
                min={1}
                max={500}
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <p className="text-xs text-slate-600">
            Calculated grade: <GradeLabel grade={previewGrade} />
          </p>
          <div>
            <label htmlFor="res-remarks" className={labelClass}>Teacher Remarks</label>
            <input
              id="res-remarks"
              type="text"
              maxLength={300}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional feedback for parent and student"
              className={inputClass}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            Publish immediately to Parent and Student portals
          </label>
          <FieldError message={formError} />
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Result'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
