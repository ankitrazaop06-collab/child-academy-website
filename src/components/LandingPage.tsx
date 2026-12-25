import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Award,
  ShieldCheck,
  Users,
  GraduationCap,
  HeartHandshake,
  Bell,
  Lock,
} from 'lucide-react';
import { SafeImage, InlineBanner } from './ui';
import { useAuth } from '../context/AuthContext';

const HERO_IMG = '/src/assets/images/hero_child_academy_campus_1798207924591.jpg';
const CLASSROOM_IMG = '/src/assets/images/academy_classroom_learning_1798207925772.jpg';
const ARTSCIENCE_IMG = '/src/assets/images/academy_art_science_1798207924338.jpg';
const EMBLEM_IMG = '/src/assets/images/academy_emblem_badge_1798207925970.jpg';

const PORTALS = [
  {
    title: 'Administrator Portal',
    icon: ShieldCheck,
    summary: 'Enroll students, organize class sections, manage faculty permissions, collect tuition fees, and publish campus notices.',
    highlights: 'Students · Classes · Users & Roles · Fee Ledger',
  },
  {
    title: 'Teacher Portal',
    icon: Users,
    summary: 'Record daily class attendance in seconds, assign homework, grade student submissions, and enter exam marks.',
    highlights: 'Attendance · Homework · Grading · Results',
  },
  {
    title: 'Parent Portal',
    icon: HeartHandshake,
    summary: 'Stay informed about your child’s daily attendance, upcoming homework deadlines, fee invoices, and published report cards.',
    highlights: 'Child Progress · Receipts · Notices · Calendar',
  },
  {
    title: 'Student Portal',
    icon: GraduationCap,
    summary: 'Check class homework, submit assignments online, review grades and teacher feedback, and track attendance streaks.',
    highlights: 'Assignments · Submissions · Report Card · Alerts',
  },
];

const MODULES = [
  {
    icon: CalendarCheck,
    title: 'Daily Attendance',
    description: 'Class-wise roll call for present, absent, late, and excused status with instant history summaries.',
  },
  {
    icon: BookOpen,
    title: 'Homework & Submissions',
    description: 'Structured subject assignments, student responses, reference links, and teacher feedback marks.',
  },
  {
    icon: CreditCard,
    title: 'Fees & Receipts',
    description: 'Clear tuition invoices, partial or full payment tracking, overdue alerts, and receipt references.',
  },
  {
    icon: Award,
    title: 'Results & Report Cards',
    description: 'Subject-level scores, automatic letter grades, teacher remarks, and controlled publishing to families.',
  },
];

export function LandingPage() {
  const { signInWithGoogle, authError, clearAuthError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-900 flex flex-col">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-8 px-5 sm:px-8 h-16">
          <a
            href="#overview"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <SafeImage
              src={EMBLEM_IMG}
              alt="CHILD ACADEMY emblem"
              fallbackTitle="CA"
              className="h-8 w-8 object-contain"
            />
            <span>CHILD ACADEMY</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#overview" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#portals" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Portals
            </a>
            <a href="#academics" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Academics
            </a>
            <a href="#admissions" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Admissions
            </a>
          </nav>

          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            {signingIn ? 'Signing In...' : 'Sign In'}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section id="overview" className="mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          {authError && (
            <div className="mb-6">
              <InlineBanner kind="error" message={authError} onDismiss={clearAuthError} />
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#1D4ED8]">
                School Management Portal · Academic Year 2026–2027
              </p>
              <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                A brighter way to connect school, teachers, and families
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                CHILD ACADEMY brings daily attendance, homework assignments, tuition fee records,
                published exam results, and school announcements together in one calm, secure web
                portal.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <span>{signingIn ? 'Connecting...' : 'Sign In with Google'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#portals"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Explore Portals
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>Role-based access control</span>
                <span aria-hidden="true">·</span>
                <span>Google verified login</span>
                <span aria-hidden="true">·</span>
                <span>Real-time cloud records</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[380px] overflow-hidden rounded-xl border border-slate-200 bg-white">
                <SafeImage
                  src={HERO_IMG}
                  alt="CHILD ACADEMY sunlit campus courtyard and library pavilion"
                  fallbackTitle="CHILD ACADEMY Campus"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column Feature Strip */}
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.title} className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="mt-3.5 text-sm font-semibold text-slate-900">{m.title}</h2>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{m.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Role Portals Section */}
        <section id="portals" className="bg-white border-y border-slate-200">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-16">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Dedicated workspaces for every school role
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Each member signs in once and sees only the tools, students, and records relevant to
                their role.
              </p>
            </div>

            <div className="mt-10 grid md:grid-cols-2 gap-6">
              {PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <div
                    key={portal.title}
                    className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-[#1D4ED8]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900">{portal.title}</h3>
                      </div>
                      <p className="mt-3.5 text-sm text-slate-600 leading-relaxed">{portal.summary}</p>
                    </div>
                    <p className="mt-5 pt-4 border-t border-slate-200 text-xs font-medium text-slate-500">
                      {portal.highlights}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Academics Gallery Section */}
        <section id="academics" className="mx-auto max-w-6xl px-5 sm:px-8 py-16">
          <div className="grid md:grid-cols-2 gap-8 items-start">
            <div>
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-white">
                <SafeImage
                  src={CLASSROOM_IMG}
                  alt="Modern sunlit primary classroom at CHILD ACADEMY"
                  fallbackTitle="Bright Primary Classrooms"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Structured Learning & Homeroom Care
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Organized classrooms keep attendance, reading plans, and homework guidance clear for
                every age group from Grade 1 through Grade 8.
              </p>
            </div>

            <div>
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-white">
                <SafeImage
                  src={ARTSCIENCE_IMG}
                  alt="Hands-on art and science studio materials"
                  fallbackTitle="Creative Art & Science"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Creative Inquiry & Holistic Growth
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Teachers document both academic milestones and constructive remarks so parents can
                celebrate curiosity alongside exam achievement.
              </p>
            </div>
          </div>
        </section>

        {/* Admissions CTA Band */}
        <section id="admissions" className="mx-auto max-w-6xl px-5 sm:px-8 pb-16">
          <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 text-sm font-medium text-[#1D4ED8]">
                <Bell className="h-4 w-4" />
                <span>Ready to get started</span>
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Access your CHILD ACADEMY dashboard
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Administrators, teachers, parents, and students sign in securely with Google. New
                accounts start safely with family access until assigned by an administrator.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{signingIn ? 'Signing In...' : 'Sign In to Portal'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CHILD ACADEMY. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a href="#overview" className="hover:text-slate-800 transition-colors">Overview</a>
            <a href="#portals" className="hover:text-slate-800 transition-colors">Portals</a>
            <a href="#academics" className="hover:text-slate-800 transition-colors">Academics</a>
            <a href="#admissions" className="hover:text-slate-800 transition-colors">Admissions</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
