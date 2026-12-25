import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  clampString,
  computeGrade,
  isValidDate,
  isValidHttpUrl,
  LIMITS,
  makeShortId,
  sanitizeId,
  todayISO,
} from './validation';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ExamResult,
  FeeInvoice,
  FeeStatus,
  Homework,
  HomeworkSubmission,
  NotificationAudience,
  NotificationCategory,
  NotificationItem,
  NotificationPriority,
  SchoolClass,
  Student,
  UserProfile,
  UserRole,
} from '../types/academy';

function currentUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to perform this action.');
  return uid;
}

// --- Users & Roles ---

export async function listAllUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleAndLinks(
  targetUid: string,
  updates: {
    role: UserRole;
    assignedClassIds: string[];
    linkedStudentIds: string[];
    active: boolean;
  }
): Promise<void> {
  const safeId = sanitizeId(targetUid);
  try {
    await updateDoc(doc(db, 'users', safeId), {
      role: updates.role,
      assignedClassIds: updates.assignedClassIds.slice(0, LIMITS.arrayMax),
      linkedStudentIds: updates.linkedStudentIds.slice(0, LIMITS.arrayMax),
      active: updates.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeId}`);
  }
}

export async function updateOwnProfile(uid: string, displayName: string, phone: string): Promise<void> {
  const safeId = sanitizeId(uid);
  try {
    await updateDoc(doc(db, 'users', safeId), {
      displayName: clampString(displayName, LIMITS.nameMax) || 'Member',
      phone: clampString(phone, LIMITS.phoneMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeId}`);
  }
}

// --- Classes ---

export async function listClasses(): Promise<SchoolClass[]> {
  try {
    const snap = await getDocs(query(collection(db, 'classes'), limit(50)));
    return snap.docs
      .map((d) => d.data() as SchoolClass)
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'classes');
  }
}

export async function createOrUpdateClass(input: {
  id?: string;
  name: string;
  gradeLevel: string;
  section: string;
  room: string;
  academicYear: string;
  teacherId?: string;
  teacherName?: string;
}): Promise<string> {
  const id = input.id ? sanitizeId(input.id) : makeShortId('cls');
  const payload = {
    id,
    name: clampString(input.name, LIMITS.classNameMax),
    gradeLevel: clampString(input.gradeLevel, 30),
    section: clampString(input.section, 20),
    room: clampString(input.room, LIMITS.roomMax),
    academicYear: clampString(input.academicYear, 20),
    teacherId: clampString(input.teacherId ?? '', LIMITS.idMax),
    teacherName: clampString(input.teacherName ?? '', LIMITS.nameMax),
    updatedAt: serverTimestamp(),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'classes', id), payload);
    } else {
      await setDoc(doc(db, 'classes', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, `classes/${id}`);
  }
}

export async function deleteClass(classId: string): Promise<void> {
  const id = sanitizeId(classId);
  try {
    await deleteDoc(doc(db, 'classes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `classes/${id}`);
  }
}

// --- Students ---

export async function listStudentsForRole(role: UserRole, uid: string): Promise<Student[]> {
  try {
    const col = collection(db, 'students');
    const q =
      role === 'admin' || role === 'teacher'
        ? query(col, limit(100))
        : role === 'parent'
          ? query(col, where('parentUid', '==', uid), limit(20))
          : query(col, where('studentUid', '==', uid), limit(5));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Student)
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'students');
  }
}

export async function createOrUpdateStudent(input: {
  id?: string;
  rollNo: string;
  fullName: string;
  classId: string;
  className: string;
  dateOfBirth: string;
  guardianName: string;
  guardianEmail?: string;
  guardianPhone?: string;
  parentUid?: string;
  studentUid?: string;
  address?: string;
  status: 'active' | 'inactive';
}): Promise<string> {
  const id = input.id ? sanitizeId(input.id) : makeShortId('stu');
  const rollNo = sanitizeId(input.rollNo).slice(0, LIMITS.rollNoMax);
  if (!isValidDate(input.dateOfBirth)) {
    throw new Error('Date of birth must be in YYYY-MM-DD format.');
  }

  const payload = {
    id,
    rollNo,
    fullName: clampString(input.fullName, LIMITS.nameMax),
    classId: sanitizeId(input.classId),
    className: clampString(input.className, LIMITS.classNameMax),
    dateOfBirth: input.dateOfBirth,
    guardianName: clampString(input.guardianName, LIMITS.nameMax),
    guardianEmail: clampString(input.guardianEmail ?? '', LIMITS.emailMax),
    guardianPhone: clampString(input.guardianPhone ?? '', LIMITS.phoneMax),
    parentUid: clampString(input.parentUid ?? '', LIMITS.idMax),
    studentUid: clampString(input.studentUid ?? '', LIMITS.idMax),
    address: clampString(input.address ?? '', LIMITS.addressMax),
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'students', id), payload);
    } else {
      await setDoc(doc(db, 'students', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, `students/${id}`);
  }
}

export async function deleteStudent(studentId: string): Promise<void> {
  const id = sanitizeId(studentId);
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
  }
}

// --- Attendance ---

export async function listAttendanceForRole(
  role: UserRole,
  uid: string,
  options?: { classId?: string; date?: string }
): Promise<AttendanceRecord[]> {
  try {
    const col = collection(db, 'attendance');
    let q;
    if (role === 'admin' || role === 'teacher') {
      if (options?.classId && options?.date) {
        q = query(col, where('classId', '==', options.classId), where('date', '==', options.date), limit(100));
      } else if (options?.date) {
        q = query(col, where('date', '==', options.date), limit(100));
      } else if (options?.classId) {
        q = query(col, where('classId', '==', options.classId), limit(100));
      } else {
        q = query(col, limit(100));
      }
    } else if (role === 'parent') {
      q = query(col, where('parentUid', '==', uid), limit(100));
    } else {
      q = query(col, where('studentUid', '==', uid), limit(100));
    }
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AttendanceRecord)
      .sort((a, b) => b.date.localeCompare(a.date) || a.studentName.localeCompare(b.studentName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'attendance');
  }
}

export async function saveAttendanceBatch(
  entries: {
    student: Student;
    date: string;
    status: AttendanceStatus;
    remarks: string;
  }[],
  markedByName: string
): Promise<void> {
  const uid = currentUid();
  if (entries.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const entry of entries) {
      const date = isValidDate(entry.date) ? entry.date : todayISO();
      const id = sanitizeId(`${entry.student.id}_${date}`).slice(0, 160);
      const ref = doc(db, 'attendance', id);
      const existing = await getDoc(ref);
      const base = {
        id,
        studentId: entry.student.id,
        studentName: clampString(entry.student.fullName, LIMITS.nameMax),
        rollNo: clampString(entry.student.rollNo, LIMITS.rollNoMax),
        classId: entry.student.classId,
        className: clampString(entry.student.className, LIMITS.classNameMax),
        date,
        status: entry.status,
        remarks: clampString(entry.remarks, 240),
        markedByUid: uid,
        markedByName: clampString(markedByName, LIMITS.nameMax),
        parentUid: entry.student.parentUid ?? '',
        studentUid: entry.student.studentUid ?? '',
        updatedAt: serverTimestamp(),
      };
      if (existing.exists()) {
        batch.update(ref, base);
      } else {
        batch.set(ref, { ...base, createdAt: serverTimestamp() });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'attendance');
  }
}

// --- Homework & Submissions ---

export async function listHomework(role: UserRole): Promise<Homework[]> {
  try {
    const col = collection(db, 'homework');
    const q =
      role === 'admin' || role === 'teacher'
        ? query(col, limit(80))
        : query(col, where('status', 'in', ['published', 'closed']), limit(80));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Homework)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'homework');
  }
}

export async function createOrUpdateHomework(input: {
  id?: string;
  title: string;
  description: string;
  subject: string;
  classId: string;
  className: string;
  dueDate: string;
  maxMarks: number;
  teacherName: string;
  status: 'published' | 'closed';
}): Promise<string> {
  const uid = currentUid();
  const id = input.id ? sanitizeId(input.id) : makeShortId('hw');
  if (!isValidDate(input.dueDate)) {
    throw new Error('Due date must be in YYYY-MM-DD format.');
  }
  const maxMarks = Math.max(1, Math.min(500, Math.round(Number(input.maxMarks) || 100)));

  try {
    if (input.id) {
      await updateDoc(doc(db, 'homework', id), {
        title: clampString(input.title, LIMITS.titleMax),
        description: clampString(input.description, LIMITS.descriptionMax),
        subject: clampString(input.subject, LIMITS.subjectMax),
        classId: sanitizeId(input.classId),
        className: clampString(input.className, LIMITS.classNameMax),
        dueDate: input.dueDate,
        maxMarks,
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'homework', id), {
        id,
        title: clampString(input.title, LIMITS.titleMax),
        description: clampString(input.description, LIMITS.descriptionMax),
        subject: clampString(input.subject, LIMITS.subjectMax),
        classId: sanitizeId(input.classId),
        className: clampString(input.className, LIMITS.classNameMax),
        dueDate: input.dueDate,
        maxMarks,
        teacherId: uid,
        teacherName: clampString(input.teacherName, LIMITS.nameMax),
        status: input.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, `homework/${id}`);
  }
}

export async function deleteHomework(homeworkId: string): Promise<void> {
  const id = sanitizeId(homeworkId);
  try {
    await deleteDoc(doc(db, 'homework', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homework/${id}`);
  }
}

export async function listSubmissionsForRole(role: UserRole, uid: string): Promise<HomeworkSubmission[]> {
  try {
    const col = collection(db, 'submissions');
    const q =
      role === 'admin' || role === 'teacher'
        ? query(col, limit(100))
        : role === 'parent'
          ? query(col, where('parentUid', '==', uid), limit(100))
          : query(col, where('studentUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as HomeworkSubmission);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'submissions');
  }
}

export async function submitHomeworkAnswer(input: {
  homework: Homework;
  student: Student;
  answerText: string;
  linkUrl?: string;
}): Promise<string> {
  const link = clampString(input.linkUrl ?? '', LIMITS.urlMax);
  if (!isValidHttpUrl(link)) {
    throw new Error('Please provide a valid http:// or https:// link.');
  }
  const id = sanitizeId(`${input.homework.id}_${input.student.id}`).slice(0, LIMITS.compositeIdMax);
  try {
    await setDoc(doc(db, 'submissions', id), {
      id,
      homeworkId: input.homework.id,
      homeworkTitle: clampString(input.homework.title, LIMITS.titleMax),
      subject: clampString(input.homework.subject, LIMITS.subjectMax),
      studentId: input.student.id,
      studentName: clampString(input.student.fullName, LIMITS.nameMax),
      classId: input.student.classId,
      parentUid: input.student.parentUid ?? '',
      studentUid: input.student.studentUid ?? currentUid(),
      answerText: clampString(input.answerText, LIMITS.answerMax),
      linkUrl: link,
      status: 'submitted',
      marksAwarded: 0,
      feedback: '',
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `submissions/${id}`);
  }
}

export async function gradeSubmission(
  submissionId: string,
  marksAwarded: number,
  maxMarks: number,
  feedback: string
): Promise<void> {
  const id = sanitizeId(submissionId);
  const safeMarks = Math.max(0, Math.min(maxMarks, Number(marksAwarded) || 0));
  try {
    await updateDoc(doc(db, 'submissions', id), {
      status: 'graded',
      marksAwarded: safeMarks,
      feedback: clampString(feedback, LIMITS.feedbackMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submissions/${id}`);
  }
}

// --- Fees ---

export async function listFeesForRole(role: UserRole, uid: string): Promise<FeeInvoice[]> {
  try {
    const col = collection(db, 'fees');
    const q =
      role === 'admin' || role === 'teacher'
        ? query(col, limit(100))
        : role === 'parent'
          ? query(col, where('parentUid', '==', uid), limit(100))
          : query(col, where('studentUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as FeeInvoice)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'fees');
  }
}

export async function createFeeInvoice(input: {
  student: Student;
  title: string;
  term: string;
  amount: number;
  dueDate: string;
}): Promise<string> {
  const id = makeShortId('fee');
  const invoiceNo = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const amount = Math.max(1, Number(input.amount) || 0);
  if (!isValidDate(input.dueDate)) {
    throw new Error('Due date must be in YYYY-MM-DD format.');
  }
  const overdue = input.dueDate < todayISO();
  const status: FeeStatus = overdue ? 'overdue' : 'pending';

  try {
    await setDoc(doc(db, 'fees', id), {
      id,
      invoiceNo,
      studentId: input.student.id,
      studentName: clampString(input.student.fullName, LIMITS.nameMax),
      rollNo: clampString(input.student.rollNo, LIMITS.rollNoMax),
      classId: input.student.classId,
      className: clampString(input.student.className, LIMITS.classNameMax),
      parentUid: input.student.parentUid ?? '',
      studentUid: input.student.studentUid ?? '',
      title: clampString(input.title, 120),
      term: clampString(input.term, LIMITS.termMax),
      amount,
      paidAmount: 0,
      dueDate: input.dueDate,
      status,
      paymentMethod: '',
      receiptRef: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `fees/${id}`);
  }
}

export async function recordFeePayment(
  fee: FeeInvoice,
  paymentAmount: number,
  paymentMethod: string
): Promise<void> {
  const id = sanitizeId(fee.id);
  const newPaid = Math.min(fee.amount, Math.max(0, fee.paidAmount + Math.max(0, paymentAmount)));
  const status: FeeStatus = newPaid >= fee.amount ? 'paid' : newPaid > 0 ? 'partial' : fee.status;
  const receiptRef = fee.receiptRef || `RCPT-${Date.now().toString(36).toUpperCase()}`;

  try {
    await updateDoc(doc(db, 'fees', id), {
      paidAmount: Number(newPaid.toFixed(2)),
      status,
      paymentMethod: clampString(paymentMethod, 40),
      receiptRef,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `fees/${id}`);
  }
}

export async function deleteFeeInvoice(feeId: string): Promise<void> {
  const id = sanitizeId(feeId);
  try {
    await deleteDoc(doc(db, 'fees', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `fees/${id}`);
  }
}

// --- Results ---

export async function listResultsForRole(role: UserRole, uid: string): Promise<ExamResult[]> {
  try {
    const col = collection(db, 'results');
    const q =
      role === 'admin' || role === 'teacher'
        ? query(col, limit(100))
        : role === 'parent'
          ? query(col, where('parentUid', '==', uid), where('published', '==', true), limit(100))
          : query(col, where('studentUid', '==', uid), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ExamResult)
      .sort((a, b) => a.studentName.localeCompare(b.studentName) || a.subject.localeCompare(b.subject));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'results');
  }
}

export async function saveExamResult(input: {
  id?: string;
  student: Student;
  examName: string;
  term: string;
  subject: string;
  marksObtained: number;
  maxMarks: number;
  remarks: string;
  published: boolean;
  teacherName: string;
}): Promise<string> {
  const uid = currentUid();
  const id = input.id ? sanitizeId(input.id) : makeShortId('res');
  const maxMarks = Math.max(1, Math.min(500, Number(input.maxMarks) || 100));
  const marksObtained = Math.max(0, Math.min(maxMarks, Number(input.marksObtained) || 0));
  const grade = computeGrade(marksObtained, maxMarks);

  try {
    if (input.id) {
      await updateDoc(doc(db, 'results', id), {
        examName: clampString(input.examName, LIMITS.examNameMax),
        term: clampString(input.term, LIMITS.termMax),
        subject: clampString(input.subject, LIMITS.subjectMax),
        marksObtained,
        maxMarks,
        grade,
        remarks: clampString(input.remarks, LIMITS.remarksMax),
        published: input.published,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'results', id), {
        id,
        studentId: input.student.id,
        studentName: clampString(input.student.fullName, LIMITS.nameMax),
        rollNo: clampString(input.student.rollNo, LIMITS.rollNoMax),
        classId: input.student.classId,
        className: clampString(input.student.className, LIMITS.classNameMax),
        parentUid: input.student.parentUid ?? '',
        studentUid: input.student.studentUid ?? '',
        examName: clampString(input.examName, LIMITS.examNameMax),
        term: clampString(input.term, LIMITS.termMax),
        subject: clampString(input.subject, LIMITS.subjectMax),
        marksObtained,
        maxMarks,
        grade,
        remarks: clampString(input.remarks, LIMITS.remarksMax),
        published: input.published,
        teacherId: uid,
        teacherName: clampString(input.teacherName, LIMITS.nameMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, `results/${id}`);
  }
}

export async function toggleResultPublished(resultId: string, published: boolean): Promise<void> {
  const id = sanitizeId(resultId);
  try {
    await updateDoc(doc(db, 'results', id), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `results/${id}`);
  }
}

export async function deleteResult(resultId: string): Promise<void> {
  const id = sanitizeId(resultId);
  try {
    await deleteDoc(doc(db, 'results', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `results/${id}`);
  }
}

// --- Notifications ---

export async function listNotificationsForRole(role: UserRole): Promise<NotificationItem[]> {
  try {
    const col = collection(db, 'notifications');
    const q =
      role === 'admin' || role === 'teacher'
        ? query(col, limit(60))
        : role === 'parent'
          ? query(col, where('audience', 'in', ['all', 'parents']), limit(60))
          : query(col, where('audience', 'in', ['all', 'students']), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as NotificationItem)
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function createNotification(input: {
  title: string;
  body: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  audience: NotificationAudience;
  classId?: string;
  authorName: string;
}): Promise<string> {
  const uid = currentUid();
  const id = makeShortId('ntf');
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      title: clampString(input.title, LIMITS.titleMax),
      body: clampString(input.body, LIMITS.descriptionMax),
      category: input.category,
      priority: input.priority,
      audience: input.audience,
      classId: clampString(input.classId ?? '', LIMITS.idMax),
      authorId: uid,
      authorName: clampString(input.authorName, LIMITS.nameMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  const id = sanitizeId(notificationId);
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${id}`);
  }
}
