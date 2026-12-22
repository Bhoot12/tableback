import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type AppDb, getDb } from './client.js';
import { encryptSecret, hashPin, maskSecret, newId } from '../lib/crypto.js';

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getISTOffsetDate(daysOffset: number): Date {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000 + daysOffset * 86400 * 1000);
  return ist;
}

function formatMMDD(date: Date): string {
  return `${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function daysAgoISO(days: number): string {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

function daysFromNowISO(days: number): string {
  return new Date(Date.now() + days * 86400 * 1000).toISOString();
}

export function seedDatabase(db: AppDb): void {
  const now = new Date().toISOString();
  const monthKey = currentMonthKey();

  // Admin account (always ensure exists)
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@tableback.in';
  const adminPassword = process.env.ADMIN_PASSWORD || 'TableBackAdmin@2026';
  db.prepare(
    'INSERT OR IGNORE INTO admins (id, email, password_hash, name) VALUES (?, ?, ?, ?)'
  ).run('admin_root', adminEmail.toLowerCase(), hashPin(adminPassword), 'TableBack Founder');

  // Never seed fake demo cafes in real/production databases.
  // Demo fixtures are ONLY seeded during automated tests or when explicitly opted in via SEED_DEMO_DATA=true.
  const shouldSeedDemo =
    process.env.NODE_ENV === 'test' ||
    process.env.VITEST === 'true' ||
    process.env.SEED_DEMO_DATA === 'true';
  if (!shouldSeedDemo) {
    return;
  }

  const existing = db.prepare('SELECT COUNT(*) as cnt FROM cafes').get() as { cnt: number };
  if (existing.cnt > 0) return;

  // --- CAFE 1: Brew & Bean Roasters (Growth ₹1,000/mo) ---
  const brewId = 'cafe_brewbean';
  db.prepare(`
    INSERT INTO cafes (
      id, slug, name, tagline, city, accent_color, logo_initials, cover_image_url,
      welcome_offer_title, welcome_offer_desc, coupon_prefix,
      plan_tier, plan_status, plan_expires_at, billing_cycle_start,
      stamp_card_enabled, stamp_target, stamp_reward, wa_community_url,
      auto_fallback_email, owner_pin_hash, cashier_pin_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    brewId,
    'brewbean',
    'Brew & Bean Roasters',
    'Small-batch pour-overs & sourdough toasts',
    'Indiranagar, Bengaluru',
    '#B58A42',
    'BB',
    '/images/hero-cafe-bg.jpg',
    '20% OFF your next visit',
    'Valid on any specialty coffee or brunch order within 30 days.',
    'BRW',
    'growth',
    'active',
    daysFromNowISO(24),
    daysAgoISO(6),
    1,
    5,
    'Free iced pour-over',
    'https://chat.whatsapp.com/BrewBeanVIPIndiranagar',
    1,
    hashPin('1234'),
    hashPin('0000'),
    daysAgoISO(95)
  );

  db.prepare(`
    INSERT INTO cafe_quotas (cafe_id, month_key, email_used, email_topup, wa_used, wa_topup, sms_used, sms_topup, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(brewId, monthKey, 640, 0, 118, 0, 0, 0, now);

  db.prepare(`
    INSERT INTO tenant_quotas (cafe_id, month_key, wa_marketing_remaining, wa_utility_remaining, email_remaining, sms_remaining, wa_marketing_used, wa_utility_used, email_used, sms_used, updated_at)
    VALUES (?, ?, 332, 540, 860, 0, 118, 60, 640, 0, ?)
  `).run(brewId, monthKey, now);

  const sampleWaToken = 'EAAG_sandbox_brewbean_9a2f';
  const sampleBrevoKey = 'xkeysib-sandbox-brewbean-7c4d';
  db.prepare(`
    INSERT INTO cafe_channels (
      cafe_id, wa_mode, wa_waba_id, wa_phone_number_id, wa_display_phone, wa_token_enc, wa_token_hint,
      email_mode, email_sender, email_sender_name, email_secret_enc, email_secret_hint,
      sms_mode, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    brewId,
    'sandbox',
    '109482716354',
    '382910475612',
    '+91 98450 22190',
    encryptSecret(sampleWaToken),
    maskSecret(sampleWaToken),
    'sandbox',
    'hello@brewandbean.in',
    'Brew & Bean Roasters',
    encryptSecret(sampleBrevoKey),
    maskSecret(sampleBrevoKey),
    'sim_tap',
    now
  );

  db.prepare(`
    INSERT INTO automations (cafe_id, welcome_enabled, welcome_channel, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
    VALUES (?, 1, 'email', 1, 'whatsapp', 1, 'whatsapp', 1, 30, 'email', ?)
  `).run(brewId, now);

  const brewTables = [
    ['T01', 'Window Booth 1', 42],
    ['T02', 'Window Booth 2', 31],
    ['T03', 'Courtyard High', 27],
    ['T04', 'Espresso Bar Left', 58],
    ['T05', 'Community Table', 64],
    ['T06', 'Garden Corner', 19],
    ['T07', 'Quiet Reading Nook', 23],
    ['COUNTER', 'Takeaway & Billing Desk', 49],
  ] as const;
  for (const [code, label, scans] of brewTables) {
    db.prepare('INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      newId('tbl'),
      brewId,
      code,
      label,
      scans,
      daysAgoISO(80)
    );
  }

  const bdayToday = formatMMDD(getISTOffsetDate(0));
  const bdayPlus7 = formatMMDD(getISTOffsetDate(7));
  const bdayPlus3 = formatMMDD(getISTOffsetDate(3));
  const bdayPlus9 = formatMMDD(getISTOffsetDate(9));

  const brewCustomers = [
    { name: 'Aarav Kulkarni', phone: '9845011201', email: 'aarav.k@gmail.com', bday: `1995-${bdayToday}`, table: 'T04', redeemed: true, bill: 1240, stamps: 3, ago: 2, optIn: 1 },
    { name: 'Meera Nair', phone: '9845011202', email: 'meera.nair@gmail.com', bday: `1997-${bdayPlus7}`, table: 'T05', redeemed: false, bill: 0, stamps: 2, ago: 8, optIn: 1 },
    { name: 'Rohan Deshmukh', phone: '9845011203', email: 'rohan.d@outlook.com', bday: `1993-${bdayPlus7}`, table: 'T01', redeemed: true, bill: 980, stamps: 4, ago: 5, optIn: 1 },
    { name: 'Ananya Iyer', phone: '9845011204', email: 'ananya.iyer@gmail.com', bday: '1996-02-29', table: 'COUNTER', redeemed: false, bill: 0, stamps: 1, ago: 12, optIn: 1 },
    { name: 'Kabir Mehta', phone: '9845011205', email: 'kabir.m@gmail.com', bday: `1994-${bdayPlus3}`, table: 'T05', redeemed: true, bill: 1860, stamps: 5, ago: 4, optIn: 1 },
    { name: 'Diya Sengupta', phone: '9845011206', email: 'diya.s@gmail.com', bday: `1998-${bdayPlus9}`, table: 'T04', redeemed: true, bill: 720, stamps: 2, ago: 6, optIn: 1 },
    { name: 'Vikram Rao', phone: '9845011207', email: 'vikram.rao@gmail.com', bday: '1991-08-14', table: 'T02', redeemed: true, bill: 1450, stamps: 3, ago: 36, optIn: 1 },
    { name: 'Sneha Reddy', phone: '9845011208', email: 'sneha.reddy@gmail.com', bday: '1999-11-05', table: 'T03', redeemed: false, bill: 0, stamps: 1, ago: 41, optIn: 1 },
    { name: 'Arjun Menon', phone: '9845011209', email: 'arjun.m@gmail.com', bday: '1992-05-21', table: 'T06', redeemed: true, bill: 890, stamps: 2, ago: 38, optIn: 1 },
    { name: 'Priya Sharma', phone: '9845011210', email: 'priya.sharma@gmail.com', bday: '1996-03-19', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 47, optIn: 1 },
    { name: 'Siddharth Joshi', phone: '9845011211', email: 'sid.joshi@gmail.com', bday: '1990-07-08', table: 'T01', redeemed: true, bill: 1620, stamps: 4, ago: 9, optIn: 0 },
    { name: 'Neha Kapoor', phone: '9845011212', email: 'neha.k@gmail.com', bday: '1995-09-12', table: 'T05', redeemed: true, bill: 1120, stamps: 3, ago: 1, optIn: 1 },
    { name: 'Karan Malhotra', phone: '9845011213', email: 'karan.m@gmail.com', bday: '1994-10-03', table: 'COUNTER', redeemed: true, bill: 680, stamps: 2, ago: 3, optIn: 1 },
    { name: 'Ishita Banerjee', phone: '9845011214', email: 'ishita.b@gmail.com', bday: '1997-04-27', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 5, optIn: 1 },
    { name: 'Dev Patel', phone: '9845011215', email: 'dev.patel@gmail.com', bday: '1993-01-16', table: 'T02', redeemed: true, bill: 1340, stamps: 3, ago: 7, optIn: 1 },
    { name: 'Tanvi Bhat', phone: '9845011216', email: 'tanvi.b@gmail.com', bday: '1998-06-30', table: 'T07', redeemed: true, bill: 940, stamps: 2, ago: 10, optIn: 1 },
    { name: 'Rahul Verma', phone: '9845011217', email: 'rahul.v@gmail.com', bday: '1991-12-28', table: 'T05', redeemed: false, bill: 0, stamps: 1, ago: 11, optIn: 1 },
    { name: 'Pooja Krishnan', phone: '9845011218', email: 'pooja.k@gmail.com', bday: '1996-02-11', table: 'T03', redeemed: true, bill: 1080, stamps: 2, ago: 14, optIn: 1 },
    { name: 'Aditya Shetty', phone: '9845011219', email: 'aditya.s@gmail.com', bday: '1992-09-25', table: 'COUNTER', redeemed: true, bill: 780, stamps: 1, ago: 16, optIn: 1 },
    { name: 'Riya Chatterjee', phone: '9845011220', email: 'riya.c@gmail.com', bday: '1999-05-09', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 18, optIn: 1 },
    { name: 'Nikhil Gowda', phone: '9845011221', email: 'nikhil.g@gmail.com', bday: '1994-11-18', table: 'T01', redeemed: true, bill: 1520, stamps: 4, ago: 19, optIn: 1 },
    { name: 'Kavya Hegde', phone: '9845011222', email: 'kavya.h@gmail.com', bday: '1997-08-02', table: 'T05', redeemed: false, bill: 0, stamps: 1, ago: 21, optIn: 1 },
    { name: 'Manav Gupta', phone: '9845011223', email: 'manav.g@gmail.com', bday: '1993-04-04', table: 'T02', redeemed: true, bill: 620, stamps: 2, ago: 23, optIn: 1 },
    { name: 'Simran Kaur', phone: '9845011224', email: 'simran.k@gmail.com', bday: '1995-10-22', table: 'T06', redeemed: false, bill: 0, stamps: 1, ago: 25, optIn: 1 },
    { name: 'Pranav Agarwal', phone: '9845011225', email: 'pranav.a@gmail.com', bday: '1990-06-14', table: 'COUNTER', redeemed: false, bill: 0, stamps: 1, ago: 27, optIn: 1 },
    { name: 'Shruti Pai', phone: '9845011226', email: 'shruti.p@gmail.com', bday: '1998-03-07', table: 'T07', redeemed: false, bill: 0, stamps: 1, ago: 15, optIn: 1 },
    { name: 'Varun Sundar', phone: '9845011227', email: 'varun.s@gmail.com', bday: '1991-07-31', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 13, optIn: 1 },
    { name: 'Aishwarya Kamath', phone: '9845011228', email: 'aishwarya.k@gmail.com', bday: '1996-12-01', table: 'T05', redeemed: false, bill: 0, stamps: 1, ago: 3, optIn: 1 },
  ];

  brewCustomers.forEach((c, idx) => {
    const cid = `cust_brw_${idx + 1}`;
    const code = `BRW-${String(idx + 101)}A`;
    const createdAt = daysAgoISO(c.ago + 15);
    const redeemedAt = c.redeemed ? daysAgoISO(c.ago) : null;
    db.prepare(`
      INSERT INTO customers (
        id, cafe_id, name, phone, email, birthday, table_code, opt_in, opt_in_at,
        unsubscribed_at, unsubscribe_token, coupon_code, coupon_redeemed_at, stamps_count,
        total_visits, total_spend, last_visit_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      cid,
      brewId,
      c.name,
      c.phone,
      c.email,
      c.bday,
      c.table,
      c.optIn,
      createdAt,
      c.optIn === 0 ? daysAgoISO(4) : null,
      `unsub_brw_${idx + 1}`,
      code,
      redeemedAt,
      c.stamps,
      c.redeemed ? 2 : 1,
      c.bill,
      daysAgoISO(c.ago),
      createdAt
    );
    if (c.redeemed && c.bill > 0) {
      db.prepare(`
        INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'cashier', ?)
      `).run(newId('red'), brewId, cid, code, c.bill, 1, daysAgoISO(c.ago));
    }
  });

  db.prepare(`
    INSERT INTO campaigns (id, cafe_id, title, channel, body, recipient_count, sent_count, blocked_count, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'cmp_brw_1', brewId, 'Diwali Roast & Mithai Pairing', 'whatsapp',
    'Hi {{name}}! Celebrate Diwali at Brew & Bean with our cardamom cold brew & box of almond florentines. Show {{code}} for 20% OFF.',
    140, 118, 0, 'COMPLETED', daysAgoISO(18),
    'cmp_brw_2', brewId, 'Weekend Rain Pour-Over Special', 'email',
    'It is pouring in Indiranagar! Drop in for a hot V60 and sourdough grilled cheese with 15% OFF using {{code}}.',
    220, 220, 0, 'COMPLETED', daysAgoISO(5)
  );

  db.prepare(`
    INSERT INTO message_logs (id, cafe_id, customer_id, campaign_id, channel, adapter, recipient, subject, body, html_body, sms_credits, status, created_at)
    VALUES
      (?, ?, 'cust_brw_1', 'cmp_brw_2', 'email', 'sandbox', 'aarav.k@gmail.com', 'Weekend Rain Pour-Over Special', 'Drop in for a hot V60 and sourdough toast at Brew & Bean Roasters.', '<div style="font-family:sans-serif;padding:20px;background:#F6F2EB;color:#1E1611"><h2 style="margin:0 0 8px">Brew & Bean Roasters</h2><p>It is pouring in Indiranagar! Drop in for a hot V60 and sourdough grilled cheese with 15% OFF.</p><div style="display:inline-block;padding:10px 16px;background:#B3612D;color:#fff;border-radius:6px;font-weight:600">BRW-101A</div></div>', 0, 'SANDBOX', ?),
      (?, ?, 'cust_brw_2', 'cmp_brw_1', 'whatsapp', 'sandbox', '9845011202', NULL, 'Hi Meera! Celebrate Diwali at Brew & Bean with our cardamom cold brew. Show BRW-102A for 20% OFF.', NULL, 0, 'DELIVERED', ?),
      (?, ?, 'cust_brw_3', NULL, 'sms', 'sim_tap', '9845011203', NULL, 'Hi Rohan, wishing you a happy birthday week from Brew & Bean Roasters! Show BRW-103A for dessert.', NULL, 1, 'QUEUED', ?)
  `).run(
    newId('msg'), brewId, daysAgoISO(5),
    newId('msg'), brewId, daysAgoISO(12),
    newId('msg'), brewId, daysAgoISO(2)
  );

  db.prepare(`
    INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, amount_inr, setup_fee_waived, method, status, razorpay_payment_id, created_at, verified_at)
    VALUES (?, ?, ?, 'plan', 'growth', 1, 1000, 0, 'razorpay', 'PAID', 'pay_sandbox_brw_001', ?, ?)
  `).run(newId('pay'), brewId, 'TB-202611-0101', daysAgoISO(36), daysAgoISO(36));

  // --- CAFE 2: Chai & Samosa Co. (Starter ₹500/mo, pending UPI upgrade to Growth) ---
  const chaiId = 'cafe_chaihub';
  db.prepare(`
    INSERT INTO cafes (
      id, slug, name, tagline, city, accent_color, logo_initials,
      welcome_offer_title, welcome_offer_desc, coupon_prefix,
      plan_tier, plan_status, plan_expires_at, billing_cycle_start,
      stamp_card_enabled, stamp_target, stamp_reward, wa_community_url,
      auto_fallback_email, owner_pin_hash, cashier_pin_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    chaiId,
    'chaihub',
    'Chai & Samosa Co.',
    'Kadak masala chai & crispy bun maska',
    'Koramangala, Bengaluru',
    '#8A5A2B',
    'CS',
    'Free Bun Maska with 2 Chais',
    'Show this code at our Koramangala counter.',
    'CHA',
    'starter',
    'active',
    daysFromNowISO(8),
    daysAgoISO(22),
    0,
    5,
    'Free Kulhad Chai',
    'https://whatsapp.com/channel/ChaiSamosaCoBLR',
    1,
    hashPin('2222'),
    hashPin('0000'),
    daysAgoISO(52)
  );

  db.prepare(`
    INSERT INTO cafe_quotas (cafe_id, month_key, email_used, email_topup, wa_used, wa_topup, sms_used, sms_topup, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(chaiId, monthKey, 185, 0, 0, 0, 0, 0, now);

  db.prepare(`
    INSERT INTO tenant_quotas (cafe_id, month_key, wa_marketing_remaining, wa_utility_remaining, email_remaining, sms_remaining, wa_marketing_used, wa_utility_used, email_used, sms_used, updated_at)
    VALUES (?, ?, 200, 290, 315, 0, 0, 10, 185, 0, ?)
  `).run(chaiId, monthKey, now);

  db.prepare(`
    INSERT INTO cafe_channels (cafe_id, wa_mode, email_mode, email_sender, email_sender_name, sms_mode, updated_at)
    VALUES (?, 'community', 'sandbox', 'namaste@chaisamosaco.in', 'Chai & Samosa Co.', 'sim_tap', ?)
  `).run(chaiId, now);

  db.prepare(`
    INSERT INTO automations (cafe_id, welcome_enabled, welcome_channel, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
    VALUES (?, 1, 'email', 1, 'email', 1, 'email', 0, 30, 'email', ?)
  `).run(chaiId, now);

  for (const [code, label, scans] of [['T01', 'Front Bench', 34], ['T02', 'Patio 1', 21], ['COUNTER', 'Main Counter', 47]] as const) {
    db.prepare('INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      newId('tbl'), chaiId, code, label, scans, daysAgoISO(45)
    );
  }

  const chaiNames = ['Suresh Rao', 'Divya Menon', 'Harsh Jain', 'Anjali Singh', 'Gaurav Sharma', 'Maya Pillai', 'Rohit Das', 'Kriti Verma', 'Tarun Kumar', 'Nisha Patel', 'Vivek Nair', 'Alka Roy'];
  chaiNames.forEach((name, idx) => {
    const cid = `cust_cha_${idx + 1}`;
    const code = `CHA-${201 + idx}B`;
    const redeemed = idx < 4;
    db.prepare(`
      INSERT INTO customers (id, cafe_id, name, phone, email, birthday, table_code, opt_in, opt_in_at, unsubscribe_token, coupon_code, coupon_redeemed_at, stamps_count, total_visits, total_spend, last_visit_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    `).run(
      cid, chaiId, name, `99000112${String(idx).padStart(2, '0')}`,
      `${name.toLowerCase().replace(/\s+/g, '.')}@gmail.com`, `1996-0${(idx % 9) + 1}-15`,
      idx % 2 === 0 ? 'COUNTER' : 'T01', daysAgoISO(idx + 5), `unsub_cha_${idx + 1}`,
      code, redeemed ? daysAgoISO(idx + 1) : null, redeemed ? 2 : 1, redeemed ? 320 : 0,
      daysAgoISO(idx + 1), daysAgoISO(idx + 5)
    );
    if (redeemed) {
      db.prepare('INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at) VALUES (?, ?, ?, ?, ?, 0, \'cashier\', ?)').run(
        newId('red'), chaiId, cid, code, 320, daysAgoISO(idx + 1)
      );
    }
  });

  // Pending Manual UPI Upgrade waiting in Super-Admin queue
  db.prepare(`
    INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, amount_inr, setup_fee_waived, method, status, utr_number, screenshot_note, created_at)
    VALUES (?, ?, ?, 'plan', 'growth', 3, 3000, 1, 'upi_manual', 'PENDING_VERIFICATION', '421983746512', 'Paid via PhonePe UPI from Kotak account', ?)
  `).run('pay_pending_chai', chaiId, 'TB-202612-0201', daysAgoISO(1));

  // --- CAFE 3: Crumb & Crust Bakehouse (Pro ₹2,000/mo, all 3 channels Sandbox) ---
  const crumbId = 'cafe_crumbcrust';
  db.prepare(`
    INSERT INTO cafes (
      id, slug, name, tagline, city, accent_color, logo_initials,
      welcome_offer_title, welcome_offer_desc, coupon_prefix,
      plan_tier, plan_status, plan_expires_at, billing_cycle_start,
      stamp_card_enabled, stamp_target, stamp_reward, wa_community_url,
      auto_fallback_email, owner_pin_hash, cashier_pin_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crumbId,
    'crumbcrust',
    'Crumb & Crust Bakehouse',
    'Artisan viennoiserie & espresso',
    'Bandra West, Mumbai',
    '#7D3B2A',
    'CC',
    'Complimentary Butter Croissant',
    'With any coffee purchase above ₹300.',
    'CRB',
    'pro',
    'active',
    daysFromNowISO(42),
    daysAgoISO(18),
    1,
    5,
    'Free Croissant & Latte',
    'https://chat.whatsapp.com/CrumbCrustBandra',
    1,
    hashPin('3333'),
    hashPin('0000'),
    daysAgoISO(140)
  );

  db.prepare(`
    INSERT INTO cafe_quotas (cafe_id, month_key, email_used, email_topup, wa_used, wa_topup, sms_used, sms_topup, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(crumbId, monthKey, 1120, 0, 290, 0, 410, 0, now);

  db.prepare(`
    INSERT INTO tenant_quotas (cafe_id, month_key, wa_marketing_remaining, wa_utility_remaining, email_remaining, sms_remaining, wa_marketing_used, wa_utility_used, email_used, sms_used, updated_at)
    VALUES (?, ?, 710, 1340, 1880, 90, 290, 160, 1120, 410, ?)
  `).run(crumbId, monthKey, now);

  const crumbSmsKey = 'fast2sms_sandbox_crumb_8f1e';
  db.prepare(`
    INSERT INTO cafe_channels (
      cafe_id, wa_mode, wa_waba_id, wa_phone_number_id, wa_display_phone, wa_token_enc, wa_token_hint,
      email_mode, email_sender, email_sender_name, email_secret_enc, email_secret_hint,
      sms_mode, sms_sender_id, sms_entity_id, sms_template_id, sms_secret_enc, sms_secret_hint, updated_at
    ) VALUES (?, 'sandbox', '998123456789', '774123456789', '+91 98201 55410', ?, ?, 'sandbox', 'bake@crumbcrust.in', 'Crumb & Crust Bakehouse', ?, ?, 'sandbox', 'CRMBCR', '1201159876543210', '1207169876543210', ?, ?, ?)
  `).run(
    crumbId,
    encryptSecret('EAAG_crumb_token_4b2c'), maskSecret('EAAG_crumb_token_4b2c'),
    encryptSecret('xkeysib_crumb_9e1a'), maskSecret('xkeysib_crumb_9e1a'),
    encryptSecret(crumbSmsKey), maskSecret(crumbSmsKey),
    now
  );

  db.prepare(`
    INSERT INTO automations (cafe_id, welcome_enabled, welcome_channel, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
    VALUES (?, 1, 'whatsapp', 1, 'whatsapp', 1, 'whatsapp', 1, 45, 'sms', ?)
  `).run(crumbId, now);

  for (const [code, label, scans] of [['T01', 'Terrace 1', 51], ['T02', 'Marble Bar', 73], ['T03', 'Bakery Display', 44], ['T04', 'Corner Lounge', 29]] as const) {
    db.prepare('INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      newId('tbl'), crumbId, code, label, scans, daysAgoISO(120)
    );
  }

  for (let i = 0; i < 22; i++) {
    const cid = `cust_crb_${i + 1}`;
    const code = `CRB-${301 + i}C`;
    const redeemed = i < 11;
    const bill = redeemed ? 650 + (i % 5) * 210 : 0;
    db.prepare(`
      INSERT INTO customers (id, cafe_id, name, phone, email, birthday, table_code, opt_in, opt_in_at, unsubscribe_token, coupon_code, coupon_redeemed_at, stamps_count, total_visits, total_spend, last_visit_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      cid, crumbId, `Bandra Guest ${i + 1}`, `98200112${String(i).padStart(2, '0')}`,
      `guest${i + 1}@crumbcrust.example`, `1994-0${(i % 9) + 1}-10`,
      i % 2 === 0 ? 'T02' : 'T01', daysAgoISO(i + 8), `unsub_crb_${i + 1}`,
      code, redeemed ? daysAgoISO(i + 1) : null, (i % 5) + 1, redeemed ? 3 : 1, bill,
      daysAgoISO(i + 1), daysAgoISO(i + 8)
    );
    if (redeemed) {
      db.prepare('INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at) VALUES (?, ?, ?, ?, ?, 1, \'cashier\', ?)').run(
        newId('red'), crumbId, cid, code, bill, daysAgoISO(i + 1)
      );
    }
  }

  db.prepare(`
    INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, amount_inr, setup_fee_waived, method, status, razorpay_payment_id, created_at, verified_at)
    VALUES
      (?, ?, 'TB-202610-0301', 'plan', 'pro', 3, 6000, 1, 'razorpay', 'PAID', 'pay_sandbox_crb_001', ?, ?),
      (?, ?, 'TB-202611-0302', 'topup', NULL, 1, 350, 0, 'razorpay', 'PAID', 'pay_sandbox_crb_002', ?, ?)
  `).run(
    newId('pay'), crumbId, daysAgoISO(48), daysAgoISO(48),
    newId('pay'), crumbId, daysAgoISO(12), daysAgoISO(12)
  );

  db.prepare(`
    INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at)
    VALUES (?, ?, 'system', 'SEED_INITIALIZED', ?, ?)
  `).run(newId('aud'), null, JSON.stringify({ cafes: 3 }), now);
}

// Allow running directly via `npm run seed`
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const db = getDb();
  seedDatabase(db);
  console.log('TableBack seed complete.');
}
