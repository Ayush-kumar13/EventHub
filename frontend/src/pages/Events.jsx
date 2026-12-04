import React, { useState, useEffect } from 'react'
import api from '../services/api'
import EventCard from '../components/EventCard'

const Events = () => {
    const [events, setEvents] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await api.get('/events')
                setEvents(response.data.events)
            }
            catch (error) {
                console.log(error)
                setError('Unable to fetch events')
            }
            finally {
                setLoading(false)
            }
        }
        fetchEvents()
    }, [])

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 px-4 py-8">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-lg font-medium text-slate-300">Loading events...</h2>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="min-h-screen bg-slate-950 px-4 py-8">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-lg font-medium text-rose-400">{error}</h2>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8">
            <div className="max-w-6xl mx-auto space-y-6">
                <h1 className="text-2xl font-bold text-white">Explore Events</h1>

                {events.length === 0 ? (
                    <div className="max-w-md rounded-xl bg-slate-900 border border-slate-800 p-6 shadow-md">
                        <h2 className="text-lg font-semibold text-white">No events available</h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Check back soon for upcoming events.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-wrap gap-5">
                        {events.map((event) => (
                            <div
                                key={event.id}
                                className="w-full sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] rounded-xl bg-slate-900 border border-slate-800 p-5 text-white shadow-md hover:border-indigo-500/60 transition-colors"
                            >
                                <EventCard event={event} />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Events