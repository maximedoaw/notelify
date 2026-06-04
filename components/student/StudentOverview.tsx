'use client'
import { useAuth } from '@/providers/AuthProvider'
import { useStudentGrades } from '@/lib/hooks/useStudentGrades'
import { useSubjects } from '@/lib/hooks/useSubjects'
import { computeWeightedAverage, getMention } from '@/lib/utils/grade'
import { useMemo } from 'react'
import { StatsCard } from '@/components/stats/StatsCard'
import { ChartContainer } from '@/components/ui/chart'
import * as Recharts from 'recharts'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BarChart3, LineChart, Hexagon } from 'lucide-react'

export function StudentOverview() {
  const { grades, loading } = useStudentGrades()
  const { subjects } = useSubjects()

  const average = useMemo(() => computeWeightedAverage(grades, subjects), [grades, subjects])
  const mention = getMention(average)
  const validGrades = grades.filter(g => g.value !== null)
  const validGradesCount = validGrades.length

  // Averages by subject
  const subjectAverages = useMemo(() => {
    const map = new Map<string, number[]>()
    validGrades.forEach(g => {
      const sid = g.subjectId ?? 'unknown'
      const arr = map.get(sid) ?? []
      arr.push(g.value as number)
      map.set(sid, arr)
    })
    return Array.from(map.entries()).map(([sid, vals]) => {
      const sub = subjects.find(s => s.id === sid)
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length
      return { subject: sub?.name ?? 'Inconnu', average: Math.round(avg * 100) / 100 }
    })
  }, [validGrades, subjects])

  // Grades over time
  const chronologicalGrades = useMemo(() => {
    return validGrades.map((g, i) => {
      const sub = subjects.find(s => s.id === g.subjectId)
      return {
        name: `Note ${i + 1}`,
        subject: sub?.name ?? 'Inconnu',
        value: g.value
      }
    })
  }, [validGrades, subjects])

  if (loading) {
    return <p className="font-sans text-sm text-stone-400">Chargement de vos statistiques…</p>
  }

  return (
    <div className="space-y-6 mt-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatsCard
          label="Moyenne générale"
          value={validGradesCount > 0 ? `${average.toFixed(2)}/20` : '—'}
          variant={validGradesCount > 0 ? (average >= 10 ? 'success' : 'danger') : 'default'}
        />
        <StatsCard
          label="Mention"
          value={validGradesCount > 0 ? mention : '—'}
        />
        <StatsCard
          label="Notes validées"
          value={validGradesCount}
        />
      </div>

      {validGradesCount > 0 && (
        <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
          <Tabs defaultValue="radar" className="w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="font-display font-medium text-stone-800 text-sm">Visualisation de vos résultats</h3>
              <TabsList>
                <TabsTrigger value="radar" className="gap-2 text-xs">
                  <Hexagon size={14} /> Radar
                </TabsTrigger>
                <TabsTrigger value="bar" className="gap-2 text-xs">
                  <BarChart3 size={14} /> Barres
                </TabsTrigger>
                <TabsTrigger value="line" className="gap-2 text-xs">
                  <LineChart size={14} /> Évolution
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="radar">
              <div className="h-72">
                <ChartContainer id="student-radar" config={{ average: { color: '#f59e0b' } }}>
                  <Recharts.RadarChart data={subjectAverages} outerRadius="80%">
                    <Recharts.PolarGrid stroke="#E8E5E0" />
                    <Recharts.PolarAngleAxis dataKey="subject" tick={{fontSize: 11, fill: '#57534E'}} />
                    <Recharts.PolarRadiusAxis angle={30} domain={[0, 20]} tick={{fontSize: 10}} />
                    <Recharts.Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Recharts.Radar name="Moyenne" dataKey="average" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.5} />
                  </Recharts.RadarChart>
                </ChartContainer>
              </div>
            </TabsContent>

            <TabsContent value="bar">
              <div className="h-72">
                <ChartContainer id="student-bar" config={{ average: { color: '#f59e0b' } }}>
                  <Recharts.BarChart data={subjectAverages}>
                    <Recharts.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E5E0" />
                    <Recharts.XAxis dataKey="subject" tickLine={false} axisLine={false} tick={{fontSize: 11}} />
                    <Recharts.YAxis tickLine={false} axisLine={false} domain={[0, 20]} />
                    <Recharts.Tooltip cursor={{fill: '#f5f5f4'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Recharts.Bar dataKey="average" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={40} />
                  </Recharts.BarChart>
                </ChartContainer>
              </div>
            </TabsContent>

            <TabsContent value="line">
              <div className="h-72">
                <ChartContainer id="student-line" config={{ value: { color: '#10b981' } }}>
                  <Recharts.LineChart data={chronologicalGrades}>
                    <Recharts.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E5E0" />
                    <Recharts.XAxis dataKey="name" tickLine={false} axisLine={false} tick={{fontSize: 11}} />
                    <Recharts.YAxis tickLine={false} axisLine={false} domain={[0, 20]} />
                    <Recharts.Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      formatter={(val: number, name: string, props: any) => [`${val}/20`, props.payload.subject]}
                    />
                    <Recharts.Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  </Recharts.LineChart>
                </ChartContainer>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  )
}
