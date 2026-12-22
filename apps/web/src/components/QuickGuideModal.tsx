import React, { useEffect } from 'react';
import {
  X,
  Home,
  Palette,
  QrCode,
  Gift,
  ScanLine,
  Users,
  ShieldCheck,
  Receipt,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';
import type { DashTab } from '../pages/owner/types';

interface GuideItem {
  title: string;
  where: string;
  whatItDoes: string;
  whatToDo: string;
  icon: LucideIcon;
  tab: DashTab;
  sub?: string;
}

const OWNER_GUIDE_ITEMS: GuideItem[] = [
  {
    title: '1. Upload Your Cafe Logo & Photos',
    where: 'Setup → Branding & Photos',
    whatItDoes: 'Sets your real cafe logo, cover photo, tagline, and brand color across guest passes and standees.',
    whatToDo: 'Upload your cafe logo & interior photo, then click "Save Cafe Branding & Photos".',
    icon: Palette,
    tab: 'settings',
    sub: 'branding',
  },
  {
    title: '2. Print Your Counter & Table QR Standees',
    where: 'Tables & QR',
    whatItDoes: 'Creates trackable QR codes for each table or counter and builds a print-ready standee poster.',
    whatToDo: 'Add your tables (e.g. T01, COUNTER), preview the standee, and click "Print Standee Card".',
    icon: QrCode,
    tab: 'qr',
  },
  {
    title: '3. Set Your Welcome Offer & Stamp Card',
    where: 'Offers & Campaigns → Welcome Pass & Stamps',
    whatItDoes: 'Controls the discount guests unlock on scan and the loyalty stamp card reward.',
    whatToDo: 'Pick % Off, Flat ₹ Off, or Free Item, set minimum bill & validity, and save.',
    icon: Gift,
    tab: 'marketing',
    sub: 'offers',
  },
  {
    title: '4. Turn On Automatic Birthdays & Festivals',
    where: 'Offers & Campaigns → Birthdays & Festivals',
    whatItDoes: 'Automatically invites guests back 7 days before birthdays, on their birthday, and on Indian festivals.',
    whatToDo: 'Review your message templates, switch on your festivals, and click "Save Automation Rules".',
    icon: CheckCircle2,
    tab: 'marketing',
    sub: 'automations',
  },
  {
    title: '5. Redeem Passes at Billing (3 Seconds)',
    where: 'Redeem Desk (or Staff Counter Mode)',
    whatItDoes: 'Scans the guest QR pass, auto-calculates the exact discount, and logs repeat revenue + visit stamps.',
    whatToDo: 'Scan with camera, upload a QR photo, or type the short code → enter bill ₹ → tap "Mark Redeemed".',
    icon: ScanLine,
    tab: 'redeem',
  },
  {
    title: '6. Track Growth & Daily Activity',
    where: 'Overview (Home)',
    whatItDoes: 'Shows today’s QR signups, monthly redemptions, repeat revenue, trend chart, and message credits.',
    whatToDo: 'Check your daily scans & upcoming birthdays here anytime.',
    icon: Home,
    tab: 'home',
  },
  {
    title: '7. Manage Guests & Send Campaigns',
    where: 'Guests / Offers → Send Campaign',
    whatItDoes: 'Search guests, view visit & message logs, export CSV, or broadcast weekend flyer offers.',
    whatToDo: 'Click any guest row for full history, or attach a flyer photo to send a campaign.',
    icon: Users,
    tab: 'customers',
  },
  {
    title: '8. Staff PINs, Security & Plan Billing',
    where: 'Setup → Staff & Security / Plans & Billing',
    whatItDoes: 'Share the restricted Staff Counter link, rotate Staff PINs, and renew plans or buy top-up credits.',
    whatToDo: 'Give billing staff only the Staff Counter link + Staff PIN so owner billing stays private.',
    icon: ShieldCheck,
    tab: 'settings',
    sub: 'staff',
  },
];

export const OwnerGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onJump: (tab: DashTab, sub?: string) => void;
}> = ({ open, onClose, onJump }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/45 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="TableBack Owner Guide"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E6DFD3] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F1E3] text-[#966F2F]">
              <BookOpen className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1F1A17]">
                Quick Guide — What Is Where &amp; What To Do
              </h2>
              <p className="text-xs text-[#6B6056]">
                Follow steps 1–5 once to launch your cafe. Click any step to jump straight there.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B6056] hover:bg-[#F3EEE5] hover:text-[#1F1A17]"
            aria-label="Close guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3-step summary strip */}
        <div className="grid grid-cols-1 gap-2 border-b border-[#E6DFD3] bg-[#F7F1E3]/70 px-6 py-3 text-xs sm:grid-cols-3">
          <div className="flex items-center gap-2 font-medium text-[#1F1A17]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#B58A42] text-[10px] font-bold text-white">1</span>
            Print QR Standee &amp; place on counter
          </div>
          <div className="flex items-center gap-2 font-medium text-[#1F1A17]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#B58A42] text-[10px] font-bold text-white">2</span>
            Guest scans &amp; gets instant pass
          </div>
          <div className="flex items-center gap-2 font-medium text-[#1F1A17]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2D6A4F] text-[10px] font-bold text-white">3</span>
            Staff scans at billing &amp; tracks repeat sales
          </div>
        </div>

        {/* Scrollable Section Map */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
          {OWNER_GUIDE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6DFD3] bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#B58A42]">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#1F1A17]">{item.title}</h3>
                      <span className="rounded-full bg-[#F3EEE5] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B6056]">
                        Where: {item.where}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B6056]">{item.whatItDoes}</p>
                    <p className="text-xs font-medium text-[#2D6A4F]">
                      <strong>What to do:</strong> {item.whatToDo}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onJump(item.tab, item.sub);
                    onClose();
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42] hover:bg-[#F7F1E3]"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#E6DFD3] bg-white px-6 py-3.5 text-xs text-[#6B6056]">
          <span className="inline-flex items-center gap-1.5">
            <Receipt className="h-3.5 w-3.5 text-[#B58A42]" />
            Need to renew or top up? Open <strong>Setup → Plans &amp; Billing</strong>.
          </span>
          <button type="button" onClick={onClose} className="tb-btn-espresso px-4 py-2 text-xs">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export const StaffGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Staff Counter Guide"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6DFD3] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-[#B58A42]" />
            <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Staff Counter Guide</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-[#6B6056] hover:bg-[#F3EEE5]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 p-5 text-xs">
          {[
            {
              step: '1',
              title: 'Scan QR or Type Code',
              desc: 'Tap "Scan QR" to point the camera at the guest’s pass, upload a screenshot, or switch to "Type Code" and enter the short code shown under their QR.',
            },
            {
              step: '2',
              title: 'Enter Total Bill Amount (₹)',
              desc: 'Type the bill amount before discount. TableBack automatically checks the minimum bill and shows the exact discount and final amount to collect.',
            },
            {
              step: '3',
              title: 'Mark Used & Add Visit Stamp',
              desc: 'Tap "Mark Used & Save Bill". If the guest already used their welcome offer on a previous day, tap "+1 Repeat Visit Stamp Only" to reward their return.',
            },
          ].map((s) => (
            <div key={s.step} className="flex gap-3 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1F1A17] text-[11px] font-bold text-white">
                {s.step}
              </span>
              <div>
                <p className="font-semibold text-[#1F1A17]">{s.title}</p>
                <p className="mt-0.5 leading-relaxed text-[#6B6056]">{s.desc}</p>
              </div>
            </div>
          ))}
          <button type="button" onClick={onClose} className="tb-btn-primary mt-2 w-full py-2.5 text-sm">
            Ready to scan
          </button>
        </div>
      </div>
    </div>
  );
};
