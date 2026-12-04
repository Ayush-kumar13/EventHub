import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'

const EditEvent = () => {

    const { event_id } = useParams()

    const navigate = useNavigate()

    // Event form states
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [location, setLocation] = useState('')
    const [event_date, setEventDate] = useState('')
    const [price, setPrice] = useState('')
    const [total_seats, setTotalSeats] = useState('')

    // Loading and error states
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)
    const [error, setError] = useState('')


    // Convert backend date into datetime-local format
    const convertDateToLocal = (dateValue) => {

        const date = new Date(dateValue)

        const timezoneOffset = date.getTimezoneOffset() * 60000

        return new Date(date.getTime() - timezoneOffset)
            .toISOString()
            .slice(0, 16)

    }


    // Fetch existing event details
    const fetchEventDetails = async () => {

        try {

            const response = await api.get(`/events/${event_id}`)

            const event = response.data

            console.log(event)

            setTitle(event.title)
            setDescription(event.description)
            setLocation(event.location)

            setEventDate(
                convertDateToLocal(event.event_date)
            )

            setPrice(event.price)
            setTotalSeats(event.total_seats)

        }
        catch (error) {

            console.log(error.response?.data)

            setError(
                error.response?.data?.detail ||
                'Unable to fetch event details'
            )

        }
        finally {

            setLoading(false)

        }

    }


    // Fetch event when page loads
    useEffect(() => {

        fetchEventDetails()

    }, [event_id])


    // Update event
    const handleUpdateEvent = async (event) => {

        event.preventDefault()

        setUpdating(true)
        setError('')

        try {

            const updatedEventData = {

                title: title,
                description: description,
                location: location,

                event_date: new Date(event_date).toISOString(),

                price: Number(price),

                total_seats: Number(total_seats)

            }


            const response = await api.patch(
                `/events/${event_id}`,
                updatedEventData
            )


            console.log(response.data)

            alert('Event updated successfully!')

            navigate('/organizer')

        }
        catch (error) {

            console.log(error.response?.data)

            setError(
                error.response?.data?.detail ||
                'Unable to update event'
            )

        }
        finally {

            setUpdating(false)

        }

    }


    // Loading screen
    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center px-4">
                <h2 className="text-lg font-medium animate-pulse">Loading event details...</h2>
            </div>
        )
    }


    // Event not found or API error
    if (error && !title) {
        return (
            <div className="min-h-screen bg-slate-950 text-white py-10 px-4">
                <div className="max-w-2xl mx-auto rounded-xl bg-slate-900 border border-slate-800 p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-rose-400">{error}</h2>
                    <button
                        type="button"
                        onClick={() => navigate('/organizer')}
                        className="rounded-lg bg-slate-800 border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:border-indigo-500 hover:text-white transition-colors cursor-pointer"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        )
    }


    const inputClass =
        "w-full rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition"

    const labelClass =
        "block text-sm font-medium text-slate-300 mb-1.5"


    return (

        <main className="min-h-screen bg-slate-950 text-white py-10 px-4 sm:px-6">

            <div className="max-w-2xl mx-auto rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">

                <div className="border-b border-slate-800 pb-4">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                        Update Event
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Edit your event information, schedule, pricing, or seat capacity.
                    </p>
                </div>

                <form onSubmit={handleUpdateEvent} className="space-y-4">

                    {/* Event Title */}

                    <div>

                        <label className={labelClass}>Event Title</label>

                        <input
                            type="text"
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            required
                            className={inputClass}
                        />

                    </div>


                    {/* Description */}

                    <div>

                        <label className={labelClass}>Description</label>

                        <textarea
                            rows="4"
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            required
                            className={inputClass}
                        />

                    </div>


                    {/* Location */}

                    <div>

                        <label className={labelClass}>Location</label>

                        <input
                            type="text"
                            value={location}
                            onChange={(event) => setLocation(event.target.value)}
                            required
                            className={inputClass}
                        />

                    </div>


                    {/* Event Date */}

                    <div>

                        <label className={labelClass}>Event Date and Time</label>

                        <input
                            type="datetime-local"
                            value={event_date}
                            onChange={(event) => setEventDate(event.target.value)}
                            required
                            className={inputClass}
                        />

                    </div>


                    {/* Price & Total Seats Row */}

                    <div className="flex flex-col sm:flex-row gap-4">

                        <div className="flex-1">

                            <label className={labelClass}>Price</label>

                            <input
                                type="number"
                                min="0"
                                value={price}
                                onChange={(event) => setPrice(event.target.value)}
                                required
                                className={inputClass}
                            />

                        </div>


                        <div className="flex-1">

                            <label className={labelClass}>Total Seats</label>

                            <input
                                type="number"
                                min="1"
                                value={total_seats}
                                onChange={(event) => setTotalSeats(event.target.value)}
                                required
                                className={inputClass}
                            />

                        </div>

                    </div>


                    {/* Error Message */}

                    {error && (
                        <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-300">
                            {error}
                        </div>
                    )}


                    {/* Form Actions */}

                    <div className="pt-3 flex flex-wrap items-center gap-3">

                        <button
                            type="submit"
                            disabled={updating}
                            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >

                            {updating
                                ? 'Updating Event...'
                                : 'Save Changes'
                            }

                        </button>


                        <button
                            type="button"
                            onClick={() => navigate('/organizer')}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>

                    </div>

                </form>

            </div>

        </main>

    )

}

export default EditEvent