import type { Grade, Subject, UserProfile } from '@/lib/types'
import { computeWeightedAverage, getMention } from '@/lib/utils/grade'

export interface StudentStat {
  student: UserProfile
  average: number
  mention: string
  gradeCount: number
}

export interface SubjectStat {
  subject:       Subject
  average:       number
  passRate:      number   // % >= 10
  highestGrade:  number | null
  lowestGrade:   number | null
}

export interface ClassStats {
  studentStats: StudentStat[]
  subjectStats: SubjectStat[]
  classAverage: number
  passRate:     number   // % d'étudiants avec moyenne >= 10
}

export function computeClassStats(
  students: UserProfile[],
  grades:   Grade[],
  subjects: Subject[]
): ClassStats {

  const studentStats: StudentStat[] = students.map(student => {
    const studentGrades = grades.filter(g => g.studentId === student.uid)
    const average       = computeWeightedAverage(studentGrades, subjects)
    return {
      student,
      average,
      mention:    getMention(average),
      gradeCount: studentGrades.filter(g => g.value !== null).length,
    }
  })

  const subjectStats: SubjectStat[] = subjects.map(subject => {
    const subjectGrades = grades.filter(
      g => g.subjectId === subject.id && g.value !== null
    )
    const values = subjectGrades.map(g => g.value as number)

    const average      = values.length > 0
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100
      : 0
    const passRate     = values.length > 0
      ? Math.round((values.filter(v => v >= 10).length / values.length) * 100)
      : 0
    const highestGrade = values.length > 0 ? Math.max(...values) : null
    const lowestGrade  = values.length > 0 ? Math.min(...values) : null

    return { subject, average, passRate, highestGrade, lowestGrade }
  })

  const classAverage = studentStats.length > 0
    ? Math.round(
        (studentStats.reduce((a, b) => a + b.average, 0) / studentStats.length) * 100
      ) / 100
    : 0

  const passRate = studentStats.length > 0
    ? Math.round(
        (studentStats.filter(s => s.average >= 10).length / studentStats.length) * 100
      )
    : 0

  return { studentStats, subjectStats, classAverage, passRate }
}

export default computeClassStats
