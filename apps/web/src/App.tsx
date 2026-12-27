import React, { Suspense, lazy } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';

const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const CustomerPassPage = lazy(() => import('./pages/CustomerPassPage').then((m) => ({ default: m.CustomerPassPage })));
const UnsubscribePage = lazy(() => import('./pages/CustomerPassPage').then((m) => ({ default: m.UnsubscribePage })));
const PreviewAnimationPage = lazy(() => import('./pages/PreviewAnimationPage').then((m) => ({ default: m.PreviewAnimationPage })));
const OwnerDashboardPage = lazy(() => import('./pages/OwnerDashboardPage').then((m) => ({ default: m.OwnerDashboardPage })));
const CashierPage = lazy(() => import('./pages/CashierPage').then((m) => ({ default: m.CashierPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const TermsPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.TermsPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const RefundPolicyPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.RefundPolicyPage })));
const DigitalDeliveryPolicyPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.DigitalDeliveryPolicyPage })));
const ContactUsPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.ContactUsPage })));
const DataRequestPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.DataRequestPage })));

const APP_MODE = import.meta.env.VITE_APP_MODE || 'public';

const PageFallback: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7]">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D7DDD5] border-t-[#D94F2A]" />
  </div>
);

export const App: React.FC = () => {
  if (APP_MODE === 'admin') {
    return (
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<AdminPage />} />
            <Route path="/admin/*" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    );
  }

  if (APP_MODE === 'mobile') {
    return (
      <HashRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/c/:slug/cashier" element={<CashierPage />} />
            <Route path="/cashier" element={<CashierPage />} />
            <Route path="/preview-animation" element={<PreviewAnimationPage />} />
            <Route path="/q/:cafeSlug" element={<CustomerPassPage />} />
            <Route path="/p/:cafeSlug" element={<CustomerPassPage />} />
            <Route path="/c/:slug" element={<CustomerPassPage />} />
            <Route path="*" element={<OwnerDashboardPage />} />
          </Routes>
        </Suspense>
      </HashRouter>
    );
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/refund-cancellation-policy" element={<RefundPolicyPage />} />
          <Route path="/digital-delivery-policy" element={<DigitalDeliveryPolicyPage />} />
          <Route path="/contact-us" element={<ContactUsPage />} />
          <Route path="/q/:cafeSlug" element={<CustomerPassPage />} />
          <Route path="/p/:cafeSlug" element={<CustomerPassPage />} />
          <Route path="/c/:slug" element={<CustomerPassPage />} />
          <Route path="/c/:slug/unsubscribe" element={<UnsubscribePage />} />
          <Route path="/p/:slug/unsubscribe" element={<UnsubscribePage />} />
          <Route path="/c/:slug/data-request" element={<DataRequestPage />} />
          <Route path="/p/:slug/data-request" element={<DataRequestPage />} />
          <Route path="/c/:slug/cashier" element={<CashierPage />} />
          <Route path="/preview-animation" element={<PreviewAnimationPage />} />
          <Route path="/dashboard/*" element={<OwnerDashboardPage />} />
          <Route path="/app/*" element={<OwnerDashboardPage />} />
          <Route path="/c/:slug/owner/*" element={<OwnerDashboardPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
