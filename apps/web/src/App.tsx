import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { CustomerPassPage, UnsubscribePage } from './pages/CustomerPassPage';
import { MobileAppShell } from './pages/MobileAppShell';
import { CashierPage } from './pages/CashierPage';
import { AdminPage } from './pages/AdminPage';

const APP_MODE = import.meta.env.VITE_APP_MODE || 'public';

export const App: React.FC = () => {
  // 1. Standalone Private Backend Dashboard (tableback-hq.netlify.app)
  if (APP_MODE === 'admin') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AdminPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // 2. Android APK — Pure Owner & Staff App (zero landing bloat, zero admin, zero payments)
  if (APP_MODE === 'mobile') {
    return (
      <HashRouter>
        <Routes>
          <Route path="/c/:slug/cashier" element={<CashierPage />} />
          <Route path="*" element={<MobileAppShell />} />
        </Routes>
      </HashRouter>
    );
  }

  // 3. Public Web App — Free APK Download Page + Customer QR Pass (tableback-cafes.netlify.app)
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/c/:slug" element={<CustomerPassPage />} />
        <Route path="/c/:slug/unsubscribe" element={<UnsubscribePage />} />
        <Route path="/c/:slug/cashier" element={<CashierPage />} />
        <Route path="/c/:slug/owner/*" element={<MobileAppShell />} />
        <Route path="/app/*" element={<MobileAppShell />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
