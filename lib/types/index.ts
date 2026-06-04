export type Role = 'dsi' | 'daac' | 'teacher' | 'student'

export interface UserProfile {
  uid:         string
  email:       string
  displayName: string
  role:        Role
  classId?:    string
  active:      boolean
  createdAt:   string
}

export interface Class {
  id:         string
  name:       string
  level:      string
  year:       string
  studentIds: string[]
}

export interface Subject {
  id:          string
  name:        string
  code:        string
  coefficient: number
  classId:     string
  teacherId:   string
}

export type EvaluationStatus = 'draft' | 'open' | 'submitted' | 'validated' | 'rejected'
export type EvaluationType   = 'devoir' | 'examen' | 'tp' | 'projet'

export interface EvaluationQuestionChoice {
  text:    string
  correct: boolean
}

export interface EvaluationQuestion {
  text:    string
  choices: EvaluationQuestionChoice[]
}

export interface Evaluation {
  id:              string
  title:           string
  type:            EvaluationType
  subjectId:       string
  classId:         string
  teacherId:       string
  date:            string
  coefficient:     number
  status:          EvaluationStatus
  createdAt:       string
  rejectedReason?: string
  statement?:      string
  questions?:      EvaluationQuestion[]
}

export type GradeStatus = 'draft' | 'submitted' | 'validated'

export interface GradeHistoryEntry {
  value:     number | null
  changedBy: string
  changedAt: string
  reason?:   string
}

export interface Grade {
  id:           string
  evaluationId: string
  subjectId?:   string
  studentId:    string
  teacherId:    string
  value:        number | null
  comment?:     string
  status:       GradeStatus
  submittedAt?: string
  validatedAt?: string
  history:      GradeHistoryEntry[]
}

export type NotificationType =
  | 'grade_published'
  | 'grade_modified'
  | 'validation_request'
  | 'grade_rejected'

export interface Notification {
  id:        string
  userId:    string
  title:     string
  body:      string
  type:      NotificationType
  read:      boolean
  createdAt: string
  meta?:     Record<string, string>
}
