import React from 'react';
import { Link } from 'react-router-dom';
import { Download, Smartphone, QrCode, MessageCircle, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Simple Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-4">
          <BrandLogo />
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Open Web App
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 space-y-12">
        {/* Hero */}
        <section className="text-center space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-800">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            100% Free Android App for Indian Shop Owners & Staff
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Bring Customers Back with a Simple QR & WhatsApp App
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 leading-relaxed">
            No complex website. No payment gateway setup. Install the free TableBack Android app on your phone,
            place your Shop QR at the counter, and let customers join your WhatsApp Channel to unlock a scratch card reward.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href="/TableBack.apk"
              download="TableBack.apk"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-8 py-4 text-base font-extrabold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.98]"
            >
              <Download className="h-5 w-5" />
              Download Android App (Free APK)
            </a>
            <Link
              to="/app"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-4 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Use Web Version (Owner / Staff)
            </Link>
          </div>
          <p className="text-xs text-slate-400">
            Free forever • For cafes, tea shops, salons, gyms, bakeries & retail stores • Android 8.0+
          </p>
        </section>

        {/* How It Works */}
        <section className="space-y-4">
          <h2 className="text-center text-xl font-extrabold text-slate-900">How TableBack Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-white p-6 border border-slate-200 shadow-sm space-y-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Smartphone className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">1. Install & Create Your Shop</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Open the app, enter your shop name, city, Owner PIN, Staff PIN, and optional WhatsApp Channel link. A built-in spotlight guide highlights every button.
              </p>
            </div>

            <div className="rounded-3xl bg-white p-6 border border-slate-200 shadow-sm space-y-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                <QrCode className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">2. Place Your Shop QR at Counter</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Download your printable QR poster straight from the app. Customers scan it with their normal phone camera — they do NOT need to install any app.
              </p>
            </div>

            <div className="rounded-3xl bg-white p-6 border border-slate-200 shadow-sm space-y-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#0D6E4E]">
                <MessageCircle className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">3. WhatsApp Join & Staff Scan</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Customers join your WhatsApp Channel and scratch a reward card. Your counter staff uses Staff Mode to scan the coupon QR and apply the discount.
              </p>
            </div>
          </div>
        </section>

        {/* How to Install APK */}
        <section className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">How to Install the APK on Android</h2>
          </div>
          <ol className="space-y-3 text-sm text-slate-700 list-decimal list-inside">
            <li>
              Tap <b>Download Android App (Free APK)</b> above and wait for <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono">TableBack.apk</code> to finish downloading.
            </li>
            <li>
              Open the downloaded file. If Android asks, tap <b>Settings → Allow from this source</b> for your browser.
            </li>
            <li>
              Tap <b>Install</b>, open <b>TableBack</b>, and create your free shop in 30 seconds.
            </li>
          </ol>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 text-center text-xs text-slate-500">
        TableBack — Simple & Free Loyalty App for Indian Local Businesses.
      </footer>
    </div>
  );
};
