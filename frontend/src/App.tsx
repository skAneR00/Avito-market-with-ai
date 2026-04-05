import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from './components/AppShell';
import { AdDetailsPage } from './pages/AdDetailsPage';
import { AdEditPage } from './pages/AdEditPage';
import { AdsListPage } from './pages/AdsListPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/ads" replace />} />
        <Route path="/ads" element={<AdsListPage />} />
        <Route path="/ads/:id" element={<AdDetailsPage />} />
        <Route path="/ads/:id/edit" element={<AdEditPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}
