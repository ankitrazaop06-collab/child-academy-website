import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Save } from 'lucide-react';
import {
  PageHeader,
  EmptyState,
  InlineBanner,
  AttendanceLabel,
  MetricBlock,
  inputClass,
  primaryBtnClass,
} from './ui';
import { saveAttendanceBatch } from '../lib/academyService';
import { formatDisplayDate, todayISO } from '../lib/validation';
import type {
  AttendanceRecord,
  AttendanceStatus,
  SchoolClass,
  Student,
  UserRole,
} from '../types/academy';

const STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'excused', label: 'Excused' },
];

export function AttendanceSection({
  role,
  userName,
  classes,
  students,
  attendance,
  onRefresh,
}: {
  role: UserRole;
  userName: string;
  classes: SchoolClass[];
  students: Student[];
  attendance: AttendanceRecord[];
  onRefresh: () => Promise<void>;
}) {
  const canMark = role === 'admin' || role === 'teacher';
  const [tab, setTab] = useState<'mark' | 'history'>(canMark ? 'mark' : 'history');
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [drafts, setDrafts] = useState<Record<string, { status: AttendanceStatus; remarks: string }>>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [historyFilter, setHistoryFilter] = useState<string>('all');

  useEffect(() => {
    if (!selectedClassId && classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const classStudents = useMemo(
    () => students.filter((s) => s.classId === selectedClassId && s.status === 'active'),
    [students, selectedClassId]
  );

  // Hydrate draft statuses from existing records for chosen class + date
  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    for (const s of classStudents) {
      const existing = attendance.find((a) => a.studentId === s.id && a.date === selectedDate);
      next[s.id] = {
        status: existing?.status ?? 'present',
        remarks: existing?.remarks ?? '',
      };
    }
    setDrafts(next);
  }, [classStudents, attendance, selectedDate]);

  const setAllStatus = (status: AttendanceStatus) => {
    const next: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    for (const s of classStudents) {
      next[s.id] = { status, remarks: drafts[s.id]?.remarks ?? '' };
    }
    setDrafts(next);
  };

  const handleSaveRoll = async () => {
    if (classStudents.length === 0) return;
    setSaving(true);
    setBanner(null);
    try {
      const entries = classStudents.map((s) => ({
        student: s,
        date: selectedDate,
        status: drafts[s.id]?.status ?? 'present',
        remarks: drafts[s.id]?.remarks ?? '',
      }));
      await saveAttendanceBatch(entries, userName);
      await onRefresh();
      setBanner({
        kind: 'success',
        message: `Saved attendance for ${entries.length} student${entries.length === 1 ? '' : 's'} on ${formatDisplayDate(selectedDate)}.`,
      });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Unable to save attendance.' });
    } finally {
      setSaving(false);
    }
  };

  const summary = useMemo(() => {
    const total = attendance.length;
    const present = attendance.filter((a) => a.status === 'present').length;
    const absent = attendance.filter((a) => a.status === 'absent').length;
    const late = attendance.filter((a) => a.status === 'late').length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, late, rate };
  }, [attendance]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return attendance;
    return attendance.filter((a) => a.status === historyFilter);
  }, [attendance, historyFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        subtitle={
          canMark
            ? 'Record daily class attendance and review historical attendance logs.'
            : 'Daily attendance record and summary.'
        }
        action={
          canMark ? (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('mark')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  tab === 'mark' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Take Roll Call
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  tab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                History ({attendance.length})
              </button>
            </div>
          ) : undefined
        }
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBlock label="Attendance Rate" value={summary.total > 0 ? `${summary.rate}%` : '—'} />
        <MetricBlock label="Present" value={summary.present} />
        <MetricBlock label="Absent" value={summary.absent} />
        <MetricBlock label="Late" value={summary.late} />
      </div>

      {canMark && tab === 'mark' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="sm:w-56">
                <label htmlFor="att-class" className="block text-xs font-medium text-slate-500 mb-1">
                  Class Section
                </label>
                <select
                  id="att-class"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className={inputClass}
                >
                  {classes.length === 0 && <option value="">No classes yet</option>}
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:w-48">
                <label htmlFor="att-date" className="block text-xs font-medium text-slate-500 mb-1">
                  Date
                </label>
                <input
                  id="att-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAllStatus('present')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline px-2 py-2 cursor-pointer whitespace-nowrap"
              >
                Mark all present
              </button>
              <button
                type="button"
                onClick={() => void handleSaveRoll()}
                disabled={saving || classStudents.length === 0}
                className={primaryBtnClass}
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>

          {classStudents.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-5 w-5" />}
              title="No active students in this class"
              description="Enroll students into this class section to take daily attendance."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Roll No</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {classStudents.map((s) => {
                      const entry = drafts[s.id] ?? { status: 'present' as AttendanceStatus, remarks: '' };
                      return (
                        <tr key={s.id}>
                          <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {s.rollNo}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                            {s.fullName}
                          </td>
                          <td className="px-4 py-3">
                            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                              {STATUS_OPTIONS.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [s.id]: { ...entry, status: opt.value },
                                    }))
                                  }
                                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                    entry.status === opt.value
                                      ? 'bg-white text-slate-900 shadow-sm'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-3 min-w-[200px]">
                            <input
                              type="text"
                              maxLength={240}
                              placeholder="Optional note"
                              value={entry.remarks}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [s.id]: { ...entry, remarks: e.target.value },
                                }))
                              }
                              className={`${inputClass} py-1.5 text-xs`}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {['all', 'present', 'absent', 'late', 'excused'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setHistoryFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer ${
                  historyFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredHistory.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-5 w-5" />}
              title="No attendance records"
              description="Attendance logs will appear here once recorded."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredHistory.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDisplayDate(rec.date)}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {rec.studentName}
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{rec.className}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <AttendanceLabel status={rec.status} />
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">{rec.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
