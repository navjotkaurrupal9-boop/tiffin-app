// Owner: Navjot
// Task: useAuth() hook: who is signed in, their role, and login / register / logout
// Status: done (step 1.2)
//
// USE IT in any screen:
//   const { status, role, profile, login, logout } = useAuth()
//
// What you get:
//   status   'loading' (checking) | 'signedOut' | 'ready' (signed in, profile found)
//            | 'noProfile' (signed in but no users/<uid> document) | 'error' (could not load the profile)
//   role     'student' | 'staff' | 'admin' | null
//   profile  the users/<uid> document: { uid, role, name, rollNumber / staffId, block, roomNumber, contact, createdAt }
//   user     the raw Firebase user (rarely needed)
//   uid      the Firebase user ID or null
//   isSignedIn  true only when status is 'ready'
//   login(id, password, expectedRole?)  roll number or staff ID + password. If expectedRole is given
//            ('student' | 'staff' | 'admin') and the account has a different role, it is signed out and refused.
//   registerStudent({ rollNumber, password, name, block, roomNumber, contact })  creates a student account
//   logout()
// login and registerStudent throw an ApiError (see services/api.js) with a friendly message you can show.
//
// The context object lives here (not in AuthContext.jsx) so that file only exports a component.

import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (value === null) {
    throw new Error('useAuth must be used inside <AuthProvider> (see src/main.jsx)')
  }
  return value
}
