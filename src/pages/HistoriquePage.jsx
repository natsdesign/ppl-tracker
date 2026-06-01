import { useEffect, useState } from 'react'
import { useSessions } from '../hooks/useSessions'

const BLOCK_LABELS = { push: 'Push', pull: 'Pull', legs: 'Legs' }
const TYPE_LABELS = { force: 'Force', hypertrophie: 'Hyper' }
const TYPE_BG = {
  force: 'bg-orange-500/15 text-orange-300',
  hypertrophie: 'bg-violet-500/15 text-violet-300',
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

function groupByMonth(sessions) {
  const groups = {}
  for (const s of sessions) {
    const key = s.date.slice(0, 7) // YYYY-MM
    if (!groups[key]) groups[key] = []
    groups[key].push(s)
  }
  return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a))
}

function monthLabel(key) {
  const [y, m] = key.split('-')
  return new Date(+y, +m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

export default function HistoriquePage() {
  const { sessions, loading, getSessionDetail, deleteSession } = useSessions()
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  async function openDetail(sessionId) {
    setSelectedId(sessionId)
    setLoadingDetail(true)
    const result = await getSessionDetail(sessionId)
    setDetail(result)
    setLoadingDetail(false)
  }

  function closeDetail() {
    setSelectedId(null)
    setDetail(null)
  }

  if (selectedId) {
    return <SessionDetail
      detail={detail}
      loading={loadingDetail}
      onClose={closeDetail}
      onDelete={async () => {
        await deleteSession(selectedId)
        closeDetail()
      }}
    />
  }

  const groups = groupByMonth(sessions)

  return (
    <div className="px-4 pt-12 pb-4">
      <h1 className="text-2xl font-bold text-white mb-6">Historique</h1>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-20 bg-slate-900 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-slate-300 font-semibold">Aucune séance encore</p>
          <p className="text-slate-500 text-sm mt-1">Lance ta première séance !</p>
        </div>
      ) : (
        groups.map(([monthKey, monthSessions]) => (
          <div key={monthKey} className="mb-6">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-1">
              {monthLabel(monthKey)}
            </h2>
            <div className="space-y-2">
              {monthSessions.map(s => (
                <button
                  key={s.session_id}
                  onClick={() => openDetail(s.session_id)}
                  className="w-full text-left bg-slate-900 rounded-2xl p-4 active:bg-slate-800 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {s.ppl_block && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_BG[s.program_type] ?? 'bg-slate-700 text-slate-400'}`}>
                            {BLOCK_LABELS[s.ppl_block]}
                          </span>
                        )}
                        {s.program_type && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_BG[s.program_type] ?? 'bg-slate-700 text-slate-400'}`}>
                            {TYPE_LABELS[s.program_type]}
                          </span>
                        )}
                      </div>
                      <p className="text-white font-semibold text-sm truncate">
                        {s.program_name ?? 'Séance libre'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 capitalize">{formatDate(s.date)}</p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      {s.duration_minutes && (
                        <p className="text-sm text-slate-300 font-mono">{s.duration_minutes} min</p>
                      )}
                      <p className="text-xs text-slate-500 mt-0.5">{Math.round(s.total_volume_kg)} kg</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

function SessionDetail({ detail, loading, onClose, onDelete }) {
  const [confirming, setConfirming] = useState(false)

  if (loading || !detail) {
    return (
      <div className="px-4 pt-12">
        <button onClick={onClose} className="text-slate-400 mb-6 flex items-center gap-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Retour
        </button>
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-slate-900 rounded-2xl animate-pulse" />)}
        </div>
      </div>
    )
  }

  const { session, sets } = detail
  const exerciseGroups = {}
  for (const s of sets) {
    if (!exerciseGroups[s.exercise_name]) exerciseGroups[s.exercise_name] = []
    exerciseGroups[s.exercise_name].push(s)
  }

  const totalVolume = sets.reduce((acc, s) => acc + s.reps * s.weight_kg, 0)

  return (
    <div className="px-4 pt-12 pb-6">
      <button onClick={onClose} className="text-slate-400 mb-4 flex items-center gap-1">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Historique
      </button>

      <div className="mb-6">
        <h1 className="text-xl font-bold text-white">{session?.programs?.name ?? 'Séance libre'}</h1>
        <p className="text-slate-400 text-sm mt-0.5 capitalize">
          {session?.date ? formatDate(session.date) : ''}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-slate-900 rounded-2xl p-3 text-center">
          <p className="text-lg font-bold text-indigo-400">{session?.duration_minutes ?? '—'}</p>
          <p className="text-xs text-slate-500">min</p>
        </div>
        <div className="bg-slate-900 rounded-2xl p-3 text-center">
          <p className="text-lg font-bold text-indigo-400">{sets.length}</p>
          <p className="text-xs text-slate-500">séries</p>
        </div>
        <div className="bg-slate-900 rounded-2xl p-3 text-center">
          <p className="text-lg font-bold text-indigo-400">{Math.round(totalVolume)}</p>
          <p className="text-xs text-slate-500">kg vol.</p>
        </div>
      </div>

      {/* Exercises */}
      <div className="space-y-3 mb-6">
        {Object.entries(exerciseGroups).map(([name, exSets]) => (
          <div key={name} className="bg-slate-900 rounded-2xl p-4">
            <p className="text-white font-semibold mb-2">{name}</p>
            <div className="space-y-1">
              {exSets.map((s, i) => (
                <div key={s.id} className="flex gap-3 text-sm">
                  <span className="text-slate-600 w-4 font-mono">{i + 1}</span>
                  <span className="text-indigo-400 font-mono font-semibold">{s.weight_kg} kg</span>
                  <span className="text-slate-400">× {s.reps} reps</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Delete */}
      {!confirming ? (
        <button
          onClick={() => setConfirming(true)}
          className="w-full text-red-500 border border-red-900 rounded-xl py-3 text-sm"
        >
          Supprimer cette séance
        </button>
      ) : (
        <div className="bg-red-950 border border-red-900 rounded-xl p-4">
          <p className="text-red-300 text-sm mb-3">Confirmer la suppression ?</p>
          <div className="flex gap-2">
            <button onClick={() => setConfirming(false)} className="flex-1 bg-slate-800 text-slate-300 py-2 rounded-lg text-sm">
              Annuler
            </button>
            <button onClick={onDelete} className="flex-1 bg-red-700 text-white py-2 rounded-lg text-sm font-semibold">
              Supprimer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
