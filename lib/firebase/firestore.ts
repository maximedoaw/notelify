import {
  collection,
  query,
  orderBy,
  getDocs,
  doc,
  updateDoc,
  addDoc,
  writeBatch,
  where,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore'
import { deleteDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { UserProfile, Evaluation, Grade } from '@/lib/types'
import type { Class, Subject } from '@/lib/types'
import { getDoc } from 'firebase/firestore'

// Notifications & Validation (DAAC)
export async function createNotification(
  userId: string,
  payload: Omit<any, 'id' | 'userId' | 'read' | 'createdAt'>
): Promise<void> {
  await addDoc(collection(db, COLLECTIONS.NOTIFICATIONS), {
    ...payload,
    userId,
    read: false,
    createdAt: new Date().toISOString(),
  })
}

export async function notifyStudentsGradePublished(evaluationId: string, studentIds: string[]): Promise<void> {
  await Promise.all(
    studentIds.map(uid =>
      createNotification(uid, {
        title: 'Notes disponibles',
        body: 'Vos notes ont été validées et sont consultables.',
        type: 'grade_published',
        meta: { evaluationId },
      })
    )
  )
}

export async function validateEvaluation(evaluationId: string, daacId: string): Promise<void> {
  const batch = writeBatch(db)

  batch.update(doc(db, COLLECTIONS.EVALUATIONS, evaluationId), {
    status: 'validated',
    validatedAt: new Date().toISOString(),
    validatedBy: daacId,
  })

  const gradesSnap = await getDocs(
    query(collection(db, COLLECTIONS.GRADES), where('evaluationId', '==', evaluationId))
  )

  const studentIds: string[] = []
  gradesSnap.docs.forEach(d => {
    batch.update(d.ref, { status: 'validated', validatedAt: new Date().toISOString() })
    studentIds.push(d.data().studentId as string)
  })

  await batch.commit()
  await notifyStudentsGradePublished(evaluationId, studentIds)
}

export async function rejectEvaluation(evaluationId: string, reason: string, teacherId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.EVALUATIONS, evaluationId), {
    status: 'rejected',
    rejectedReason: reason,
    rejectedAt: new Date().toISOString(),
  })

  // notify teacher
  await createNotification(teacherId, {
    title: 'Notes rejetées',
    body: `Motif : ${reason}`,
    type: 'grade_rejected',
    meta: { evaluationId },
  })
}

export async function getPendingEvaluations(): Promise<Evaluation[]> {
  const snap = await getDocs(query(collection(db, COLLECTIONS.EVALUATIONS), where('status', '==', 'submitted')))
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Evaluation))
}

export async function getEvaluationsHistory(): Promise<Evaluation[]> {
  const snap = await getDocs(query(collection(db, COLLECTIONS.EVALUATIONS), where('status', 'in', ['validated', 'rejected'])))
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Evaluation))
}

export async function getEvaluationById(evaluationId: string): Promise<Evaluation | null> {
  const ref = doc(db, COLLECTIONS.EVALUATIONS, evaluationId)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return { id: snap.id, ...(snap.data() as any) } as Evaluation
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const q = query(collection(db, COLLECTIONS.USERS), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ ...(d.data() as any), uid: d.id })) as UserProfile[]
}

export async function setUserActive(uid: string, active: boolean) {
  const ref = doc(db, COLLECTIONS.USERS, uid)
  await updateDoc(ref, { active })
}

// ── Evaluations (teacher) ──────────────────────────────────────────────────

export async function createEvaluation(
  data: Omit<Evaluation, 'id' | 'createdAt' | 'status' | 'teacherId'>,
  teacherId: string
): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTIONS.EVALUATIONS), {
    ...data,
    teacherId,
    status: 'draft',
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getEvaluationsByTeacher(teacherId: string): Promise<Evaluation[]> {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.EVALUATIONS),
      where('teacherId', '==', teacherId)
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Evaluation))
}

export async function deleteEvaluation(evaluationId: string): Promise<void> {
  const ref = doc(db, COLLECTIONS.EVALUATIONS, evaluationId)
  await deleteDoc(ref)
}

export async function updateEvaluation(evaluationId: string, data: Partial<Evaluation>): Promise<void> {
  const ref = doc(db, COLLECTIONS.EVALUATIONS, evaluationId)
  await updateDoc(ref, data)
}

// ── Notes (initialisation) ──────────────────────────────────────────────────

export async function initGradesForEvaluation(
  evaluationId: string,
  classId: string,
  teacherId: string,
  subjectId?: string,
): Promise<void> {
  const studentsSnap = await getDocs(
    query(collection(db, COLLECTIONS.USERS), where('classId', '==', classId))
  )

  const batch = writeBatch(db)
  studentsSnap.docs.forEach(d => {
    const gradeRef = doc(collection(db, COLLECTIONS.GRADES))
    batch.set(gradeRef, {
      evaluationId,
      subjectId: subjectId ?? null,
      studentId: d.id,
      teacherId,
      value: null,
      comment: '',
      status: 'draft',
      history: [],
    } as Partial<Grade>)
  })
  await batch.commit()
}

// ── Notes (lecture) ───────────────────────────────────────────────────────

export async function getValidatedGradesByStudent(studentId: string): Promise<Grade[]> {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.GRADES),
      where('studentId', '==', studentId),
      where('status', '==', 'validated')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Grade))
}

export async function getValidatedGradesByClass(classId: string): Promise<Grade[]> {
  const studentsSnap = await getDocs(
    query(collection(db, COLLECTIONS.USERS), where('classId', '==', classId))
  )
  const studentIds = studentsSnap.docs.map(d => d.id)
  if (studentIds.length === 0) return []

  // Firestore 'in' is limited to 30; split into chunks
  const chunks: string[][] = []
  for (let i = 0; i < studentIds.length; i += 30) {
    chunks.push(studentIds.slice(i, i + 30))
  }

  const results: Grade[] = []
  await Promise.all(
    chunks.map(async chunk => {
      const snap = await getDocs(
        query(
          collection(db, COLLECTIONS.GRADES),
          where('studentId', 'in', chunk),
          where('status', '==', 'validated')
        )
      )
      snap.docs.forEach(d => results.push({ id: d.id, ...(d.data() as any) } as Grade))
    })
  )
  return results
}

export async function getValidatedGradesByTeacher(teacherId: string): Promise<Grade[]> {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.GRADES),
      where('teacherId', '==', teacherId),
      where('status', '==', 'validated')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Grade))
}

export async function getAllSubjects(): Promise<any[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.SUBJECTS))
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))
}

// ── Classes (DAAC) ─────────────────────────────────────────────────────────
export async function createClass(
  data: Omit<Class, 'id' | 'studentIds'>
): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTIONS.CLASSES), {
    ...data,
    studentIds: [],
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getAllClasses(): Promise<Class[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.CLASSES))
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Class))
}

export async function enrollStudent(classId: string, studentId: string): Promise<void> {
  // Use arrayUnion to add the student id to the class studentIds array
  const classRef = doc(db, COLLECTIONS.CLASSES, classId)
  await updateDoc(classRef, { studentIds: arrayUnion(studentId) } as any)
  const userRef = doc(db, COLLECTIONS.USERS, studentId)
  await updateDoc(userRef, { classId })
}

export async function unenrollStudent(classId: string, studentId: string): Promise<void> {
  const classRef = doc(db, COLLECTIONS.CLASSES, classId)
  await updateDoc(classRef, { studentIds: arrayRemove(studentId) } as any)
  const userRef = doc(db, COLLECTIONS.USERS, studentId)
  await updateDoc(userRef, { classId: null })
}

export async function updateClass(classId: string, data: Partial<Class>): Promise<void> {
  const ref = doc(db, COLLECTIONS.CLASSES, classId)
  await updateDoc(ref, data as any)
}

export async function deleteClass(classId: string): Promise<void> {
  // Remove class and clear classId on students
  const snap = await getDocs(query(collection(db, COLLECTIONS.USERS), where('classId', '==', classId)))
  const batch = writeBatch(db)
  batch.delete(doc(db, COLLECTIONS.CLASSES, classId))
  snap.docs.forEach(d => batch.update(d.ref, { classId: null }))
  await batch.commit()
}

// ── Subjects (DAAC) ───────────────────────────────────────────────────────
export async function createSubject(
  data: Omit<Subject, 'id'>
): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTIONS.SUBJECTS), {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getSubjectsByClass(classId: string): Promise<Subject[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.SUBJECTS), where('classId', '==', classId))
  )
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Subject))
}

export async function getSubjectsByTeacher(teacherId: string): Promise<Subject[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.SUBJECTS), where('teacherId', '==', teacherId))
  )
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Subject))
}

export async function updateSubject(subjectId: string, data: Partial<Subject>): Promise<void> {
  const ref = doc(db, COLLECTIONS.SUBJECTS, subjectId)
  await updateDoc(ref, data as any)
}

export async function deleteSubject(subjectId: string): Promise<void> {
  const ref = doc(db, COLLECTIONS.SUBJECTS, subjectId)
  await deleteDoc(ref)
}

export default {
  getAllUsers,
  setUserActive,
  createEvaluation,
  getEvaluationsByTeacher,
  initGradesForEvaluation,
  getValidatedGradesByStudent,
  getValidatedGradesByClass,
  getValidatedGradesByTeacher,
  getAllSubjects,
  createNotification,
  notifyStudentsGradePublished,
  validateEvaluation,
  rejectEvaluation,
  getPendingEvaluations,
  getEvaluationById,
  getEvaluationsHistory,
  updateSubject,
  deleteSubject,
}
