import BottomNav from './BottomNav'

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-slate-950 max-w-lg mx-auto">
      <main className="pb-20 min-h-screen">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
