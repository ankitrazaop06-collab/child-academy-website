import React, { useMemo, useState } from 'react';
import { Plus, Bell, Trash2, AlertCircle } from 'lucide-react';
import {
  PageHeader,
  EmptyState,
  Modal,
  InlineBanner,
  FieldError,
  CategoryLabel,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './ui';
import { createNotification, deleteNotification } from '../lib/academyService';
import type {
  NotificationAudience,
  NotificationCategory,
  NotificationItem,
  NotificationPriority,
  UserRole,
} from '../types/academy';

export function NotificationsSection({
  role,
  userName,
  notifications,
  onRefresh,
}: {
  role: UserRole;
  userName: string;
  notifications: NotificationItem[];
  onRefresh: () => Promise<void>;
}) {
  const canPost = role === 'admin' || role === 'teacher';
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('announcement');
  const [priority, setPriority] = useState<NotificationPriority>('normal');
  const [audience, setAudience] = useState<NotificationAudience>('all');

  const filtered = useMemo(() => {
    if (catFilter === 'all') return notifications;
    return notifications.filter((n) => n.category === catFilter);
  }, [notifications, catFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await createNotification({
        title,
        body,
        category,
        priority,
        audience,
        authorName: userName,
      });
      await onRefresh();
      setModalOpen(false);
      setTitle('');
      setBody('');
      setBanner({ kind: 'success', message: 'Notice published.' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to publish notice.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (n: NotificationItem) => {
    if (!window.confirm(`Delete notice "${n.title}"?`)) return;
    try {
      await deleteNotification(n.id);
      await onRefresh();
      setBanner({ kind: 'success', message: 'Notice deleted.' });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications & Notices"
        subtitle="School announcements, events, homework alerts, and family reminders."
        action={
          canPost ? (
            <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
              <Plus className="h-4 w-4" />
              Post Notice
            </button>
          ) : undefined
        }
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {['all', 'announcement', 'event', 'homework', 'fee', 'result', 'attendance'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer ${
              catFilter === c ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No notices posted"
          description="Announcements and important school updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <article key={n.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <CategoryLabel category={n.category} />
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">Audience: {n.audience}</span>
                    {n.priority === 'important' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Important
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-slate-900">{n.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">{n.body}</p>
                  <p className="mt-3 text-xs text-slate-400">Posted by {n.authorName}</p>
                </div>

                {canPost && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(n)}
                    aria-label={`Delete ${n.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Post School Notice"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="ntf-title" className={labelClass}>Title</label>
            <input
              id="ntf-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="ntf-cat" className={labelClass}>Category</label>
              <select
                id="ntf-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as NotificationCategory)}
                className={inputClass}
              >
                <option value="announcement">Announcement</option>
                <option value="event">School Event</option>
                <option value="homework">Homework</option>
                <option value="fee">Fee Notice</option>
                <option value="result">Result</option>
                <option value="attendance">Attendance</option>
              </select>
            </div>
            <div>
              <label htmlFor="ntf-aud" className={labelClass}>Audience</label>
              <select
                id="ntf-aud"
                value={audience}
                onChange={(e) => setAudience(e.target.value as NotificationAudience)}
                className={inputClass}
              >
                <option value="all">Everyone</option>
                <option value="parents">Parents</option>
                <option value="students">Students</option>
                <option value="teachers">Teachers</option>
              </select>
            </div>
            <div>
              <label htmlFor="ntf-pri" className={labelClass}>Priority</label>
              <select
                id="ntf-pri"
                value={priority}
                onChange={(e) => setPriority(e.target.value as NotificationPriority)}
                className={inputClass}
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ntf-body" className={labelClass}>Message</label>
            <textarea
              id="ntf-body"
              rows={5}
              required
              maxLength={1500}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className={inputClass}
            />
          </div>
          <FieldError message={formError} />
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Publishing...' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
