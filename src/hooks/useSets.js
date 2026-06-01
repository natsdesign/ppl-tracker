import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useSets() {
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)

  async function getLastSetsForExercise(exerciseName, currentSessionId) {
    // Find the most recent session (before this one) that contains this exercise
    const { data: sessions } = await supabase
      .from('sessions')
      .select('id, date')
      .eq('user_id', user.id)
      .neq('id', currentSessionId ?? '00000000-0000-0000-0000-000000000000')
      .order('date', { ascending: false })
      .limit(20)

    if (!sessions?.length) return []

    for (const session of sessions) {
      const { data: sets } = await supabase
        .from('sets')
        .select('*')
        .eq('session_id', session.id)
        .eq('exercise_name', exerciseName)
        .order('set_number', { ascending: true })

      if (sets?.length) return sets
    }
    return []
  }

  async function addSet(sessionId, { exercise_id, exercise_name, set_number, reps, weight_kg, rest_seconds }) {
    setSaving(true)
    const { data, error } = await supabase
      .from('sets')
      .insert({ session_id: sessionId, exercise_id, exercise_name, set_number, reps, weight_kg, rest_seconds })
      .select()
      .single()
    setSaving(false)
    return { data, error }
  }

  async function deleteSet(setId) {
    const { error } = await supabase.from('sets').delete().eq('id', setId)
    return { error }
  }

  async function getSessionSets(sessionId) {
    const { data } = await supabase
      .from('sets')
      .select('*')
      .eq('session_id', sessionId)
      .order('set_number', { ascending: true })
    return data ?? []
  }

  return { saving, addSet, deleteSet, getLastSetsForExercise, getSessionSets }
}
