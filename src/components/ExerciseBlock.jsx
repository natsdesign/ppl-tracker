import { useEffect, useRef, useState } from 'react'

export default function ExerciseBlock({ exercise, sessionId, onSetAdded, onTimerStart }) {
  const [reps, setReps] = useState('')
  const [weight, setWeight] = useState('')
  const [sets, setSets] = useState([])
  const [lastSets, setLastSets] = useState([])
  const [loadingLast, setLoadingLast] = useState(true)
  const repsRef = useRef(null)

  // Pre-fill weight from last session
  useEffect(() => {
    if (exercise.lastSets?.length) {
      setLastSets(exercise.lastSets)
      setWeight(String(exercise.lastSets[0]?.weight_kg ?? ''))
    }
    setLoadingLast(false)
  }, [exercise.lastSets])

  // Sync current sets from parent
  useEffect(() => {
    setSets(exercise.currentSets ?? [])
  }, [exercise.currentSets])

  async function handleAddSet() {
    const r = parseInt(reps)
    const w = parseFloat(weight)
    if (!r || !w || r <= 0 || w <= 0) return

    const newSet = {
      exercise_id: exercise.id,
      exercise_name: exercise.name,
      set_number: sets.length + 1,
      reps: r,
      weight_kg: w,
      rest_seconds: exercise.restSeconds ?? 90,
    }

    await onSetAdded(newSet, exercise.id)
    setSets(prev => [...prev, { ...newSet, id: Date.now() }])
    setReps('')
    onTimerStart()
    repsRef.current?.focus()
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleAddSet()
  }

  const lastSet = lastSets[sets.length] ?? lastSets[lastSets.length - 1]

  return (
    <div className="bg-slate-900 rounded-2xl overflow-hidden mb-3">
      {/* Exercise header */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-white font-semibold text-base">{exercise.name}</h3>
            {exercise.muscle_group && (
              <span className="text-xs text-slate-500 mt-0.5 block">{exercise.muscle_group}</span>
            )}
          </div>
          <span className="text-xs text-slate-600 bg-slate-800 rounded-lg px-2 py-1">
            {sets.length} série{sets.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Last session hint — UX règle n°1 */}
      <div className="px-4 pb-2">
        {loadingLast ? (
          <div className="h-5 bg-slate-800 rounded animate-pulse w-32" />
        ) : lastSets.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Dernière fois :</span>
            <div className="flex gap-1.5 flex-wrap">
              {lastSets.slice(0, 4).map((s, i) => (
                <span key={i} className="text-xs bg-slate-800 text-slate-400 rounded-md px-1.5 py-0.5 font-mono">
                  {s.weight_kg}kg×{s.reps}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <span className="text-xs text-slate-600 italic">Premier passage</span>
        )}
      </div>

      {/* Current sets */}
      {sets.length > 0 && (
        <div className="px-4 pb-2 space-y-1">
          {sets.map((s, i) => (
            <div key={s.id ?? i} className="flex items-center gap-3 text-sm">
              <span className="text-slate-600 w-5 text-right font-mono">{i + 1}</span>
              <span className="text-indigo-400 font-semibold font-mono">{s.weight_kg} kg</span>
              <span className="text-slate-400">× {s.reps} reps</span>
              {/* Comparison with last */}
              {lastSets[i] && (
                <span className={`ml-auto text-xs font-mono ${
                  s.weight_kg > lastSets[i].weight_kg ? 'text-green-400' :
                  s.weight_kg < lastSets[i].weight_kg ? 'text-red-400' : 'text-slate-600'
                }`}>
                  {s.weight_kg > lastSets[i].weight_kg ? '▲' : s.weight_kg < lastSets[i].weight_kg ? '▼' : '='}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Input row */}
      <div className="px-3 pb-3 pt-1">
        <div className="flex gap-2 items-center">
          {/* Reps */}
          <div className="flex-1">
            <input
              ref={repsRef}
              type="number"
              inputMode="numeric"
              placeholder="Reps"
              value={reps}
              onChange={e => setReps(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-center text-lg font-bold placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
          <span className="text-slate-600 text-sm">×</span>
          {/* Weight */}
          <div className="flex-1">
            <input
              type="number"
              inputMode="decimal"
              placeholder="kg"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-center text-lg font-bold placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
          {/* Add set button */}
          <button
            onClick={handleAddSet}
            disabled={!reps || !weight}
            className="bg-indigo-600 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-xl w-12 h-12 flex items-center justify-center shrink-0 transition-colors active:scale-95"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
