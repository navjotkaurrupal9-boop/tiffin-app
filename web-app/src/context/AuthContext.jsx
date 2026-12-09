// Owner: Navjot
// Task: AuthProvider: keeps the signed-in user and their role (from the users collection) for the whole app
// Status: done (step 1.2)
//
// Wrap the app in <AuthProvider> once (src/main.jsx). Screens then call useAuth() from hooks/useAuth.js.
// Login IDs: students use their roll number, staff and admin use their staff ID. Firebase needs an email,
// so the ID is turned into '<id>@tiffin.app' (no mail is ever sent to it).

import { useEffect, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../services/firebase.js'
import { ApiError } from '../services/api.js'
import { AuthContext } from '../hooks/useAuth.js'
import { toDate } from '../utils/dateUtils.js'

const idToEmail = (id) => `${String(id).trim().toLowerCase()}@tiffin.app`

function friendlyError(err) {
  if (err instanceof ApiError) return err
  switch (err?.code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-email':
      return new ApiError('invalid', 'Wrong roll number / staff ID or password')
    case 'auth/too-many-requests':
      return new ApiError('invalid', 'Too many attempts. Please wait a few minutes and try again')
    case 'auth/network-request-failed':
      return new ApiError('network', 'No internet connection, or Firebase cannot be reached')
    case 'auth/email-already-in-use':
      return new ApiError('invalid', 'This roll number is already registered')
    case 'auth/weak-password':
      return new ApiError('invalid', 'Password must be at least 6 characters')
    case 'permission-denied':
      return new ApiError('not-allowed', 'You are not allowed to do this')
    default:
      return new ApiError('unknown', err?.message || 'Something went wrong')
  }
}

async function loadProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  const data = snap.data()
  return { uid, ...data, createdAt: toDate(data.createdAt) }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, profile: null })
  // true while login() or registerStudent() is running, so the listener below does not interfere
  const busy = useRef(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (busy.current) return
      if (!user) {
        setState({ status: 'signedOut', user: null, profile: null })
        return
      }
      try {
        const profile = await loadProfile(user.uid)
        setState(
          profile
            ? { status: 'ready', user, profile }
            : { status: 'noProfile', user, profile: null },
        )
      } catch {
        setState({ status: 'error', user, profile: null })
      }
    })
    return unsubscribe
  }, [])

  async function login(id, password, expectedRole) {
    busy.current = true
    try {
      const cred = await signInWithEmailAndPassword(auth, idToEmail(id), password)
      const profile = await loadProfile(cred.user.uid)
      if (!profile) {
        await signOut(auth)
        throw new ApiError('not-found', 'This account has no profile yet. Ask the team lead to set it up')
      }
      if (expectedRole && profile.role !== expectedRole) {
        await signOut(auth)
        throw new ApiError('not-allowed', `This is not a ${expectedRole} account`)
      }
      setState({ status: 'ready', user: cred.user, profile })
      return profile
    } catch (err) {
      throw friendlyError(err)
    } finally {
      busy.current = false
    }
  }

  async function registerStudent({ rollNumber, password, name, block, roomNumber, contact }) {
    busy.current = true
    let created = null
    try {
      if (!rollNumber?.trim() || !name?.trim()) {
        throw new ApiError('invalid', 'Roll number and name are required')
      }
      const cred = await createUserWithEmailAndPassword(auth, idToEmail(rollNumber), password)
      created = cred.user
      const data = {
        role: 'student',
        name: name.trim(),
        rollNumber: rollNumber.trim(),
        block: block ?? '',
        roomNumber: roomNumber ?? '',
        contact: contact ?? '',
        createdAt: serverTimestamp(),
      }
      await setDoc(doc(db, 'users', cred.user.uid), data)
      const profile = { uid: cred.user.uid, ...data, createdAt: new Date() }
      setState({ status: 'ready', user: cred.user, profile })
      return profile
    } catch (err) {
      if (created) {
        try {
          await created.delete() // do not leave an account without a profile behind
        } catch {
          // ignore: the lead can remove it in the Firebase console
        }
      }
      throw friendlyError(err)
    } finally {
      busy.current = false
    }
  }

  async function logout() {
    await signOut(auth)
    setState({ status: 'signedOut', user: null, profile: null })
  }

  const value = {
    ...state,
    uid: state.user?.uid ?? null,
    role: state.profile?.role ?? null,
    isSignedIn: state.status === 'ready',
    login,
    registerStudent,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
