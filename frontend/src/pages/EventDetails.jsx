import React, { useEffect, useState } from 'react'
import {Navigate, useNavigate, useParams} from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
const EventDetails = () => {
    const navigate=useNavigate()
    const {event_id}=useParams()
    const [event,setEvent]=useState(null)
    const [loading,setLoading]=useState(true)
    const [error,setError]=useState("")
    const {token,user}=useAuth()
    const [bookingLoading,setBookingLoading]=useState(false)
    const[bookingMessage,setBookingMessage]=useState("")
    const[bookingError,setBookingError]=useState("")
    const [quantity, setQuantity] = useState(1)

    const getDetails = async ()=>{
        try {
            const response= await api.get(`/events/${event_id}`)
            setEvent(response.data)   
        }

        catch(error){
            setError("unable to fetch event details")
        }

        finally{
            setLoading(false)
        }


    }
    useEffect(()=>{
        getDetails()
    },[event_id])

   if (loading){
    return <h2>loading....</h2>

   }
   if (error){
    return <h2>{error}</h2>
   }
   if (!event){
    return <h2>Event not found</h2>
   }
    



   const handleBooking=async()=>{
    if(!token||!user){
        navigate('/login')
        return
    }
    setBookingLoading(true)
    setBookingMessage("")
    setBookingError("")



    try{
        const response=await api.post(`/events/${event_id}/bookings`,{
            quantity: Number(quantity)
        })
        setBookingMessage(response.data.message || "Event booked successfully")

    }
    catch(error){
        setBookingError(error.response?.data?.detail||"booking failed")
    }
    finally{
        setBookingLoading(false)
    }

   }
  return (
    <div>
        <h1>{event.title}</h1>
        <p>{event.description}</p>
        <p>Location:{event.location}</p>
        <p>Price:{event.price}</p>
        <p>Available seats: {event.available_seats}</p>

        <label htmlFor="booking-quantity">Tickets</label>
        <input
            id="booking-quantity"
            type="number"
            min="1"
            max={event.available_seats}
            value={quantity}
            onChange={(changeEvent) => setQuantity(changeEvent.target.value)}
            disabled={bookingLoading || event.available_seats < 1}
        />

        <button onClick={handleBooking} disabled={bookingLoading || event.available_seats < 1 || Number(quantity) < 1 || Number(quantity) > event.available_seats}>{bookingLoading ? "Booking..":"Book event"}

        </button>
        {bookingMessage &&(<p>{bookingMessage}</p>)}
        {bookingError && (<p>{bookingError}</p>)}

    </div>
  )
}

export default EventDetails
