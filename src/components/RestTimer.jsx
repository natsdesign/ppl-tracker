import { useEffect, useRef, useState } from 'react'

export default function RestTimer({ active, duration, onDone, onReset }) {
  const [remaining, setRemaining] = useState(duration)
  const intervalRef = useRef(null)

  // Reset and start when active flips on
  useEffect(() => {
    if (active) {
      setRemaining(duration)
      intervalRef.current = setInterval(() => {
        setRemaining(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current)
            onDone?.()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [active, duration])

  const pct = remaining / duration
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60

  if (!active && remaining === 0) return null

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-50 transition-all ${
        active ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      <div className="max-w-lg mx-auto">
        <div className={`mx-4 mt-2 rounded-2xl px-4 py-2.5 flex items-center gap-3 shadow-lg ${
          remaining <= 10 ? 'bg-red-600' : 'bg-indigo-600'
        }`}>
          {/* Progress bar */}
          <div className="flex-1 bg-white/20 rounded-full h-1.5">
            <div
              className="bg-white rounded-full h-1.5 transition-all"
              style={{ width: `${pct * 100}%` }}
            />
          </div>
          <span className="text-white font-bold text-lg tabular-nums min-w-[52px] text-right">
            {mins}:{String(secs).padStart(2, '0')}
          </span>
          <button
            onClick={onReset}
            className="text-white/70 hover:text-white p-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
