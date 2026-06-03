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
  serverTimestamp,
} from 'firebase/firestore'
import { deleteDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { UserProfile, Evaluation, Grade } from '@/lib/types'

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
): Promise<void> {
  const studentsSnap = await getDocs(
    query(collection(db, COLLECTIONS.USERS), where('classId', '==', classId))
  )

  const batch = writeBatch(db)
  studentsSnap.docs.forEach(d => {
    const gradeRef = doc(collection(db, COLLECTIONS.GRADES))
    batch.set(gradeRef, {
      evaluationId,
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

export async function getAllSubjects(): Promise<any[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.SUBJECTS))
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))
}

export default {
  getAllUsers,
  setUserActive,
  createEvaluation,
  getEvaluationsByTeacher,
  initGradesForEvaluation,
  getValidatedGradesByStudent,
  getAllSubjects,
}
