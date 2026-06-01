import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useProfile } from '../hooks/useProfile'
import { useSessions } from '../hooks/useSessions'
import { useWeighIns } from '../hooks/useWeighIns'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
}

function getWeekStreak(sessions) {
  const today = new Date()
  const dayOfWeek = today.getDay() // 0=Sun
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek)
    d.setDate(startOfWeek.getDate() + i)
    return d.toISOString().slice(0, 10)
  })

  const sessionDates = new Set(sessions.map(s => s.date))
  return days.map(d => ({ date: d, done: sessionDates.has(d) }))
}

const BLOCK_LABELS = { push: 'Push', pull: 'Pull', legs: 'Legs' }
const TYPE_LABELS = { force: 'Force', hypertrophie: 'Hyper' }
const TYPE_COLORS = {
  force: 'bg-orange-500/20 text-orange-300 border-orange-800',
  hypertrophie: 'bg-violet-500/20 text-violet-300 border-violet-800',
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { profile } = useProfile()
  const { sessions, loading } = useSessions()
  const { latest: latestWeigh } = useWeighIns()

  const lastSession = sessions[0]
  const weekDays = getWeekStreak(sessions)
  const doneDays = weekDays.filter(d => d.done).length

  const pseudo = profile?.pseudo || user?.email?.split('@')[0] || 'Athlète'

  return (
    <div className="px-4 pt-12 pb-4">
      {/* Header */}
      <div className="mb-8">
        <p className="text-slate-400 text-sm">Salut,</p>
        <h1 className="text-2xl font-bold text-white">{pseudo} 👋</h1>
      </div>

      {/* Streak de la semaine */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Cette semaine</h2>
          <span className="text-indigo-400 font-bold text-sm">{doneDays}/7 jours</span>
        </div>
        <div className="flex gap-1.5 justify-between">
          {weekDays.map(({ date, done }, i) => {
            const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
            const isToday = date === new Date().toISOString().slice(0, 10)
            return (
              <div key={date} className="flex flex-col items-center gap-1 flex-1">
                <span className="text-xs text-slate-500">{labels[i]}</span>
                <div className={`h-8 w-full rounded-lg flex items-center justify-center transition-all ${
                  done
                    ? 'bg-indigo-600'
                    : isToday
                    ? 'bg-slate-800 ring-2 ring-indigo-500'
                    : 'bg-slate-800'
                }`}>
                  {done && <span className="text-white text-xs">✓</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Poids actuel */}
        <div className="bg-slate-900 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Poids</p>
          {latestWeigh ? (
            <>
              <p className="text-2xl font-bold text-white">{latestWeigh.weight_kg}<span className="text-sm text-slate-400 ml-1">kg</span></p>
              <p className="text-xs text-slate-500 mt-0.5">{formatDate(latestWeigh.date)}</p>
            </>
          ) : (
            <p className="text-slate-500 text-sm mt-1">Pas encore pesé</p>
          )}
        </div>

        {/* Séances total */}
        <div className="bg-slate-900 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Séances</p>
          <p className="text-2xl font-bold text-white">{sessions.length}</p>
          <p className="text-xs text-slate-500 mt-0.5">au total</p>
        </div>
      </div>

      {/* Dernière séance */}
      {!loading && (
        <div className="bg-slate-900 rounded-2xl p-4 mb-6">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">Dernière séance</h2>
          {lastSession ? (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-xs px-2 py-0.5 rounded-full border ${TYPE_COLORS[lastSession.program_type] ?? 'bg-slate-700 text-slate-300 border-slate-600'}`}>
                  {TYPE_LABELS[lastSession.program_type] ?? ''}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full border ${TYPE_COLORS[lastSession.program_type] ?? 'bg-slate-700 text-slate-300 border-slate-600'}`}>
                  {BLOCK_LABELS[lastSession.ppl_block] ?? ''}
                </span>
              </div>
              <p className="text-white font-semibold">{lastSession.program_name ?? 'Séance libre'}</p>
              <div className="flex gap-4 mt-2 text-xs text-slate-400">
                <span>📅 {formatDate(lastSession.date)}</span>
                {lastSession.duration_minutes && <span>⏱ {lastSession.duration_minutes} min</span>}
                <span>💪 {Math.round(lastSession.total_volume_kg)} kg vol.</span>
              </div>
            </div>
          ) : (
            <p className="text-slate-500 text-sm">Pas encore de séance. Lance-toi !</p>
          )}
        </div>
      )}

      {/* CTA */}
      <button
        onClick={() => navigate('/seance')}
        className="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-bold py-4 rounded-2xl text-lg transition-all shadow-lg shadow-indigo-900/40 flex items-center justify-center gap-2"
      >
        <span>🏋️</span>
        Commencer une séance
      </button>
    </div>
  )
}
