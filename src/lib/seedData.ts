import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { todayISO } from './validation';

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysAheadISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function checkIfSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'meta', 'seed'));
    return snap.exists() && snap.data()?.seeded === true;
  } catch {
    return false;
  }
}

/**
 * Seeds a compact, realistic starter dataset for CHILD ACADEMY when explicitly
 * triggered by an Administrator. Guarded by a meta/seed sentinel doc.
 */
export async function seedSampleSchoolData(adminName: string): Promise<'seeded' | 'already_seeded'> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as administrator first.');

  try {
    const sentinel = await getDoc(doc(db, 'meta', 'seed'));
    if (sentinel.exists() && sentinel.data()?.seeded === true) {
      return 'already_seeded';
    }

    const batch = writeBatch(db);
    const today = todayISO();
    const yesterday = daysAgoISO(1);

    // 2 Classes
    const classes = [
      {
        id: 'cls-grade-3a',
        name: 'Grade 3 - A',
        gradeLevel: 'Grade 3',
        section: 'A',
        room: 'Room 104',
        academicYear: '2026-2027',
        teacherId: uid,
        teacherName: 'Ms. Elena Carter',
      },
      {
        id: 'cls-grade-5a',
        name: 'Grade 5 - A',
        gradeLevel: 'Grade 5',
        section: 'A',
        room: 'Room 208',
        academicYear: '2026-2027',
        teacherId: uid,
        teacherName: 'Mr. Daniel Brooks',
      },
    ];
    for (const c of classes) {
      batch.set(doc(db, 'classes', c.id), { ...c, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 4 Students
    const students = [
      {
        id: 'stu-ca-101',
        rollNo: 'CA-101',
        fullName: 'Aarav Sharma',
        classId: 'cls-grade-3a',
        className: 'Grade 3 - A',
        dateOfBirth: '2017-04-12',
        guardianName: 'Priya Sharma',
        guardianEmail: 'priya.sharma@example.com',
        guardianPhone: '+1 555-0142',
        parentUid: uid,
        studentUid: uid,
        address: '42 Maple Lane, Oakridge',
        status: 'active',
      },
      {
        id: 'stu-ca-102',
        rollNo: 'CA-102',
        fullName: 'Maya Patel',
        classId: 'cls-grade-3a',
        className: 'Grade 3 - A',
        dateOfBirth: '2017-08-29',
        guardianName: 'Rohan Patel',
        guardianEmail: 'rohan.patel@example.com',
        guardianPhone: '+1 555-0168',
        parentUid: '',
        studentUid: '',
        address: '18 Cedar Court, Oakridge',
        status: 'active',
      },
      {
        id: 'stu-ca-201',
        rollNo: 'CA-201',
        fullName: 'Liam Jenkins',
        classId: 'cls-grade-5a',
        className: 'Grade 5 - A',
        dateOfBirth: '2015-11-05',
        guardianName: 'Claire Jenkins',
        guardianEmail: 'claire.jenkins@example.com',
        guardianPhone: '+1 555-0194',
        parentUid: '',
        studentUid: '',
        address: '77 Willow Drive, Brookside',
        status: 'active',
      },
      {
        id: 'stu-ca-202',
        rollNo: 'CA-202',
        fullName: 'Sofia Rivera',
        classId: 'cls-grade-5a',
        className: 'Grade 5 - A',
        dateOfBirth: '2015-02-19',
        guardianName: 'Miguel Rivera',
        guardianEmail: 'miguel.rivera@example.com',
        guardianPhone: '+1 555-0123',
        parentUid: '',
        studentUid: '',
        address: '91 Birch Street, Brookside',
        status: 'active',
      },
    ];
    for (const s of students) {
      batch.set(doc(db, 'students', s.id), { ...s, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // Attendance records (today + yesterday for sample charts)
    const attendanceSeeds = [
      { s: students[0], date: today, status: 'present', remarks: 'On time' },
      { s: students[1], date: today, status: 'present', remarks: '' },
      { s: students[2], date: today, status: 'late', remarks: 'Bus delayed 10 mins' },
      { s: students[3], date: today, status: 'present', remarks: '' },
      { s: students[0], date: yesterday, status: 'present', remarks: '' },
      { s: students[1], date: yesterday, status: 'absent', remarks: 'Medical leave' },
    ];
    for (const a of attendanceSeeds) {
      const id = `${a.s.id}_${a.date}`;
      batch.set(doc(db, 'attendance', id), {
        id,
        studentId: a.s.id,
        studentName: a.s.fullName,
        rollNo: a.s.rollNo,
        classId: a.s.classId,
        className: a.s.className,
        date: a.date,
        status: a.status,
        remarks: a.remarks,
        markedByUid: uid,
        markedByName: adminName,
        parentUid: a.s.parentUid,
        studentUid: a.s.studentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Homework assignments
    const homeworkSeeds = [
      {
        id: 'hw-fractions-3a',
        title: 'Visual Fractions Worksheet',
        description: 'Shade the fraction circles on pages 24 and 25 of the Math Workbook and solve the five word problems in your notebook.',
        subject: 'Mathematics',
        classId: 'cls-grade-3a',
        className: 'Grade 3 - A',
        dueDate: daysAheadISO(3),
        maxMarks: 25,
        teacherId: uid,
        teacherName: 'Ms. Elena Carter',
        status: 'published',
      },
      {
        id: 'hw-plants-5a',
        title: 'Plant Life Cycle Diagram',
        description: 'Draw and label the stages of flowering plant growth including germination, pollination, and seed dispersal.',
        subject: 'Science',
        classId: 'cls-grade-5a',
        className: 'Grade 5 - A',
        dueDate: daysAheadISO(5),
        maxMarks: 30,
        teacherId: uid,
        teacherName: 'Mr. Daniel Brooks',
        status: 'published',
      },
    ];
    for (const hw of homeworkSeeds) {
      batch.set(doc(db, 'homework', hw.id), { ...hw, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // Fee invoices
    const feeSeeds = [
      {
        id: 'fee-inv-1001',
        invoiceNo: 'INV-2026-1001',
        studentId: students[0].id,
        studentName: students[0].fullName,
        rollNo: students[0].rollNo,
        classId: students[0].classId,
        className: students[0].className,
        parentUid: students[0].parentUid,
        studentUid: students[0].studentUid,
        title: 'Term 2 Tuition & Library Fee',
        term: 'Term 2 2026',
        amount: 650,
        paidAmount: 650,
        dueDate: daysAgoISO(5),
        status: 'paid',
        paymentMethod: 'Card',
        receiptRef: 'RCPT-CA901',
      },
      {
        id: 'fee-inv-1002',
        invoiceNo: 'INV-2026-1002',
        studentId: students[1].id,
        studentName: students[1].fullName,
        rollNo: students[1].rollNo,
        classId: students[1].classId,
        className: students[1].className,
        parentUid: students[1].parentUid,
        studentUid: students[1].studentUid,
        title: 'Term 2 Tuition & Library Fee',
        term: 'Term 2 2026',
        amount: 650,
        paidAmount: 300,
        dueDate: daysAheadISO(12),
        status: 'partial',
        paymentMethod: 'Bank Transfer',
        receiptRef: 'RCPT-CA902',
      },
      {
        id: 'fee-inv-1003',
        invoiceNo: 'INV-2026-1003',
        studentId: students[2].id,
        studentName: students[2].fullName,
        rollNo: students[2].rollNo,
        classId: students[2].classId,
        className: students[2].className,
        parentUid: students[2].parentUid,
        studentUid: students[2].studentUid,
        title: 'Science Lab & Sports Fee',
        term: 'Term 2 2026',
        amount: 220,
        paidAmount: 0,
        dueDate: daysAgoISO(3),
        status: 'overdue',
        paymentMethod: '',
        receiptRef: '',
      },
    ];
    for (const f of feeSeeds) {
      batch.set(doc(db, 'fees', f.id), { ...f, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // Exam results
    const resultSeeds = [
      {
        id: 'res-ca101-math',
        studentId: students[0].id,
        studentName: students[0].fullName,
        rollNo: students[0].rollNo,
        classId: students[0].classId,
        className: students[0].className,
        parentUid: students[0].parentUid,
        studentUid: students[0].studentUid,
        examName: 'Mid-Term Assessment',
        term: 'Term 2 2026',
        subject: 'Mathematics',
        marksObtained: 92,
        maxMarks: 100,
        grade: 'A+',
        remarks: 'Excellent problem-solving accuracy.',
        published: true,
        teacherId: uid,
        teacherName: 'Ms. Elena Carter',
      },
      {
        id: 'res-ca101-eng',
        studentId: students[0].id,
        studentName: students[0].fullName,
        rollNo: students[0].rollNo,
        classId: students[0].classId,
        className: students[0].className,
        parentUid: students[0].parentUid,
        studentUid: students[0].studentUid,
        examName: 'Mid-Term Assessment',
        term: 'Term 2 2026',
        subject: 'English Literature',
        marksObtained: 86,
        maxMarks: 100,
        grade: 'A',
        remarks: 'Thoughtful reading comprehension.',
        published: true,
        teacherId: uid,
        teacherName: 'Ms. Elena Carter',
      },
      {
        id: 'res-ca102-math',
        studentId: students[1].id,
        studentName: students[1].fullName,
        rollNo: students[1].rollNo,
        classId: students[1].classId,
        className: students[1].className,
        parentUid: students[1].parentUid,
        studentUid: students[1].studentUid,
        examName: 'Mid-Term Assessment',
        term: 'Term 2 2026',
        subject: 'Mathematics',
        marksObtained: 78,
        maxMarks: 100,
        grade: 'B+',
        remarks: 'Strong progress in geometry exercises.',
        published: true,
        teacherId: uid,
        teacherName: 'Ms. Elena Carter',
      },
      {
        id: 'res-ca201-sci',
        studentId: students[2].id,
        studentName: students[2].fullName,
        rollNo: students[2].rollNo,
        classId: students[2].classId,
        className: students[2].className,
        parentUid: students[2].parentUid,
        studentUid: students[2].studentUid,
        examName: 'Mid-Term Assessment',
        term: 'Term 2 2026',
        subject: 'Science',
        marksObtained: 88,
        maxMarks: 100,
        grade: 'A',
        remarks: 'Curious and thorough lab notes.',
        published: true,
        teacherId: uid,
        teacherName: 'Mr. Daniel Brooks',
      },
    ];
    for (const r of resultSeeds) {
      batch.set(doc(db, 'results', r.id), { ...r, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // Notifications
    const notifSeeds = [
      {
        id: 'ntf-welcome-term2',
        title: 'Winter Art & Science Showcase',
        body: 'Families are warmly invited to visit the main courtyard pavilion this Friday from 2:00 PM to 4:30 PM to explore student projects.',
        category: 'event',
        priority: 'important',
        audience: 'all',
        classId: '',
        authorId: uid,
        authorName: adminName,
      },
      {
        id: 'ntf-ptm-reminder',
        title: 'Parent-Teacher Conference Slots Open',
        body: 'Term 2 feedback sessions are scheduled next Wednesday. Please review published Mid-Term results before meeting your homeroom teacher.',
        category: 'announcement',
        priority: 'normal',
        audience: 'parents',
        classId: '',
        authorId: uid,
        authorName: adminName,
      },
    ];
    for (const n of notifSeeds) {
      batch.set(doc(db, 'notifications', n.id), { ...n, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    batch.set(doc(db, 'meta', 'seed'), {
      seeded: true,
      seededBy: uid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return 'seeded';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/seed');
  }
}
