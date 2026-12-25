# CHILD ACADEMY Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Self-Assigned Privileged Roles**: A non-admin user creating `/users/{uid}` may only set `role` to `"parent"` or `"student"`. Only verified email `ankitrazaop06@gmail.com` or an existing `/admins/{uid}` member may hold `"admin"` or grant `"teacher"` / `"admin"`.
2. **PII Isolation**: `/users/{userId}` contains `email` and `phone` and is strictly readable only by `isOwner(userId)` or `isAdmin()`. List queries on `/users` are restricted to `isAdmin()`.
3. **Family Data Scoping**: Parents and students can only read/list `/students`, `/attendance`, `/submissions`, `/fees`, and `/results` where `resource.data.parentUid == request.auth.uid` or `resource.data.studentUid == request.auth.uid`.
4. **Published Results Gate**: Parents and students may only read/list `/results/{id}` when `resource.data.published == true`.
5. **Email Verification Gate**: All authenticated writes and privileged reads require `request.auth.token.email_verified == true`.
6. **Strict Schema & Bounds**: Every document creation enforces `keys().hasAll(...)` and `keys().hasOnly(...)`, exact types, `.size()` limits on every string/list, and ID regex `^[a-zA-Z0-9_\-]+$`.
7. **Immutable Fields & Server Time**: `createdAt`, `updatedAt`, `submittedAt`, and `grantedAt` must match `request.time`. Immutable identity fields (`uid`, `id`, `studentId`, `classId`, `teacherId`, `markedByUid`, `authorId`, `createdAt`) cannot be altered on update.
8. **Role-Locked Actions**: Teachers cannot modify `/fees`, `/classes`, `/students`, `/users`, or `/admins`. Parents/students cannot mark attendance, edit homework, modify fees, or alter exam results.

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: `POST /users/attacker { role: "admin", ... }` with non-admin email.
2. **Email Spoof Attack**: Request with `email: "ankitrazaop06@gmail.com"` and `email_verified: false`.
3. **Role Update Bypass**: `PATCH /users/parent1 { role: "teacher", updatedAt: serverTimestamp() }`.
4. **Shadow Ghost Field**: `POST /homework/hw1 { ..., isVerified: true }`.
5. **Cross-Family Student Scrape**: Parent A runs `list /students` without matching `parentUid`.
6. **Unpublished Grade Leak**: Student reads `/results/draft1` where `published == false`.
7. **ID Poisoning Attack**: `POST /classes/<1500-char-junk-id>`.
8. **Value Poisoning on Update**: `PATCH /fees/inv1 { amount: "free" }`.
9. **Client Timestamp Forgery**: `POST /notifications/n1 { ..., createdAt: "2020-01-01T00:00:00Z" }`.
10. **PII Directory Scrape**: Non-admin user calls `GET /users/otherUser` or `LIST /users`.
11. **Homework Submission Grade Tamper**: Student updates `/submissions/sub1 { status: "graded", marksAwarded: 100 }`.
12. **Teacher Fee Tamper**: Teacher calls `PATCH /fees/inv1 { status: "paid", paidAmount: 650 }`.
