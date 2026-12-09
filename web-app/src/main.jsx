// Owner: Navjot
// Task: App entry point. Wraps the app in AuthProvider (step 1.2). Routing is added in step 1.8.
// Status: in progress

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
