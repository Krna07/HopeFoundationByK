import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { UserProvider } from './components/UserProvider.jsx'
import { AuthProvider } from './hooks/useAuth.jsx'
import { HelpSeekerProvider } from './components/help-seeker/HelpSeekerAuth/HelpSeekerProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <HelpSeekerProvider>
        <UserProvider>
          <BrowserRouter basename={import.meta.env.DEV ? '/' : '/HopeFoundationByReact'}>
            <App />
          </BrowserRouter>
        </UserProvider>
      </HelpSeekerProvider>
    </AuthProvider>
  </StrictMode>,
)
