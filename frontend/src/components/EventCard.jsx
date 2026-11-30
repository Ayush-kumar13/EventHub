import React from 'react'
import { Link } from 'react-router-dom'

const EventCard = ({ event }) => {

    return (

        <div>

            <h2>{event.title}</h2>

            <p>{event.description}</p>

            <p>Location: {event.location}</p>

            <p>Price: ₹{event.price}</p>

            <Link to={`/events/${event.id}`}>
                View Details
            </Link>

        </div>

    )

}

export default EventCard