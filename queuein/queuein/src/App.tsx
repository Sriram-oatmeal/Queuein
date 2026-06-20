import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import StoreSetupPage from "./pages/StoreSetupPage";
import QueueManagePage from "./pages/QueueManagePage";
import QRPosterPage from "./pages/QRPosterPage";
import JoinPage from "./pages/JoinPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/store/:storeId/setup"
            element={
              <ProtectedRoute>
                <StoreSetupPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/store/:storeId/manage"
            element={
              <ProtectedRoute>
                <QueueManagePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/store/:storeId/poster"
            element={
              <ProtectedRoute>
                <QRPosterPage />
              </ProtectedRoute>
            }
          />
          <Route path="/j/:storeId" element={<JoinPage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
