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
        return <h2>Loading event details...</h2>
    }


    // Event not found or API error
    if (error && !title) {
        return <h2>{error}</h2>
    }


    return (

        <div>

            <h1>Update Event</h1>

            <form onSubmit={handleUpdateEvent}>

                {/* Event Title */}

                <div>

                    <label>Event Title</label>

                    <input
                        type="text"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        required
                    />

                </div>


                {/* Description */}

                <div>

                    <label>Description</label>

                    <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        required
                    />

                </div>


                {/* Location */}

                <div>

                    <label>Location</label>

                    <input
                        type="text"
                        value={location}
                        onChange={(event) => setLocation(event.target.value)}
                        required
                    />

                </div>


                {/* Event Date */}

                <div>

                    <label>Event Date and Time</label>

                    <input
                        type="datetime-local"
                        value={event_date}
                        onChange={(event) => setEventDate(event.target.value)}
                        required
                    />

                </div>


                {/* Price */}

                <div>

                    <label>Price</label>

                    <input
                        type="number"
                        min="0"
                        value={price}
                        onChange={(event) => setPrice(event.target.value)}
                        required
                    />

                </div>


                {/* Total Seats */}

                <div>

                    <label>Total Seats</label>

                    <input
                        type="number"
                        min="1"
                        value={total_seats}
                        onChange={(event) => setTotalSeats(event.target.value)}
                        required
                    />

                </div>


                {/* Error Message */}

                {error && (
                    <p>{error}</p>
                )}


                {/* Update Button */}

                <button
                    type="submit"
                    disabled={updating}
                >

                    {updating
                        ? 'Updating Event...'
                        : 'Save Changes'
                    }

                </button>


                <button
                    type="button"
                    onClick={() => navigate('/organizer')}
                >
                    Cancel
                </button>

            </form>

        </div>

    )

}

export default EditEvent