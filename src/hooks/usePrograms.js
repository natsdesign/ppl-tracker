import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function usePrograms() {
  const { user } = useAuth()
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    fetchPrograms()
  }, [user])

  async function fetchPrograms() {
    setLoading(true)
    const { data } = await supabase
      .from('programs')
      .select('*, exercises(id, name, muscle_group, order_index)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
    setPrograms(data ?? [])
    setLoading(false)
  }

  async function createProgram({ name, type, ppl_block }) {
    const { data, error } = await supabase
      .from('programs')
      .insert({ user_id: user.id, name, type, ppl_block })
      .select()
      .single()
    if (!error) await fetchPrograms()
    return { data, error }
  }

  async function deleteProgram(id) {
    const { error } = await supabase.from('programs').delete().eq('id', id)
    if (!error) setPrograms(p => p.filter(x => x.id !== id))
    return { error }
  }

  async function addExercise(programId, { name, muscle_group, order_index }) {
    const { data, error } = await supabase
      .from('exercises')
      .insert({ program_id: programId, name, muscle_group, order_index })
      .select()
      .single()
    if (!error) await fetchPrograms()
    return { data, error }
  }

  async function deleteExercise(exerciseId) {
    const { error } = await supabase.from('exercises').delete().eq('id', exerciseId)
    if (!error) await fetchPrograms()
    return { error }
  }

  async function reorderExercises(programId, exercises) {
    const updates = exercises.map((ex, i) => ({ id: ex.id, order_index: i }))
    await Promise.all(updates.map(u =>
      supabase.from('exercises').update({ order_index: u.order_index }).eq('id', u.id)
    ))
    await fetchPrograms()
  }

  return { programs, loading, createProgram, deleteProgram, addExercise, deleteExercise, reorderExercises, refetch: fetchPrograms }
}
