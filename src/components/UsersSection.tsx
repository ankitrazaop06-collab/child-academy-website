import React, { useState } from 'react';
import { ShieldCheck, Copy, Check } from 'lucide-react';
import { PageHeader, InlineBanner, inputClass } from './ui';
import { updateUserRoleAndLinks } from '../lib/academyService';
import type { UserProfile, UserRole } from '../types/academy';

export function UsersSection({
  users,
  currentUid,
  onRefresh,
}: {
  users: UserProfile[];
  currentUid: string;
  onRefresh: () => Promise<void>;
}) {
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const handleRoleChange = async (user: UserProfile, newRole: UserRole) => {
    setBusyUid(user.uid);
    setBanner(null);
    try {
      await updateUserRoleAndLinks(user.uid, {
        role: newRole,
        assignedClassIds: user.assignedClassIds ?? [],
        linkedStudentIds: user.linkedStudentIds ?? [],
        active: user.active,
      });
      await onRefresh();
      setBanner({ kind: 'success', message: `Updated ${user.displayName} to ${newRole}.` });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Unable to update role.' });
    } finally {
      setBusyUid(null);
    }
  };

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(uid);
      setTimeout(() => setCopiedUid(null), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Roles"
        subtitle="Assign portal permissions for signed-in staff, parents, and students. Copy a user’s UID to link them to a student record."
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Account UID</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.uid === currentUid;
                return (
                  <tr key={u.uid} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {u.displayName}
                      {isSelf && <span className="ml-2 text-xs font-normal text-slate-500">(You)</span>}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{u.email}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleCopyUid(u.uid)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 hover:text-[#1D4ED8] cursor-pointer"
                        title="Copy UID"
                      >
                        <span>{u.uid.slice(0, 12)}…</span>
                        {copiedUid === u.uid ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={u.role}
                        disabled={busyUid === u.uid || isSelf}
                        onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                        aria-label={`Role for ${u.displayName}`}
                        className={`${inputClass} py-1.5 text-xs w-36`}
                      >
                        <option value="admin">Administrator</option>
                        <option value="teacher">Teacher</option>
                        <option value="parent">Parent</option>
                        <option value="student">Student</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap text-xs font-semibold text-emerald-700">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {u.active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
