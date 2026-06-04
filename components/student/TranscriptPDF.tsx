// ⚠️ Ce composant doit être chargé dynamiquement avec ssr: false
import {
  Document, Page, Text, View, StyleSheet,
} from '@react-pdf/renderer'
import type { Grade, Subject, UserProfile } from '@/lib/types'
import { computeWeightedAverage, getMention } from '@/lib/utils/grade'

const styles = StyleSheet.create({
  page: {
    padding:    40,
    fontFamily: 'Helvetica',
    fontSize:   10,
    color:      '#1C1917',
  },
  header: {
    marginBottom: 24,
    borderBottom: '1pt solid #E8E5E0',
    paddingBottom: 12,
  },
  title: {
    fontSize:   20,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  subtitle: { fontSize: 10, color: '#A8A29E' },
  sectionTitle: {
    fontSize:    11,
    fontFamily:  'Helvetica-Bold',
    marginTop:   16,
    marginBottom: 8,
    color:       '#57534E',
  },
  row: {
    flexDirection: 'row',
    borderBottom:  '0.5pt solid #F5F4F2',
    paddingVertical: 5,
    alignItems: 'center',
  },
  colSubject: { flex: 3, paddingRight: 8 },
  colGrade:   { flex: 1, textAlign: 'center' },
  colCoeff:   { flex: 1, textAlign: 'center' },
  summary: {
    marginTop:   20,
    padding:     12,
    backgroundColor: '#FAFAF9',
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: { color: '#A8A29E', fontSize: 9 },
  summaryValue: { fontFamily: 'Helvetica-Bold', fontSize: 14, marginTop: 2 },
})

interface TranscriptPDFProps {
  student:  UserProfile
  grades:   Grade[]
  subjects: Subject[]
  year:     string
}

export function TranscriptPDF({ student, grades, subjects, year }: TranscriptPDFProps) {
  const average = computeWeightedAverage(grades, subjects)
  const mention = getMention(average)

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        <View style={styles.header}>
          <Text style={styles.title}>Relevé de notes</Text>
          <Text style={styles.subtitle}>EvalTrack · Année {year}</Text>
          <Text style={{ marginTop: 8, fontFamily: 'Helvetica-Bold' }}>
            {student.displayName}
          </Text>
          <Text style={styles.subtitle}>{student.email}</Text>
        </View>

        <Text style={styles.sectionTitle}>Détail par matière</Text>

        {/* En-têtes */}
        <View style={[styles.row, { backgroundColor: '#F5F4F2' }]}>
          <Text style={[styles.colSubject, { fontFamily: 'Helvetica-Bold' }]}>Matière</Text>
          <Text style={[styles.colGrade,   { fontFamily: 'Helvetica-Bold' }]}>Note</Text>
          <Text style={[styles.colCoeff,   { fontFamily: 'Helvetica-Bold' }]}>Coeff.</Text>
        </View>

        {grades.map(grade => {
          const subject = subjects.find(s => s.id === grade.subjectId)
          return (
            <View key={grade.id} style={styles.row}>
              <Text style={styles.colSubject}>{subject?.name ?? '—'}</Text>
              <Text style={styles.colGrade}>
                {grade.value !== null ? `${grade.value}/20` : 'ABS'}
              </Text>
              <Text style={styles.colCoeff}>{subject?.coefficient ?? '—'}</Text>
            </View>
          )
        })}

        {/* Résumé */}
        <View style={styles.summary}>
          <View>
            <Text style={styles.summaryLabel}>Moyenne générale</Text>
            <Text style={styles.summaryValue}>{average.toFixed(2)}/20</Text>
          </View>
          <View>
            <Text style={styles.summaryLabel}>Mention</Text>
            <Text style={styles.summaryValue}>{mention}</Text>
          </View>
        </View>

        <Text style={{ marginTop: 24, fontSize: 8, color: '#A8A29E' }}>
          Document généré automatiquement — EvalTrack
        </Text>
      </Page>
    </Document>
  )
}
