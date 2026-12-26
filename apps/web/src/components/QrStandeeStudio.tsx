import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

export type StandeeThemeId =
  | 'cute_crew'
  | 'kawaii_boba'
  | 'warm_espresso'
  | 'midnight_gold'
  | 'terracotta_arch'
  | 'botanical_sage'
  | 'festive_marigold'
  | 'bold_pop';

export interface StandeeThemeMeta {
  id: StandeeThemeId;
  name: string;
  tag: string;
  swatchBg: string;
  swatchAccent: string;
  dark?: boolean;
}

export const STANDEE_THEMES: StandeeThemeMeta[] = [
  { id: 'cute_crew', name: 'Cute Crew', tag: 'Cute', swatchBg: '#FFF7E8', swatchAccent: '#E08E5A' },
  { id: 'kawaii_boba', name: 'Kawaii Pastel', tag: 'Cute', swatchBg: '#FFF1F2', swatchAccent: '#EC7A96' },
  { id: 'warm_espresso', name: 'Porcelain Spruce', tag: 'Classic', swatchBg: '#F6F8F7', swatchAccent: '#0D241C' },
  { id: 'midnight_gold', name: 'Midnight Gold', tag: 'Luxury', swatchBg: '#1B1613', swatchAccent: '#D8B165', dark: true },
  { id: 'terracotta_arch', name: 'Jaipur Arch', tag: 'Artisan', swatchBg: '#FBF1E6', swatchAccent: '#B85A3A' },
  { id: 'botanical_sage', name: 'Botanical Sage', tag: 'Fresh', swatchBg: '#EEF5F0', swatchAccent: '#2D6A4F' },
  { id: 'festive_marigold', name: 'Indian Festive', tag: 'Festive', swatchBg: '#FFF6E5', swatchAccent: '#D97706' },
  { id: 'bold_pop', name: 'Modern Pop', tag: 'Bold', swatchBg: '#FFFFFF', swatchAccent: '#D94F2A' },
];

export interface StandeeRenderProps {
  themeId: StandeeThemeId;
  cafeName: string;
  city: string;
  accentColor: string;
  logoInitials: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  offerTitle: string;
  headline: string;
  qrUrl: string;
  tableLabel?: string;
  tableCode?: string;
  showCover?: boolean;
  qrWrapRef?: React.RefObject<HTMLDivElement>;
}

/**
 * Live Printable & Previewable QR Standee Card supporting 8 distinct themes
 * (Cute Mascot Crew, Kawaii Pastel, Warm Espresso, Midnight Gold, Jaipur Arch, Botanical Sage, Festive Marigold, Modern Pop).
 */
export const QrStandeePoster: React.FC<StandeeRenderProps> = ({
  themeId,
  cafeName,
  city,
  accentColor,
  logoInitials,
  logoUrl,
  coverImageUrl,
  offerTitle,
  headline,
  qrUrl,
  tableLabel,
  tableCode,
  showCover = false,
  qrWrapRef,
}) => {
  const isDark = themeId === 'midnight_gold';

  const cardStyle: React.CSSProperties = (() => {
    switch (themeId) {
      case 'cute_crew':
        return {
          background: 'linear-gradient(180deg, #FFF8EC 0%, #FFEED6 100%)',
          borderColor: '#F0C78E',
        };
      case 'kawaii_boba':
        return {
          background: 'linear-gradient(165deg, #FFF1F5 0%, #FFF9ED 55%, #EFF9F4 100%)',
          borderColor: '#F6C2D0',
        };
      case 'midnight_gold':
        return {
          background: 'linear-gradient(180deg, #211B18 0%, #14100E 100%)',
          borderColor: '#B58A42',
        };
      case 'terracotta_arch':
        return {
          background: 'linear-gradient(180deg, #FBF1E6 0%, #F4E2D0 100%)',
          borderColor: '#D69A7B',
        };
      case 'botanical_sage':
        return {
          background: 'linear-gradient(180deg, #F1F8F3 0%, #E2EFE6 100%)',
          borderColor: '#A9CEB8',
        };
      case 'festive_marigold':
        return {
          background: 'linear-gradient(180deg, #FFF7E4 0%, #FDE8C4 100%)',
          borderColor: '#E59A38',
        };
      case 'bold_pop':
        return {
          background: '#FFFFFF',
          borderColor: '#0D241C',
        };
      case 'warm_espresso':
      default:
        return {
          background: '#FFFFFF',
          borderColor: '#D7DDD5',
        };
    }
  })();

  const offerBoxClass = (() => {
    switch (themeId) {
      case 'cute_crew':
        return 'bg-white/90 border-2 border-dashed border-[#E6A962] text-[#1F1A17]';
      case 'kawaii_boba':
        return 'bg-white/90 border-2 border-[#F4B4C6] text-[#3D2430]';
      case 'midnight_gold':
        return 'bg-[#2A221D] border border-[#C9A057]/50 text-[#FAF7F2]';
      case 'terracotta_arch':
        return 'bg-[#B85A3A] text-[#FFF8F2]';
      case 'botanical_sage':
        return 'bg-[#2D6A4F] text-[#F4FAF6]';
      case 'festive_marigold':
        return 'bg-gradient-to-r from-[#C85A17] to-[#D98218] text-white';
      case 'bold_pop':
        return 'bg-[#0D241C] text-[#F6F8F7]';
      default:
        return 'bg-[#EEF1EC] text-[#0D241C]';
    }
  })();

  const headlineColor = (() => {
    switch (themeId) {
      case 'cute_crew':
        return 'text-[#C26A27]';
      case 'kawaii_boba':
        return 'text-[#D45B7A]';
      case 'midnight_gold':
        return 'text-[#E5C687]';
      case 'terracotta_arch':
      case 'botanical_sage':
      case 'festive_marigold':
      case 'bold_pop':
        return 'text-white/85';
      default:
        return 'text-[#D94F2A]';
    }
  })();

  const qrFrameBorder = (() => {
    switch (themeId) {
      case 'cute_crew':
        return 'border-[#E08E5A]';
      case 'kawaii_boba':
        return 'border-[#EC7A96]';
      case 'midnight_gold':
        return 'border-[#D8B165]';
      case 'terracotta_arch':
        return 'border-[#B85A3A]';
      case 'botanical_sage':
        return 'border-[#2D6A4F]';
      case 'festive_marigold':
        return 'border-[#D97706]';
      default:
        return 'border-[#0D241C]';
    }
  })();

  return (
    <div
      style={{ ...cardStyle, printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
      className="print-only-card relative mx-auto max-w-md overflow-hidden rounded-3xl border-2 shadow-sm"
    >
      {/* Decorative Theme Top Band / Pattern */}
      {showCover && coverImageUrl ? (
        <div className="relative h-32 w-full overflow-hidden">
          <img src={coverImageUrl} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
        </div>
      ) : themeId === 'cute_crew' ? (
        <svg viewBox="0 0 400 44" className="block h-10 w-full" preserveAspectRatio="none" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path
              key={i}
              d={`M ${i * 50} 0 H ${(i + 1) * 50} V 22 A 25 22 0 0 1 ${i * 50} 22 Z`}
              fill={i % 2 === 0 ? '#E89B5B' : '#F6C98F'}
            />
          ))}
        </svg>
      ) : themeId === 'kawaii_boba' ? (
        <div className="relative flex items-center justify-between bg-gradient-to-r from-[#FAD2DF] via-[#FFE5CC] to-[#D4F0E2] px-5 py-2.5 text-[11px] font-bold tracking-wider text-[#7A3B52]">
          <span>★ SWEET REWARD PASS</span>
          <span>♥ SCAN &amp; SMILE</span>
        </div>
      ) : themeId === 'midnight_gold' ? (
        <div className="h-2.5 w-full bg-gradient-to-r from-[#8E692C] via-[#E5C687] to-[#8E692C]" />
      ) : themeId === 'terracotta_arch' ? (
        <svg viewBox="0 0 400 42" className="block h-9 w-full" preserveAspectRatio="none" aria-hidden="true">
          <rect width="400" height="42" fill="#B85A3A" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <polygon
              key={i}
              points={`${i * 40 + 20},10 ${i * 40 + 32},26 ${i * 40 + 20},38 ${i * 40 + 8},26`}
              fill="#FBF1E6"
              opacity="0.32"
            />
          ))}
        </svg>
      ) : themeId === 'botanical_sage' ? (
        <svg viewBox="0 0 400 46" className="block h-10 w-full" preserveAspectRatio="none" aria-hidden="true">
          <rect width="400" height="46" fill="#2D6A4F" />
          <path d="M0 46 Q60 10 130 34 T270 28 T400 46 Z" fill="#529471" opacity="0.55" />
          <circle cx="54" cy="20" r="6" fill="#D8EFE2" opacity="0.45" />
          <circle cx="344" cy="18" r="7" fill="#D8EFE2" opacity="0.4" />
        </svg>
      ) : themeId === 'festive_marigold' ? (
        <svg viewBox="0 0 400 48" className="block h-11 w-full" preserveAspectRatio="none" aria-hidden="true">
          <rect width="400" height="10" fill="#B45309" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <path
                d={`M ${i * 80} 10 Q ${i * 80 + 40} 44 ${(i + 1) * 80} 10`}
                fill="none"
                stroke="#D97706"
                strokeWidth="4"
              />
              <circle cx={i * 80 + 40} cy="30" r="7" fill="#F59E0B" />
              <circle cx={i * 80 + 40} cy="30" r="3" fill="#B91C1C" />
            </g>
          ))}
        </svg>
      ) : themeId === 'bold_pop' ? (
        <div
          className="flex items-center justify-between px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-white"
          style={{ backgroundColor: accentColor || '#0D241C' }}
        >
          <span>1. Scan</span>
          <span>→ 2. Unlock</span>
          <span>→ 3. Enjoy</span>
        </div>
      ) : (
        <div className="h-3.5 w-full" style={{ backgroundColor: accentColor || '#0D241C' }} />
      )}

      {/* Subtle Corner Ornaments */}
      {themeId === 'midnight_gold' && (
        <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C9A057]/30" />
      )}
      {themeId === 'botanical_sage' && (
        <svg viewBox="0 0 120 120" className="pointer-events-none absolute -right-4 bottom-12 h-28 w-28 opacity-20" aria-hidden="true">
          <path d="M100 110 C60 95 30 60 20 15 C55 25 90 55 100 110 Z" fill="#2D6A4F" />
          <path d="M100 110 C75 75 55 45 20 15" stroke="#1F4D39" strokeWidth="3" fill="none" />
        </svg>
      )}
      {themeId === 'kawaii_boba' && (
        <>
          <svg viewBox="0 0 64 64" className="pointer-events-none absolute left-3 top-14 h-12 w-12 opacity-85" aria-hidden="true">
            {/* Cute smiling coffee cup doodle */}
            <rect x="14" y="20" width="32" height="32" rx="10" fill="#FFE0EB" stroke="#D45B7A" strokeWidth="2.5" />
            <path d="M46 26 H52 A5 5 0 0 1 52 38 H46" fill="none" stroke="#D45B7A" strokeWidth="2.5" />
            <circle cx="24" cy="34" r="2.2" fill="#3D2430" />
            <circle cx="36" cy="34" r="2.2" fill="#3D2430" />
            <path d="M27 39 Q30 43 33 39" fill="none" stroke="#3D2430" strokeWidth="2" strokeLinecap="round" />
            <circle cx="21" cy="37" r="2.2" fill="#F69CB5" />
            <circle cx="39" cy="37" r="2.2" fill="#F69CB5" />
          </svg>
          <svg viewBox="0 0 64 64" className="pointer-events-none absolute right-3 top-14 h-11 w-11 opacity-85" aria-hidden="true">
            {/* Cute sparkles & heart */}
            <path d="M32 10 L36 22 L48 26 L36 30 L32 42 L28 30 L16 26 L28 22 Z" fill="#F6C86E" />
            <path d="M48 44 C48 40 54 40 54 44 C54 48 48 52 48 52 C48 52 42 48 42 44 C42 40 48 40 48 44 Z" fill="#EC7A96" />
          </svg>
        </>
      )}

      {/* Main Content Body */}
      <div className="relative px-7 pb-7 pt-6 text-center">
        {/* Cafe Logo + Title */}
        <div className="mx-auto flex items-center justify-center gap-2.5">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={cafeName}
              className={`h-11 w-11 rounded-xl border object-cover ${isDark ? 'border-[#C9A057]/50' : 'border-[#D7DDD5]'}`}
            />
          ) : (
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl font-display text-sm font-bold text-white shadow-sm"
              style={{ backgroundColor: isDark ? '#B58A42' : accentColor || '#0D241C' }}
            >
              {logoInitials || 'TB'}
            </div>
          )}
          <div className="text-left">
            <p className={`font-display text-xl font-bold leading-tight ${isDark ? 'text-[#F6F8F7]' : 'text-[#0D241C]'}`}>
              {cafeName}
            </p>
            <p className={`text-xs ${isDark ? 'text-[#D7DDD5]' : 'text-[#465850]'}`}>{city}</p>
          </div>
        </div>

        {/* Offer Highlight Box */}
        <div className={`mt-5 rounded-2xl px-5 py-4 shadow-sm ${offerBoxClass}`}>
          <p className={`text-[11px] font-bold uppercase tracking-widest ${headlineColor}`}>
            {headline || 'Scan to unlock'}
          </p>
          <p className="font-display mt-1 text-2xl font-bold leading-snug">
            {offerTitle || '20% OFF your next visit'}
          </p>
        </div>

        {/* QR Code Frame + Cute Mascot Peeks */}
        <div className="relative mt-6 flex items-center justify-center">
          {themeId === 'cute_crew' && (
            <>
              <img
                src="/mascot/dog-joy.webp"
                alt=""
                aria-hidden="true"
                className="pointer-events-none -mr-4 h-20 w-20 self-end object-contain drop-shadow-sm"
              />
            </>
          )}

          <div
            ref={qrWrapRef}
            className={`relative z-10 inline-flex flex-col items-center rounded-2xl border-2 bg-white p-4 shadow-sm ${qrFrameBorder}`}
          >
            {qrUrl && <QRCodeSVG value={qrUrl} size={176} fgColor="#0D241C" bgColor="#FFFFFF" level="M" />}
            {tableCode && (
              <span className="mt-2.5 rounded-full bg-[#F6F8F7] px-3 py-0.5 text-[11px] font-semibold text-[#465850]">
                {tableLabel || tableCode} · {tableCode}
              </span>
            )}
          </div>

          {themeId === 'cute_crew' && (
            <img
              src="/mascot/cat-joy.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none -ml-4 h-20 w-20 self-end object-contain drop-shadow-sm"
            />
          )}
        </div>

        <p className={`mt-4 text-xs ${isDark ? 'text-[#D7DDD5]' : 'text-[#465850]'}`}>
          Point your phone camera · Instant reward pass · No app download
        </p>
      </div>
    </div>
  );
};

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a print-ready 1000x1350 PNG matching the exact selected Standee Background Theme.
 */
export async function exportStandeePng(params: {
  svgEl: SVGSVGElement;
  themeId: StandeeThemeId;
  cafeName: string;
  city: string;
  accentColor: string;
  offerTitle: string;
  headline: string;
  logoUrl: string | null;
  tableLabel?: string;
  tableCode?: string;
}): Promise<string> {
  const { svgEl, themeId, cafeName, city, accentColor, offerTitle, headline, logoUrl, tableLabel, tableCode } = params;
  const w = 1000;
  const h = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const isDark = themeId === 'midnight_gold';

  // 1. Outer sheet background
  ctx.fillStyle = isDark ? '#0D241C' : '#F6F8F7';
  ctx.fillRect(0, 0, w, h);

  // 2. Card body with theme gradient
  const grad = ctx.createLinearGradient(0, 50, 0, h - 50);
  if (themeId === 'cute_crew') {
    grad.addColorStop(0, '#FFF8EC');
    grad.addColorStop(1, '#FFEED6');
  } else if (themeId === 'kawaii_boba') {
    grad.addColorStop(0, '#FFF1F5');
    grad.addColorStop(0.55, '#FFF9ED');
    grad.addColorStop(1, '#EFF9F4');
  } else if (themeId === 'midnight_gold') {
    grad.addColorStop(0, '#221C18');
    grad.addColorStop(1, '#14100E');
  } else if (themeId === 'terracotta_arch') {
    grad.addColorStop(0, '#FBF1E6');
    grad.addColorStop(1, '#F4E2D0');
  } else if (themeId === 'botanical_sage') {
    grad.addColorStop(0, '#F1F8F3');
    grad.addColorStop(1, '#E2EFE6');
  } else if (themeId === 'festive_marigold') {
    grad.addColorStop(0, '#FFF7E4');
    grad.addColorStop(1, '#FDE8C4');
  } else {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(1, '#FFFFFF');
  }

  const borderColorMap: Record<StandeeThemeId, string> = {
    cute_crew: '#E89B5B',
    kawaii_boba: '#EC7A96',
    warm_espresso: '#D7DDD5',
    midnight_gold: '#C9A057',
    terracotta_arch: '#B85A3A',
    botanical_sage: '#2D6A4F',
    festive_marigold: '#D97706',
    bold_pop: '#0D241C',
  };

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(56, 56, w - 112, h - 112, 46);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // 3. Top theme banner inside clipped card
  if (themeId === 'cute_crew') {
    const count = 8;
    const sw = (w - 112) / count;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#E89B5B' : '#F6C98F';
      ctx.beginPath();
      ctx.rect(56 + i * sw, 56, sw, 46);
      ctx.arc(56 + i * sw + sw / 2, 102, sw / 2, 0, Math.PI);
      ctx.fill();
    }
  } else if (themeId === 'kawaii_boba') {
    const bGrad = ctx.createLinearGradient(56, 56, w - 56, 56);
    bGrad.addColorStop(0, '#FAD2DF');
    bGrad.addColorStop(0.5, '#FFE5CC');
    bGrad.addColorStop(1, '#D4F0E2');
    ctx.fillStyle = bGrad;
    ctx.fillRect(56, 56, w - 112, 74);
    ctx.fillStyle = '#7A3B52';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★  SWEET REWARD PASS  ♥  SCAN & SMILE  ★', w / 2, 102);
  } else if (themeId === 'midnight_gold') {
    const gBar = ctx.createLinearGradient(56, 56, w - 56, 56);
    gBar.addColorStop(0, '#8E692C');
    gBar.addColorStop(0.5, '#E5C687');
    gBar.addColorStop(1, '#8E692C');
    ctx.fillStyle = gBar;
    ctx.fillRect(56, 56, w - 112, 22);
    ctx.strokeStyle = 'rgba(201,160,87,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(84, 84, w - 168, h - 168, 32);
    ctx.stroke();
  } else if (themeId === 'terracotta_arch') {
    ctx.fillStyle = '#B85A3A';
    ctx.fillRect(56, 56, w - 112, 72);
  } else if (themeId === 'botanical_sage') {
    ctx.fillStyle = '#2D6A4F';
    ctx.fillRect(56, 56, w - 112, 72);
  } else if (themeId === 'festive_marigold') {
    ctx.fillStyle = '#B45309';
    ctx.fillRect(56, 56, w - 112, 26);
    for (let i = 0; i < 6; i++) {
      const x1 = 56 + i * ((w - 112) / 6);
      const x2 = x1 + (w - 112) / 6;
      const mx = (x1 + x2) / 2;
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x1, 82);
      ctx.quadraticCurveTo(mx, 148, x2, 82);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(mx, 122, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.arc(mx, 122, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (themeId === 'bold_pop') {
    ctx.fillStyle = accentColor || '#0D241C';
    ctx.fillRect(56, 56, w - 112, 78);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1. SCAN   →   2. UNLOCK   →   3. ENJOY', w / 2, 104);
  } else {
    ctx.fillStyle = accentColor || '#0D241C';
    ctx.fillRect(56, 56, w - 112, 34);
  }
  ctx.restore();

  // Outer card border stroke
  ctx.strokeStyle = borderColorMap[themeId];
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(56, 56, w - 112, h - 112, 46);
  ctx.stroke();

  // 4. Optional Cafe Logo + Cafe Name & City
  let titleY = 230;
  if (logoUrl) {
    const logoImg = await loadImageSafe(logoUrl);
    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(w / 2 - 42, 152, 84, 84, 20);
      ctx.clip();
      ctx.drawImage(logoImg, w / 2 - 42, 152, 84, 84);
      ctx.restore();
      titleY = 285;
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = isDark ? '#F6F8F7' : '#0D241C';
  ctx.font = '700 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(cafeName || 'Your Business', w / 2, titleY, w - 200);
  ctx.fillStyle = isDark ? '#D7DDD5' : '#465850';
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(city || '', w / 2, titleY + 42, w - 200);

  // 5. Offer Highlight Box
  const offerY = titleY + 72;
  const offerBgMap: Record<StandeeThemeId, string> = {
    cute_crew: '#FFFFFF',
    kawaii_boba: '#FFFFFF',
    warm_espresso: '#EEF1EC',
    midnight_gold: '#2A221D',
    terracotta_arch: '#B85A3A',
    botanical_sage: '#2D6A4F',
    festive_marigold: '#D97706',
    bold_pop: '#0D241C',
  };
  const offerSolidDarkText = themeId === 'cute_crew' || themeId === 'kawaii_boba' || themeId === 'warm_espresso';
  ctx.fillStyle = offerBgMap[themeId];
  ctx.beginPath();
  ctx.roundRect(130, offerY, w - 260, 170, 28);
  ctx.fill();
  if (themeId === 'cute_crew' || themeId === 'kawaii_boba' || themeId === 'midnight_gold') {
    ctx.strokeStyle = borderColorMap[themeId];
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.fillStyle = offerSolidDarkText ? (themeId === 'warm_espresso' ? '#D94F2A' : borderColorMap[themeId]) : '#F7E7C4';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText((headline || 'SCAN TO UNLOCK').toUpperCase(), w / 2, offerY + 56, w - 320);
  ctx.fillStyle = offerSolidDarkText ? '#0D241C' : '#FFFFFF';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(offerTitle || '20% OFF your next visit', w / 2, offerY + 122, w - 320);

  // 6. Mascot illustrations for Cute Crew theme
  const qrTop = offerY + 218;
  if (themeId === 'cute_crew') {
    const [dogImg, catImg] = await Promise.all([
      loadImageSafe('/mascot/dog-joy.webp'),
      loadImageSafe('/mascot/cat-joy.webp'),
    ]);
    if (dogImg) ctx.drawImage(dogImg, 78, qrTop + 260, 178, 178);
    if (catImg) ctx.drawImage(catImg, w - 256, qrTop + 260, 178, 178);
  }

  // 7. QR Code white card
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = borderColorMap[themeId];
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 245, qrTop, 490, 490, 32);
  ctx.fill();
  ctx.stroke();

  const svgXml = new XMLSerializer().serializeToString(svgEl);
  const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  const qrImg = await loadImageSafe(svgUrl);
  if (qrImg) {
    ctx.drawImage(qrImg, w / 2 - 205, qrTop + 40, 410, 410);
  }
  URL.revokeObjectURL(svgUrl);

  // 8. Table Badge + Footer
  const badgeY = qrTop + 520;
  if (tableCode) {
    ctx.fillStyle = isDark ? '#2A221D' : '#F6F8F7';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 200, badgeY, 400, 52, 26);
    ctx.fill();
    ctx.fillStyle = isDark ? '#E5C687' : '#0D241C';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(`${tableLabel || tableCode} · ${tableCode}`, w / 2, badgeY + 34, 360);
  }

  ctx.fillStyle = isDark ? '#D7DDD5' : '#465850';
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText('Point your phone camera · Instant reward pass · No app download', w / 2, h - 98, w - 180);

  return canvas.toDataURL('image/png');
}
