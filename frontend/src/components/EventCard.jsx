import React from 'react'
import { Link } from 'react-router-dom'

const EventCard = ({ event }) => {
    return (
        <div className="flex flex-col justify-between h-full gap-4">
            <div className="space-y-2">
                <h2 className="text-xl font-bold text-white">
                    {event.title}
                </h2>

                <p className="text-sm text-slate-400 leading-relaxed">
                    {event.description}
                </p>

                <div className="pt-2 space-y-1 text-sm text-slate-300">
                    <p>
                        <span className="font-semibold text-slate-200">Location:</span>{' '}
                        {event.location}
                    </p>
                    <p>
                        <span className="font-semibold text-slate-200">Price:</span> ₹
                        {event.price}
                    </p>
                </div>
            </div>

            <Link
                to={`/events/${event.id}`}
                className="inline-block text-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
                View Details
            </Link>
        </div>
    )
}

export default EventCard