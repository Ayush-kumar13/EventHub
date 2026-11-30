import React, { useEffect, useState } from 'react'
import api from '../services/api'
import { useParams } from 'react-router-dom'

const BookingDetails = () => {
    const [booking,setBooking]=useState("")
    const[loading,setLoading]=useState(false)
    const[error,setError]=useState('')
    const {booking_id}=useParams()
    const[cancelLoading,setCancelLoading]=useState(false)
    const [message,setMessage]=useState('')


    setLoading(true)
    setError('')

    const fetchBookingDetails=async()=>{
            try{
                const response=await api.get(`/bookings/${booking_id}`)
                setBooking(response.data)
            }
            catch(error){
                setError(error.response?.data.detail||'unable to fetch booking data ')
            }
            finally{
                setLoading(false)
            }
        };

    useEffect(()=>{
        fetchBookingDetails(),[booking_id]
    })

    const handleCancelBooking=async()=>{
        const confirmCancel=window.confirm(
            'Are you sure you want to cancel this booking ?'
        )
        if(!confirmCancel){
            return
        }
        setCancelLoading(true)
        setMessage("")
        setError('')

        try{
            const repsonse=await api.patch(`/bookings/${booking_id}/cancel`)
            setMessage("response.data.message")
            await fetchBookingDetails()
        }
        catch (err){
            setError(err.response?.data?.detail||'unable to cancel the boking'    
            )
        }
        finally{
            setCancelLoading(false)
        }
       

    }
    if(loading ){
        return<h2>Loading Booking details...</h2>
    }
    if (error){
        return <h1>{error}</h1>
    }

  return (
    <div>
        <h1>booking Details</h1>
        <h2>{booking.event.title}</h2>
        <p>Booking Id:{booking.booking_id}</p>
         <p>

                Location: {booking.event.location}

            </p>

            <p>

                Event Date: {booking.event.event_date}

            </p>

            <p>

                Quantity: {booking.quantity}

            </p>

            <p>

                Total Price: ₹{booking.total_price}

            </p>

            <p>

                Booking Status: {booking.booking_status}

            </p>

            <p>

                Booking Date: {booking.created_at}

            </p>
            <button onClick={handleCancelBooking}disabled={cancelLoading}>
                {cancelLoading?'cancelling...':'cancel Booking'}
            </button>


      
    </div>
  )
}

export default BookingDetails
