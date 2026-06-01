import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useSessions() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchSessions = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data } = await supabase
      .from('session_volumes')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .limit(50)
    setSessions(data ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => { fetchSessions() }, [fetchSessions])

  async function createSession(programId) {
    const { data, error } = await supabase
      .from('sessions')
      .insert({ user_id: user.id, program_id: programId, date: new Date().toISOString().slice(0, 10) })
      .select()
      .single()
    return { data, error }
  }

  async function finishSession(sessionId, durationMinutes, notes) {
    const { data, error } = await supabase
      .from('sessions')
      .update({ duration_minutes: durationMinutes, notes })
      .eq('id', sessionId)
      .select()
      .single()
    if (!error) await fetchSessions()
    return { data, error }
  }

  async function deleteSession(sessionId) {
    const { error } = await supabase.from('sessions').delete().eq('id', sessionId)
    if (!error) setSessions(s => s.filter(x => x.session_id !== sessionId))
    return { error }
  }

  async function getSessionDetail(sessionId) {
    const [{ data: session }, { data: sets }] = await Promise.all([
      supabase.from('sessions').select('*, programs(name, type, ppl_block)').eq('id', sessionId).single(),
      supabase.from('sets').select('*').eq('session_id', sessionId).order('set_number', { ascending: true }),
    ])
    return { session, sets: sets ?? [] }
  }

  return { sessions, loading, createSession, finishSession, deleteSession, getSessionDetail, refetch: fetchSessions }
}
