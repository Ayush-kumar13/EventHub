import React, { useState } from 'react'
import api from '../services/api'
const Register = () => {
    const [name,setName]=useState("")
    const [email,setEmail]=useState('')
    const [password,setPassword]=useState('')
    const [role,setRole]=useState('attendee')
    const [error,setError]=useState('')
    const [message,setMessage]=useState('')
    
    const handleRegister=async (event)=>{
        event.preventDefault()
        setError('')
        try{
          await api.post('/register',{
            name:name,
            email:email,
            password:password,
            role:role
          })
          setMessage(role === 'organizer'
            ? "Registration successful. Your organizer account is awaiting admin approval."
            : "Registration successful.")
          setName('')
          setEmail('')
          setPassword('')
          setRole('attendee')
        }
        catch(error){
          console.log(error.response?.data)
          setError(
            error.response?.data?.detail || "Registration failed"
          )
        }


    }
  return (
    <div>
      <form onSubmit={handleRegister}>
        
        <input type='text' placeholder='enter name' value={name} onChange={(event)=>{setName(event.target.value)}}/>

        <input type='email' placeholder='enter email' value={email} onChange={(event)=>{setEmail(event.target.value)}}/>

        <input type='password' placeholder='enter pass' value={password}  onChange={(event)=>{setPassword(event.target.value)}}/>

        <label htmlFor='role'>Account type</label>
        <select id='role' value={role} onChange={(event)=>setRole(event.target.value)}>
          <option value='attendee'>Attendee</option>
          <option value='organizer'>Organizer</option>
        </select>

        <button type='submit' >Register</button>

      </form>
      {message && (
        <p>{message}</p>
      )}
      {error &&(
        <p>{error}</p>
      )}

    </div>
  )
}

export default Register
