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

        return <h2>Loading events...</h2>

    }

    if (error) {

        return <h2>{error}</h2>

    }

    return (

        <div>

            <h1>Explore Events</h1>

            {events.length === 0 ? (

                <p>No events available.</p>

            ) : (

                <div>

                    {events.map((event) => (

                        <EventCard

                            key={event.id}

                            event={event}

                        />

                    ))}

                </div>

            )}

        </div>

    )

}

export default Events