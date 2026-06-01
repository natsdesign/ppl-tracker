import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useProfile } from '../hooks/useProfile'
import { usePrograms } from '../hooks/usePrograms'
import { useWeighIns } from '../hooks/useWeighIns'

const BLOCKS = ['push', 'pull', 'legs']
const TYPES = ['force', 'hypertrophie']
const BLOCK_LABELS = { push: 'Push', pull: 'Pull', legs: 'Legs' }
const TYPE_LABELS = { force: 'Force', hypertrophie: 'Hypertrophie' }

export default function ProfilPage() {
  const { user } = useAuth()
  const { profile, updateProfile } = useProfile()
  const { programs, loading, createProgram, deleteProgram, addExercise, deleteExercise } = usePrograms()
  const { latest: latestWeigh, addWeighIn } = useWeighIns()

  const [tab, setTab] = useState('programs') // 'programs' | 'settings' | 'weight'
  const [showNewProgram, setShowNewProgram] = useState(false)
  const [expandedProgram, setExpandedProgram] = useState(null)

  // New program form
  const [newProgramName, setNewProgramName] = useState('')
  const [newProgramType, setNewProgramType] = useState('force')
  const [newProgramBlock, setNewProgramBlock] = useState('push')
  const [creatingProgram, setCreatingProgram] = useState(false)

  // New exercise form
  const [newExerciseName, setNewExerciseName] = useState('')
  const [newExerciseMuscle, setNewExerciseMuscle] = useState('')

  // Weigh-in
  const [newWeight, setNewWeight] = useState('')
  const [savingWeight, setSavingWeight] = useState(false)

  // Profile settings
  const [pseudo, setPseudo] = useState(profile?.pseudo ?? '')
  const [restSecs, setRestSecs] = useState(String(profile?.rest_seconds ?? 90))
  const [savingProfile, setSavingProfile] = useState(false)

  async function handleCreateProgram() {
    if (!newProgramName.trim()) return
    setCreatingProgram(true)
    await createProgram({ name: newProgramName.trim(), type: newProgramType, ppl_block: newProgramBlock })
    setNewProgramName('')
    setCreatingProgram(false)
    setShowNewProgram(false)
  }

  async function handleAddExercise(programId) {
    if (!newExerciseName.trim()) return
    const program = programs.find(p => p.id === programId)
    const order_index = (program?.exercises?.length ?? 0)
    await addExercise(programId, {
      name: newExerciseName.trim(),
      muscle_group: newExerciseMuscle.trim(),
      order_index,
    })
    setNewExerciseName('')
    setNewExerciseMuscle('')
  }

  async function handleSaveProfile() {
    setSavingProfile(true)
    await updateProfile({ pseudo: pseudo.trim(), rest_seconds: parseInt(restSecs) || 90 })
    setSavingProfile(false)
  }

  async function handleWeighIn() {
    if (!newWeight) return
    setSavingWeight(true)
    await addWeighIn(parseFloat(newWeight))
    setNewWeight('')
    setSavingWeight(false)
  }

  return (
    <div className="px-4 pt-12 pb-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">Profil</h1>
        <button
          onClick={() => supabase.auth.signOut()}
          className="text-sm text-slate-500 hover:text-slate-300 transition-colors"
        >
          Déconnexion
        </button>
      </div>

      {/* User info */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-4 flex items-center gap-3">
        <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
          {(profile?.pseudo || user?.email || '?')[0].toUpperCase()}
        </div>
        <div>
          <p className="text-white font-semibold">{profile?.pseudo || '—'}</p>
          <p className="text-slate-500 text-sm">{user?.email}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-900 rounded-xl p-1 mb-5">
        {[
          { key: 'programs', label: 'Programmes' },
          { key: 'weight', label: 'Pesée' },
          { key: 'settings', label: 'Réglages' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === t.key ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Programs ── */}
      {tab === 'programs' && (
        <div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="h-16 bg-slate-900 rounded-2xl animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {programs.map(p => (
                <div key={p.id} className="bg-slate-900 rounded-2xl overflow-hidden">
                  <button
                    onClick={() => setExpandedProgram(expandedProgram === p.id ? null : p.id)}
                    className="w-full text-left px-4 py-3 flex justify-between items-center"
                  >
                    <div>
                      <p className="text-white font-semibold">{p.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {BLOCK_LABELS[p.ppl_block]} · {TYPE_LABELS[p.type]} · {p.exercises?.length ?? 0} exercices
                      </p>
                    </div>
                    <svg
                      className={`w-5 h-5 text-slate-600 transition-transform ${expandedProgram === p.id ? 'rotate-90' : ''}`}
                      fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>

                  {expandedProgram === p.id && (
                    <div className="border-t border-slate-800 px-4 pb-4 pt-3">
                      {/* Exercises list */}
                      <div className="space-y-2 mb-3">
                        {[...(p.exercises ?? [])].sort((a, b) => a.order_index - b.order_index).map(ex => (
                          <div key={ex.id} className="flex justify-between items-center">
                            <div>
                              <p className="text-slate-200 text-sm">{ex.name}</p>
                              {ex.muscle_group && <p className="text-xs text-slate-600">{ex.muscle_group}</p>}
                            </div>
                            <button
                              onClick={() => deleteExercise(ex.id)}
                              className="text-red-500/60 hover:text-red-400 p-1"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Add exercise */}
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Nom de l'exercice"
                          value={newExerciseName}
                          onChange={e => setNewExerciseName(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleAddExercise(p.id)}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Groupe musculaire (optionnel)"
                            value={newExerciseMuscle}
                            onChange={e => setNewExerciseMuscle(e.target.value)}
                            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                          />
                          <button
                            onClick={() => handleAddExercise(p.id)}
                            disabled={!newExerciseName.trim()}
                            className="bg-indigo-600 disabled:bg-slate-700 text-white px-4 rounded-xl text-sm font-semibold"
                          >
                            Ajouter
                          </button>
                        </div>
                      </div>

                      {/* Delete program */}
                      <button
                        onClick={() => deleteProgram(p.id)}
                        className="mt-4 text-xs text-red-500/60 hover:text-red-400"
                      >
                        Supprimer ce programme
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {/* New program */}
              {showNewProgram ? (
                <div className="bg-slate-900 rounded-2xl p-4 space-y-3">
                  <input
                    type="text"
                    placeholder="Nom du programme (ex: Push Force)"
                    value={newProgramName}
                    onChange={e => setNewProgramName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                  <div className="flex gap-2">
                    {TYPES.map(t => (
                      <button
                        key={t}
                        onClick={() => setNewProgramType(t)}
                        className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                          newProgramType === t
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-700 text-slate-400'
                        }`}
                      >
                        {TYPE_LABELS[t]}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    {BLOCKS.map(b => (
                      <button
                        key={b}
                        onClick={() => setNewProgramBlock(b)}
                        className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                          newProgramBlock === b
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-700 text-slate-400'
                        }`}
                      >
                        {BLOCK_LABELS[b]}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowNewProgram(false)}
                      className="flex-1 bg-slate-800 text-slate-300 py-2.5 rounded-xl text-sm"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleCreateProgram}
                      disabled={creatingProgram || !newProgramName.trim()}
                      className="flex-1 bg-indigo-600 disabled:opacity-50 text-white py-2.5 rounded-xl text-sm font-semibold"
                    >
                      {creatingProgram ? '...' : 'Créer'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowNewProgram(true)}
                  className="w-full border-2 border-dashed border-slate-800 hover:border-indigo-600 text-slate-500 hover:text-indigo-400 rounded-2xl py-4 text-sm font-semibold transition-colors"
                >
                  + Nouveau programme
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Weight ── */}
      {tab === 'weight' && (
        <div>
          {latestWeigh && (
            <div className="bg-slate-900 rounded-2xl p-4 mb-4 text-center">
              <p className="text-4xl font-bold text-white mb-1">{latestWeigh.weight_kg} kg</p>
              <p className="text-slate-500 text-sm">
                {new Date(latestWeigh.date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
            </div>
          )}

          <div className="bg-slate-900 rounded-2xl p-4">
            <p className="text-sm font-semibold text-slate-300 mb-3">Enregistrer ma pesée</p>
            <div className="flex gap-3">
              <input
                type="number"
                inputMode="decimal"
                placeholder="Ex: 78.5"
                value={newWeight}
                onChange={e => setNewWeight(e.target.value)}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-3 text-white text-center text-xl font-bold placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleWeighIn}
                disabled={!newWeight || savingWeight}
                className="bg-indigo-600 disabled:opacity-50 text-white px-5 rounded-xl font-semibold text-sm"
              >
                {savingWeight ? '...' : 'Sauver'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Settings ── */}
      {tab === 'settings' && (
        <div className="space-y-4">
          <div className="bg-slate-900 rounded-2xl p-4 space-y-4">
            <div>
              <label className="text-xs text-slate-500 uppercase tracking-wider block mb-1.5">Pseudo</label>
              <input
                type="text"
                value={pseudo}
                onChange={e => setPseudo(e.target.value)}
                onBlur={() => setPseudo(p => p || (profile?.pseudo ?? ''))}
                placeholder="ton_pseudo"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 uppercase tracking-wider block mb-1.5">
                Timer repos (secondes)
              </label>
              <div className="flex gap-2">
                {[60, 90, 120, 180].map(s => (
                  <button
                    key={s}
                    onClick={() => setRestSecs(String(s))}
                    className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                      restSecs === String(s)
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleSaveProfile}
              disabled={savingProfile}
              className="w-full bg-indigo-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl"
            >
              {savingProfile ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
