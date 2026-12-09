// Owner: Navjot
// Task: App entry point. AuthProvider (step 1.2) and the router (step 1.8) wrap the app.
// Status: done (step 1.8)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
// import TempSelectionTest from './TEMP_Selectiontest.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)