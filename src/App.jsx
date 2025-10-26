import { Routes, Route } from "react-router-dom";
import './styles/globals.css'
import HopeFoundation from './components/HopeFoundation'
import SignUp from "./components/auth/SignUp";
import Login from "./components/auth/Login";
import About from "./components/About";
import Causes from "./components/Causes";
import Donate from "./components/Donate";
import Contact from "./components/Contact";
import Start from "./components/Start";
import Dash from "./components/Dash";
import Analytics from "./components/Analytics";
import Profile from "./components/Profile";

// Help-Seeker Components
import {
  HelpSeekerRegister,
  HelpSeekerLogin,
  ForgotPassword,
  UnauthorizedPage,
  ProtectedRoute
} from './components/help-seeker/HelpSeekerAuth';
import { HelpSeekerDashboard } from './components/help-seeker/HelpSeekerDashboard';
import { ProfileVerification } from './components/help-seeker/ProfileVerification';

function App() {
  return (
    <>
      <Routes>
        {/* Existing Routes */}
        {/* Main Routes */}
        <Route path="/" element={<HopeFoundation />} />

        {/* Authentication Routes */}
        <Route path="/signup" element={<SignUp />} />
        <Route path="/SignUp" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/loginpage" element={<Login />} />

        {/* Legacy Routes */}
        <Route path="/about" element={<About />} />
        <Route path="/causes" element={<Causes />} />
        <Route path="/donate" element={<Donate />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/start" element={<Start />} />
        <Route path="/dash/:id" element={<Dash />} />
        <Route path="/profile/:id" element={<Profile />} />
        <Route path="/analytics/:id" element={<Analytics />} />
        <Route path="/donations/:id" element={<Dash />} />
        <Route path="/impact/:id" element={<Dash />} />

        {/* Help-Seeker Authentication Routes */}
        <Route path="/help-seeker/register" element={<HelpSeekerRegister />} />
        <Route path="/help-seeker/login" element={<HelpSeekerLogin />} />
        <Route path="/help-seeker/forgot-password" element={<ForgotPassword />} />

        {/* Utility Routes */}
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Help-Seeker Dashboard Routes */}
        <Route path="/help-seeker/dashboard" element={
          <ProtectedRoute>
            <HelpSeekerDashboard />
          </ProtectedRoute>
        } />
        <Route path="/help-seeker/verification" element={
          <ProtectedRoute>
            <ProfileVerification />
          </ProtectedRoute>
        } />
        {/* Additional routes will be added in later tasks */}
        {/* 
        <Route path="/help-seeker/requests" element={<ProtectedRoute><RequestManagement /></ProtectedRoute>} />
        <Route path="/help-seeker/messages" element={<ProtectedRoute><Communication /></ProtectedRoute>} />
        */}
      </Routes>
    </>
  )
}

export default App
