import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePrograms } from '../hooks/usePrograms'
import { useSessions } from '../hooks/useSessions'
import { useSets } from '../hooks/useSets'
import { useProfile } from '../hooks/useProfile'
import RestTimer from '../components/RestTimer'
import SessionChronometer from '../components/SessionChronometer'
import ExerciseBlock from '../components/ExerciseBlock'

const BLOCK_LABELS = { push: 'Push', pull: 'Pull', legs: 'Legs' }
const TYPE_LABELS = { force: 'Force 💪', hypertrophie: 'Hypertrophie 🔥' }
const TYPE_COLORS = {
  force: 'border-orange-600 bg-orange-600/10 text-orange-300',
  hypertrophie: 'border-violet-600 bg-violet-600/10 text-violet-300',
}

export default function SeancePage() {
  const navigate = useNavigate()
  const { programs, loading: programsLoading } = usePrograms()
  const { createSession, finishSession } = useSessions()
  const { addSet, getLastSetsForExercise } = useSets()
  const { profile } = useProfile()

  // State machine: 'select' | 'active' | 'done'
  const [phase, setPhase] = useState('select')
  const [selectedProgram, setSelectedProgram] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [sessionStart, setSessionStart] = useState(null)

  // Exercise data enriched with lastSets + currentSets
  const [exercises, setExercises] = useState([])

  // Timer
  const [timerActive, setTimerActive] = useState(false)
  const [timerKey, setTimerKey] = useState(0)
  const restDuration = profile?.rest_seconds ?? 90

  const [finishing, setFinishing] = useState(false)

  // ── Select program ──────────────────────────────────────────
  async function handleSelectProgram(program) {
    setSelectedProgram(program)

    // Create DB session
    const { data: session, error } = await createSession(program.id)
    if (error) { alert('Erreur création séance'); return }
    setSessionId(session.id)
    setSessionStart(Date.now())

    // Load exercises + last sets
    const sorted = [...(program.exercises ?? [])].sort((a, b) => a.order_index - b.order_index)
    const enriched = await Promise.all(sorted.map(async ex => {
      const lastSets = await getLastSetsForExercise(ex.name, session.id)
      return { ...ex, lastSets, currentSets: [], restSeconds: restDuration }
    }))
    setExercises(enriched)
    setPhase('active')
  }

  // ── Add a set ───────────────────────────────────────────────
  const handleSetAdded = useCallback(async (setData, exerciseId) => {
    await addSet(sessionId, setData)
    setExercises(prev => prev.map(ex =>
      ex.id === exerciseId
        ? { ...ex, currentSets: [...ex.currentSets, { ...setData, id: Date.now() }] }
        : ex
    ))
  }, [sessionId, addSet])

  // ── Timer ───────────────────────────────────────────────────
  function startTimer() {
    setTimerKey(k => k + 1)
    setTimerActive(true)
  }

  function stopTimer() {
    setTimerActive(false)
  }

  // ── Finish session ──────────────────────────────────────────
  async function handleFinish() {
    setFinishing(true)
    const durationMinutes = Math.round((Date.now() - sessionStart) / 60000)
    await finishSession(sessionId, durationMinutes, '')
    setPhase('done')
    setFinishing(false)
    stopTimer()
  }

  // ── Phase: select program ───────────────────────────────────
  if (phase === 'select') {
    return (
      <div className="px-4 pt-12 pb-4">
        <h1 className="text-2xl font-bold text-white mb-1">Séance</h1>
        <p className="text-slate-400 text-sm mb-6">Choisis ton programme</p>

        {programsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-slate-900 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : programs.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">📋</p>
            <p className="text-slate-300 font-semibold mb-1">Aucun programme</p>
            <p className="text-slate-500 text-sm mb-4">Crée ton programme dans le profil d'abord</p>
            <button
              onClick={() => navigate('/profil')}
              className="bg-indigo-600 text-white rounded-xl px-6 py-2.5 font-semibold"
            >
              Créer un programme
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {programs.map(p => (
              <button
                key={p.id}
                onClick={() => handleSelectProgram(p)}
                className={`w-full text-left border rounded-2xl p-4 transition-all active:scale-98 ${TYPE_COLORS[p.type] ?? 'border-slate-700 bg-slate-900 text-white'}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-base">{p.name}</p>
                    <p className="text-xs opacity-70 mt-0.5">
                      {BLOCK_LABELS[p.ppl_block]} · {TYPE_LABELS[p.type]} · {(p.exercises?.length ?? 0)} exercices
                    </p>
                  </div>
                  <svg className="w-5 h-5 opacity-50 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── Phase: done ─────────────────────────────────────────────
  if (phase === 'done') {
    const totalSets = exercises.reduce((acc, ex) => acc + ex.currentSets.length, 0)
    const totalVolume = exercises.reduce((acc, ex) =>
      acc + ex.currentSets.reduce((a, s) => a + s.reps * s.weight_kg, 0), 0
    )
    const durationMin = Math.round((Date.now() - sessionStart) / 60000)

    return (
      <div className="px-4 pt-12 pb-4 flex flex-col items-center text-center">
        <div className="text-6xl mb-4">🏆</div>
        <h1 className="text-2xl font-bold text-white mb-2">Séance terminée !</h1>
        <p className="text-slate-400 mb-8">{selectedProgram?.name}</p>

        <div className="grid grid-cols-3 gap-3 w-full mb-8">
          <div className="bg-slate-900 rounded-2xl p-4">
            <p className="text-2xl font-bold text-indigo-400">{durationMin}</p>
            <p className="text-xs text-slate-500 mt-1">minutes</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-4">
            <p className="text-2xl font-bold text-indigo-400">{totalSets}</p>
            <p className="text-xs text-slate-500 mt-1">séries</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-4">
            <p className="text-2xl font-bold text-indigo-400">{Math.round(totalVolume)}</p>
            <p className="text-xs text-slate-500 mt-1">kg vol.</p>
          </div>
        </div>

        <button
          onClick={() => navigate('/')}
          className="w-full bg-indigo-600 text-white font-bold py-4 rounded-2xl text-lg"
        >
          Retour à l'accueil
        </button>
      </div>
    )
  }

  // ── Phase: active session ───────────────────────────────────
  return (
    <div className="relative">
      <RestTimer
        key={timerKey}
        active={timerActive}
        duration={restDuration}
        onDone={stopTimer}
        onReset={stopTimer}
      />

      {/* Header with chrono */}
      <div className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur border-b border-slate-800 px-4 py-3">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider">{selectedProgram?.name}</p>
            <SessionChronometer startTime={sessionStart} />
          </div>
          <button
            onClick={handleFinish}
            disabled={finishing}
            className="bg-green-600 hover:bg-green-500 active:bg-green-700 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
          >
            {finishing ? '...' : 'Terminer ✓'}
          </button>
        </div>
      </div>

      {/* Exercises */}
      <div className="px-4 pt-4 pb-6">
        {exercises.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-slate-500">Ce programme n'a pas d'exercices.</p>
            <p className="text-slate-600 text-sm mt-1">Ajoute-en dans le Profil.</p>
          </div>
        ) : (
          exercises.map(ex => (
            <ExerciseBlock
              key={ex.id}
              exercise={ex}
              sessionId={sessionId}
              onSetAdded={handleSetAdded}
              onTimerStart={startTimer}
            />
          ))
        )}

        <button
          onClick={handleFinish}
          disabled={finishing}
          className="w-full mt-4 bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white font-bold py-4 rounded-2xl text-lg transition-colors"
        >
          {finishing ? 'Enregistrement...' : '✓ Terminer la séance'}
        </button>
      </div>
    </div>
  )
}
