import React, { useEffect, useState } from 'react'
import api from '../services/api'
import { useParams } from 'react-router-dom'

const BookingDetails = () => {
    const [booking, setBooking] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const { booking_id } = useParams()
    const [cancelLoading, setCancelLoading] = useState(false)
    const [message, setMessage] = useState('')

    const fetchBookingDetails = async () => {
        setLoading(true)
        setError('')
        try {
            const response = await api.get(`/bookings/${booking_id}`)
            setBooking(response.data)
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to fetch booking data')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchBookingDetails()
    }, [booking_id])

    const handleCancelBooking = async () => {
        const confirmCancel = window.confirm(
            'Are you sure you want to cancel this booking?'
        )
        if (!confirmCancel) {
            return
        }

        setCancelLoading(true)
        setMessage('')
        setError('')

        try {
            const response = await api.patch(`/bookings/${booking_id}/cancel`)
            setMessage(response.data?.message || 'Booking cancelled successfully')
            await fetchBookingDetails()
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to cancel the booking')
        } finally {
            setCancelLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center px-4">
                <h2 className="text-lg font-medium animate-pulse">Loading Booking details...</h2>
            </div>
        )
    }

    if (!booking) {
        return (
            <div className="min-h-screen bg-slate-950 text-white py-10 px-4">
                <div className="max-w-2xl mx-auto rounded-xl bg-slate-900 border border-slate-800 p-6 space-y-3">
                    <h1 className="text-xl font-bold text-white">Booking Details</h1>
                    {error ? (
                        <p className="text-sm text-rose-400">{error}</p>
                    ) : (
                        <p className="text-sm text-slate-400">Booking not found.</p>
                    )}
                </div>
            </div>
        )
    }

    const isCancelled = booking.booking_status?.toLowerCase() === 'cancelled'

    return (
        <main className="min-h-screen bg-slate-950 text-white py-10 px-4 sm:px-6">
            <div className="max-w-2xl mx-auto rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-5">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
                            Booking Details
                        </p>
                        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                            {booking.event?.title}
                        </h1>
                    </div>

                    <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize border ${
                            isCancelled
                                ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        }`}
                    >
                        {booking.booking_status}
                    </span>
                </div>

                {message && (
                    <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 text-sm text-emerald-300">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-300">
                        {error}
                    </div>
                )}

                <div className="divide-y divide-slate-800 text-sm">
                    <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-slate-400">Booking ID</span>
                        <span className="font-medium text-slate-200">{booking.booking_id}</span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-slate-400">Location</span>
                        <span className="font-medium text-slate-200 text-right">
                            {booking.event?.location}
                        </span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-slate-400">Event Date</span>
                        <span className="font-medium text-slate-200">
                            {booking.event?.event_date}
                        </span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-slate-400">Quantity</span>
                        <span className="font-medium text-slate-200">{booking.quantity}</span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-slate-400">Total Price</span>
                        <span className="font-semibold text-white">₹{booking.total_price}</span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-slate-400">Booking Date</span>
                        <span className="font-medium text-slate-200">{booking.created_at}</span>
                    </div>
                </div>

                <div className="pt-2 flex justify-end">
                    <button
                        type="button"
                        onClick={handleCancelBooking}
                        disabled={cancelLoading || isCancelled}
                        className="rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                        {cancelLoading
                            ? 'Cancelling...'
                            : isCancelled
                              ? 'Booking Cancelled'
                              : 'Cancel Booking'}
                    </button>
                </div>
            </div>
        </main>
    )
}

export default BookingDetails