import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Award,
  Bell,
  School,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SafeImage, Modal, inputClass, labelClass, primaryBtnClass, secondaryBtnClass } from './ui';
import { updateOwnProfile } from '../lib/academyService';
import type { AppSection, UserRole } from '../types/academy';

const EMBLEM_IMG = '/src/assets/images/academy_emblem_badge_1798207925970.jpg';

interface NavItem {
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['admin', 'teacher', 'parent', 'student'] },
  { id: 'students', label: 'Students', icon: Users, roles: ['admin', 'teacher'] },
  { id: 'classes', label: 'Classes', icon: School, roles: ['admin'] },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, roles: ['admin', 'teacher', 'parent', 'student'] },
  { id: 'homework', label: 'Homework', icon: BookOpen, roles: ['admin', 'teacher', 'parent', 'student'] },
  { id: 'fees', label: 'Fees', icon: CreditCard, roles: ['admin', 'parent', 'student'] },
  { id: 'results', label: 'Results', icon: Award, roles: ['admin', 'teacher', 'parent', 'student'] },
  { id: 'notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'teacher', 'parent', 'student'] },
  { id: 'users', label: 'Users & Roles', icon: ShieldCheck, roles: ['admin'] },
];

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  teacher: 'Teacher',
  parent: 'Parent',
  student: 'Student',
};

export function AppShell({
  activeSection,
  onSelectSection,
  unreadCount,
  children,
}: {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const { profile, isActualAdmin, effectiveRole, setPreviewRole, logout, refreshProfile } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(effectiveRole));
  const currentTitle = NAV_ITEMS.find((n) => n.id === activeSection)?.label ?? 'Overview';

  const handleNav = (id: AppSection) => {
    onSelectSection(id);
    setDrawerOpen(false);
  };

  const handleOpenProfile = () => {
    setDisplayName(profile?.displayName ?? '');
    setPhone(profile?.phone ?? '');
    setProfileOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    try {
      await updateOwnProfile(profile.uid, displayName, phone);
      await refreshProfile();
      setProfileOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="h-14 flex items-center justify-between px-5 border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
        >
          <SafeImage
            src={EMBLEM_IMG}
            alt="CHILD ACADEMY crest"
            fallbackTitle="CA"
            className="h-7 w-7 object-contain"
          />
          <span>CHILD ACADEMY</span>
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-blue-50 text-[#1D4ED8]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="font-mono text-xs font-semibold tabular-nums text-[#1D4ED8]">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Admin-only Role Preview Switcher */}
      {isActualAdmin && (
        <div className="px-3 py-3 border-t border-slate-200">
          <p className="px-2 mb-2 text-xs font-medium text-slate-500">Preview dashboard as</p>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['admin', 'teacher', 'parent', 'student'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setPreviewRole(role);
                  onSelectSection('overview');
                  setDrawerOpen(false);
                }}
                className={`rounded-md px-2 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  effectiveRole === role
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* User Profile Footer */}
      <div className="p-3 border-t border-slate-200 shrink-0">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {profile?.displayName ?? 'Member'}
            </p>
            <p className="text-xs text-slate-500 truncate">{ROLE_LABELS[effectiveRole]}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleOpenProfile}
              aria-label="Edit profile"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <UserCog className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Sign out"
              className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 flex items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden rounded-lg p-2 -ml-2 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {ROLE_LABELS[effectiveRole]}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('notifications')}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Notices</span>
              {unreadCount > 0 && (
                <span className="font-mono text-xs font-semibold tabular-nums text-[#1D4ED8]">
                  ({unreadCount})
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Edit Own Profile Modal */}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="My Account Profile"
        subtitle={profile?.email}
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className={labelClass}>Display Name</label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className={labelClass}>Phone Number</label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={30}
              placeholder="+1 555-0100"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setProfileOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={savingProfile} className={primaryBtnClass}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
