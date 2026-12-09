// TEMPORARY test page for step 1.2. Paste this over web-app/src/App.jsx, test, then
// right-click App.jsx in GitHub Desktop > Discard changes. Do NOT commit this file.
import { useState } from 'react'
import { useAuth } from './hooks/useAuth.js'
import { timeLeft, formatCountdown, formatTime, formatDate, todayMenuId } from './utils/dateUtils.js'

export default function App() {
  const { status, role, profile, login, logout } = useAuth()
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  const cutoff = new Date()
  cutoff.setHours(23, 0, 0, 0) // pretend the cutoff is 11:00 PM today

  async function handleLogin(e) {
    e.preventDefault()
    setMessage('Signing in...')
    try {
      const p = await login(id, password)
      setMessage('Signed in as ' + p.role)
    } catch (err) {
      setMessage(err.code + ': ' + err.message)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-bold">Step 1.2 test</h1>
      <p>Status: <b>{status}</b> | Role: <b>{String(role)}</b> | Name: <b>{profile?.name ?? '-'}</b></p>
      <p>Menu ID today: {todayMenuId()} | {formatDate(new Date())} | {formatTime(new Date())}</p>
      <p>Time to a pretend 11:00 PM cutoff: {formatCountdown(timeLeft(cutoff))}</p>
      {status === 'ready' ? (
        <button className="rounded bg-blue-800 px-4 py-2 text-white" onClick={logout}>Log out</button>
      ) : (
        <form onSubmit={handleLogin} className="space-y-2">
          <input className="w-full border p-2" placeholder="roll number or staff ID" value={id} onChange={(e) => setId(e.target.value)} />
          <input className="w-full border p-2" type="password" placeholder="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="rounded bg-blue-800 px-4 py-2 text-white">Log in</button>
        </form>
      )}
      <p className="text-sm text-gray-600">{message}</p>
    </div>
  )
}
