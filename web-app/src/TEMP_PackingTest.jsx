// TEMPORARY test page for step 2.6. Do NOT commit this file (delete it after testing).
// Temporarily render it in main.jsx instead of <App /> (keep BrowserRouter + AuthProvider).
import { useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { submitSelection, skipToday } from './services/selectionService'
import { generatePackingList, getPackingList, getPackingSummary } from './services/packingListService'
import { todayMenuId } from './utils/dateUtils'

const box = { display: 'block', margin: '4px 0', padding: 4, width: 260 }

export default function TempPackingTest() {
  const { status, profile, login, logout, registerStudent } = useAuth()
  const [log, setLog] = useState([])
  const [f, setF] = useState({ id: '', pw: '', role: 'student', name: '', block: 'Block 30', room: '101' })
  const [optionId, setOptionId] = useState('roti-sabji-a')
  const [block, setBlock] = useState('all')
  const menuId = todayMenuId()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const say = (m) => setLog((l) => [`${new Date().toLocaleTimeString()}  ${m}`, ...l])
  async function run(label, fn) {
    try {
      say(`${label} -> OK ${JSON.stringify(await fn(), null, 1)}`)
    } catch (e) {
      say(`${label} -> ERROR [${e.code}] ${e.message}`)
    }
  }

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h2>Packing list test ({menuId})</h2>
      <p>Status: {status} {profile ? `- ${profile.name} (${profile.role})` : ''}</p>
      {status === 'ready' && <button onClick={logout}>Logout</button>}

      {status === 'signedOut' && (
        <div>
          <input style={box} placeholder="roll number / staff id" value={f.id} onChange={set('id')} />
          <input style={box} placeholder="password" value={f.pw} onChange={set('pw')} />
          <select style={box} value={f.role} onChange={set('role')}>
            <option value="student">student</option><option value="staff">staff</option>
          </select>
          <button onClick={() => run('login', () => login(f.id, f.pw, f.role))}>Login</button>
          <hr />
          <input style={box} placeholder="name (for new student)" value={f.name} onChange={set('name')} />
          <input style={box} placeholder="block" value={f.block} onChange={set('block')} />
          <input style={box} placeholder="room" value={f.room} onChange={set('room')} />
          <button onClick={() => run('register', () => registerStudent({
            rollNumber: f.id, password: f.pw, name: f.name, block: f.block, roomNumber: f.room, contact: '9999999999',
          }))}>Register new student (uses roll number + password above)</button>
        </div>
      )}

      {profile?.role === 'student' && (
        <p>
          optionId: <input value={optionId} onChange={(e) => setOptionId(e.target.value)} />{' '}
          <button onClick={() => run('submit', () => submitSelection({ menuId, optionId }))}>Submit</button>{' '}
          <button onClick={() => run('skip', () => skipToday(menuId))}>Skip today</button>
        </p>
      )}

      {profile && profile.role !== 'student' && (
        <p>
          <button onClick={() => run('generate', () => generatePackingList(menuId))}>Generate list</button>{' '}
          block: <input value={block} onChange={(e) => setBlock(e.target.value)} />{' '}
          <button onClick={() => run('list', () => getPackingList(menuId, block))}>Get list</button>{' '}
          <button onClick={() => run('summary', () => getPackingSummary(menuId))}>Summary</button>
        </p>
      )}
      <pre style={{ fontSize: 12 }}>{log.join('\n')}</pre>
    </div>
  )
}