import type { Subject } from '@/lib/types'

export const EVALUATION_TYPE_LABELS: Record<string, string> = {
  devoir: 'Devoir',
  examen: 'Examen',
  tp: 'TP',
  projet: 'Projet',
}

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'subj-01', name: 'Mathématiques', code: 'MATH', classId: 'class-1', coefficient: 1, teacherId: '' },
  { id: 'subj-02', name: 'Physique', code: 'PHYS', classId: 'class-1', coefficient: 1, teacherId: '' },
  { id: 'subj-03', name: 'Chimie', code: 'CHIM', classId: 'class-1', coefficient: 1, teacherId: '' },
  { id: 'subj-04', name: 'SVT', code: 'SVT', classId: 'class-1', coefficient: 1, teacherId: '' },
  { id: 'subj-05', name: 'Histoire', code: 'HIST', classId: 'class-2', coefficient: 1, teacherId: '' },
  { id: 'subj-06', name: 'Géographie', code: 'GEO', classId: 'class-2', coefficient: 1, teacherId: '' },
  { id: 'subj-07', name: 'Français', code: 'FR', classId: 'class-2', coefficient: 1, teacherId: '' },
  { id: 'subj-08', name: 'Anglais', code: 'EN', classId: 'class-2', coefficient: 1, teacherId: '' },
  { id: 'subj-09', name: 'Espagnol', code: 'ES', classId: 'class-2', coefficient: 1, teacherId: '' },
  { id: 'subj-10', name: 'Allemand', code: 'DE', classId: 'class-2', coefficient: 1, teacherId: '' },
  { id: 'subj-11', name: 'Informatique', code: 'INFO', classId: 'class-3', coefficient: 1, teacherId: '' },
  { id: 'subj-12', name: 'Technologie', code: 'TECH', classId: 'class-3', coefficient: 1, teacherId: '' },
  { id: 'subj-13', name: 'Arts plastiques', code: 'ART', classId: 'class-3', coefficient: 1, teacherId: '' },
  { id: 'subj-14', name: 'Musique', code: 'MUS', classId: 'class-3', coefficient: 1, teacherId: '' },
  { id: 'subj-15', name: 'EPS', code: 'EPS', classId: 'class-4', coefficient: 1, teacherId: '' },
  { id: 'subj-16', name: 'Philosophie', code: 'PHIL', classId: 'class-4', coefficient: 1, teacherId: '' },
  { id: 'subj-17', name: 'Économie', code: 'ECO', classId: 'class-4', coefficient: 1, teacherId: '' },
  { id: 'subj-18', name: 'Gestion', code: 'GEST', classId: 'class-4', coefficient: 1, teacherId: '' },
  { id: 'subj-19', name: 'Sciences sociales', code: 'SS', classId: 'class-4', coefficient: 1, teacherId: '' },
  { id: 'subj-20', name: 'Latin', code: 'LAT', classId: 'class-5', coefficient: 1, teacherId: '' },
]

export function resolveSubjects(subjects?: Subject[]) {
  return subjects && subjects.length > 0 ? subjects : DEFAULT_SUBJECTS
}

export function getSubjectName(subjectId: string, subjects?: Subject[]) {
  return resolveSubjects(subjects).find(s => s.id === subjectId)?.name ?? subjectId
}
