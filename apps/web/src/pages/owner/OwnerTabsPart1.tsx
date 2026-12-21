import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Send, Plus, Trash2, Printer, Download, ImagePlus, X, MessageCircle, Mail, Smartphone, ChevronDown, ChevronUp } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiFetch, ApiError, formatInr } from '../../lib/api';

const QUICK_TEMPLATES = [
  {
    id: 'weekend',
    label: 'Weekend Special',
    desc: 'Bring customers in this weekend',
    title: 'Weekend Special Offer',
    text: 'Hi {{name}}! Drop by {{cafe}} this weekend and enjoy 20% OFF your visit. Show code {{code}} at the counter.',
    image: '/images/hero-cafe-bg.jpg',
  },
  {
    id: 'festival',
    label: 'Festival Offer',
    desc: 'Diwali, Holi, New Year & more',
    title: 'Festive Celebration Offer',
    text: 'Happy festivities {{name}}! Celebrate with us at {{cafe}} and get a special gift using code {{code}}.',
    image: '/images/step-salon-retail.jpg',
  },
  {
    id: 'birthday',
    label: 'Birthday Treat',
    desc: 'Warm wish with a free reward',
    title: 'Happy Birthday from us!',
    text: 'Happy Birthday {{name}}! Enjoy a complimentary treat from {{cafe}} this week. Just show code {{code}}.',
    image: '/images/step-qr-scan.jpg',
  },
  {
    id: 'missyou',
    label: 'We Miss You',
    desc: 'Win back past customers',
    title: 'We miss seeing you!',
    text: 'Hey {{name}}, it has been a while! Come back to {{cafe}} and get 15% OFF with code {{code}}.',
    image: '',
  },
  {
    id: 'blank',
    label: 'Write Own',
    desc: 'Start with a blank message',
    title: '',
    text: 'Hi {{name}}, ',
    image: '',
  },
];

export const CampaignsTab: React.FC<{ cafeName: string; onJumpBilling: () => void }> = ({ cafeName, onJumpBilling }) => {
  const [selectedTpl, setSelectedTpl] = useState('weekend');
  const [title, setTitle] = useState('Weekend Special Offer');
  const [channel, setChannel] = useState<'whatsapp' | 'email' | 'sms'>('whatsapp');
  const [audience, setAudience] = useState<'all' | 'unused' | 'dormant'>('all');
  const [body, setBody] = useState('Hi {{name}}! Drop by {{cafe}} this weekend and enjoy 20% OFF your visit. Show code {{code}} at the counter.');
  const [imageUrl, setImageUrl] = useState<string>('/images/hero-cafe-bg.jpg');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [estimate, setEstimate] = useState<{
    recipientCount: number;
    unitsPerGuest: number;
    totalUnits: number;
    remainingQuota: number;
    totalLimit: number;
    usedQuota: number;
    wouldExceedCap: boolean;
    maxSendableGuests: number;
    isExpired: boolean;
    smsAnalysis: { encoding: string; length: number; credits: number; singleLimit: number; warning: string | null };
    dltPreview: string;
    promoWindow: { allowed: boolean; istFormatted: string };
  } | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  const refreshEstimate = () => {
    apiFetch<typeof estimate>('/api/owner/campaigns/estimate', {
      method: 'POST',
      scope: 'owner',
      body: JSON.stringify({ channel, body, audience }),
    })
      .then((res) => setEstimate(res))
      .catch(() => {});
  };

  useEffect(() => {
    const t = setTimeout(refreshEstimate, 180);
    return () => clearTimeout(t);
  }, [channel, body, audience]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const previewText = body
    .replace(/\{\{name\}\}/g, 'Aarav')
    .replace(/\{\{code\}\}/g, 'VIP-101A')
    .replace(/\{\{cafe\}\}/g, cafeName)
    .replace(/\{\{expiry\}\}/g, '30 days');

  const handleSend = async (sendUpToCap = false) => {
    if (!body.trim()) {
      setStatusMsg({ type: 'err', text: 'Please write a short message first.' });
      return;
    }
    setSending(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ campaign: { sentCount: number; blockedCount: number } }>('/api/owner/campaigns/send', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ title: title.trim() || `${cafeName} Offer`, channel, body, audience, sendUpToCap }),
      });
      setStatusMsg({
        type: 'ok',
        text: `Sent to ${res.campaign.sentCount} customers${res.campaign.blockedCount > 0 ? ` (${res.campaign.blockedCount} paused at monthly limit)` : ''}.`,
      });
      refreshEstimate();
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Could not send message' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Send a Message</h2>
        <p className="mt-1 text-sm text-muted">Pick a ready message (or write your own), add a photo if you like, and send.</p>
      </div>

      {/* Step 1: Simple Ready-Made Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {QUICK_TEMPLATES.map((tpl) => {
          const active = selectedTpl === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setSelectedTpl(tpl.id);
                setTitle(tpl.title);
                setBody(tpl.text);
                setImageUrl(tpl.image);
              }}
              className={`rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-pine bg-pine-soft ring-1 ring-pine'
                  : 'border-border bg-surface hover:border-pine/50'
              }`}
            >
              <div className="text-xs font-bold text-ink">{tpl.label}</div>
              <div className="mt-1 text-[11px] leading-snug text-muted">{tpl.desc}</div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Composer Form — 100% Dark-Mode Safe */}
        <div className="tb-card space-y-5 p-5 sm:p-6 lg:col-span-7">
          {/* Where to send */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-ink">Where do you want to send it?</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
                { id: 'email', label: 'Email', icon: Mail },
                { id: 'sms', label: 'Normal SMS', icon: Smartphone },
              ].map((ch) => {
                const Icon = ch.icon;
                const active = channel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannel(ch.id as typeof channel)}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition ${
                      active
                        ? 'border-pine bg-pine text-white'
                        : 'border-border bg-surface text-ink hover:border-pine/50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {ch.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Offer heading / Subject</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend 20% OFF"
                className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted outline-none focus:border-pine"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Who should get it?</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as typeof audience)}
                className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none focus:border-pine"
              >
                <option value="all" className="bg-surface text-ink">All opted-in customers</option>
                <option value="unused" className="bg-surface text-ink">People with unused coupon</option>
                <option value="dormant" className="bg-surface text-ink">Customers not visited in 30 days</option>
              </select>
            </div>
          </div>

          {/* Simple Message Box */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-ink">Your message</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '+ Name', tok: '{{name}}' },
                  { label: '+ Code', tok: '{{code}}' },
                  { label: '+ Business', tok: '{{cafe}}' },
                ].map((b) => (
                  <button
                    key={b.tok}
                    type="button"
                    onClick={() => setBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${b.tok}`)}
                    className="rounded-md border border-border bg-linen px-2 py-0.5 text-[11px] font-medium text-ink transition hover:border-pine hover:text-pine"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a simple friendly message just like WhatsApp..."
              className="w-full rounded-lg border border-border bg-canvas px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-muted outline-none focus:border-pine"
            />
          </div>

          {/* Easy Add Image / Flyer Section */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-ink">Add a photo or offer flyer (optional)</label>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-pine/60 bg-pine-soft px-3.5 text-xs font-semibold text-pine transition hover:bg-pine hover:text-white">
                <ImagePlus className="h-4 w-4" />
                Upload Photo
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {[
                { label: 'Photo 1', url: '/images/hero-cafe-bg.jpg' },
                { label: 'Photo 2', url: '/images/step-salon-retail.jpg' },
                { label: 'Photo 3', url: '/images/step-qr-scan.jpg' },
              ].map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setImageUrl(p.url)}
                  className={`h-9 overflow-hidden rounded-lg border transition ${
                    imageUrl === p.url ? 'border-pine ring-1 ring-pine' : 'border-border opacity-75 hover:opacity-100'
                  }`}
                  title={`Use ${p.label}`}
                >
                  <img src={p.url} alt={p.label} className="h-full w-14 object-cover" />
                </button>
              ))}
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 text-xs text-muted hover:text-brick"
                >
                  <X className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>
          </div>

          {/* Simple Quota Banner */}
          {estimate && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
                estimate.wouldExceedCap || estimate.isExpired
                  ? 'border-brick/40 bg-brick-soft text-brick'
                  : 'border-border bg-canvas text-ink'
              }`}
            >
              <span className="font-medium">
                Sending to <strong className="font-mono">{estimate.recipientCount}</strong> people
                {channel === 'sms' ? ` (${estimate.unitsPerGuest} SMS credit each)` : ''}
              </span>
              <span className="font-mono font-semibold text-muted">
                {estimate.remainingQuota} left of {estimate.totalLimit}
              </span>
            </div>
          )}

          {/* Optional Advanced SMS / DLT Details */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-ink"
            >
              {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              Advanced SMS &amp; timing details
            </button>
            {showAdvanced && estimate && (
              <div className="mt-2 space-y-1.5 rounded-lg border border-border bg-canvas p-3 text-[11px] text-muted">
                <div className="font-mono">
                  {estimate.smsAnalysis.encoding} · {estimate.smsAnalysis.length} chars · {estimate.smsAnalysis.credits} SMS credit(s)/person
                </div>
                <div>Time window: {estimate.promoWindow.istFormatted} ({estimate.promoWindow.allowed ? 'OK to send' : 'outside 10AM–9PM IST'})</div>
                <div className="font-mono break-words text-ink">DLT format: {estimate.dltPreview}</div>
              </div>
            )}
          </div>

          {statusMsg && (
            <div className={`rounded-lg px-3.5 py-2.5 text-xs font-medium ${statusMsg.type === 'ok' ? 'bg-sage-soft text-sage' : 'bg-brick-soft text-brick'}`}>
              {statusMsg.text}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              disabled={sending}
              onClick={() => handleSend(false)}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-pine px-5 text-sm font-bold text-white transition hover:bg-pine-hover disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send Message'}
            </button>
            {estimate?.wouldExceedCap && estimate.maxSendableGuests > 0 && (
              <button
                disabled={sending}
                onClick={() => handleSend(true)}
                className="h-11 rounded-xl border border-pine bg-surface px-4 text-xs font-semibold text-pine"
              >
                Send to {estimate.maxSendableGuests} now
              </button>
            )}
            {estimate?.wouldExceedCap && (
              <button
                onClick={onJumpBilling}
                className="h-11 rounded-xl bg-ink px-4 text-xs font-semibold text-canvas"
              >
                Add Top-Up
              </button>
            )}
          </div>
        </div>

        {/* Clean Single Live Phone Preview — Fixed Dark Mode Contrast */}
        <div className="tb-card flex flex-col p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold text-ink">Live {channel === 'whatsapp' ? 'WhatsApp' : channel === 'email' ? 'Email' : 'SMS'} Preview</span>
            <span className="rounded-full bg-linen px-2.5 py-0.5 text-[10px] font-medium text-muted">Sample: Aarav</span>
          </div>

          <div className={`flex-1 rounded-2xl border border-border p-4 ${channel === 'whatsapp' ? 'bg-[#DCE8DF] dark:bg-[#10241B]' : 'bg-canvas'}`}>
            <div className={`overflow-hidden rounded-2xl border shadow-sm ${channel === 'whatsapp' ? 'rounded-tl-sm border-emerald-500/20 bg-white text-[#111315] dark:bg-[#193529] dark:text-[#ECFDF5]' : 'border-border bg-surface text-ink'}`}>
              {imageUrl && channel !== 'sms' && (
                <img src={imageUrl} alt="Offer attachment" className="h-40 w-full object-cover" />
              )}
              <div className="p-4">
                <div className={`mb-1 text-[11px] font-bold ${channel === 'whatsapp' ? 'text-[#059669] dark:text-emerald-300' : 'text-pine'}`}>
                  {cafeName}
                </div>
                {channel === 'email' && title && (
                  <div className="mb-2 text-sm font-bold text-ink">{title}</div>
                )}
                <p className="whitespace-pre-line text-[13px] leading-relaxed">{previewText || 'Your message preview will appear here...'}</p>
                {channel === 'email' && (
                  <div className="mt-3 rounded-lg border border-dashed border-pine/50 bg-pine-soft py-2 text-center font-mono text-xs font-bold text-pine">
                    VIP-101A
                  </div>
                )}
                <div className={`mt-2 text-right text-[10px] ${channel === 'whatsapp' ? 'text-[#525B6B] dark:text-emerald-200/70' : 'text-muted'}`}>
                  Just now {channel === 'whatsapp' ? '✓✓' : ''}
                </div>
              </div>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-muted">
            Tip: Customer name &amp; coupon code fill in automatically for each person when sent.
          </p>
        </div>
      </div>
    </div>
  );
};

export const QRStudioTab: React.FC = () => {
  const [data, setData] = useState<{
    cafe: { slug: string; name: string; accentColor: string; logoInitials: string; welcomeOfferTitle: string };
    tables: Array<{ id: string; code: string; label: string; scanCount: number }>;
  } | null>(null);
  const [selectedCode, setSelectedCode] = useState('T04');
  const [newCode, setNewCode] = useState('');
  const [newLabel, setNewLabel] = useState('');

  const load = () => {
    apiFetch<NonNullable<typeof data>>('/api/owner/tables', { scope: 'owner' }).then((res) => {
      setData(res);
      if (res.tables.length > 0 && !res.tables.find((t) => t.code === selectedCode)) {
        setSelectedCode(res.tables[0].code);
      }
    });
  };

  useEffect(load, []);

  const addTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newLabel.trim()) return;
    await apiFetch('/api/owner/tables', {
      method: 'POST',
      scope: 'owner',
      body: JSON.stringify({ code: newCode, label: newLabel }),
    });
    setNewCode('');
    setNewLabel('');
    load();
  };

  const deleteTable = async (id: string) => {
    await apiFetch(`/api/owner/tables/${id}`, { method: 'DELETE', scope: 'owner' });
    load();
  };

  const exportStandeePng = () => {
    const svg = document.getElementById('tableback-standee-qr');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 880;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#E5DCD0';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 592, 832);
    ctx.fillStyle = '#1E1611';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(data?.cafe.name || 'TableBack Cafe', 320, 120);
    ctx.fillStyle = data?.cafe.accentColor || '#B3612D';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(data?.cafe.welcomeOfferTitle || '20% OFF your next visit', 320, 175);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 140, 230, 360, 360);
      ctx.fillStyle = '#1E1611';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(`TABLE ${selectedCode}`, 320, 650);
      ctx.fillStyle = '#6B5B4E';
      ctx.font = '20px sans-serif';
      ctx.fillText('1. Scan QR  ·  2. Enter name  ·  3. Scratch & save', 320, 730);
      const a = document.createElement('a');
      a.download = `standee-${data?.cafe.slug}-${selectedCode}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgData)))}`;
  };

  if (!data) return <div className="h-48 animate-pulse rounded-2xl bg-linen" />;
  const passUrl = `${window.location.origin}/c/${data.cafe.slug}?table=${selectedCode}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">QR Table Standee Studio</h2>
          <p className="text-sm text-muted">Track scans per table and export print-ready 6×4 tent cards.</p>
        </div>
        <div className="no-print flex gap-2">
          <button onClick={exportStandeePng} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold hover:border-copper">
            <Download className="h-3.5 w-3.5" /> Export PNG
          </button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-copper px-3.5 py-2 text-xs font-semibold text-white">
            <Printer className="h-3.5 w-3.5" /> Print PDF
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="no-print space-y-4 lg:col-span-7">
          <form onSubmit={addTable} className="tb-card flex flex-wrap gap-2 p-4">
            <input
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="Code (T08)"
              className="font-mono-num w-36 rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs uppercase"
            />
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label (e.g. Patio Booth)"
              className="flex-1 rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
            />
            <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-canvas">
              <Plus className="h-3.5 w-3.5" /> Add Table
            </button>
          </form>

          <div className="tb-card overflow-hidden">
            <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4">
              {data.tables.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedCode(t.code)}
                  className={`cursor-pointer p-3.5 transition ${selectedCode === t.code ? 'bg-copper-soft' : 'hover:bg-canvas/70'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-sm font-semibold text-ink">{t.code}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTable(t.id);
                      }}
                      className="text-muted hover:text-brick"
                      aria-label={`Delete table ${t.code}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="truncate text-[11px] text-muted">{t.label}</div>
                  <div className="font-mono-num mt-2 text-xs font-semibold text-copper">{t.scanCount} scans</div>
                </div>
              ))}
            </div>
          </div>

          <div className="tb-card p-4">
            <h3 className="mb-3 text-xs font-semibold text-ink">Top-Performing Tables</h3>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.tables}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E5EB" vertical={false} />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#5A6270' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5A6270' }} />
                  <Tooltip />
                  <Bar dataKey="scanCount" fill="#0D6E4E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Live Tent Card Preview */}
        <div className="lg:col-span-5">
          <div className="print-only-card mx-auto max-w-[320px] rounded-2xl border-2 border-border bg-white p-6 text-center shadow-sm">
            <div
              className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl font-display text-lg font-bold text-white"
              style={{ backgroundColor: data.cafe.accentColor }}
            >
              {data.cafe.logoInitials}
            </div>
            <h3 className="font-display text-2xl font-semibold text-ink">{data.cafe.name}</h3>
            <p className="mt-1 text-sm font-semibold" style={{ color: data.cafe.accentColor }}>
              {data.cafe.welcomeOfferTitle}
            </p>
            <div className="my-5 inline-flex rounded-xl border border-dashed border-border bg-canvas p-4">
              <QRCodeSVG id="tableback-standee-qr" value={passUrl} size={172} level="M" fgColor="#1E1611" />
            </div>
            <div className="font-mono-num text-xs font-semibold tracking-widest text-ink">TABLE {selectedCode}</div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              1. Scan QR &nbsp;·&nbsp; 2. Enter name &amp; birthday &nbsp;·&nbsp; 3. Scratch &amp; reveal code
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WinReportTab: React.FC = () => {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [report, setReport] = useState<{
    month: string;
    cafe: { name: string; city: string; accent_color: string; logo_initials: string; plan_tier: string };
    newGuests: number;
    couponsRedeemed: number;
    repeatRevenueInr: number;
    planCostInr: number;
    roiMultiple: number;
    bestTable: { code: string; label: string; scans: number } | null;
    messagesSent: number;
    nextMonthBirthdays: number;
  } | null>(null);

  useEffect(() => {
    apiFetch<{ report: NonNullable<typeof report> }>(`/api/owner/win-report?month=${month}`, { scope: 'owner' })
      .then((res) => setReport(res.report))
      .catch(() => {});
  }, [month]);

  if (!report) return <div className="h-48 animate-pulse rounded-2xl bg-linen" />;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Monthly Win Report</h2>
          <p className="text-sm text-muted">Shareable ROI summary card built before renewal day.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs"
          />
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-copper px-4 py-2 text-xs font-semibold text-white">
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      <div className="print-only-card mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-8">
        <div className="flex items-start justify-between border-b border-border pb-5">
          <div>
            <p className="font-mono-num text-xs text-muted">Monthly ROI Summary · {report.month}</p>
            <h3 className="font-display mt-1 text-3xl font-semibold text-ink">{report.cafe.name}</h3>
            <p className="text-sm text-muted">{report.cafe.city}</p>
          </div>
          <div className="text-right">
            <span className="font-mono-num rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage">
              {report.roiMultiple}x ROI
            </span>
          </div>
        </div>

        <div className="my-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs text-muted">Repeat Revenue</p>
            <p className="font-display mt-1 text-2xl font-semibold text-copper">{formatInr(report.repeatRevenueInr)}</p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs text-muted">Coupons Redeemed</p>
            <p className="font-display mt-1 text-2xl font-semibold text-ink">{report.couponsRedeemed}</p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs text-muted">VIP Guests</p>
            <p className="font-display mt-1 text-2xl font-semibold text-ink">{report.newGuests}</p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs text-muted">Best Table</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-ink">{report.bestTable?.code || '—'}</p>
            <p className="text-[11px] text-muted">{report.bestTable?.scans || 0} scans</p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs text-muted">Messages Sent</p>
            <p className="font-display mt-1 text-2xl font-semibold text-ink">{report.messagesSent}</p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-xs text-muted">Next Month Birthdays</p>
            <p className="font-display mt-1 text-2xl font-semibold text-sage">{report.nextMonthBirthdays}</p>
          </div>
        </div>

        <p className="border-t border-border pt-4 text-xs text-muted">
          Plan investment: <strong className="font-mono-num text-ink">{formatInr(report.planCostInr)}/mo</strong> ({report.cafe.plan_tier.toUpperCase()}). Generated by TableBack.
        </p>
      </div>
    </div>
  );
};
