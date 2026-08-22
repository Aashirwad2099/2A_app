import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { ContestDetailPage } from './pages/ContestDetailPage';
import { CreateTeamPage } from './pages/CreateTeamPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MatchContestsPage } from './pages/MatchContestsPage';
import { MyContestRoomPage } from './pages/MyContestRoomPage';
import { MyContestsPage } from './pages/MyContestsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { WalletPage } from './pages/WalletPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="phone-frame">
          <div className="phone-notch" aria-hidden />
          <div className="app-shell">
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />

              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>

              <Route element={<ProtectedRoute />}>
                <Route path="/home" element={<HomePage />} />
                <Route path="/my-contests" element={<MyContestsPage />} />
                <Route path="/my-contests/rooms/:roomId" element={<MyContestRoomPage />} />
                <Route path="/contests" element={<Navigate to="/my-contests" replace />} />
                <Route path="/wallet" element={<WalletPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/matches/:matchId/team" element={<CreateTeamPage />} />
                <Route path="/matches/:matchId/contests" element={<MatchContestsPage />} />
                <Route
                  path="/matches/:matchId/contests/:contestId"
                  element={<ContestDetailPage />}
                />
                <Route path="/matches" element={<Navigate to="/home" replace />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
