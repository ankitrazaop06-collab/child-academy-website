import React, { useMemo, useState } from 'react';
import { Plus, BookOpen, Pencil, Trash2, CheckCircle2, Send } from 'lucide-react';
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
import {
  createOrUpdateHomework,
  deleteHomework,
  gradeSubmission,
  submitHomeworkAnswer,
} from '../lib/academyService';
import { formatDisplayDate, isValidDate, todayISO } from '../lib/validation';
import type {
  Homework,
  HomeworkSubmission,
  SchoolClass,
  Student,
  UserRole,
} from '../types/academy';

export function HomeworkSection({
  role,
  userName,
  classes,
  students,
  homework,
  submissions,
  onRefresh,
}: {
  role: UserRole;
  userName: string;
  classes: SchoolClass[];
  students: Student[];
  homework: Homework[];
  submissions: HomeworkSubmission[];
  onRefresh: () => Promise<void>;
}) {
  const canManage = role === 'admin' || role === 'teacher';
  const [classFilter, setClassFilter] = useState('all');
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Assign / Edit Homework modal
  const [hwModalOpen, setHwModalOpen] = useState(false);
  const [editingHw, setEditingHw] = useState<Homework | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [classId, setClassId] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
  const [maxMarks, setMaxMarks] = useState('25');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'published' | 'closed'>('published');
  const [saving, setSaving] = useState(false);

  // Student submit modal
  const [submitTarget, setSubmitTarget] = useState<Homework | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  // Teacher review submissions modal
  const [reviewHw, setReviewHw] = useState<Homework | null>(null);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [gradeMarks, setGradeMarks] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');

  const filtered = useMemo(() => {
    if (classFilter === 'all') return homework;
    return homework.filter((h) => h.classId === classFilter);
  }, [homework, classFilter]);

  const openCreate = () => {
    setEditingHw(null);
    setFormError(null);
    setTitle('');
    setSubject('Mathematics');
    setClassId(classes[0]?.id ?? '');
    const d = new Date();
    d.setDate(d.getDate() + 3);
    setDueDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    setMaxMarks('25');
    setDescription('');
    setStatus('published');
    setHwModalOpen(true);
  };

  const openEdit = (hw: Homework) => {
    setEditingHw(hw);
    setFormError(null);
    setTitle(hw.title);
    setSubject(hw.subject);
    setClassId(hw.classId);
    setDueDate(hw.dueDate);
    setMaxMarks(String(hw.maxMarks));
    setDescription(hw.description);
    setStatus(hw.status);
    setHwModalOpen(true);
  };

  const handleSaveHw = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const chosenClass = classes.find((c) => c.id === classId);
    if (!chosenClass) {
      setFormError('Please select a class section.');
      return;
    }
    if (!isValidDate(dueDate)) {
      setFormError('Enter a valid due date.');
      return;
    }
    setSaving(true);
    try {
      await createOrUpdateHomework({
        id: editingHw?.id,
        title,
        description,
        subject,
        classId: chosenClass.id,
        className: chosenClass.name,
        dueDate,
        maxMarks: Number(maxMarks),
        teacherName: userName,
        status,
      });
      await onRefresh();
      setHwModalOpen(false);
      setBanner({
        kind: 'success',
        message: editingHw ? `Updated "${title}".` : `Assigned "${title}" to ${chosenClass.name}.`,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save homework.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHw = async (hw: Homework) => {
    if (!window.confirm(`Delete homework "${hw.title}"?`)) return;
    try {
      await deleteHomework(hw.id);
      await onRefresh();
      setBanner({ kind: 'success', message: `Deleted "${hw.title}".` });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  const openSubmit = (hw: Homework) => {
    setFormError(null);
    setSubmitTarget(hw);
    const eligible = students.filter((s) => s.classId === hw.classId);
    setSelectedStudentId(eligible[0]?.id ?? students[0]?.id ?? '');
    setAnswerText('');
    setLinkUrl('');
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    setFormError(null);
    const stu = students.find((s) => s.id === selectedStudentId);
    if (!stu) {
      setFormError('No student profile is linked to this account yet. Ask the administrator to link your account UID.');
      return;
    }
    setSaving(true);
    try {
      await submitHomeworkAnswer({
        homework: submitTarget,
        student: stu,
        answerText,
        linkUrl,
      });
      await onRefresh();
      setSubmitTarget(null);
      setBanner({ kind: 'success', message: `Submitted answer for "${submitTarget.title}".` });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleGrade = async (sub: HomeworkSubmission, max: number) => {
    setSaving(true);
    try {
      await gradeSubmission(sub.id, Number(gradeMarks), max, gradeFeedback);
      await onRefresh();
      setGradingId(null);
      setBanner({ kind: 'success', message: `Graded ${sub.studentName}'s submission.` });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Grading failed.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homework"
        subtitle={
          canManage
            ? 'Assign class homework, collect responses, and provide grading feedback.'
            : 'View assignments, submit your work, and check teacher feedback.'
        }
        action={
          canManage ? (
            <button type="button" onClick={openCreate} className={primaryBtnClass}>
              <Plus className="h-4 w-4" />
              Assign Homework
            </button>
          ) : undefined
        }
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="flex items-center gap-3">
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          aria-label="Filter homework by class"
          className={`${inputClass} sm:w-56`}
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
          icon={<BookOpen className="h-5 w-5" />}
          title="No homework assignments"
          description={
            canManage
              ? 'Create your first assignment to share clear instructions and due dates with students.'
              : 'There are no homework tasks posted right now.'
          }
          action={
            canManage ? (
              <button type="button" onClick={openCreate} className={primaryBtnClass}>
                <Plus className="h-4 w-4" />
                Assign First Homework
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((hw) => {
            const hwSubs = submissions.filter((s) => s.homeworkId === hw.id);
            const mySub = !canManage ? hwSubs[0] : undefined;
            return (
              <div key={hw.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {hw.subject} · {hw.className} · Due {formatDisplayDate(hw.dueDate)}
                      </p>
                      <h3 className="mt-1.5 text-base font-semibold text-slate-900">{hw.title}</h3>
                    </div>
                    {canManage && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(hw)}
                          aria-label={`Edit ${hw.title}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteHw(hw)}
                          aria-label={`Delete ${hw.title}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {hw.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    Max {hw.maxMarks} marks · {hw.status === 'published' ? 'Open' : 'Closed'}
                  </span>

                  {canManage ? (
                    <button
                      type="button"
                      onClick={() => setReviewHw(hw)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Submissions ({hwSubs.length})
                    </button>
                  ) : mySub ? (
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {mySub.status === 'graded'
                          ? `Graded ${mySub.marksAwarded ?? 0}/${hw.maxMarks}`
                          : 'Submitted'}
                      </span>
                      {mySub.feedback && (
                        <p className="text-xs text-slate-500 mt-0.5">{mySub.feedback}</p>
                      )}
                    </div>
                  ) : hw.status === 'published' ? (
                    <button
                      type="button"
                      onClick={() => openSubmit(hw)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit Answer
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Closed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Assign / Edit Modal */}
      <Modal
        open={hwModalOpen}
        onClose={() => setHwModalOpen(false)}
        title={editingHw ? 'Edit Homework' : 'Assign New Homework'}
      >
        <form onSubmit={handleSaveHw} className="space-y-4">
          <div>
            <label htmlFor="hw-title" className={labelClass}>Assignment Title</label>
            <input
              id="hw-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="hw-subject" className={labelClass}>Subject</label>
              <input
                id="hw-subject"
                type="text"
                required
                maxLength={60}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="hw-class" className={labelClass}>Class Section</label>
              <select
                id="hw-class"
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
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="hw-due" className={labelClass}>Due Date</label>
              <input
                id="hw-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="hw-marks" className={labelClass}>Max Marks</label>
              <input
                id="hw-marks"
                type="number"
                required
                min={1}
                max={500}
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="hw-status" className={labelClass}>Status</label>
              <select
                id="hw-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'published' | 'closed')}
                className={inputClass}
              >
                <option value="published">Open</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="hw-desc" className={labelClass}>Instructions</label>
            <textarea
              id="hw-desc"
              rows={4}
              required
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </div>
          <FieldError message={formError} />
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setHwModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Saving...' : editingHw ? 'Save Changes' : 'Publish Homework'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Submit Homework Modal (Parent / Student) */}
      <Modal
        open={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={submitTarget?.title ?? 'Submit Homework'}
        subtitle={submitTarget ? `${submitTarget.subject} · Due ${formatDisplayDate(submitTarget.dueDate)}` : undefined}
      >
        <form onSubmit={handleSubmitAnswer} className="space-y-4">
          {students.length > 1 && (
            <div>
              <label htmlFor="sub-student" className={labelClass}>Student</label>
              <select
                id="sub-student"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className={inputClass}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.className})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="sub-answer" className={labelClass}>Your Answer / Work Summary</label>
            <textarea
              id="sub-answer"
              rows={5}
              required
              maxLength={2000}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Write your response or describe the completed workbook pages..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="sub-link" className={labelClass}>Reference Link (Optional)</label>
            <input
              id="sub-link"
              type="url"
              maxLength={500}
              placeholder="https://..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className={inputClass}
            />
          </div>
          <FieldError message={formError} />
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setSubmitTarget(null)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Submitting...' : 'Submit Homework'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Submissions Modal (Teacher / Admin) */}
      <Modal
        open={Boolean(reviewHw)}
        onClose={() => {
          setReviewHw(null);
          setGradingId(null);
        }}
        title={reviewHw ? `Submissions — ${reviewHw.title}` : 'Submissions'}
        subtitle={reviewHw ? `${reviewHw.className} · Max ${reviewHw.maxMarks} marks` : undefined}
        maxWidth="max-w-xl"
      >
        {reviewHw && (() => {
          const list = submissions.filter((s) => s.homeworkId === reviewHw.id);
          if (list.length === 0) {
            return <p className="text-sm text-slate-500 py-6 text-center">No student submissions yet.</p>;
          }
          return (
            <div className="space-y-4">
              {list.map((sub) => (
                <div key={sub.id} className="border border-slate-200 rounded-lg p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">{sub.studentName}</p>
                    <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                      {sub.status === 'graded'
                        ? `Graded: ${sub.marksAwarded ?? 0}/${reviewHw.maxMarks}`
                        : 'Pending Review'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line">{sub.answerText}</p>
                  {sub.linkUrl && (
                    <a
                      href={sub.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-medium text-[#1D4ED8] hover:underline"
                    >
                      Open attached link
                    </a>
                  )}
                  {gradingId === sub.id ? (
                    <div className="pt-2 border-t border-slate-100 space-y-3">
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Marks</label>
                          <input
                            type="number"
                            min={0}
                            max={reviewHw.maxMarks}
                            value={gradeMarks}
                            onChange={(e) => setGradeMarks(e.target.value)}
                            className={inputClass}
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-xs font-medium text-slate-600 mb-1">Feedback</label>
                          <input
                            type="text"
                            maxLength={600}
                            value={gradeFeedback}
                            onChange={(e) => setGradeFeedback(e.target.value)}
                            placeholder="Great effort!"
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setGradingId(null)} className={secondaryBtnClass}>
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleGrade(sub, reviewHw.maxMarks)}
                          className={primaryBtnClass}
                        >
                          Save Grade
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-xs text-slate-500">{sub.feedback || 'No feedback yet'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setGradingId(sub.id);
                          setGradeMarks(String(sub.marksAwarded ?? reviewHw.maxMarks));
                          setGradeFeedback(sub.feedback ?? '');
                        }}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        {sub.status === 'graded' ? 'Edit Grade' : 'Grade'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
