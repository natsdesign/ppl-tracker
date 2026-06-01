import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useWeighIns() {
  const { user } = useAuth()
  const [weighIns, setWeighIns] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    supabase
      .from('weigh_ins')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        setWeighIns(data ?? [])
        setLoading(false)
      })
  }, [user])

  async function addWeighIn(weight_kg, date = new Date().toISOString().slice(0, 10)) {
    const { data, error } = await supabase
      .from('weigh_ins')
      .upsert({ user_id: user.id, date, weight_kg }, { onConflict: 'user_id,date' })
      .select()
      .single()
    if (!error) setWeighIns(prev => {
      const filtered = prev.filter(w => w.date !== date)
      return [data, ...filtered].sort((a, b) => b.date.localeCompare(a.date))
    })
    return { data, error }
  }

  const latest = weighIns[0] ?? null

  return { weighIns, loading, addWeighIn, latest }
}
