import React, { useState } from 'react'
import api from '../services/api'

const Register = () => {
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [role, setRole] = useState('attendee')
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    const handleRegister = async (event) => {
        event.preventDefault()
        setError('')
        try {
            await api.post('/register', {
                name: name,
                email: email,
                password: password,
                role: role
            })
            setMessage(role === 'organizer'
                ? 'Registration successful. Your organizer account is awaiting admin approval.'
                : 'Registration successful.')
            setName('')
            setEmail('')
            setPassword('')
            setRole('attendee')
        }
        catch (error) {
            console.log(error.response?.data)
            setError(
                error.response?.data?.detail || 'Registration failed'
            )
        }
    }

    const inputClass =
        'w-full rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition'

    return (
        <main className="min-h-screen bg-slate-950 text-white py-12 px-4 sm:px-6 flex items-center justify-center">
            <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6 gap-2">
                <div className="space-y-1 gap-1">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                        Create Account
                    </h1>
                    <p className="text-sm text-slate-400">
                        Sign up as an attendee or organizer on EventHub.
                    </p>
                </div>

                <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                        <input
                            type="text"
                            placeholder="Enter name"
                            value={name}
                            onChange={(event) => { setName(event.target.value) }}
                            required
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <input
                            type="email"
                            placeholder="Enter email"
                            value={email}
                            onChange={(event) => { setEmail(event.target.value) }}
                            required
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <input
                            type="password"
                            placeholder="Enter pass"
                            value={password}
                            onChange={(event) => { setPassword(event.target.value) }}
                            required
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="role"
                            className="block text-sm font-medium text-slate-300 mb-1.5"
                        >
                            Account type
                        </label>
                        <select
                            id="role"
                            value={role}
                            onChange={(event) => setRole(event.target.value)}
                            className={`${inputClass} cursor-pointer`}
                        >
                            <option value="attendee">Attendee</option>
                            <option value="organizer">Organizer</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        className="w-full rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 active:scale-[0.99] transition-all cursor-pointer"
                    >
                        Register
                    </button>
                </form>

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
            </div>
        </main>
    )
}

export default Register