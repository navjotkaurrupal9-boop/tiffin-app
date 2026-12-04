import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from './services/firebase'

export default function App() {
  const [message, setMessage] = useState('Testing Firebase...')

  useEffect(() => {
    getDoc(doc(db, 'test', 'hello'))
      .then((snap) =>
        setMessage(snap.exists() ? 'Connected, document found' : 'Connected, document not found')
      )
      .catch((err) => setMessage('Result: ' + err.code))
  }, [])

  return <h1 className="p-6 text-2xl">{message}</h1>
}