import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Database,
  CalendarCheck,
  BookOpen,
  CreditCard,
  Award,
  Bell,
  ArrowRight,
} from 'lucide-react';
import {
  MetricBlock,
  PageHeader,
  AttendanceLabel,
  FeeStatusLabel,
  GradeLabel,
  primaryBtnClass,
  secondaryBtnClass,
} from './ui';
import { formatCurrency, formatDisplayDate } from '../lib/validation';
import type {
  AppSection,
  AttendanceRecord,
  ExamResult,
  FeeInvoice,
  Homework,
  NotificationItem,
  SchoolClass,
  Student,
  UserRole,
} from '../types/academy';

export function OverviewSection({
  role,
  userName,
  isActualAdmin,
  seeded,
  seeding,
  onSeed,
  classes,
  students,
  attendance,
  homework,
  fees,
  results,
  notifications,
  onNavigate,
}: {
  role: UserRole;
  userName: string;
  isActualAdmin: boolean;
  seeded: boolean;
  seeding: boolean;
  onSeed: () => void;
  classes: SchoolClass[];
  students: Student[];
  attendance: AttendanceRecord[];
  homework: Homework[];
  fees: FeeInvoice[];
  results: ExamResult[];
  notifications: NotificationItem[];
  onNavigate: (section: AppSection) => void;
}) {
  const attendanceStats = useMemo(() => {
    const total = attendance.length;
    const present = attendance.filter((a) => a.status === 'present').length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, rate };
  }, [attendance]);

  const feeStats = useMemo(() => {
    const totalBilled = fees.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
    const totalPaid = fees.reduce((sum, f) => sum + (Number(f.paidAmount) || 0), 0);
    const outstanding = Math.max(0, totalBilled - totalPaid);
    return { totalBilled, totalPaid, outstanding };
  }, [fees]);

  const averageScore = useMemo(() => {
    if (results.length === 0) return 0;
    const sumPct = results.reduce((sum, r) => sum + (r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0), 0);
    return Math.round(sumPct / results.length);
  }, [results]);

  const classDistribution = useMemo(() => {
    const map = new Map<string, number>();
    classes.forEach((c) => map.set(c.name, 0));
    students.forEach((s) => map.set(s.className, (map.get(s.className) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, count]) => ({ name, students: count }));
  }, [classes, students]);

  const subjectScores = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    results.forEach((r) => {
      const pct = r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0;
      const prev = map.get(r.subject) ?? { sum: 0, count: 0 };
      map.set(r.subject, { sum: prev.sum + pct, count: prev.count + 1 });
    });
    return Array.from(map.entries()).map(([subject, data]) => ({
      subject,
      average: Math.round(data.sum / data.count),
    }));
  }, [results]);

  const roleSubtitle: Record<UserRole, string> = {
    admin: 'School-wide enrollment, attendance, fees, results, and announcements.',
    teacher: 'Daily class roll call, assignments, grading, and published exam marks.',
    parent: 'Track your child’s attendance, homework deadlines, tuition balance, and report cards.',
    student: 'Your upcoming homework, attendance summary, exam scores, and school notices.',
  };

  const isStaff = role === 'admin' || role === 'teacher';
  const showSeedButton = isActualAdmin && !seeded && students.length === 0 && classes.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${userName.split(' ')[0]}`}
        subtitle={roleSubtitle[role]}
        action={
          showSeedButton ? (
            <button type="button" onClick={onSeed} disabled={seeding} className={primaryBtnClass}>
              <Database className="h-4 w-4" />
              {seeding ? 'Loading Sample Data...' : 'Load Sample School Data'}
            </button>
          ) : isStaff ? (
            <button type="button" onClick={() => onNavigate('attendance')} className={primaryBtnClass}>
              <CalendarCheck className="h-4 w-4" />
              Take Attendance
            </button>
          ) : undefined
        }
      />

      {/* Setup guidance banner for fresh empty DB */}
      {showSeedButton && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Your academy database is ready</h2>
            <p className="mt-1 text-sm text-slate-600">
              Load starter classes, students, attendance records, homework, fee invoices, results,
              and notices to explore every dashboard immediately — or add your own records from each
              section.
            </p>
          </div>
          <button type="button" onClick={() => onNavigate('classes')} className={secondaryBtnClass}>
            Add Class Manually
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isStaff ? (
          <>
            <MetricBlock
              label="Enrolled Students"
              value={students.length}
              meta={`${classes.length} active class${classes.length === 1 ? '' : 'es'}`}
            />
            <MetricBlock
              label="Attendance Rate"
              value={`${attendanceStats.rate}%`}
              meta={`${attendanceStats.present} of ${attendanceStats.total} records present`}
            />
            <MetricBlock
              label="Active Homework"
              value={homework.filter((h) => h.status === 'published').length}
              meta={`${homework.length} total assignments`}
            />
            {role === 'admin' ? (
              <MetricBlock
                label="Fees Collected"
                value={formatCurrency(feeStats.totalPaid)}
                meta={`${formatCurrency(feeStats.outstanding)} outstanding`}
              />
            ) : (
              <MetricBlock
                label="Average Result"
                value={results.length > 0 ? `${averageScore}%` : '—'}
                meta={`${results.length} recorded score${results.length === 1 ? '' : 's'}`}
              />
            )}
          </>
        ) : (
          <>
            <MetricBlock
              label="Attendance Rate"
              value={attendance.length > 0 ? `${attendanceStats.rate}%` : '—'}
              meta={`${attendanceStats.present} present · ${attendance.length} logged`}
            />
            <MetricBlock
              label="Homework Tasks"
              value={homework.filter((h) => h.status === 'published').length}
              meta="Open assignments"
            />
            <MetricBlock
              label="Average Grade Score"
              value={results.length > 0 ? `${averageScore}%` : '—'}
              meta={`${results.length} published result${results.length === 1 ? '' : 's'}`}
            />
            <MetricBlock
              label="Fee Balance Due"
              value={formatCurrency(feeStats.outstanding)}
              meta={`${formatCurrency(feeStats.totalPaid)} paid`}
            />
          </>
        )}
      </div>

      {/* Main Content Split */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Chart / Activity */}
        <div className="lg:col-span-7 space-y-6">
          {isStaff && classDistribution.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Enrollment by Class</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Active students assigned per section</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  View Directory
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="students" fill="#1D4ED8" radius={[6, 6, 0, 0]} maxBarSize={52} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {subjectScores.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Subject Performance</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Average percentage across published scores</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('results')}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Open Results
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectScores} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="subject" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(val: unknown) => [`${val}%`, 'Average']}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="average" fill="#0284C7" radius={[6, 6, 0, 0]} maxBarSize={52} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Recent Attendance Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Recent Attendance</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>
            {attendance.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500 text-center">No attendance records logged yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {attendance.slice(0, 5).map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-medium text-slate-900">{rec.studentName}</td>
                        <td className="px-3 py-3 text-xs text-slate-500 whitespace-nowrap">{rec.className}</td>
                        <td className="px-3 py-3 text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
                          {formatDisplayDate(rec.date)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <AttendanceLabel status={rec.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Feed */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upcoming Homework */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Homework</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('homework')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>
            {homework.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500 text-center">No homework assigned yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {homework.slice(0, 4).map((hw) => (
                  <div key={hw.id} className="px-5 py-3.5">
                    <p className="text-sm font-semibold text-slate-900">{hw.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {hw.subject} · {hw.className} · Due {formatDisplayDate(hw.dueDate)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fee Snapshot */}
          {role !== 'teacher' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-slate-500" />
                  <h2 className="text-sm font-semibold text-slate-900">Recent Fee Invoices</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('fees')}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Open ledger
                </button>
              </div>
              {fees.length === 0 ? (
                <p className="px-5 py-8 text-sm text-slate-500 text-center">No fee invoices issued yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {fees.slice(0, 4).map((inv) => (
                    <div key={inv.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{inv.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          {inv.studentName} · Due {formatDisplayDate(inv.dueDate)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(inv.amount)}
                        </p>
                        <FeeStatusLabel status={inv.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Recent Results */}
          {role === 'teacher' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-slate-500" />
                  <h2 className="text-sm font-semibold text-slate-900">Recent Marks</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('results')}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  See all
                </button>
              </div>
              {results.length === 0 ? (
                <p className="px-5 py-8 text-sm text-slate-500 text-center">No exam results recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {results.slice(0, 4).map((r) => (
                    <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{r.studentName}</p>
                        <p className="text-xs text-slate-500 truncate">{r.subject} · {r.examName}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <GradeLabel grade={r.grade} />
                        <p className="text-xs font-mono text-slate-500 tabular-nums">
                          {r.marksObtained}/{r.maxMarks}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* School Notices */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Latest Notices</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500 text-center">No announcements posted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="px-5 py-3.5">
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
