import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'teacher' | 'parent' | 'student';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type HomeworkStatus = 'published' | 'closed';
export type SubmissionStatus = 'submitted' | 'graded';
export type FeeStatus = 'pending' | 'partial' | 'paid' | 'overdue';
export type ResultGrade = 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F';
export type NotificationCategory = 'announcement' | 'homework' | 'attendance' | 'fee' | 'result' | 'event';
export type NotificationPriority = 'normal' | 'important';
export type NotificationAudience = 'all' | 'teachers' | 'parents' | 'students';

export type AppSection =
  | 'overview'
  | 'students'
  | 'classes'
  | 'users'
  | 'attendance'
  | 'homework'
  | 'fees'
  | 'results'
  | 'notifications';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  role: UserRole;
  phone?: string;
  assignedClassIds?: string[];
  linkedStudentIds?: string[];
  active: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SchoolClass {
  id: string;
  name: string;
  gradeLevel: string;
  section: string;
  room: string;
  academicYear: string;
  teacherId?: string;
  teacherName?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Student {
  id: string;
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
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  classId: string;
  className: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string;
  markedByUid: string;
  markedByName: string;
  parentUid?: string;
  studentUid?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Homework {
  id: string;
  title: string;
  description: string;
  subject: string;
  classId: string;
  className: string;
  dueDate: string;
  maxMarks: number;
  teacherId: string;
  teacherName: string;
  status: HomeworkStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  homeworkTitle: string;
  subject: string;
  studentId: string;
  studentName: string;
  classId: string;
  parentUid?: string;
  studentUid?: string;
  answerText: string;
  linkUrl?: string;
  status: SubmissionStatus;
  marksAwarded?: number;
  feedback?: string;
  submittedAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FeeInvoice {
  id: string;
  invoiceNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  classId: string;
  className: string;
  parentUid?: string;
  studentUid?: string;
  title: string;
  term: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: FeeStatus;
  paymentMethod?: string;
  receiptRef?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ExamResult {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  classId: string;
  className: string;
  parentUid?: string;
  studentUid?: string;
  examName: string;
  term: string;
  subject: string;
  marksObtained: number;
  maxMarks: number;
  grade: ResultGrade;
  remarks?: string;
  published: boolean;
  teacherId: string;
  teacherName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  audience: NotificationAudience;
  classId?: string;
  authorId: string;
  authorName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export const ADMIN_EMAIL = 'ankitrazaop06@gmail.com';
