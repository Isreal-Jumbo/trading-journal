function App() {
  return (
    <main className="min-h-screen bg-[#f5f7fa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 py-4 sm:px-8">
          <div aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold text-white">
            TJ
          </div>
          <span className="text-sm font-semibold tracking-tight">Trading Journal</span>
        </div>
      </header>
      <section aria-labelledby="welcome-title" className="mx-auto flex min-h-[calc(100vh-73px)] max-w-7xl items-center px-5 py-16 sm:px-8">
        <div className="max-w-2xl">
          <p className="mb-4 text-sm font-medium text-emerald-700">A clearer view of your trading</p>
          <h1 id="welcome-title" className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Make every trade easier to learn from.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            Record your decisions, review your trading days, and understand your results over time.
          </p>
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 18.5V5.5m0 13h16M7.5 15l3.2-3.4 2.5 2.2 4.8-5.3M15.5 8.5H18v2.5" />
              </svg>
            </div>
            <h2 className="mt-5 text-lg font-semibold tracking-tight">Your journal is ready to take shape</h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">
              Start with an instrument, then log closed trades and review them by date. Your performance summaries will come from your own recorded results.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default App

