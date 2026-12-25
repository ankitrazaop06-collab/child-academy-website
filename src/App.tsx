import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AppShell } from './components/AppShell';
import { OverviewSection } from './components/OverviewSection';
import { StudentsSection } from './components/StudentsSection';
import { ClassesSection } from './components/ClassesSection';
import { UsersSection } from './components/UsersSection';
import { AttendanceSection } from './components/AttendanceSection';
import { HomeworkSection } from './components/HomeworkSection';
import { FeesSection } from './components/FeesSection';
import { ResultsSection } from './components/ResultsSection';
import { NotificationsSection } from './components/NotificationsSection';
import { InlineBanner, TableSkeleton } from './components/ui';
import {
  listAllUsers,
  listAttendanceForRole,
  listClasses,
  listFeesForRole,
  listHomework,
  listNotificationsForRole,
  listResultsForRole,
  listStudentsForRole,
  listSubmissionsForRole,
} from './lib/academyService';
import { checkIfSeeded, seedSampleSchoolData } from './lib/seedData';
import type {
  AppSection,
  AttendanceRecord,
  ExamResult,
  FeeInvoice,
  Homework,
  HomeworkSubmission,
  NotificationItem,
  SchoolClass,
  Student,
  UserProfile,
} from './types/academy';

function Workspace() {
  const { firebaseUser, profile, authReady, isActualAdmin, effectiveRole } = useAuth();
  const [section, setSection] = useState<AppSection>('overview');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [seeded, setSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uidCopied, setUidCopied] = useState(false);

  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [homework, setHomework] = useState<Homework[]>([]);
  const [submissions, setSubmissions] = useState<HomeworkSubmission[]>([]);
  const [fees, setFees] = useState<FeeInvoice[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);

  const uid = firebaseUser?.uid ?? null;

  const refreshAll = useCallback(async () => {
    if (!uid || !profile) return;
    setLoadError(null);
    try {
      const [
        clsList,
        stuList,
        attList,
        hwList,
        subList,
        feeList,
        resList,
        ntfList,
        usrList,
        isAlreadySeeded,
      ] = await Promise.all([
        listClasses(),
        listStudentsForRole(effectiveRole, uid),
        listAttendanceForRole(effectiveRole, uid),
        listHomework(effectiveRole),
        listSubmissionsForRole(effectiveRole, uid),
        effectiveRole === 'teacher' ? Promise.resolve([]) : listFeesForRole(effectiveRole, uid),
        listResultsForRole(effectiveRole, uid),
        listNotificationsForRole(effectiveRole),
        isActualAdmin && effectiveRole === 'admin' ? listAllUsers() : Promise.resolve([]),
        isActualAdmin ? checkIfSeeded() : Promise.resolve(true),
      ]);
      setClasses(clsList);
      setStudents(stuList);
      setAttendance(attList);
      setHomework(hwList);
      setSubmissions(subList);
      setFees(feeList);
      setResults(resList);
      setNotifications(ntfList);
      setUsers(usrList);
      setSeeded(isAlreadySeeded);
    } catch (err) {
      let msg = 'Could not load academy data.';
      try {
        const parsed = JSON.parse(err instanceof Error ? err.message : '');
        if (parsed?.error) {
          msg = parsed.error.toLowerCase().includes('quota exceeded')
            ? 'Daily Firestore quota exceeded. Quota resets at midnight Pacific time.'
            : parsed.error;
        }
      } catch {
        if (err instanceof Error) msg = err.message;
      }
      setLoadError(msg);
    } finally {
      setLoading(false);
    }
  }, [uid, profile, effectiveRole, isActualAdmin]);

  useEffect(() => {
    if (!authReady || !uid || !profile) return;
    setLoading(true);
    void refreshAll();
  }, [authReady, uid, profile, effectiveRole, refreshAll]);

  const handleSeed = async () => {
    if (!profile) return;
    setSeeding(true);
    try {
      await seedSampleSchoolData(profile.displayName);
      setSeeded(true);
      await refreshAll();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to seed sample data.');
    } finally {
      setSeeding(false);
    }
  };

  const handleCopyOwnUid = async () => {
    if (!uid) return;
    try {
      await navigator.clipboard.writeText(uid);
      setUidCopied(true);
      setTimeout(() => setUidCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 rounded-full border-2 border-[#1D4ED8] border-t-transparent animate-spin" />
          <p className="mt-3 text-sm text-slate-600">Loading CHILD ACADEMY...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <LandingPage />;
  }

  const showFamilyUidHint =
    !isActualAdmin && (effectiveRole === 'parent' || effectiveRole === 'student') && students.length === 0;

  return (
    <AppShell
      activeSection={section}
      onSelectSection={setSection}
      unreadCount={notifications.filter((n) => n.priority === 'important').length}
    >
      <div className="space-y-5">
        {loadError && (
          <InlineBanner kind="error" message={loadError} onDismiss={() => setLoadError(null)} />
        )}

        {showFamilyUidHint && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Waiting for student record link</h2>
              <p className="mt-1 text-xs text-slate-600">
                Share your Account UID with your CHILD ACADEMY administrator to connect your child’s
                attendance, fees, homework, and published report cards.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyOwnUid()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{firebaseUser.uid.slice(0, 14)}…</span>
              {uidCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        )}

        {loading ? (
          <TableSkeleton rows={6} />
        ) : (
          <>
            {section === 'overview' && (
              <OverviewSection
                role={effectiveRole}
                userName={profile.displayName}
                isActualAdmin={isActualAdmin}
                seeded={seeded}
                seeding={seeding}
                onSeed={() => void handleSeed()}
                classes={classes}
                students={students}
                attendance={attendance}
                homework={homework}
                fees={fees}
                results={results}
                notifications={notifications}
                onNavigate={setSection}
              />
            )}
            {section === 'students' && (
              <StudentsSection
                role={effectiveRole}
                classes={classes}
                students={students}
                onRefresh={refreshAll}
              />
            )}
            {section === 'classes' && effectiveRole === 'admin' && (
              <ClassesSection classes={classes} students={students} onRefresh={refreshAll} />
            )}
            {section === 'users' && effectiveRole === 'admin' && (
              <UsersSection users={users} currentUid={profile.uid} onRefresh={refreshAll} />
            )}
            {section === 'attendance' && (
              <AttendanceSection
                role={effectiveRole}
                userName={profile.displayName}
                classes={classes}
                students={students}
                attendance={attendance}
                onRefresh={refreshAll}
              />
            )}
            {section === 'homework' && (
              <HomeworkSection
                role={effectiveRole}
                userName={profile.displayName}
                classes={classes}
                students={students}
                homework={homework}
                submissions={submissions}
                onRefresh={refreshAll}
              />
            )}
            {section === 'fees' && (
              <FeesSection
                role={effectiveRole}
                students={students}
                fees={fees}
                onRefresh={refreshAll}
              />
            )}
            {section === 'results' && (
              <ResultsSection
                role={effectiveRole}
                userName={profile.displayName}
                students={students}
                results={results}
                onRefresh={refreshAll}
              />
            )}
            {section === 'notifications' && (
              <NotificationsSection
                role={effectiveRole}
                userName={profile.displayName}
                notifications={notifications}
                onRefresh={refreshAll}
              />
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Workspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
