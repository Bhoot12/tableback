import React from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Smartphone,
  QrCode,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Check,
  X,
  CreditCard,
  Image as ImageIcon,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F6F2EB] text-[#0B1411]">
      {/* Full-Bleed Editorial Hero with Real Photography */}
      <section className="relative overflow-hidden bg-[#0B1411] text-[#FFFBF5]">
        <img
          src="/images/hero-cafe-bg.jpg"
          alt="Indian cafe counter"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, rgba(11,20,17,0.92) 0%, rgba(11,20,17,0.72) 52%, rgba(179,97,45,0.42) 100%)',
          }}
        />

        {/* Navbar */}
        <header className="relative z-10 mx-auto max-w-6xl px-5 py-5 flex items-center justify-between gap-4">
          <BrandLogo inverted />
          <div className="flex items-center gap-2.5">
            <a
              href="#install-help"
              className="hidden sm:inline-flex items-center rounded-full border border-white/20 bg-white/10 backdrop-blur px-4 py-2 text-xs font-semibold text-white/90 hover:bg-white/15"
            >
              APK Help
            </a>
            <Link
              to="/app"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0B1411] shadow-sm hover:bg-[#F6F2EB]"
            >
              Open App
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Hero Grid */}
        <div className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-8 md:pb-24 md:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/15 px-3.5 py-1.5 text-xs font-bold text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Built for Indian Cafes, Salons, Bakeries &amp; Retail Shops
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold leading-[1.06] tracking-tight text-white">
              Turn one-time walk-ins into regular customers.
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#E7E0D5]">
              One counter QR code. Your customer scans, verifies their mobile number, joins your
              WhatsApp Channel, and scratches a reward card. You send offer flyers back in one tap.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <a
                href="/TableBack.apk"
                download="TableBack.apk"
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#B3612D] px-7 py-4 text-sm sm:text-base font-extrabold text-white shadow-xl shadow-black/30 hover:bg-[#9C5223] active:scale-[0.98]"
              >
                <Download className="h-5 w-5" />
                Download Android App (APK v1.1)
              </a>
              <Link
                to="/app"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 backdrop-blur px-6 py-4 text-sm font-bold text-white hover:bg-white/20"
              >
                <Smartphone className="h-4 w-4 text-emerald-300" />
                Use Web App (No APK warning)
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/75 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Free to start
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Real app icon • 6.1 MB
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Customers need zero app
              </span>
            </div>
          </div>

          {/* Real Visual Phone Mockup Card */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[320px] rounded-[34px] border-[6px] border-[#1E2924] bg-[#F6F2EB] text-[#0B1411] shadow-2xl overflow-hidden">
              <div className="relative h-32">
                <img
                  src="/images/offer-banner.jpg"
                  alt="Cafe offer banner"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1411]/90 via-[#0B1411]/40 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
                      Sample Customer Pass
                    </div>
                    <div className="font-display text-lg font-extrabold leading-tight">
                      Your Shop Name
                    </div>
                  </div>
                  <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                    <QrCode className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="rounded-2xl bg-[#0B1411] px-4 py-5 text-center text-[#FFFBF5] border border-dashed border-amber-400/50">
                  <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
                    Scratch &amp; Reveal
                  </div>
                  <div className="font-mono text-2xl font-extrabold tracking-[0.18em] mt-1 text-emerald-400">
                    10% OFF
                  </div>
                  <div className="text-[11px] text-white/65 mt-1">
                    Verified Mobile • WhatsApp Joined
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white border border-[#E5DDD0] px-3 py-2.5 text-xs">
                  <span className="font-bold text-[#0B1411] inline-flex items-center gap-1.5">
                    <MessageCircle className="h-4 w-4 text-[#0D6E4E]" />
                    WhatsApp Channel
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    Joined ✓
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className={`h-8 flex-1 rounded-full flex items-center justify-center text-xs font-extrabold ${
                        n <= 3
                          ? 'bg-[#B3612D] text-white'
                          : 'bg-white border border-[#DDD3C3] text-[#A89E8E]'
                      }`}
                    >
                      {n}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE vs AFTER VISUAL COMPARISON */}
      <section className="mx-auto max-w-6xl px-5 py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#B3612D]">
            Why Shops Switch
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B1411]">
            Paper bills forget customers. TableBack brings them back.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* BEFORE */}
          <div className="overflow-hidden rounded-3xl border border-[#DFD6C7] bg-white shadow-sm">
            <div className="relative h-52">
              <img
                src="/images/step-qr-scan.jpg"
                alt="Traditional counter"
                className="h-full w-full object-cover grayscale contrast-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <span className="absolute top-4 left-4 rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Before TableBack
              </span>
              <h3 className="absolute bottom-4 left-5 right-5 font-display text-2xl font-extrabold text-white">
                Zero contact after payment
              </h3>
            </div>
            <ul className="p-6 space-y-3 text-sm text-[#4A443C]">
              {[
                'Customer pays the bill, walks out, and you have no number or WhatsApp contact.',
                'Paper punch cards get lost inside wallets and washing machines.',
                'Posting offers in random statuses only reaches a few friends.',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                    <X className="h-3.5 w-3.5" />
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* AFTER */}
          <div className="overflow-hidden rounded-3xl border-2 border-[#0D6E4E]/35 bg-white shadow-md">
            <div className="relative h-52">
              <img
                src="/images/step-growth.jpg"
                alt="Repeat customers with TableBack"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1411]/85 via-[#0B1411]/25 to-transparent" />
              <span className="absolute top-4 left-4 rounded-full bg-[#0D6E4E] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                With TableBack
              </span>
              <h3 className="absolute bottom-4 left-5 right-5 font-display text-2xl font-extrabold text-white">
                Verified WhatsApp list that grows daily
              </h3>
            </div>
            <ul className="p-6 space-y-3 text-sm text-[#2C2823]">
              {[
                'Every scan verifies a real 10-digit Indian mobile number & blocks fake entries.',
                'Customers join your WhatsApp Channel BEFORE unlocking their scratch card.',
                'Send offer flyers & templates back anytime — staff scans coupons in 2 seconds.',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[#0D6E4E]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* BUILT FOR EVERY LOCAL BUSINESS (3 PHOTO CARDS) */}
      <section className="bg-[#ECE5D9] py-16 px-5 border-y border-[#DFD6C7]">
        <div className="mx-auto max-w-6xl space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#0D6E4E]">
                One App, Every Counter
              </p>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-[#0B1411]">
                Designed for busy Indian counters
              </h2>
            </div>
            <p className="text-sm text-[#564E43] max-w-md">
              No training needed. The built-in Spark Spotlight Guide highlights every button and shows what it does.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                img: '/images/hero-cafe-bg.jpg',
                tag: 'Cafes & Bakeries',
                title: 'Table QR + Free Coffee Stamps',
                desc: 'Place QR standees on every table. Reward repeat visits automatically.',
              },
              {
                img: '/images/step-salon-retail.jpg',
                tag: 'Salons & Retail',
                title: 'Festival Flyers on WhatsApp',
                desc: 'Upload your Diwali or weekend flyer and share straight to your customer list.',
              },
              {
                img: '/images/offer-banner.jpg',
                tag: 'Gyms & Clinics',
                title: 'Separate Staff Counter Mode',
                desc: 'Your receptionist scans QR passes with a Staff PIN — owner settings stay locked.',
              },
            ].map((card) => (
              <div
                key={card.tag}
                className="group overflow-hidden rounded-3xl bg-white border border-[#DFD6C7] shadow-sm"
              >
                <div className="h-44 overflow-hidden">
                  <img
                    src={card.img}
                    alt={card.tag}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B3612D]">
                    {card.tag}
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#0B1411]">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[#564E43] leading-relaxed">{card.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FREE vs CONNECTED (HONEST BUSINESS MODEL) */}
      <section className="mx-auto max-w-6xl px-5 py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#B3612D]">
            How Usage &amp; WhatsApp Work
          </p>
          <h2 className="font-display text-3xl font-extrabold text-[#0B1411]">
            Start free today — upgrade only when you connect paid APIs
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white border border-[#DFD6C7] p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-[#0D6E4E]">
                Available Now • ₹0
              </span>
              <ImageIcon className="h-5 w-5 text-[#0D6E4E]" />
            </div>
            <h3 className="font-display text-2xl font-extrabold text-[#0B1411]">
              Free Shop Mode (No API Needed)
            </h3>
            <p className="text-sm text-[#564E43] leading-relaxed">
              Owners don&apos;t need any payment setup or Meta approval to start testing and using TableBack today:
            </p>
            <ul className="space-y-2.5 text-sm text-[#2C2823]">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#0D6E4E]" /> Printable Shop QR &amp; Scratch Card</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#0D6E4E]" /> WhatsApp Channel / Group Join Gate</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#0D6E4E]" /> Upload Offer Flyers + Bulk `wa.me` Queue</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#0D6E4E]" /> Staff Camera QR Scanner &amp; Stamp Card</li>
            </ul>
          </div>

          <div className="rounded-3xl bg-[#0B1411] text-[#FFFBF5] p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-amber-400/20 border border-amber-400/40 px-3 py-1 text-xs font-extrabold text-amber-200">
                Optional Paid Setup Later
              </span>
              <CreditCard className="h-5 w-5 text-amber-300" />
            </div>
            <h3 className="font-display text-2xl font-extrabold text-white">
              UPI Billing &amp; Automated WhatsApp API
            </h3>
            <p className="text-sm text-[#D6CEC2] leading-relaxed">
              When you&apos;re ready to charge shops and send automatic messages without tapping:
            </p>
            <ul className="space-y-2.5 text-sm text-[#EFE9DF]">
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-amber-300 mt-0.5 shrink-0" /> <span><b>Payments:</b> Add your UPI ID (no Razorpay KYC needed to start) and approve UTRs from your laptop admin panel.</span></li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-amber-300 mt-0.5 shrink-0" /> <span><b>WhatsApp API:</b> Enable Meta Embedded Signup v5 so each shop connects their own WhatsApp Business number &amp; pays Meta directly.</span></li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-amber-300 mt-0.5 shrink-0" /> <span><b>Real SMS OTP:</b> Add a Fast2SMS or MSG91 DLT key to send live 4-digit SMS codes.</span></li>
            </ul>
          </div>
        </div>
      </section>

      {/* HONEST APK WARNING EXPLANATION + ZERO-WARNING INSTALL */}
      <section id="install-help" className="mx-auto max-w-6xl px-5 pb-16">
        <div className="overflow-hidden rounded-3xl border border-[#DFD6C7] bg-white shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#B3612D]">
                <ShieldCheck className="h-4 w-4" />
                Why Android shows “File might be harmful”
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[#0B1411]">
                It is normal for every APK downloaded outside Google Play Store.
              </h2>
              <p className="text-sm text-[#564E43] leading-relaxed">
                Android Chrome &amp; Play Protect always show a warning for direct `.apk` files from websites until the app is published on the Google Play Store (which requires a one-time \$25 Google Play Developer account). Our APK only requests <b>Internet</b> and <b>Camera</b> (for scanning customer QR codes).
              </p>
              <ol className="space-y-2 text-sm text-[#2C2823] list-decimal list-inside">
                <li>Tap <b>Download Android App (APK v1.1)</b> and select <b>Download anyway</b>.</li>
                <li>Open <b>TableBack.apk</b> → tap <b>Settings → Allow from this source</b>.</li>
                <li>If Play Protect prompts, tap <b>More details → Install anyway</b>.</li>
              </ol>
            </div>
            <div className="lg:col-span-5 bg-[#0B1411] text-white p-6 sm:p-8 flex flex-col justify-center space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Zero-Warning Option
              </div>
              <h3 className="font-display text-xl font-extrabold">
                Install as a Web App from Chrome
              </h3>
              <p className="text-sm text-white/75 leading-relaxed">
                Don&apos;t want the APK warning? Open the Web App in Chrome on your Android phone, tap the <b>⋮ menu → Add to Home screen / Install app</b>. It installs the exact same TableBack logo on your phone with zero Play Protect warning!
              </p>
              <Link
                to="/app"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-[#0B1411] hover:bg-emerald-400"
              >
                Open Web App Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#DFD6C7] bg-[#ECE5D9] py-8 px-5">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" />
          <p className="text-xs text-[#6B6154]">
            TableBack v1.1 • QR Loyalty, Flyers &amp; WhatsApp for Indian Local Businesses.
          </p>
        </div>
      </footer>
    </div>
  );
};
