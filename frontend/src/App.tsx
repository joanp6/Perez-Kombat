import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { ProtectedRoute } from './app/ProtectedRoute';
import { CharacterPage } from './pages/CharacterPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { LoginPage } from './pages/LoginPage';
import { NewActivityPage } from './pages/NewActivityPage';
import { RankingPage } from './pages/RankingPage';
import { ValidationsPage } from './pages/ValidationsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="character" element={<CharacterPage />} />
        <Route path="activities/new" element={<NewActivityPage />} />
        <Route path="validations" element={<ValidationsPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="ranking" element={<RankingPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
