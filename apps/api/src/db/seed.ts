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
  return new Date(now.getTime() + 5.5 * 60 * 60 * 1000 + daysOffset * 86400 * 1000);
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

  // Demo fixtures are ONLY seeded during automated tests or when SEED_DEMO_DATA=true.
  const shouldSeedDemo =
    process.env.NODE_ENV === 'test' ||
    process.env.VITEST === 'true' ||
    process.env.SEED_DEMO_DATA === 'true';
  if (!shouldSeedDemo) return;

  const existing = db.prepare('SELECT COUNT(*) as cnt FROM cafes').get() as { cnt: number };
  if (existing.cnt > 0) return;

  // --- CAFE 1: Brew & Bean Roasters (Growth ₹1,499/mo — 150 Campaigns / 250 Receipts) ---
  const brewId = 'cafe_brewbean';
  db.prepare(`
    INSERT INTO cafes (
      id, slug, name, tagline, city, accent_color, logo_initials, cover_image_url,
      welcome_offer_title, welcome_offer_desc, coupon_prefix,
      plan_tier, plan_status, plan_expires_at, billing_cycle_start,
      stamp_card_enabled, stamp_target, stamp_reward, wa_community_url,
      owner_whatsapp, owner_pin_hash, cashier_pin_hash, created_at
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
    '9845022190',
    hashPin('1234'),
    hashPin('0000'),
    daysAgoISO(95)
  );

  db.prepare(`
    INSERT INTO cafe_quotas (cafe_id, month_key, wa_used, wa_topup, updated_at)
    VALUES (?, ?, 32, 0, ?)
  `).run(brewId, monthKey, now);

  db.prepare(`
    INSERT INTO tenant_quotas (
      cafe_id, month_key,
      wa_marketing_remaining, wa_utility_remaining,
      wa_marketing_topup_remaining, wa_utility_topup_remaining,
      wa_marketing_used, wa_utility_used, updated_at
    ) VALUES (?, ?, 118, 210, 0, 0, 32, 40, ?)
  `).run(brewId, monthKey, now);

  const sampleWaToken = 'EAAG_sandbox_brewbean_9a2f';
  db.prepare(`
    INSERT INTO cafe_channels (
      cafe_id, wa_mode, wa_waba_id, wa_phone_number_id, wa_display_phone,
      wa_token_enc, wa_token_hint, wa_verification_status, wa_quality_rating,
      wa_connected_at, updated_at
    ) VALUES (?, 'embedded_signup', '109482716354', '382910475612', '+91 98450 22190', ?, ?, 'verified', 'GREEN', ?, ?)
  `).run(
    brewId,
    encryptSecret(sampleWaToken),
    maskSecret(sampleWaToken),
    daysAgoISO(30),
    now
  );

  db.prepare(`
    INSERT INTO automations (cafe_id, welcome_enabled, welcome_channel, owner_consent_enabled, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
    VALUES (?, 1, 'whatsapp', 1, 1, 'whatsapp', 1, 'whatsapp', 1, 30, 'whatsapp', ?)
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
    { name: 'Aarav Kulkarni', phone: '9845011201', bday: `1995-${bdayToday}`, table: 'T04', redeemed: true, bill: 1240, stamps: 3, ago: 2, optIn: 1 },
    { name: 'Meera Nair', phone: '9845011202', bday: `1997-${bdayPlus7}`, table: 'T05', redeemed: false, bill: 0, stamps: 2, ago: 8, optIn: 1 },
    { name: 'Rohan Deshmukh', phone: '9845011203', bday: `1993-${bdayPlus7}`, table: 'T01', redeemed: true, bill: 980, stamps: 4, ago: 5, optIn: 1 },
    { name: 'Ananya Iyer', phone: '9845011204', bday: '1996-02-29', table: 'COUNTER', redeemed: false, bill: 0, stamps: 1, ago: 12, optIn: 1 },
    { name: 'Kabir Mehta', phone: '9845011205', bday: `1994-${bdayPlus3}`, table: 'T05', redeemed: true, bill: 1860, stamps: 5, ago: 4, optIn: 1 },
    { name: 'Diya Sengupta', phone: '9845011206', bday: `1998-${bdayPlus9}`, table: 'T04', redeemed: true, bill: 720, stamps: 2, ago: 6, optIn: 1 },
    { name: 'Vikram Rao', phone: '9845011207', bday: '1991-08-14', table: 'T02', redeemed: true, bill: 1450, stamps: 3, ago: 36, optIn: 1 },
    { name: 'Sneha Reddy', phone: '9845011208', bday: '1999-11-05', table: 'T03', redeemed: false, bill: 0, stamps: 1, ago: 41, optIn: 1 },
    { name: 'Arjun Menon', phone: '9845011209', bday: '1992-05-21', table: 'T06', redeemed: true, bill: 890, stamps: 2, ago: 38, optIn: 1 },
    { name: 'Priya Sharma', phone: '9845011210', bday: '1996-03-19', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 47, optIn: 1 },
    { name: 'Siddharth Joshi', phone: '9845011211', bday: '1990-07-08', table: 'T01', redeemed: true, bill: 1620, stamps: 4, ago: 9, optIn: 0 },
    { name: 'Neha Kapoor', phone: '9845011212', bday: '1995-09-12', table: 'T05', redeemed: true, bill: 1120, stamps: 3, ago: 1, optIn: 1 },
    { name: 'Karan Malhotra', phone: '9845011213', bday: '1994-10-03', table: 'COUNTER', redeemed: true, bill: 680, stamps: 2, ago: 3, optIn: 1 },
    { name: 'Ishita Banerjee', phone: '9845011214', bday: '1997-04-27', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 5, optIn: 1 },
    { name: 'Dev Patel', phone: '9845011215', bday: '1993-01-16', table: 'T02', redeemed: true, bill: 1340, stamps: 3, ago: 7, optIn: 1 },
    { name: 'Tanvi Bhat', phone: '9845011216', bday: '1998-06-30', table: 'T07', redeemed: true, bill: 940, stamps: 2, ago: 10, optIn: 1 },
    { name: 'Rahul Verma', phone: '9845011217', bday: '1991-12-28', table: 'T05', redeemed: false, bill: 0, stamps: 1, ago: 11, optIn: 1 },
    { name: 'Pooja Krishnan', phone: '9845011218', bday: '1996-02-11', table: 'T03', redeemed: true, bill: 1080, stamps: 2, ago: 14, optIn: 1 },
    { name: 'Aditya Shetty', phone: '9845011219', bday: '1992-09-25', table: 'COUNTER', redeemed: true, bill: 780, stamps: 1, ago: 16, optIn: 1 },
    { name: 'Riya Chatterjee', phone: '9845011220', bday: '1999-05-09', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 18, optIn: 1 },
    { name: 'Nikhil Gowda', phone: '9845011221', bday: '1994-11-18', table: 'T01', redeemed: true, bill: 1520, stamps: 4, ago: 19, optIn: 1 },
    { name: 'Kavya Hegde', phone: '9845011222', bday: '1997-08-02', table: 'T05', redeemed: false, bill: 0, stamps: 1, ago: 21, optIn: 1 },
    { name: 'Manav Gupta', phone: '9845011223', bday: '1993-04-04', table: 'T02', redeemed: true, bill: 620, stamps: 2, ago: 23, optIn: 1 },
    { name: 'Simran Kaur', phone: '9845011224', bday: '1995-10-22', table: 'T06', redeemed: false, bill: 0, stamps: 1, ago: 25, optIn: 1 },
    { name: 'Pranav Agarwal', phone: '9845011225', bday: '1990-06-14', table: 'COUNTER', redeemed: false, bill: 0, stamps: 1, ago: 27, optIn: 1 },
    { name: 'Shruti Pai', phone: '9845011226', bday: '1998-03-07', table: 'T07', redeemed: false, bill: 0, stamps: 1, ago: 15, optIn: 1 },
    { name: 'Varun Sundar', phone: '9845011227', bday: '1991-07-31', table: 'T04', redeemed: false, bill: 0, stamps: 1, ago: 13, optIn: 1 },
    { name: 'Aishwarya Kamath', phone: '9845011228', bday: '1996-12-01', table: 'T05', redeemed: false, bill: 0, stamps: 1, ago: 3, optIn: 1 },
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
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      cid, brewId, c.name, c.phone, c.bday, c.table, c.optIn, createdAt,
      c.optIn === 0 ? daysAgoISO(4) : null, `unsub_brw_${idx + 1}`, code, redeemedAt,
      c.stamps, c.redeemed ? 2 : 1, c.bill, daysAgoISO(c.ago), createdAt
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
    VALUES (?, ?, ?, 'whatsapp', ?, ?, ?, 0, 'COMPLETED', ?), (?, ?, ?, 'whatsapp', ?, ?, ?, 0, 'COMPLETED', ?)
  `).run(
    'cmp_brw_1', brewId, 'Diwali Roast & Mithai Pairing',
    'Hi {{name}}! Celebrate Diwali at Brew & Bean with our cardamom cold brew & almond florentines. Show {{code}} for 20% OFF.',
    140, 118, daysAgoISO(18),
    'cmp_brw_2', brewId, 'Weekend Rain Pour-Over Special',
    'It is pouring in Indiranagar! Drop in for a hot V60 and sourdough toast with 15% OFF using {{code}}.',
    220, 220, daysAgoISO(5)
  );

  db.prepare(`
    INSERT INTO message_logs (id, cafe_id, customer_id, campaign_id, channel, adapter, recipient, body, status, created_at)
    VALUES
      (?, ?, 'cust_brw_1', 'cmp_brw_2', 'wa_marketing', 'meta_cloud_central', '9845011201', 'Drop in for a hot V60 and sourdough toast at Brew & Bean Roasters.', 'DELIVERED', ?),
      (?, ?, 'cust_brw_2', 'cmp_brw_1', 'wa_marketing', 'meta_cloud_central', '9845011202', 'Hi Meera! Celebrate Diwali at Brew & Bean with our cardamom cold brew. Show BRW-102A for 20% OFF.', 'DELIVERED', ?),
      (?, ?, 'cust_brw_3', NULL, 'wa_utility', 'meta_cloud_central', '9845011203', 'Hi Rohan, your Brew & Bean pass code BRW-103A is ready at billing.', 'SENT', ?)
  `).run(
    newId('msg'), brewId, daysAgoISO(5),
    newId('msg'), brewId, daysAgoISO(12),
    newId('msg'), brewId, daysAgoISO(2)
  );

  db.prepare(`
    INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, amount_inr, setup_fee_waived, method, status, razorpay_payment_id, created_at, verified_at)
    VALUES (?, ?, ?, 'plan', 'growth', 1, 1499, 0, 'razorpay', 'PAID', 'pay_sandbox_brw_001', ?, ?)
  `).run(newId('pay'), brewId, 'TB-202611-0101', daysAgoISO(36), daysAgoISO(36));

  // --- CAFE 2: Chai & Samosa Co. (Starter ₹699/mo, pending UPI upgrade to Growth) ---
  const chaiId = 'cafe_chaihub';
  db.prepare(`
    INSERT INTO cafes (
      id, slug, name, tagline, city, accent_color, logo_initials,
      welcome_offer_title, welcome_offer_desc, coupon_prefix,
      plan_tier, plan_status, plan_expires_at, billing_cycle_start,
      stamp_card_enabled, stamp_target, stamp_reward, wa_community_url,
      owner_pin_hash, cashier_pin_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    chaiId, 'chaihub', 'Chai & Samosa Co.', 'Kadak masala chai & crispy bun maska',
    'Koramangala, Bengaluru', '#8A5A2B', 'CS', 'Free Bun Maska with 2 Chais',
    'Show this code at our Koramangala counter.', 'CHA', 'starter', 'active',
    daysFromNowISO(8), daysAgoISO(22), 0, 5, 'Free Kulhad Chai',
    'https://whatsapp.com/channel/ChaiSamosaCoBLR',
    hashPin('2222'), hashPin('0000'), daysAgoISO(52)
  );

  db.prepare(`INSERT INTO cafe_quotas (cafe_id, month_key, wa_used, wa_topup, updated_at) VALUES (?, ?, 0, 0, ?)`).run(
    chaiId, monthKey, now
  );

  db.prepare(`
    INSERT INTO tenant_quotas (
      cafe_id, month_key,
      wa_marketing_remaining, wa_utility_remaining,
      wa_marketing_topup_remaining, wa_utility_topup_remaining,
      wa_marketing_used, wa_utility_used, updated_at
    ) VALUES (?, ?, 50, 90, 0, 0, 0, 10, ?)
  `).run(chaiId, monthKey, now);

  db.prepare(`
    INSERT INTO cafe_channels (cafe_id, wa_mode, wa_verification_status, wa_quality_rating, updated_at)
    VALUES (?, 'central', 'not_connected', 'UNKNOWN', ?)
  `).run(chaiId, now);

  db.prepare(`
    INSERT INTO automations (cafe_id, welcome_enabled, welcome_channel, owner_consent_enabled, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
    VALUES (?, 1, 'whatsapp', 1, 1, 'whatsapp', 1, 'whatsapp', 0, 30, 'whatsapp', ?)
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
      VALUES (?, ?, ?, ?, NULL, ?, ?, 1, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    `).run(
      cid, chaiId, name, `99000112${String(idx).padStart(2, '0')}`,
      `1996-0${(idx % 9) + 1}-15`,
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

  db.prepare(`
    INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, amount_inr, setup_fee_waived, method, status, utr_number, screenshot_note, created_at)
    VALUES (?, ?, ?, 'plan', 'growth', 3, 4497, 1, 'upi_manual', 'PENDING_VERIFICATION', '421983746512', 'Paid via PhonePe UPI from Kotak account', ?)
  `).run('pay_pending_chai', chaiId, 'TB-202612-0201', daysAgoISO(1));

  // --- CAFE 3: Crumb & Crust Bakehouse (Pro ₹2,999/mo — 350 Campaigns / 550 Receipts) ---
  const crumbId = 'cafe_crumbcrust';
  db.prepare(`
    INSERT INTO cafes (
      id, slug, name, tagline, city, accent_color, logo_initials,
      welcome_offer_title, welcome_offer_desc, coupon_prefix,
      plan_tier, plan_status, plan_expires_at, billing_cycle_start,
      stamp_card_enabled, stamp_target, stamp_reward, wa_community_url,
      owner_pin_hash, cashier_pin_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crumbId, 'crumbcrust', 'Crumb & Crust Bakehouse', 'Artisan viennoiserie & espresso',
    'Bandra West, Mumbai', '#7D3B2A', 'CC', 'Complimentary Butter Croissant',
    'With any coffee purchase above ₹300.', 'CRB', 'pro', 'active',
    daysFromNowISO(42), daysAgoISO(18), 1, 5, 'Free Croissant & Latte',
    'https://chat.whatsapp.com/CrumbCrustBandra',
    hashPin('3333'), hashPin('0000'), daysAgoISO(140)
  );

  db.prepare(`INSERT INTO cafe_quotas (cafe_id, month_key, wa_used, wa_topup, updated_at) VALUES (?, ?, 90, 0, ?)`).run(
    crumbId, monthKey, now
  );

  db.prepare(`
    INSERT INTO tenant_quotas (
      cafe_id, month_key,
      wa_marketing_remaining, wa_utility_remaining,
      wa_marketing_topup_remaining, wa_utility_topup_remaining,
      wa_marketing_used, wa_utility_used, updated_at
    ) VALUES (?, ?, 260, 440, 0, 0, 90, 110, ?)
  `).run(crumbId, monthKey, now);

  db.prepare(`
    INSERT INTO cafe_channels (
      cafe_id, wa_mode, wa_waba_id, wa_phone_number_id, wa_display_phone,
      wa_token_enc, wa_token_hint, wa_verification_status, wa_quality_rating,
      wa_connected_at, updated_at
    ) VALUES (?, 'embedded_signup', '998123456789', '774123456789', '+91 98201 55410', ?, ?, 'verified', 'GREEN', ?, ?)
  `).run(
    crumbId,
    encryptSecret('EAAG_crumb_token_4b2c'), maskSecret('EAAG_crumb_token_4b2c'),
    daysAgoISO(60),
    now
  );

  db.prepare(`
    INSERT INTO automations (cafe_id, welcome_enabled, welcome_channel, owner_consent_enabled, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
    VALUES (?, 1, 'whatsapp', 1, 1, 'whatsapp', 1, 'whatsapp', 1, 45, 'whatsapp', ?)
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
      VALUES (?, ?, ?, ?, NULL, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      cid, crumbId, `Bandra Guest ${i + 1}`, `98200112${String(i).padStart(2, '0')}`,
      `1994-0${(i % 9) + 1}-10`,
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
      (?, ?, 'TB-202610-0301', 'plan', 'pro', 3, 8997, 1, 'razorpay', 'PAID', 'pay_sandbox_crb_001', ?, ?),
      (?, ?, 'TB-202611-0302', 'topup', NULL, 1, 549, 0, 'razorpay', 'PAID', 'pay_sandbox_crb_002', ?, ?)
  `).run(
    newId('pay'), crumbId, daysAgoISO(48), daysAgoISO(48),
    newId('pay'), crumbId, daysAgoISO(12), daysAgoISO(12)
  );

  db.prepare(`
    INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at)
    VALUES (?, ?, 'system', 'SEED_INITIALIZED', ?, ?)
  `).run(newId('aud'), null, JSON.stringify({ cafes: 3, channel: 'whatsapp_cloud_only' }), now);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const db = getDb();
  seedDatabase(db);
  console.log('TableBack seed complete.');
}
