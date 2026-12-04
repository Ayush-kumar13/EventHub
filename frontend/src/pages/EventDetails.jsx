import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const EventDetails = () => {
    const navigate = useNavigate()
    const { event_id } = useParams()
    const [event, setEvent] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const { token, user } = useAuth()
    const [bookingLoading, setBookingLoading] = useState(false)
    const [bookingMessage, setBookingMessage] = useState("")
    const [bookingError, setBookingError] = useState("")
    const [quantity, setQuantity] = useState(1)

    const getDetails = async () => {
        try {
            const response = await api.get(`/events/${event_id}`)
            setEvent(response.data)
        } catch (error) {
            setError("unable to fetch event details")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        getDetails()
    }, [event_id])

    if (loading) {
        return <h2 className="p-6 text-lg font-medium text-gray-700">loading....</h2>
    }

    if (error) {
        return <h2 className="p-6 text-lg font-medium text-red-600">{error}</h2>
    }

    if (!event) {
        return <h2 className="p-6 text-lg font-medium text-gray-700">Event not found</h2>
    }

    const handleBooking = async () => {
        if (!token || !user) {
            navigate('/login')
            return
        }
        setBookingLoading(true)
        setBookingMessage("")
        setBookingError("")

        try {
            const response = await api.post(`/events/${event_id}/bookings`, {
                quantity: Number(quantity)
            })
            setBookingMessage(response.data.message || "Event booked successfully")
        } catch (error) {
            setBookingError(error.response?.data?.detail || "booking failed")
        } finally {
            setBookingLoading(false)
        }
    }

    return (
        <div className="max-w-2xl mx-auto my-8 p-6 bg-white border border-gray-200 rounded-lg shadow-sm space-y-4">
            <h1 className="text-2xl font-bold text-gray-900">{event.title}</h1>
            <p className="text-gray-600 leading-relaxed">{event.description}</p>

            <div className="space-y-1 text-sm text-gray-700 pt-2 border-t border-gray-100">
                <p><span className="font-semibold">Location:</span> {event.location}</p>
                <p><span className="font-semibold">Price:</span> {event.price}</p>
                <p><span className="font-semibold">Available seats:</span> {event.available_seats}</p>
            </div>

            <div className="flex items-center gap-3 pt-2">
                <label htmlFor="booking-quantity" className="text-sm font-medium text-gray-700">
                    Tickets
                </label>
                <input
                    id="booking-quantity"
                    type="number"
                    min="1"
                    max={event.available_seats}
                    value={quantity}
                    onChange={(changeEvent) => setQuantity(changeEvent.target.value)}
                    disabled={bookingLoading || event.available_seats < 1}
                    className="w-24 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-blue-500 disabled:bg-gray-100"
                />

                <button
                    type="button"
                    onClick={handleBooking}
                    disabled={bookingLoading || event.available_seats < 1 || Number(quantity) < 1 || Number(quantity) > event.available_seats}
                    className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed cursor-pointer"
                >
                    {bookingLoading ? "Booking.." : "Book event"}
                </button>
            </div>

            {bookingMessage && (
                <p className="p-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md">
                    {bookingMessage}
                </p>
            )}

            {bookingError && (
                <p className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md">
                    {bookingError}
                </p>
            )}
        </div>
    )
}

export default EventDetails