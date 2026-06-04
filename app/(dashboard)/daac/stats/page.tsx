'use client'
import { useState } from 'react'
import { useClassStats } from '@/lib/hooks/useClassStats'
import { useTeacherStats } from '@/lib/hooks/useTeacherStats'
import { StatsCard } from '@/components/stats/StatsCard'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { getMentionColor } from '@/lib/utils/grade'
import { cn } from '@/lib/utils/cn'
import { BarChart3, Users, BookOpen } from 'lucide-react'
import { ChartContainer } from '@/components/ui/chart'
import * as Recharts from 'recharts'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function DAACStatsPage() {
  const classStats = useClassStats()
  const [selectedClassIdx, setSelectedClassIdx] = useState(0)

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('all')
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')
  const teacherStats = useTeacherStats(selectedTeacherId !== 'all' ? selectedTeacherId : undefined, selectedSubjectId)

  if (classStats.loading || (teacherStats.loading && selectedTeacherId !== 'all')) {
    return (
      <div>
        <PageHeader title="Statistiques" subtitle="Chargement des données…" />
        <p className="font-sans text-sm text-stone-400">Calcul en cours…</p>
      </div>
    )
  }

  const cData = classStats.data
  const tData = teacherStats

  return (
    <div className="space-y-6">
      <PageHeader
        title="Statistiques DAAC"
        subtitle="Analyses par classe et par enseignant"
      />

      <Tabs defaultValue="class" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="class" className="gap-2">
            <Users size={16} /> Par Classe
          </TabsTrigger>
          <TabsTrigger value="teacher" className="gap-2">
            <BookOpen size={16} /> Par Enseignant
          </TabsTrigger>
        </TabsList>

        <TabsContent value="class" className="space-y-6">
          {cData.length === 0 ? (
            <EmptyState
              icon={<BarChart3 size={40} />}
              title="Aucune donnée"
              description="Les statistiques apparaîtront dès que des notes seront validées."
            />
          ) : (
            <>
              {cData.length > 1 && (
                <div className="flex gap-2 flex-wrap">
                  {cData.map(({ classe: c }, i) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedClassIdx(i)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg font-sans text-sm transition-colors',
                        i === selectedClassIdx
                          ? 'bg-amber-400 text-white font-medium'
                          : 'bg-white border border-stone-200 text-stone-600 hover:border-amber-200'
                      )}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}

              {cData[selectedClassIdx] && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <StatsCard
                      label="Moyenne de classe"
                      value={`${cData[selectedClassIdx].stats.classAverage.toFixed(2)}/20`}
                      variant={cData[selectedClassIdx].stats.classAverage >= 10 ? 'success' : 'danger'}
                    />
                    <StatsCard
                      label="Taux de réussite"
                      value={`${cData[selectedClassIdx].stats.passRate}%`}
                      sublabel="moyenne ≥ 10"
                      variant={cData[selectedClassIdx].stats.passRate >= 50 ? 'success' : 'warning'}
                    />
                    <StatsCard
                      label="Étudiants"
                      value={cData[selectedClassIdx].stats.studentStats.length}
                      sublabel={`dans ${cData[selectedClassIdx].classe.name}`}
                    />
                    <StatsCard
                      label="Matières"
                      value={cData[selectedClassIdx].stats.subjectStats.length}
                      sublabel="avec notes validées"
                    />
                  </div>

                  {cData[selectedClassIdx].stats.subjectStats.length > 0 && (
                    <div>
                      <h2 className="font-display text-lg font-medium text-stone-800 mb-4">Résultats par matière</h2>
                      <div className="mb-4">
                        <ChartContainer id="subject-averages" config={{ average: { color: '#f59e0b' } }}>
                          <Recharts.BarChart data={cData[selectedClassIdx].stats.subjectStats.map(s => ({ name: s.subject.name, average: s.average }))}>
                            <Recharts.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E5E0" />
                            <Recharts.XAxis dataKey="name" tickLine={false} axisLine={false} />
                            <Recharts.YAxis tickLine={false} axisLine={false} domain={[0, 20]} />
                            <Recharts.Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                            <Recharts.Bar dataKey="average" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                          </Recharts.BarChart>
                        </ChartContainer>
                      </div>
                    </div>
                  )}

                  {cData[selectedClassIdx].stats.studentStats.length > 0 && (
                    <div>
                      <h2 className="font-display text-lg font-medium text-stone-800 mb-4">Classement des étudiants</h2>
                      <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-stone-200 bg-stone-50">
                              {['Rang', 'Étudiant', 'Moyenne', 'Mention', 'Notes saisies'].map(h => (
                                <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {[...cData[selectedClassIdx].stats.studentStats]
                              .sort((a, b) => b.average - a.average)
                              .map(({ student, average, mention, gradeCount }, idx) => (
                                <tr key={student.uid} className="hover:bg-stone-50/50">
                                  <td className="px-4 py-3 font-sans text-sm text-stone-400 w-12">{idx + 1}</td>
                                  <td className="px-4 py-3 font-sans text-sm font-medium text-stone-700">{student.displayName}</td>
                                  <td className={cn('px-4 py-3 font-sans text-sm font-medium', average >= 14 ? 'text-sage-600' : average >= 10 ? 'text-stone-700' : 'text-red-600')}>
                                    {average.toFixed(2)}/20
                                  </td>
                                  <td className={cn('px-4 py-3 font-sans text-sm', getMentionColor(average))}>{mention}</td>
                                  <td className="px-4 py-3 font-sans text-sm text-stone-400">{gradeCount}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="teacher" className="space-y-6">
          <div className="flex gap-4 flex-col sm:flex-row bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
            <div className="flex-1">
              <label className="text-xs font-medium text-stone-500 mb-1.5 block">Enseignant</label>
              <Select value={selectedTeacherId} onValueChange={(v) => { setSelectedTeacherId(v); setSelectedSubjectId('all'); }}>
                <SelectTrigger className="w-full bg-stone-50">
                  <SelectValue placeholder="Sélectionnez un enseignant" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Choisir un enseignant...</SelectItem>
                  {tData.teachers.map(t => (
                    <SelectItem key={t.uid} value={t.uid}>{t.displayName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedTeacherId !== 'all' && (
              <div className="flex-1">
                <label className="text-xs font-medium text-stone-500 mb-1.5 block">Matière</label>
                <Select value={selectedSubjectId} onValueChange={setSelectedSubjectId}>
                  <SelectTrigger className="w-full bg-stone-50">
                    <SelectValue placeholder="Toutes les matières" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les matières</SelectItem>
                    {tData.allSubjects
                      .filter(s => s.teacherId === selectedTeacherId)
                      .map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {selectedTeacherId === 'all' ? (
            <EmptyState
              icon={<Users size={40} />}
              title="Sélectionnez un enseignant"
              description="Choisissez un enseignant pour afficher ses statistiques."
            />
          ) : teacherStats.stats.subjectAverages.length === 0 ? (
            <EmptyState
              icon={<BarChart3 size={40} />}
              title="Aucune donnée"
              description="Cet enseignant n'a aucune note validée correspondant à votre sélection."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 1: Bar Chart (Averages) */}
              <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
                <h3 className="font-display font-medium text-stone-800 mb-4 text-sm">
                  {selectedSubjectId === 'all' ? 'Moyennes par matière' : 'Moyennes par évaluation'}
                </h3>
                <div className="h-64">
                  <ChartContainer id="teacher-averages" config={{ average: { color: '#f59e0b' } }}>
                    <Recharts.BarChart data={teacherStats.stats.subjectAverages}>
                      <Recharts.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E5E0" />
                      <Recharts.XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                      <Recharts.YAxis tickLine={false} axisLine={false} domain={[0, 20]} />
                      <Recharts.Tooltip cursor={{ fill: '#f5f5f4' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                      <Recharts.Bar dataKey="average" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={40} />
                    </Recharts.BarChart>
                  </ChartContainer>
                </div>
              </div>

              {/* Chart 2: Pie Chart (Mentions) */}
              <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
                <h3 className="font-display font-medium text-stone-800 mb-4 text-sm">
                  Répartition des mentions globales
                </h3>
                <div className="h-64">
                  <ChartContainer id="teacher-mentions" config={{ value: { color: '#f59e0b' } }}>
                    <Recharts.PieChart>
                      <Recharts.Pie
                        data={teacherStats.stats.mentionDistribution}
                        cx="50%" cy="50%"
                        innerRadius={60} outerRadius={90}
                        paddingAngle={2}
                        dataKey="value"
                        nameKey="name"
                        stroke="none"
                      >
                        {teacherStats.stats.mentionDistribution.map((entry, index) => (
                          <Recharts.Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Recharts.Pie>
                      <Recharts.Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                      <Recharts.Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                    </Recharts.PieChart>
                  </ChartContainer>
                </div>
              </div>

              {/* Chart 3: Line Chart (Trend) */}
              <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4 lg:col-span-2">
                <h3 className="font-display font-medium text-stone-800 mb-4 text-sm">
                  Évolution chronologique des moyennes
                </h3>
                <div className="h-72">
                  <ChartContainer id="teacher-trend" config={{ average: { color: '#10b981' } }}>
                    <Recharts.LineChart data={teacherStats.stats.evaluationsTrend}>
                      <Recharts.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E5E0" />
                      <Recharts.XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                      <Recharts.YAxis tickLine={false} axisLine={false} domain={[0, 20]} />
                      <Recharts.Tooltip
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        formatter={(value: number, name: string, props: any) => [`${value}/20`, props.payload.name]}
                      />
                      <Recharts.Line type="monotone" dataKey="average" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    </Recharts.LineChart>
                  </ChartContainer>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
