import React from 'react'
import Events from './Events'

const Home = () => {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-6">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 px-6 py-8 sm:px-10">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            EventHub Home Page
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-400">
            Discover upcoming events and book your spot.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        <Events />
      </section>
    </main>
  )
}

export default Home