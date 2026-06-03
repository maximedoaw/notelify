import type { Grade, Subject } from '@/lib/types'

export function getGradeColor(value: number | null): string {
  if (value === null) return 'text-stone-400'
  if (value >= 14) return 'text-sage-600 font-medium'
  if (value >= 10) return 'text-stone-700'
  if (value >= 8) return 'text-amber-600'
  return 'text-red-600'
}

export function computeWeightedAverage(grades: Grade[], subjects: Subject[]): number {
  let totalCoeff = 0
  let weightedSum = 0

  for (const grade of grades) {
    if (grade.value === null) continue
    const subject = subjects.find(s => s.id === (grade as any).subjectId)
    if (!subject) continue
    weightedSum += grade.value * subject.coefficient
    totalCoeff += subject.coefficient
  }

  return totalCoeff > 0 ? Math.round((weightedSum / totalCoeff) * 100) / 100 : 0
}

export function getMention(avg: number): string {
  if (avg >= 16) return 'Très bien'
  if (avg >= 14) return 'Bien'
  if (avg >= 12) return 'Assez bien'
  if (avg >= 10) return 'Passable'
  return 'Insuffisant'
}

export function getMentionColor(avg: number): string {
  if (avg >= 14) return 'text-sage-600'
  if (avg >= 10) return 'text-stone-700'
  if (avg >= 8) return 'text-amber-600'
  return 'text-red-600'
}

export default { getGradeColor, computeWeightedAverage, getMention, getMentionColor }
