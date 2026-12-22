import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { CustomerPassPage, UnsubscribePage } from './pages/CustomerPassPage';
import { PreviewAnimationPage } from './pages/PreviewAnimationPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { CashierPage } from './pages/CashierPage';
import { AdminPage } from './pages/AdminPage';

const APP_MODE = import.meta.env.VITE_APP_MODE || 'public';

export const App: React.FC = () => {
  // Standalone Private Admin Console (tableback-hq.netlify.app)
  if (APP_MODE === 'admin') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AdminPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Android APK — Owner & Staff Counter App
  if (APP_MODE === 'mobile') {
    return (
      <HashRouter>
        <Routes>
          <Route path="/c/:slug/cashier" element={<CashierPage />} />
          <Route path="*" element={<OwnerDashboardPage />} />
        </Routes>
      </HashRouter>
    );
  }

  // Public Web App & Single-Origin Production Build
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/q/:cafeSlug" element={<CustomerPassPage />} />
        <Route path="/c/:slug" element={<CustomerPassPage />} />
        <Route path="/c/:slug/unsubscribe" element={<UnsubscribePage />} />
        <Route path="/c/:slug/cashier" element={<CashierPage />} />
        <Route path="/preview-animation" element={<PreviewAnimationPage />} />
        <Route path="/dashboard/*" element={<OwnerDashboardPage />} />
        <Route path="/app/*" element={<OwnerDashboardPage />} />
        <Route path="/c/:slug/owner/*" element={<OwnerDashboardPage />} />
        {/* Direct founder route — intentionally NOT linked from public or owner UI */}
        <Route path="/admin/*" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
