import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import VerifyOTP from './components/VerifyOTP';
import AdminDashboard from './components/AdminDashboard';
import ClubDashboard from './components/ClubDashboard';
import CompanyDashboard from './components/CompanyDashboard';
import AlumniDashboard from './components/AlumniDashboard';
import Profile from './components/Profile';
import AdminPanel from './components/AdminPanel';
import LandingPage from './components/LandingPage';
import CreateGigForm from './components/CreateGigForm';
import GigOpportunities from './components/GigOpportunities';
import CompanyEventManagement from './components/CompanyEventManagement';
import ImpactDashboard from './components/ImpactDashboard';
import PaymentSuccess from './components/PaymentSuccess';
import PaymentCancel from './components/PaymentCancel';
import ClubDirectory from './components/ClubDirectory';
import ClubPublicProfile from './components/ClubPublicProfile';
import TransactionHistory from './components/TransactionHistory';
import AdminTransactions from './components/AdminTransactions';
import Settings from './components/Settings';
import SetUsername from './components/SetUsername';
import PublicProfile from './components/PublicProfile';
import UserSearch from './components/UserSearch';
import ClubTeam from './components/ClubTeam';
import SponsorLinkView from './components/SponsorLinkView';
import OfferScanPage from './components/OfferScanPage';
import EventCheckInPage from './components/EventCheckInPage';
import PublicEvents from './components/PublicEvents';
import AboutPage from './components/AboutPage';
import TransparencyPromisePage from './components/TransparencyPromisePage';
import './App.css';

// Protected Route Component with Role-Based Access Control + Username Gate
const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');

  if (!token || !userStr) {
    return <Navigate to="/login" replace />;
  }

  const user = JSON.parse(userStr);
  const userRole = user.role;

  // Username Gate: if user has no username, force /set-username
  if (!user.username) {
    return <Navigate to="/set-username" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    // Redirect to the appropriate dashboard based on the user's role
    switch (userRole) {
      case 'administrator':
        return <Navigate to="/admin/dashboard" replace />;
      case 'company':
        return <Navigate to="/company/dashboard" replace />;
      case 'club-admin':
        return <Navigate to="/club/dashboard" replace />;
      case 'alumni-individual':
        return <Navigate to="/alumni/dashboard" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/events" element={<PublicEvents />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/transparency-promise" element={<TransparencyPromisePage />} />

        {/* Set Username — shown to any logged-in user without a username.
            Does NOT go through ProtectedRoute to avoid redirect loops. */}
        <Route path="/set-username" element={<SetUsername />} />

        {/* Public user profile page */}
        <Route path="/u/:username" element={<PublicProfile />} />

        {/* No-login Sponsor Link, Student Offer QR & Event Check-In */}
        <Route path="/s/:token" element={<SponsorLinkView />} />
        <Route path="/o/:offerCode" element={<OfferScanPage />} />
        <Route path="/checkin/:id" element={<EventCheckInPage />} />

        {/* Protected Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['administrator']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/transactions"
          element={
            <ProtectedRoute allowedRoles={['administrator']}>
              <AdminTransactions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/company/dashboard"
          element={
            <ProtectedRoute allowedRoles={['company']}>
              <CompanyDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/club/dashboard"
          element={
            <ProtectedRoute allowedRoles={['club-admin']}>
              <ClubDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alumni/dashboard"
          element={
            <ProtectedRoute allowedRoles={['alumni-individual']}>
              <AlumniDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/company/create-gig"
          element={
            <ProtectedRoute allowedRoles={['company']}>
              <CreateGigForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/company/events"
          element={
            <ProtectedRoute allowedRoles={['company']}>
              <CompanyEventManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/club/gig-opportunities"
          element={
            <ProtectedRoute allowedRoles={['club-admin']}>
              <GigOpportunities />
            </ProtectedRoute>
          }
        />
        <Route
          path="/club/team"
          element={
            <ProtectedRoute allowedRoles={['club-admin']}>
              <ClubTeam />
            </ProtectedRoute>
          }
        />
        <Route
          path="/events/:id/impact"
          element={
            <ProtectedRoute allowedRoles={['administrator', 'company', 'club-admin', 'alumni-individual']}>
              <ImpactDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/clubs"
          element={
            <ProtectedRoute allowedRoles={['company', 'alumni-individual']}>
              <ClubDirectory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/clubs/:id"
          element={
            <ProtectedRoute allowedRoles={['company', 'alumni-individual']}>
              <ClubPublicProfile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['administrator', 'company', 'club-admin', 'alumni-individual']}>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/transactions"
          element={
            <ProtectedRoute allowedRoles={['company', 'alumni-individual', 'club-admin']}>
              <TransactionHistory />
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute allowedRoles={['administrator', 'company', 'club-admin', 'alumni-individual']}>
              <Settings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/search"
          element={
            <ProtectedRoute allowedRoles={['administrator', 'company', 'club-admin', 'alumni-individual']}>
              <UserSearch />
            </ProtectedRoute>
          }
        />

        {/* Payment Routes */}
        <Route path="/payment/success" element={<PaymentSuccess />} />
        <Route path="/payment/cancel" element={<PaymentCancel />} />

        <Route path="/" element={<LandingPage />} />
      </Routes>
    </Router>
  );
}

export default App;
